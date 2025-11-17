const express = require("express");
const mysql = require("mysql2");
const { MongoClient } = require("mongodb");

// Swagger
const swaggerUi = require("swagger-ui-express");
const YAML = require("yamljs");
const swaggerDocument = YAML.load("./openapi.yaml");

const app = express();
const port = 3000;

app.use(express.json());

// Swagger UI
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// MySQL Config
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "app_db",
};

// MongoDB
const mongoUrl = "mongodb://mongo:27017";
const mongoClient = new MongoClient(mongoUrl);
let mongoLogs;

function connectWithRetry() {
  const db = mysql.createConnection(dbConfig);

  db.connect(async (err) => {
    if (err) {
      console.error("Erreur de connexion à MySQL, nouvel essai dans 5s...");
      setTimeout(connectWithRetry, 5000);
    } else {
      console.log("Connecté à la base MySQL !");

      // Connexion MongoDB
      try {
        await mongoClient.connect();
        const mongoDB = mongoClient.db("logs_db");
        mongoLogs = mongoDB.collection("logs");
        console.log("Connecté à MongoDB !");
      } catch (error) {
        console.error("Erreur connexion MongoDB :", error);
      }

      // Création table MySQL
      const createTableQuery = `
        CREATE TABLE IF NOT EXISTS tasks (
          id INT AUTO_INCREMENT PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          completed BOOLEAN DEFAULT false
        )
      `;
      db.query(createTableQuery, (err) => {
        if (err) console.error("Erreur création table:", err);
        else console.log("🗄️ Table 'tasks' prête !");
      });

      // Fonction log MongoDB
      const logAction = async (action, details) => {
        if (!mongoLogs) return;
        await mongoLogs.insertOne({
          action,
          details,
          timestamp: new Date(),
        });
      };

      // ----------------------- CRUD -----------------------

      // CREATE
      app.post("/tasks", (req, res) => {
        const { title } = req.body;
        db.query(
          "INSERT INTO tasks (title) VALUES (?)",
          [title],
          async (err, result) => {
            if (err) return res.status(500).json({ error: err });
            const newTask = { id: result.insertId, title, completed: false };
            await logAction("CREATE", newTask);
            res.status(201).json(newTask);
          }
        );
      });

      // READ ALL
      app.get("/tasks", (req, res) => {
        db.query("SELECT * FROM tasks", (err, rows) => {
          if (err) return res.status(500).json({ error: err });
          res.json(rows);
        });
      });

      // UPDATE
      app.put("/tasks/:id", (req, res) => {
        const { id } = req.params;
        const { title, completed } = req.body;

        db.query(
          "UPDATE tasks SET title = ?, completed = ? WHERE id = ?",
          [title, completed, id],
          async (err) => {
            if (err) return res.status(500).json({ error: err });
            await logAction("UPDATE", { id, title, completed });
            res.json({ message: "Tâche mise à jour" });
          }
        );
      });

      // DELETE
      app.delete("/tasks/:id", (req, res) => {
        const { id } = req.params;

        db.query("DELETE FROM tasks WHERE id = ?", [id], async (err) => {
          if (err) return res.status(500).json({ error: err });
          await logAction("DELETE", { id });
          res.json({ message: "Tâche supprimée" });
        });
      });
    }
  });
}

connectWithRetry();

app.get("/", (req, res) => {
  res.send("API Node.js + MySQL + MongoDB 🚀");
});

app.listen(port, () => {
  console.log(`Serveur en ligne sur http://localhost:${port}`);
});

// 👉 Export de l'app pour Jest
module.exports = app;

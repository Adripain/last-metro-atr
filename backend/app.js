const express = require("express");
const mysql = require("mysql2");
const app = express();
const port = 3000;

app.use(express.json());

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "app_db",
};

function connectWithRetry() {
  const db = mysql.createConnection(dbConfig);
  db.connect((err) => {
    if (err) {
      console.error("Erreur de connexion à MySQL, nouvel essai dans 5s...");
      setTimeout(connectWithRetry, 5000);
    } else {
      console.log("Connecté à la base MySQL !");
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


      app.post("/tasks", (req, res) => {
        const { title } = req.body;
        db.query("INSERT INTO tasks (title) VALUES (?)", [title], (err, result) => {
          if (err) return res.status(500).json({ error: err });
          res.status(201).json({ id: result.insertId, title, completed: false });
        });
      });

      app.get("/tasks", (req, res) => {
        db.query("SELECT * FROM tasks", (err, rows) => {
          if (err) return res.status(500).json({ error: err });
          res.json(rows);
        });
      });

      app.put("/tasks/:id", (req, res) => {
        const { id } = req.params;
        const { title, completed } = req.body;
        db.query(
          "UPDATE tasks SET title = ?, completed = ? WHERE id = ?",
          [title, completed, id],
          (err, result) => {
            if (err) return res.status(500).json({ error: err });
            res.json({ message: "Tâche mise à jour" });
          }
        );
      });

      app.delete("/tasks/:id", (req, res) => {
        const { id } = req.params;
        db.query("DELETE FROM tasks WHERE id = ?", [id], (err, result) => {
          if (err) return res.status(500).json({ error: err });
          res.json({ message: "🗑️ Tâche supprimée" });
        });
      });
    }
  });
}

connectWithRetry();

app.get("/", (req, res) => {
  res.send("API Node.js + MySQL Dockerisée");
});

app.listen(port, () => {
  console.log(`Serveur en ligne sur http://localhost:${port}`);
});

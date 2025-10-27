const express = require("express");
const mysql = require("mysql2");

const app = express();
const port = 3000;

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "app_db",
};

// Fonction de connexion avec retry
function connectWithRetry() {
  const db = mysql.createConnection(dbConfig);
  db.connect((err) => {
    if (err) {
      console.error("Erreur de connexion à MySQL, nouvel essai dans 5s...");
      setTimeout(connectWithRetry, 5000);
    } else {
      console.log("Connecté à la base MySQL !");
    }
  });
}

connectWithRetry();

// Route test
app.get("/", (req, res) => {
  res.send("API Node.js + MySQL Dockerisée");
});

app.listen(port, () => {
  console.log(`Serveur en ligne sur http://localhost:${port}`);
});

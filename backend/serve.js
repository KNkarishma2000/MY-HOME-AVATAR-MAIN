import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pkg from "pg";

dotenv.config();
const { Client } = pkg;

const app = express();
app.use(cors());
app.use(express.json());

// Connect Neon DB
const client = new Client({
  connectionString: process.env.DATABASE_URL,
});

async function initDB() {
  try {
    await client.connect();
    console.log("Connected to DB");

    // Create table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS invoice_extract_files (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        createdat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log("Table invoice_extract_files is ready");
  } catch (err) {
    console.error("DB initialization error:", err);
  }
}

// Initialize DB
initDB();

// Save File (name + url)
app.post("/api/save-file", async (req, res) => {
  const { name, url } = req.body;

  if (!name || !url) {
    return res.status(400).json({ message: "Name and URL are required" });
  }

  try {
    const result = await client.query(
      `INSERT INTO invoice_extract_files (name, url) VALUES ($1, $2) RETURNING *`,
      [name, url]
    );

    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error("Save error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get all files
app.get("/api/get-files", async (req, res) => {
  try {
    const result = await client.query(
      `SELECT * FROM invoice_extract_files ORDER BY createdat DESC`
    );
    res.status(200).json(result.rows);
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT, () =>
  console.log(`Server running on port ${process.env.PORT}`)
);

const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");

const DB_DIR = path.join(__dirname, "..", "data");
const MIGRATION_FILE = path.join(__dirname, "..", "db", "migrations", "001_init.sql");

function initDb(databasePath) {
  const resolvedPath = databasePath || path.join(DB_DIR, "morroway.db");
  const parentDir = path.dirname(resolvedPath);
  fs.mkdirSync(parentDir, { recursive: true });
  const db = new Database(resolvedPath);
  const migrationSql = fs.readFileSync(MIGRATION_FILE, "utf8");
  db.exec(migrationSql);
  return db;
}

module.exports = { initDb };

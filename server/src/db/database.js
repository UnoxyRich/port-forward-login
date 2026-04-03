import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { hashPassword } from "../auth/password.js";
import { env } from "../config/env.js";

const dataDir = path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, "app.sqlite"));

db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);

export function bootstrapAdmin() {
  const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(env.adminBootstrapUser);
  if (existing) {
    return;
  }

  const passwordHash = hashPassword(env.adminBootstrapPass);
  db.prepare("INSERT INTO users (username, password_hash, role, is_active) VALUES (?, ?, 'admin', 1)").run(
    env.adminBootstrapUser,
    passwordHash
  );
}

export function findUserByUsername(username) {
  return db
    .prepare("SELECT id, username, password_hash as passwordHash, role, is_active as isActive FROM users WHERE username = ?")
    .get(username);
}

export function findUserById(id) {
  return db
    .prepare("SELECT id, username, role, is_active as isActive, created_at as createdAt FROM users WHERE id = ?")
    .get(id);
}

export function listUsers() {
  return db
    .prepare("SELECT id, username, role, is_active as isActive, created_at as createdAt FROM users ORDER BY created_at DESC")
    .all();
}

export function createUser({ username, passwordHash, role }) {
  const result = db
    .prepare("INSERT INTO users (username, password_hash, role, is_active) VALUES (?, ?, ?, 1)")
    .run(username, passwordHash, role);

  return findUserById(result.lastInsertRowid);
}

export function setUserStatus(id, isActive) {
  db.prepare("UPDATE users SET is_active = ? WHERE id = ?").run(isActive ? 1 : 0, id);
  return findUserById(id);
}

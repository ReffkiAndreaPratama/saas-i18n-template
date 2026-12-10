import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
};

export type SafeUser = Omit<UserRecord, "password_hash">;

export type ProjectStatus = "planned" | "active" | "completed" | "archived";

export type Project = {
  id: string;
  user_id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
};

export type Customer = {
  id: string;
  user_id: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  created_at: string;
  updated_at: string;
};

export type UserSettings = {
  user_id: string;
  locale: "en" | "id" | "es";
  theme: "system" | "light" | "dark";
  notifications: boolean;
  updated_at: string;
};

export type Activity = {
  id: string;
  user_id: string;
  type: string;
  message: string;
  created_at: string;
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_limits_reset_at_idx ON rate_limits(reset_at);

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS password_resets_user_id_idx ON password_resets(user_id);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('planned', 'active', 'completed', 'archived')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS projects_user_id_idx ON projects(user_id);
CREATE INDEX IF NOT EXISTS projects_updated_at_idx ON projects(updated_at);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS customers_user_id_idx ON customers(user_id);

CREATE TABLE IF NOT EXISTS settings (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'id', 'es')),
  theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('system', 'light', 'dark')),
  notifications INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activity (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS activity_user_id_created_at_idx
  ON activity(user_id, created_at DESC);
`;

let dbInstance: DatabaseSync | null = null;

function now() {
  return new Date().toISOString();
}

export function getDb() {
  if (dbInstance) return dbInstance;

  const databasePath =
    process.env.DATABASE_PATH ||
    join(process.cwd(), ".data", "saas.sqlite");

  mkdirSync(dirname(databasePath), { recursive: true });

  const db = new DatabaseSync(databasePath);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);
  dbInstance = db;
  return db;
}

export function closeDbForTests() {
  dbInstance?.close();
  dbInstance = null;
}

export function publicUser(user: UserRecord): SafeUser {
  const safe = { ...user };
  delete (safe as Partial<UserRecord>).password_hash;
  return safe as SafeUser;
}

export function findUserByEmail(email: string): UserRecord | null {
  const row = getDb()
    .prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE LIMIT 1")
    .get(email.trim().toLowerCase()) as UserRecord | undefined;
  return row ? { ...row } : null;
}

export function findUserById(id: string): UserRecord | null {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ? LIMIT 1").get(id) as
    | UserRecord
    | undefined;
  return row ? { ...row } : null;
}

export function createUser(input: {
  name: string;
  email: string;
  passwordHash: string;
}): SafeUser {
  const db = getDb();
  const id = randomUUID();
  const timestamp = now();
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  ).run(id, name, email, input.passwordHash, timestamp, timestamp);

  return publicUser(findUserById(id)!);
}

export function updateUserProfile(
  userId: string,
  input: { name: string; email: string },
): SafeUser | null {
  const current = findUserById(userId);
  if (!current) return null;

  getDb()
    .prepare("UPDATE users SET name = ?, email = ?, updated_at = ? WHERE id = ?")
    .run(input.name.trim(), input.email.trim().toLowerCase(), now(), userId);

  return publicUser(findUserById(userId)!);
}

export function updateUserPassword(userId: string, passwordHash: string): boolean {
  const result = getDb()
    .prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
    .run(passwordHash, now(), userId);
  return Number(result.changes) > 0;
}

export function insertSession(input: {
  tokenHash: string;
  userId: string;
  expiresAt: number;
}): void {
  getDb()
    .prepare(
      `INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
       VALUES (?, ?, ?, ?)`,
    )
    .run(input.tokenHash, input.userId, input.expiresAt, now());
}

export function findSessionUser(tokenHash: string): SafeUser | null {
  const row = getDb()
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?
       LIMIT 1`,
    )
    .get(tokenHash, Date.now()) as UserRecord | undefined;
  if (!row) return null;
  return publicUser(row);
}

export function deleteSession(tokenHash: string): void {
  getDb().prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
}

export function deleteUserSessions(userId: string): void {
  getDb().prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
}

export function deleteExpiredSessions(): void {
  getDb().prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
}

export function insertPasswordReset(input: {
  tokenHash: string;
  userId: string;
  expiresAt: number;
}): void {
  getDb()
    .prepare(
      `INSERT INTO password_resets (token_hash, user_id, expires_at, created_at)
       VALUES (?, ?, ?, ?)`,
    )
    .run(input.tokenHash, input.userId, input.expiresAt, now());
}

export function consumePasswordReset(tokenHash: string): SafeUser | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT p.token_hash, p.user_id FROM password_resets p
       WHERE p.token_hash = ? AND p.used_at IS NULL AND p.expires_at > ?
       LIMIT 1`,
    )
    .get(tokenHash, Date.now()) as { token_hash: string; user_id: string } | undefined;
  if (!row) return null;

  db.prepare("UPDATE password_resets SET used_at = ? WHERE token_hash = ?")
    .run(Date.now(), tokenHash);
  return publicUser(findUserById(row.user_id)!);
}

export function invalidateUserPasswordResets(userId: string): void {
  getDb().prepare("DELETE FROM password_resets WHERE user_id = ?").run(userId);
}

export function logActivity(userId: string, type: string, message: string): void {
  getDb()
    .prepare(
      `INSERT INTO activity (id, user_id, type, message, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(randomUUID(), userId, type, message, now());
}

export function listActivity(userId: string, limit = 10): Activity[] {
  const rows = getDb()
    .prepare(
      `SELECT * FROM activity WHERE user_id = ?
       ORDER BY created_at DESC LIMIT ?`,
    )
    .all(userId, limit) as Activity[];
  return rows.map((row) => ({ ...row }));
}

export function listProjects(userId: string): Project[] {
  const rows = getDb()
    .prepare(
      `SELECT * FROM projects WHERE user_id = ?
       ORDER BY updated_at DESC, created_at DESC`,
    )
    .all(userId) as Project[];
  return rows.map((row) => ({ ...row }));
}

export function findProject(userId: string, id: string): Project | null {
  const row = getDb()
    .prepare("SELECT * FROM projects WHERE id = ? AND user_id = ? LIMIT 1")
    .get(id, userId) as Project | undefined;
  return row ? { ...row } : null;
}

export function createProject(
  userId: string,
  input: { name: string; description?: string; status?: ProjectStatus },
): Project {
  const id = randomUUID();
  const timestamp = now();
  const status = input.status ?? "active";

  getDb()
    .prepare(
      `INSERT INTO projects (id, user_id, name, description, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      userId,
      input.name.trim(),
      (input.description ?? "").trim(),
      status,
      timestamp,
      timestamp,
    );

  return findProject(userId, id)!;
}

export function updateProject(
  userId: string,
  id: string,
  input: { name?: string; description?: string; status?: ProjectStatus },
): Project | null {
  const current = findProject(userId, id);
  if (!current) return null;

  const next = {
    name: input.name ?? current.name,
    description: input.description ?? current.description,
    status: input.status ?? current.status,
  };

  getDb()
    .prepare(
      `UPDATE projects SET name = ?, description = ?, status = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
    )
    .run(next.name.trim(), next.description.trim(), next.status, now(), id, userId);

  return findProject(userId, id);
}

export function deleteProject(userId: string, id: string): boolean {
  const result = getDb()
    .prepare("DELETE FROM projects WHERE id = ? AND user_id = ?")
    .run(id, userId);
  return Number(result.changes) > 0;
}

export function listCustomers(userId: string): Customer[] {
  const rows = getDb()
    .prepare(`SELECT * FROM customers WHERE user_id = ? ORDER BY created_at DESC`)
    .all(userId) as Customer[];
  return rows.map((row) => ({ ...row }));
}

export function findCustomer(userId: string, id: string): Customer | null {
  const row = getDb()
    .prepare("SELECT * FROM customers WHERE id = ? AND user_id = ? LIMIT 1")
    .get(id, userId) as Customer | undefined;
  return row ? { ...row } : null;
}

export function createCustomer(
  userId: string,
  input: { name: string; email?: string; company?: string; phone?: string },
): Customer {
  const id = randomUUID();
  const timestamp = now();

  getDb()
    .prepare(
      `INSERT INTO customers (id, user_id, name, email, company, phone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      userId,
      input.name.trim(),
      (input.email ?? "").trim(),
      (input.company ?? "").trim(),
      (input.phone ?? "").trim(),
      timestamp,
      timestamp,
    );

  return findCustomer(userId, id)!;
}

export function updateCustomer(
  userId: string,
  id: string,
  input: { name?: string; email?: string; company?: string; phone?: string },
): Customer | null {
  const current = findCustomer(userId, id);
  if (!current) return null;

  const next = {
    name: input.name ?? current.name,
    email: input.email ?? current.email,
    company: input.company ?? current.company,
    phone: input.phone ?? current.phone,
  };

  getDb()
    .prepare(
      `UPDATE customers SET name = ?, email = ?, company = ?, phone = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
    )
    .run(
      next.name.trim(),
      next.email.trim(),
      next.company.trim(),
      next.phone.trim(),
      now(),
      id,
      userId,
    );

  return findCustomer(userId, id);
}

export function deleteCustomer(userId: string, id: string): boolean {
  const result = getDb()
    .prepare("DELETE FROM customers WHERE id = ? AND user_id = ?")
    .run(id, userId);
  return Number(result.changes) > 0;
}

export function getSettings(userId: string): UserSettings {
  const row = getDb()
    .prepare("SELECT * FROM settings WHERE user_id = ? LIMIT 1")
    .get(userId) as
    | (Omit<UserSettings, "notifications"> & { notifications: number })
    | undefined;

  if (!row) {
    return {
      user_id: userId,
      locale: "en",
      theme: "system",
      notifications: true,
      updated_at: now(),
    };
  }

  return { ...row, notifications: Boolean(row.notifications) };
}

export function updateSettings(
  userId: string,
  input: { locale?: UserSettings["locale"]; theme?: UserSettings["theme"]; notifications?: boolean },
): UserSettings {
  const current = getSettings(userId);
  const next = {
    locale: input.locale ?? current.locale,
    theme: input.theme ?? current.theme,
    notifications: input.notifications ?? current.notifications,
  };

  getDb()
    .prepare(
      `INSERT INTO settings (user_id, locale, theme, notifications, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         locale = excluded.locale,
         theme = excluded.theme,
         notifications = excluded.notifications,
         updated_at = excluded.updated_at`,
    )
    .run(userId, next.locale, next.theme, next.notifications ? 1 : 0, now());

  return getSettings(userId);
}

export function getDashboard(userId: string) {
  const projects = listProjects(userId);
  const customers = listCustomers(userId);
  const activity = listActivity(userId, 10);

  return {
    stats: {
      projects: projects.length,
      customers: customers.length,
      activeProjects: projects.filter((project) => project.status === "active").length,
      completedProjects: projects.filter((project) => project.status === "completed").length,
    },
    activity,
  };
}

import initSqlJs, { Database as SqlJsDatabase } from "sql.js";
import { randomUUID } from "crypto";
import path from "path";
import fs from "fs";
import type {
  Session,
  InsertSession,
  Message,
  InsertMessage,
  Attachment,
} from "@shared/schema";
import type { IStorage } from "./storage";

/**
 * SQLite-based storage for persistent chat data
 * Uses sql.js for pure JavaScript SQLite (no native compilation needed)
 */
export class SQLiteStorage implements IStorage {
  private db: SqlJsDatabase | null = null;
  private dbPath: string;
  private initPromise: Promise<void>;

  constructor(dbPath?: string) {
    // Default to data/echo.db in project root
    this.dbPath = dbPath || path.join(process.cwd(), "data", "echo.db");

    // Ensure data directory exists
    const dir = path.dirname(this.dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Initialize asynchronously
    this.initPromise = this.initialize();
  }

  private async initialize() {
    const SQL = await initSqlJs();

    // Load existing database or create new
    if (fs.existsSync(this.dbPath)) {
      const fileBuffer = fs.readFileSync(this.dbPath);
      this.db = new SQL.Database(fileBuffer);
    } else {
      this.db = new SQL.Database();
    }

    this.initTables();
    this.save(); // Save initial structure
  }

  private async ensureReady() {
    await this.initPromise;
    if (!this.db) throw new Error("Database not initialized");
    return this.db;
  }

  private initTables() {
    if (!this.db) return;

    // Sessions table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);

    // Messages table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        attachments TEXT,
        created_at TEXT NOT NULL
      )
    `);

    // Create index
    this.db.run(`
      CREATE INDEX IF NOT EXISTS idx_messages_session_id 
      ON messages(session_id)
    `);
  }

  private save() {
    if (!this.db) return;
    const data = this.db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(this.dbPath, buffer);
  }

  // ============================================
  // SESSIONS
  // ============================================

  async getSessions(): Promise<Session[]> {
    const db = await this.ensureReady();
    const result = db.exec("SELECT * FROM sessions ORDER BY updated_at DESC");
    if (!result.length) return [];

    return result[0].values.map((row) =>
      this.rowToSession(result[0].columns, row),
    );
  }

  async getSession(id: string): Promise<Session | undefined> {
    const db = await this.ensureReady();
    const stmt = db.prepare("SELECT * FROM sessions WHERE id = ?");
    stmt.bind([id]);

    if (stmt.step()) {
      const row = stmt.get();
      const columns = stmt.getColumnNames();
      stmt.free();
      return this.rowToSession(columns, row);
    }
    stmt.free();
    return undefined;
  }

  async createSession(insertSession: InsertSession): Promise<Session> {
    const db = await this.ensureReady();
    const id = insertSession.id || randomUUID();

    // Check if exists
    const existing = await this.getSession(id);
    if (existing) return existing;

    const now = new Date().toISOString();

    db.run(
      "INSERT INTO sessions (id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      [id, insertSession.name, insertSession.description || null, now, now],
    );
    this.save();

    return {
      id,
      name: insertSession.name,
      description: insertSession.description || null,
      createdAt: new Date(now),
      updatedAt: new Date(now),
    };
  }

  async updateSession(
    id: string,
    updates: Partial<InsertSession>,
  ): Promise<Session | undefined> {
    const session = await this.getSession(id);
    if (!session) return undefined;

    const db = await this.ensureReady();
    const now = new Date().toISOString();
    const newName = updates.name ?? session.name;
    const newDesc = updates.description ?? session.description;

    db.run(
      "UPDATE sessions SET name = ?, description = ?, updated_at = ? WHERE id = ?",
      [newName, newDesc, now, id],
    );
    this.save();

    return {
      ...session,
      name: newName,
      description: newDesc,
      updatedAt: new Date(now),
    };
  }

  async deleteSession(id: string): Promise<boolean> {
    const db = await this.ensureReady();

    // Delete messages first
    db.run("DELETE FROM messages WHERE session_id = ?", [id]);

    // Delete session
    db.run("DELETE FROM sessions WHERE id = ?", [id]);
    const changes = db.getRowsModified();
    this.save();

    return changes > 0;
  }

  private rowToSession(columns: string[], values: any[]): Session {
    const row: any = {};
    columns.forEach((col, i) => (row[col] = values[i]));

    return {
      id: row.id,
      name: row.name,
      description: row.description,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    };
  }

  // ============================================
  // MESSAGES
  // ============================================

  async getMessages(sessionId: string): Promise<Message[]> {
    const db = await this.ensureReady();
    const stmt = db.prepare(
      "SELECT * FROM messages WHERE session_id = ? ORDER BY created_at ASC",
    );
    stmt.bind([sessionId]);

    const messages: Message[] = [];
    const columns = stmt.getColumnNames();

    while (stmt.step()) {
      messages.push(this.rowToMessage(columns, stmt.get()));
    }
    stmt.free();

    return messages;
  }

  async getMessage(id: string): Promise<Message | undefined> {
    const db = await this.ensureReady();
    const stmt = db.prepare("SELECT * FROM messages WHERE id = ?");
    stmt.bind([id]);

    if (stmt.step()) {
      const row = stmt.get();
      const columns = stmt.getColumnNames();
      stmt.free();
      return this.rowToMessage(columns, row);
    }
    stmt.free();
    return undefined;
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const db = await this.ensureReady();
    const id = randomUUID();
    const now = new Date().toISOString();
    const attachmentsJson = insertMessage.attachments
      ? JSON.stringify(insertMessage.attachments)
      : null;

    db.run(
      "INSERT INTO messages (id, session_id, role, content, attachments, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      [
        id,
        insertMessage.sessionId,
        insertMessage.role,
        insertMessage.content,
        attachmentsJson,
        now,
      ],
    );

    // Update session's updated_at
    db.run("UPDATE sessions SET updated_at = ? WHERE id = ?", [
      now,
      insertMessage.sessionId,
    ]);
    this.save();

    return {
      id,
      sessionId: insertMessage.sessionId,
      role: insertMessage.role as "user" | "assistant",
      content: insertMessage.content,
      attachments: insertMessage.attachments || null,
      createdAt: new Date(now),
    };
  }

  async deleteMessage(id: string): Promise<boolean> {
    const db = await this.ensureReady();
    db.run("DELETE FROM messages WHERE id = ?", [id]);
    const changes = db.getRowsModified();
    this.save();
    return changes > 0;
  }

  async deleteMessagesForSession(sessionId: string): Promise<boolean> {
    const db = await this.ensureReady();
    db.run("DELETE FROM messages WHERE session_id = ?", [sessionId]);
    const changes = db.getRowsModified();
    this.save();
    return changes > 0;
  }

  private rowToMessage(columns: string[], values: any[]): Message {
    const row: any = {};
    columns.forEach((col, i) => (row[col] = values[i]));

    let attachments: Attachment[] | null = null;
    if (row.attachments) {
      try {
        attachments = JSON.parse(row.attachments);
      } catch {
        attachments = null;
      }
    }

    return {
      id: row.id,
      sessionId: row.session_id,
      role: row.role as "user" | "assistant",
      content: row.content,
      attachments,
      createdAt: new Date(row.created_at),
    };
  }

  // ============================================
  // UTILITIES
  // ============================================

  async clearAllData(): Promise<void> {
    const db = await this.ensureReady();
    db.run("DELETE FROM messages");
    db.run("DELETE FROM sessions");
    this.save();
  }
}

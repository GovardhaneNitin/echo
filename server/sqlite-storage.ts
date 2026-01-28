import Database from "better-sqlite3";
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

export class SQLiteStorage implements IStorage {
  private db: Database.Database;

  constructor(dbPath?: string) {
    // Default to data/echo.db in project root
    const finalDbPath = dbPath || path.join(process.cwd(), "data", "echo.db");

    // Ensure data directory exists
    const dir = path.dirname(finalDbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(finalDbPath);
    this.initTables();
  }

  private initTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )
    `);

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        role TEXT NOT NULL,
        content TEXT NOT NULL,
        attachments TEXT,
        created_at TEXT NOT NULL
      )
    `);

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_messages_session_id 
      ON messages(session_id)
    `);
  }

  // ============================================
  // SESSIONS
  // ============================================

  async getSessions(): Promise<Session[]> {
    const stmt = this.db.prepare("SELECT * FROM sessions ORDER BY updated_at DESC");
    const rows = stmt.all();
    return rows.map((row: any) => this.rowToSession(row));
  }

  async getSession(id: string): Promise<Session | undefined> {
    const stmt = this.db.prepare("SELECT * FROM sessions WHERE id = ?");
    const row = stmt.get(id);
    if (!row) return undefined;
    return this.rowToSession(row);
  }

  async createSession(insertSession: InsertSession): Promise<Session> {
    const id = insertSession.id || randomUUID();

    // Check if exists
    const existing = await this.getSession(id);
    if (existing) return existing;

    const now = new Date().toISOString();

    const stmt = this.db.prepare(
      "INSERT INTO sessions (id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?)"
    );

    stmt.run(id, insertSession.name, insertSession.description || null, now, now);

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

    const now = new Date().toISOString();
    const newName = updates.name ?? session.name;
    const newDesc = updates.description ?? session.description;

    const stmt = this.db.prepare(
      "UPDATE sessions SET name = ?, description = ?, updated_at = ? WHERE id = ?"
    );

    stmt.run(newName, newDesc, now, id);

    return {
      ...session,
      name: newName,
      description: newDesc,
      updatedAt: new Date(now),
    };
  }

  async deleteSession(id: string): Promise<boolean> {
    // Transaction to ensure both delete
    const deleteMessages = this.db.prepare("DELETE FROM messages WHERE session_id = ?");
    const deleteSession = this.db.prepare("DELETE FROM sessions WHERE id = ?");

    const transaction = this.db.transaction(() => {
        deleteMessages.run(id);
        const result = deleteSession.run(id);
        return result.changes > 0;
    });

    return transaction();
  }

  private rowToSession(row: any): Session {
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
    const stmt = this.db.prepare(
      "SELECT * FROM messages WHERE session_id = ? ORDER BY created_at ASC"
    );
    const rows = stmt.all(sessionId);
    return rows.map((row: any) => this.rowToMessage(row));
  }

  async getMessage(id: string): Promise<Message | undefined> {
    const stmt = this.db.prepare("SELECT * FROM messages WHERE id = ?");
    const row = stmt.get(id);
    if (!row) return undefined;
    return this.rowToMessage(row);
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const attachmentsJson = insertMessage.attachments
      ? JSON.stringify(insertMessage.attachments)
      : null;

    const insertMsg = this.db.prepare(
      "INSERT INTO messages (id, session_id, role, content, attachments, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    );

    const updateSession = this.db.prepare(
        "UPDATE sessions SET updated_at = ? WHERE id = ?"
    );

    const transaction = this.db.transaction(() => {
        insertMsg.run(
            id,
            insertMessage.sessionId,
            insertMessage.role,
            insertMessage.content,
            attachmentsJson,
            now
        );
        updateSession.run(now, insertMessage.sessionId);
    });

    transaction();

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
    const stmt = this.db.prepare("DELETE FROM messages WHERE id = ?");
    const result = stmt.run(id);
    return result.changes > 0;
  }

  async deleteMessagesForSession(sessionId: string): Promise<boolean> {
    const stmt = this.db.prepare("DELETE FROM messages WHERE session_id = ?");
    const result = stmt.run(sessionId);
    return result.changes > 0;
  }

  private rowToMessage(row: any): Message {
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
    this.db.exec("DELETE FROM messages");
    this.db.exec("DELETE FROM sessions");
  }
}

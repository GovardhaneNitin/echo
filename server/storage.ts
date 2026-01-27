import { randomUUID } from "crypto";
import type {
  Session,
  InsertSession,
  Message,
  InsertMessage,
} from "@shared/schema";

export interface IStorage {
  // Sessions
  getSessions(): Promise<Session[]>;
  getSession(id: string): Promise<Session | undefined>;
  createSession(session: InsertSession): Promise<Session>;
  updateSession(
    id: string,
    updates: Partial<InsertSession>,
  ): Promise<Session | undefined>;
  deleteSession(id: string): Promise<boolean>;

  // Messages
  getMessages(sessionId: string): Promise<Message[]>;
  getMessage(id: string): Promise<Message | undefined>;
  createMessage(message: InsertMessage): Promise<Message>;
  deleteMessage(id: string): Promise<boolean>;
  deleteMessagesForSession(sessionId: string): Promise<boolean>;

  // Clear all data
  clearAllData(): Promise<void>;
}

export class MemStorage implements IStorage {
  private sessions: Map<string, Session>;
  private messages: Map<string, Message>;
  private messagesBySession: Map<string, Set<string>>;

  constructor() {
    this.sessions = new Map();
    this.messages = new Map();
    this.messagesBySession = new Map();
  }

  // Sessions
  async getSessions(): Promise<Session[]> {
    return Array.from(this.sessions.values()).sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }

  async getSession(id: string): Promise<Session | undefined> {
    return this.sessions.get(id);
  }

  async createSession(insertSession: InsertSession): Promise<Session> {
    const id = insertSession.id || randomUUID();
    // Check if session with this ID already exists
    if (this.sessions.has(id)) {
      return this.sessions.get(id)!;
    }
    const now = new Date();
    const session: Session = {
      id,
      name: insertSession.name,
      description: insertSession.description || null,
      createdAt: now,
      updatedAt: now,
    };
    this.sessions.set(id, session);
    return session;
  }

  async updateSession(
    id: string,
    updates: Partial<InsertSession>,
  ): Promise<Session | undefined> {
    const session = this.sessions.get(id);
    if (!session) return undefined;

    const updatedSession: Session = {
      ...session,
      ...updates,
      updatedAt: new Date(),
    };
    this.sessions.set(id, updatedSession);
    return updatedSession;
  }

  async deleteSession(id: string): Promise<boolean> {
    const existed = this.sessions.has(id);
    this.sessions.delete(id);
    // Also delete all messages for this session
    await this.deleteMessagesForSession(id);
    return existed;
  }

  // Messages
  async getMessages(sessionId: string): Promise<Message[]> {
    const messageIds = this.messagesBySession.get(sessionId);
    if (!messageIds) return [];

    const messages: Message[] = [];
    for (const id of messageIds) {
      const msg = this.messages.get(id);
      if (msg) {
        messages.push(msg);
      }
    }

    return messages.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  }

  async getMessage(id: string): Promise<Message | undefined> {
    return this.messages.get(id);
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      id,
      sessionId: insertMessage.sessionId,
      role: insertMessage.role,
      content: insertMessage.content,
      attachments: insertMessage.attachments || null,
      createdAt: new Date(),
    };
    this.messages.set(id, message);

    // Update secondary index
    if (!this.messagesBySession.has(message.sessionId)) {
      this.messagesBySession.set(message.sessionId, new Set());
    }
    this.messagesBySession.get(message.sessionId)!.add(id);

    // Update session's updatedAt
    const session = this.sessions.get(insertMessage.sessionId);
    if (session) {
      session.updatedAt = new Date();
      this.sessions.set(insertMessage.sessionId, session);
    }

    return message;
  }

  async deleteMessage(id: string): Promise<boolean> {
    const message = this.messages.get(id);
    if (!message) return false;

    // Remove from secondary index
    const sessionMessages = this.messagesBySession.get(message.sessionId);
    if (sessionMessages) {
      sessionMessages.delete(id);
      if (sessionMessages.size === 0) {
        this.messagesBySession.delete(message.sessionId);
      }
    }

    this.messages.delete(id);
    return true;
  }

  async deleteMessagesForSession(sessionId: string): Promise<boolean> {
    const messageIds = this.messagesBySession.get(sessionId);
    if (!messageIds) return false;

    // Copy to array before deleting the Set from the index
    const idsToDelete = Array.from(messageIds);

    for (const id of idsToDelete) {
      this.messages.delete(id);
    }
    this.messagesBySession.delete(sessionId);

    return true;
  }

  async clearAllData(): Promise<void> {
    this.sessions.clear();
    this.messages.clear();
    this.messagesBySession.clear();
  }
}

// Use SQLite storage for persistence (survives server restarts)
import { SQLiteStorage } from "./sqlite-storage";
export const storage = new SQLiteStorage();

// Keep MemStorage available for testing if needed
// export const storage = new MemStorage();

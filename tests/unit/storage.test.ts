import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { SQLiteStorage } from "../../server/sqlite-storage";
import fs from "fs";
import path from "path";
import { InsertSession, InsertMessage } from "@shared/schema";

const TEST_DB_PATH = path.join(process.cwd(), "data", "test-echo.db");

describe("SQLite Storage", () => {
  let storage: SQLiteStorage;

  beforeEach(() => {
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }
    storage = new SQLiteStorage(TEST_DB_PATH);
  });

  afterEach(() => {
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }
  });

  describe("Sessions", () => {
    it("should create and retrieve a session", async () => {
      const sessionData: InsertSession = { name: "Test Session", description: "Desc" };
      const session = await storage.createSession(sessionData);

      expect(session).toBeDefined();
      expect(session.name).toBe("Test Session");
      expect(session.description).toBe("Desc");
      expect(session.id).toBeDefined();

      const retrieved = await storage.getSession(session.id);
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(session.id);
    });

    it("should update a session", async () => {
      const session = await storage.createSession({ name: "Original" });
      const updated = await storage.updateSession(session.id, { name: "Updated" });

      expect(updated).toBeDefined();
      expect(updated?.name).toBe("Updated");

      const retrieved = await storage.getSession(session.id);
      expect(retrieved?.name).toBe("Updated");
    });

    it("should delete a session", async () => {
      const session = await storage.createSession({ name: "To Delete" });
      const deleted = await storage.deleteSession(session.id);
      expect(deleted).toBe(true);

      const retrieved = await storage.getSession(session.id);
      expect(retrieved).toBeUndefined();
    });
  });

  describe("Messages", () => {
    it("should create and retrieve messages", async () => {
      const session = await storage.createSession({ name: "Chat" });
      const msgData: InsertMessage = {
        sessionId: session.id,
        role: "user",
        content: "Hello"
      };

      const message = await storage.createMessage(msgData);
      expect(message.content).toBe("Hello");

      const messages = await storage.getMessages(session.id);
      expect(messages).toHaveLength(1);
      expect(messages[0].id).toBe(message.id);
    });

    it("should delete messages when session is deleted", async () => {
      const session = await storage.createSession({ name: "Chat" });
      await storage.createMessage({ sessionId: session.id, role: "user", content: "Hi" });

      await storage.deleteSession(session.id);
      const messages = await storage.getMessages(session.id);
      expect(messages).toHaveLength(0);
    });
  });
});

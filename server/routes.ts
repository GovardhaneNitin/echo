import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import rateLimit from "express-rate-limit";
import { storage } from "./storage";
import {
  generateChatResponse,
  detectForgetCommand,
  removeMemoryFact,
  extractRealTimeMemory,
} from "./gemini";
import { memoryManager } from "./memory";
import { auth } from "./auth";
import { insertSessionSchema, insertMessageSchema } from "@shared/schema";
import { z } from "zod";
import { log } from "./log";

// Rate limiting - prevents API abuse
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per 15 min per IP
  message: { error: "Too many requests, slow down!" },
  standardHeaders: true,
  legacyHeaders: false,
});

// Stricter rate limit for login (prevent brute force)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Increased for testing
  message: { error: "Too many login attempts, try again later" },
});

// Helper to extract string param (handles Express types)
const getParam = (param: string | string[] | undefined): string => {
  if (Array.isArray(param)) return param[0] || "";
  return param || "";
};

// Auth middleware for protected routes
const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Authentication required" });
  }

  const token = authHeader.split(" ")[1];
  const result = auth.verifyToken(token);

  if (!result.valid) {
    if (result.expired) {
      return res.status(401).json({ error: "Token expired", expired: true });
    }
    return res.status(401).json({ error: "Invalid token" });
  }

  next();
};

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  // Apply rate limiting to all API routes
  app.use("/api/", apiLimiter);

  // === Health Check (for Railway/monitoring) ===
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // === Authentication ===

  // Login endpoint (with stricter rate limiting)
  app.post("/api/auth/login", loginLimiter, async (req, res) => {
    try {
      const { password } = req.body;

      if (!password) {
        return res.status(400).json({ error: "Password required" });
      }

      const isValid = await auth.verifyPassword(password);

      if (!isValid) {
        return res.status(401).json({ error: "Invalid password" });
      }

      const token = auth.generateToken();
      log("User authenticated successfully");

      res.json({ token, expiresIn: "7d" });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Authentication failed" });
    }
  });

  // Verify token endpoint
  app.get("/api/auth/verify", (req, res) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ valid: false, error: "No token" });
    }

    const token = authHeader.split(" ")[1];
    const result = auth.verifyToken(token);

    res.json(result);
  });

  // === Sessions (Protected) ===

  // Get all sessions
  app.get("/api/sessions", requireAuth, async (req, res) => {
    try {
      const sessions = await storage.getSessions();
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ error: "Failed to fetch sessions" });
    }
  });

  // Get single session
  app.get("/api/sessions/:id", requireAuth, async (req, res) => {
    try {
      const session = await storage.getSession(getParam(req.params.id));
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      res.json(session);
    } catch (error) {
      console.error("Error fetching session:", error);
      res.status(500).json({ error: "Failed to fetch session" });
    }
  });

  // Create session
  app.post("/api/sessions", requireAuth, async (req, res) => {
    try {
      const validatedData = insertSessionSchema.parse(req.body);
      const session = await storage.createSession(validatedData);
      res.status(201).json(session);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error creating session:", error);
      res.status(500).json({ error: "Failed to create session" });
    }
  });

  // Update session
  app.patch("/api/sessions/:id", requireAuth, async (req, res) => {
    try {
      const updateSchema = insertSessionSchema.partial();
      const validatedData = updateSchema.parse(req.body);
      const session = await storage.updateSession(
        getParam(req.params.id),
        validatedData,
      );
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      res.json(session);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error updating session:", error);
      res.status(500).json({ error: "Failed to update session" });
    }
  });

  // Delete session
  app.delete("/api/sessions/:id", requireAuth, async (req, res) => {
    try {
      const deleted = await storage.deleteSession(getParam(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Session not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting session:", error);
      res.status(500).json({ error: "Failed to delete session" });
    }
  });

  // === Messages (Protected) ===

  // Get messages for a session
  app.get(
    "/api/sessions/:sessionId/messages",
    requireAuth,
    async (req, res) => {
      try {
        const messages = await storage.getMessages(
          getParam(req.params.sessionId),
        );
        res.json(messages);
      } catch (error) {
        console.error("Error fetching messages:", error);
        res.status(500).json({ error: "Failed to fetch messages" });
      }
    },
  );

  // Delete a single message
  app.delete("/api/messages/:id", requireAuth, async (req, res) => {
    try {
      const deleted = await storage.deleteMessage(getParam(req.params.id));
      if (!deleted) {
        return res.status(404).json({ error: "Message not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting message:", error);
      res.status(500).json({ error: "Failed to delete message" });
    }
  });

  // Delete all messages for a session (clear chat)
  app.delete(
    "/api/sessions/:sessionId/messages",
    requireAuth,
    async (req, res) => {
      try {
        await storage.deleteMessagesForSession(getParam(req.params.sessionId));
        res.status(204).send();
      } catch (error) {
        console.error("Error clearing messages:", error);
        res.status(500).json({ error: "Failed to clear messages" });
      }
    },
  );

  // Clear all data (complete reset - database + logs, keeps memory)
  app.delete("/api/clear-all", requireAuth, async (req, res) => {
    try {
      // Clear database (messages and sessions)
      await storage.clearAllData();

      // Clear logs, summaries, and archives (keeps MEMORY.md and MEMORY.json)
      const logResult = await memoryManager.clearAllLogs();

      log(
        `Cleared chat data: DB reset + ${logResult.logsDeleted} logs, ${logResult.summariesDeleted} summaries, ${logResult.archivesDeleted} archives (memory preserved)`,
      );

      res.json({
        success: true,
        ...logResult,
      });
    } catch (error) {
      console.error("Error clearing all data:", error);
      res.status(500).json({ error: "Failed to clear all data" });
    }
  });

  // Reset ALL memory (complete factory reset - includes memory files)
  app.delete("/api/reset-memory", requireAuth, async (req, res) => {
    try {
      // Clear database (messages and sessions)
      await storage.clearAllData();

      // Reset ALL memory including MEMORY.json, MEMORY.md, backups, logs
      const result = await memoryManager.resetAllMemory();

      log(
        `Complete memory reset: ${result.backupsDeleted} backups, ${result.logsDeleted} logs, ${result.summariesDeleted} summaries, ${result.archivesDeleted} archives deleted`,
      );

      res.json({
        success: true,
        ...result,
      });
    } catch (error) {
      console.error("Error resetting memory:", error);
      res.status(500).json({ error: "Failed to reset memory" });
    }
  });

  // === Chat (Protected) ===

  // Send a message and get AI response
  app.post("/api/chat", requireAuth, async (req, res) => {
    try {
      // Validate using insertMessageSchema extended for chat
      const chatSchema = insertMessageSchema.pick({
        sessionId: true,
        content: true,
      });

      const validatedData = chatSchema.parse(req.body);

      // Verify session exists
      const session = await storage.getSession(validatedData.sessionId);
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }

      // Get conversation history for context
      const allMessages = await storage.getMessages(validatedData.sessionId);
      const conversationHistory = allMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      // Load persistent memory context
      let memoryContext = "";
      try {
        memoryContext = await memoryManager.getMemoryContext();
        if (memoryContext) {
          log("Loaded memory context for chat");
        }
      } catch (err) {
        console.error("Failed to load memory context:", err);
      }

      // Save user message
      const userMessage = await storage.createMessage({
        sessionId: validatedData.sessionId,
        role: "user",
        content: validatedData.content,
      });

      // Get current times for context
      const now = new Date();
      const indianTime = now.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        weekday: "short",
        day: "numeric",
        month: "short",
      });
      const italianTime = now.toLocaleString("it-IT", {
        timeZone: "Europe/Rome",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        weekday: "short",
        day: "numeric",
        month: "short",
      });
      const timeContext = `[Current time - India: ${indianTime} | Italy: ${italianTime}]`;

      // Generate AI response with memory context
      const aiResponseText = await generateChatResponse(
        conversationHistory,
        `${timeContext}\n\n${validatedData.content}`,
        memoryContext,
      );

      // Save assistant message
      const assistantMessage = await storage.createMessage({
        sessionId: validatedData.sessionId,
        role: "assistant",
        content: aiResponseText,
      });

      // Save to daily log (async, don't block response)
      memoryManager
        .appendToDailyLog(validatedData.content, aiResponseText)
        .catch((err) => {
          console.error("Failed to append to daily log:", err);
        });

      // Real-time memory extraction (OpenClaw-style) - extract facts immediately
      (async () => {
        try {
          const existingMemory = await memoryManager.getLongTermMemory();
          const extracted = await extractRealTimeMemory(
            validatedData.content,
            existingMemory,
          );

          if (extracted.length > 0) {
            for (const item of extracted) {
              // Map category to our memory categories
              const categoryMap: Record<
                string,
                "identity" | "preference" | "fact" | "skill" | "project"
              > = {
                identity: "identity",
                preference: "preference",
                relationship: "fact",
                work: "project",
                other: "fact",
              };
              const category = categoryMap[item.category] || "fact";
              await memoryManager.addMemoryEntry(
                item.fact,
                category,
                "real-time-extraction",
              );
            }
            log(`Real-time memory: extracted ${extracted.length} fact(s)`);
          }
        } catch (err) {
          console.error("Real-time memory extraction failed:", err);
        }
      })();

      // === MEMORY OPERATIONS ===
      // Only handle "forget" commands instantly - extraction runs daily at 6 AM
      const shouldForget = detectForgetCommand(validatedData.content);

      if (shouldForget) {
        // Run forget operation in background (don't block response)
        (async () => {
          try {
            const existingMemory = await memoryManager.getLongTermMemory();
            const updatedMemory = await removeMemoryFact(
              validatedData.content,
              existingMemory,
            );
            if (updatedMemory !== existingMemory) {
              await memoryManager.updateMemory(updatedMemory);
              log("Memory updated: removed fact(s) as requested");
            }
          } catch (err) {
            console.error("Forget operation failed:", err);
          }
        })();
      }

      res.json({
        userMessage,
        assistantMessage,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error("Error in chat:", error);
      res.status(500).json({
        error: "Failed to process chat message",
        details: error instanceof Error ? error.message : String(error),
      });
    }
  });

  // === Memory Maintenance ===

  // Trigger log summarization/archiving manually
  app.post("/api/memory/maintenance", requireAuth, async (req, res) => {
    try {
      log("Running manual log maintenance...");
      const result = await memoryManager.runLogMaintenance();
      res.json({
        success: true,
        message: `Maintenance complete: ${result.summarized} logs summarized, ${result.archived} archived`,
        ...result,
      });
    } catch (error) {
      console.error("Error running maintenance:", error);
      res.status(500).json({ error: "Failed to run maintenance" });
    }
  });

  // Trigger daily memory extraction manually (for testing)
  app.post("/api/memory/extract", requireAuth, async (req, res) => {
    try {
      log("Running manual memory extraction...");
      const result = await memoryManager.runDailyMemoryExtraction();
      res.json({
        success: true,
        message:
          result.factsExtracted > 0
            ? `Extracted ${result.factsExtracted} facts from ${result.date}`
            : `No new facts found in ${result.date}'s conversations`,
        ...result,
      });
    } catch (error) {
      console.error("Error running extraction:", error);
      res.status(500).json({ error: "Failed to run extraction" });
    }
  });

  // === Memory Management ===
  // NOTE: More specific routes MUST come before general /api/memory routes

  // Search memory entries
  app.get("/api/memory/search", requireAuth, async (req, res) => {
    try {
      const { q, category } = req.query;
      const results = await memoryManager.searchMemory(
        q as string | undefined,
        category as any | undefined,
      );
      res.json({
        results,
        count: results.length,
      });
    } catch (error) {
      console.error("Error searching memory:", error);
      res.status(500).json({ error: "Failed to search memory" });
    }
  });

  // Get entries by category
  app.get("/api/memory/category/:category", requireAuth, async (req, res) => {
    try {
      const category = Array.isArray(req.params.category)
        ? req.params.category[0]
        : req.params.category;
      const validCategories = [
        "identity",
        "preference",
        "fact",
        "skill",
        "project",
      ];

      if (!validCategories.includes(category)) {
        return res.status(400).json({
          error: `Invalid category. Must be one of: ${validCategories.join(", ")}`,
        });
      }

      const entries = await memoryManager.getEntriesByCategory(category as any);
      res.json({ category, entries, count: entries.length });
    } catch (error) {
      console.error("Error fetching category:", error);
      res.status(500).json({ error: "Failed to fetch category" });
    }
  });

  // Get optimized memory context
  app.get("/api/memory/context", requireAuth, async (req, res) => {
    try {
      const { maxLength = 8000 } = req.query;
      const context = await memoryManager.getOptimizedMemoryContext(
        parseInt(maxLength as string, 10),
      );
      res.json({ context });
    } catch (error) {
      console.error("Error getting memory context:", error);
      res.status(500).json({ error: "Failed to get memory context" });
    }
  });

  // Add memory entry
  app.post("/api/memory/add", requireAuth, async (req, res) => {
    try {
      const { content, category = "fact" } = req.body;

      if (
        !content ||
        typeof content !== "string" ||
        content.trim().length === 0
      ) {
        return res.status(400).json({ error: "Content is required" });
      }

      const entry = await memoryManager.addMemoryEntry(content, category);
      res.json({ success: true, entry });
    } catch (error) {
      console.error("Error adding memory entry:", error);
      res.status(500).json({ error: "Failed to add entry" });
    }
  });

  // Deduplicate memory
  app.post("/api/memory/deduplicate", requireAuth, async (req, res) => {
    try {
      const result = await memoryManager.deduplicateMemory();
      log(
        `Deduplicated memory: ${result.duplicatesRemoved} removed, ${result.entriesKept} kept`,
      );
      res.json({
        success: true,
        ...result,
      });
    } catch (error) {
      console.error("Error deduplicating memory:", error);
      res.status(500).json({ error: "Failed to deduplicate memory" });
    }
  });

  // Get memory content (MUST be after specific routes)
  app.get("/api/memory", requireAuth, async (req, res) => {
    try {
      const content = await memoryManager.getLongTermMemory();
      res.json({ content });
    } catch (error) {
      console.error("Error reading memory:", error);
      res.status(500).json({ error: "Failed to read memory" });
    }
  });

  // Update memory content
  app.put("/api/memory", requireAuth, async (req, res) => {
    try {
      const { content } = req.body;
      if (typeof content !== "string") {
        return res.status(400).json({ error: "Content must be a string" });
      }
      await memoryManager.updateMemory(content);
      log("Memory updated");
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating memory:", error);
      res.status(500).json({ error: "Failed to update memory" });
    }
  });

  return httpServer;
}

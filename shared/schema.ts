import { z } from "zod";

/**
 * Echo Schema Definitions
 *
 * These schemas define types for validation and type safety.
 * We use sql.js for SQLite storage (see server/sqlite-storage.ts)
 */

// ==========================================
// SESSIONS
// ==========================================

export const insertSessionSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  description: z.string().nullable().optional(),
});

export type InsertSession = z.infer<typeof insertSessionSchema>;

export interface Session {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// ==========================================
// ATTACHMENTS
// ==========================================

export const attachmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  size: z.number(),
  url: z.string().optional(),
  base64: z.string().optional(),
});

export type Attachment = z.infer<typeof attachmentSchema>;

// ==========================================
// MESSAGES
// ==========================================

export const insertMessageSchema = z.object({
  sessionId: z.string(),
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  attachments: z.array(attachmentSchema).optional(),
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;

export interface Message {
  id: string;
  sessionId: string;
  role: "user" | "assistant";
  content: string;
  attachments: Attachment[] | null;
  createdAt: Date;
}

// ==========================================
// EMAIL GENERATION
// ==========================================

export const emailRequestSchema = z.object({
  context: z.string().min(1, "Work context is required"),
  type: z.enum(["daily_report", "reply", "followup", "custom"]),
});

export type EmailRequest = z.infer<typeof emailRequestSchema>;

export const emailResponseSchema = z.object({
  subject: z.string(),
  body: z.string(),
});

export type EmailResponse = z.infer<typeof emailResponseSchema>;

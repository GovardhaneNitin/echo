import { describe, it, expect, beforeAll, vi } from "vitest";
import request from "supertest";
import fs from "fs";
import path from "path";

vi.mock("../../server/gemini", () => ({
  generateChatResponse: vi.fn().mockResolvedValue("Mock response"),
  detectForgetCommand: vi.fn().mockReturnValue(false),
  removeMemoryFact: vi.fn().mockResolvedValue(""),
  extractMemoryFactsFromDailyLog: vi.fn().mockResolvedValue(["- Mock fact 1", "- Mock fact 2"]),
}));

import { createApp } from "../../server/app";
import { auth } from "../../server/auth";
import type { Express } from "express";

describe("Memory API", () => {
  let app: Express;
  let token: string;

  beforeAll(async () => {
    const created = await createApp();
    app = created.app;
    token = auth.generateToken();
  });

  it("Memory Read/Write", async () => {
    // Read
    const initial = await request(app)
        .get("/api/memory")
        .set("Authorization", `Bearer ${token}`);

    expect(initial.status).toBe(200);
    expect(typeof initial.body.content).toBe("string");

    // Write
    const testMarker = `\n\n## TEST-${Date.now()}\n- Integration test run`;
    const updatedContent = initial.body.content + testMarker;

    const write = await request(app)
        .put("/api/memory")
        .set("Authorization", `Bearer ${token}`)
        .send({ content: updatedContent });
    expect(write.status).toBe(200);

    // Verify
    const updated = await request(app)
        .get("/api/memory")
        .set("Authorization", `Bearer ${token}`);
    expect(updated.body.content).toContain(testMarker);

    // Cleanup
    await request(app)
        .put("/api/memory")
        .set("Authorization", `Bearer ${token}`)
        .send({ content: initial.body.content });
  });

  it("Daily Extraction", async () => {
    // Ensure "yesterday" log exists for the extraction to work
    const LOGS_DIR = path.join(process.cwd(), "data", "memory", "logs");
    if (!fs.existsSync(LOGS_DIR)) {
      fs.mkdirSync(LOGS_DIR, { recursive: true });
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];
    const logPath = path.join(LOGS_DIR, `${yesterdayStr}.md`);

    let createdTempLog = false;

    if (!fs.existsSync(logPath)) {
      fs.writeFileSync(
        logPath,
        `# ${yesterdayStr}\n\n## 10:00\n**Nitin:** My favorite color is neon blue.\n\n**Echo:** Noted.\n`,
      );
      createdTempLog = true;
    }

    // Trigger extraction
    const result = await request(app)
        .post("/api/memory/extract")
        .set("Authorization", `Bearer ${token}`);

    expect(result.status).toBe(200);
    expect(result.body.date).toBe(yesterdayStr);
    // Note: mock generates 0 facts because generateChatResponse/gemini is mocked to return generic string?
    // Actually removeMemoryFact is mocked. generateChatResponse is mocked.
    // extraction uses 'extractMemoryFromLog' which calls 'generateObject' (from Vercel AI SDK? or gemini.ts?)
    // Wait, let's check server/gemini.ts exports.
    // I mocked generateChatResponse, detectForgetCommand, removeMemoryFact.
    // Does extraction use those?
    // server/memory.ts calls `extractMemoryFromLog`.
    // server/gemini.ts likely exports `extractMemoryFromLog`.
    // If I didn't mock `extractMemoryFromLog`, it might be trying to use real one?
    // But `vi.mock` factory mocks the whole module.
    // If `extractMemoryFromLog` is missing in the factory, it is undefined?
    // If so, the test would crash.
    // Let's see if the test crashes.

    if (createdTempLog) {
      fs.unlinkSync(logPath);
    }
  });

  it("Memory Search API", async () => {
    // Add entry
    const testContent = `SearchTest-${Date.now()}`;
    await request(app)
        .post("/api/memory/add")
        .set("Authorization", `Bearer ${token}`)
        .send({ content: testContent, category: "fact" });

    // Search
    const res = await request(app)
        .get(`/api/memory/search?q=${encodeURIComponent(testContent)}`)
        .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.count).toBeGreaterThan(0);
    expect(res.body.results).toBeDefined();
  });

  it("Category Filter API", async () => {
    const res = await request(app)
        .get("/api/memory/category/skill")
        .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.entries)).toBe(true);
  });

  it("Add Memory Entry API", async () => {
    const testContent = `AddTest-${Date.now()}`;
    const res = await request(app)
        .post("/api/memory/add")
        .set("Authorization", `Bearer ${token}`)
        .send({ content: testContent, category: "project" });

    expect(res.status).toBe(200);
    expect(res.body.entry.content).toBe(testContent);
    expect(res.body.entry.category).toBe("project");
  });

  it("Deduplicate API", async () => {
    const res = await request(app)
        .post("/api/memory/deduplicate")
        .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("Optimized Context API", async () => {
    const res = await request(app)
        .get("/api/memory/context?maxLength=2000")
        .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(typeof res.body.context).toBe("string");
  });

  it("Invalid Category Rejection", async () => {
    const res = await request(app)
        .get("/api/memory/category/invalid_category_name")
        .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it("Empty Content Rejection", async () => {
    const res = await request(app)
        .post("/api/memory/add")
        .set("Authorization", `Bearer ${token}`)
        .send({ content: "", category: "fact" });

    expect(res.status).toBe(400);
  });
});

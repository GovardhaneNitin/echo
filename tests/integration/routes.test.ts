import { describe, it, expect, beforeAll, vi } from "vitest";
import request from "supertest";

vi.mock("../../server/gemini", () => ({
  generateChatResponse: vi.fn().mockResolvedValue("Mock response"),
  detectForgetCommand: vi.fn().mockReturnValue(false),
  removeMemoryFact: vi.fn().mockResolvedValue(""),
}));

import { createApp } from "../../server/app";
import { auth } from "../../server/auth";
import type { Express } from "express";

describe("API Routes", () => {
  let app: Express;
  let token: string;

  beforeAll(async () => {
    const created = await createApp();
    app = created.app;
    token = auth.generateToken();
  });

  describe("Auth Routes", () => {
    it("should reject access without token", async () => {
      const res = await request(app).get("/api/sessions");
      expect(res.status).toBe(401);
    });

    it("should accept valid token", async () => {
      const res = await request(app)
        .get("/api/sessions")
        .set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(200);
    });

    it("should login with correct password", async () => {
        // We need to set ECHO_PASSWORD env var or ensure it is set
        process.env.ECHO_PASSWORD = "test-password";
        const res = await request(app)
            .post("/api/auth/login")
            .send({ password: "test-password" });

        expect(res.status).toBe(200);
        expect(res.body.token).toBeDefined();
    });
  });

  describe("Sessions API", () => {
    let sessionId: string;

    it("should create a session", async () => {
      const res = await request(app)
        .post("/api/sessions")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "Integration Test Session" });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe("Integration Test Session");
      expect(res.body.id).toBeDefined();
      sessionId = res.body.id;
    });

    it("should get session list", async () => {
      const res = await request(app)
        .get("/api/sessions")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      const found = res.body.find((s: any) => s.id === sessionId);
      expect(found).toBeDefined();
    });

    it("should get single session", async () => {
      const res = await request(app)
        .get(`/api/sessions/${sessionId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(sessionId);
    });

    it("should update session", async () => {
        const res = await request(app)
          .patch(`/api/sessions/${sessionId}`)
          .set("Authorization", `Bearer ${token}`)
          .send({ name: "Updated Session" });

        expect(res.status).toBe(200);
        expect(res.body.name).toBe("Updated Session");
    });

    it("should delete session", async () => {
        const res = await request(app)
          .delete(`/api/sessions/${sessionId}`)
          .set("Authorization", `Bearer ${token}`);

        expect(res.status).toBe(204);

        const check = await request(app)
            .get(`/api/sessions/${sessionId}`)
            .set("Authorization", `Bearer ${token}`);
        expect(check.status).toBe(404);
    });
  });
});

import { describe, it, expect } from "vitest";
import { auth } from "../../server/auth";

describe("Authentication", () => {
  it("should generate a token", () => {
    const token = auth.generateToken();
    expect(token).toBeDefined();
    expect(typeof token).toBe("string");
    expect(token.split(".").length).toBe(3); // JWT format
  });

  it("should verify a valid token", () => {
    const token = auth.generateToken();
    const result = auth.verifyToken(token);
    expect(result.valid).toBe(true);
    expect(result.expired).toBe(false);
  });

  it("should fail an invalid token", () => {
    const result = auth.verifyToken("invalid.token.here");
    expect(result.valid).toBe(false);
  });

  it("should hash password", async () => {
    const hash = await auth.hashPassword("test");
    expect(hash).toBeDefined();
    expect(hash).not.toBe("test");
  });
});

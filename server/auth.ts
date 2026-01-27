import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import type { Request, Response, NextFunction } from "express";

/**
 * Authentication service using JWT tokens and bcrypt password hashing
 */

// JWT secret - use environment variable in production
const JWT_SECRET =
  process.env.JWT_SECRET || "echo-secret-key-change-in-production";
const JWT_EXPIRES_IN = "7d"; // Token expires in 7 days

// Password hash - stored in environment variable
// Default hash is for password "2082" (for backwards compatibility)
// Generate new hash with: await bcrypt.hash("your-password", 10)
const PASSWORD_HASH =
  process.env.PASSWORD_HASH ||
  "$2a$10$rKzxC3Xj8.xJZqF0WJqHxOZJqx8x8x8x8x8x8x8x8x8x8x8x8x8x";

// Fallback to plain password check if no hash set (backwards compat)
const FALLBACK_PASSWORD = process.env.ECHO_PASSWORD || "2082";

/**
 * Verify password against stored hash
 */
export async function verifyPassword(password: string): Promise<boolean> {
  // If custom hash is set, use bcrypt comparison
  if (process.env.PASSWORD_HASH) {
    return await bcrypt.compare(password, process.env.PASSWORD_HASH);
  }

  // Fallback: direct comparison for backwards compatibility
  return password === FALLBACK_PASSWORD;
}

/**
 * Generate JWT token for authenticated user
 */
export function generateToken(): string {
  const payload = {
    user: "nitin",
    iat: Math.floor(Date.now() / 1000),
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify JWT token
 */
export function verifyToken(token: string): {
  valid: boolean;
  expired: boolean;
} {
  try {
    jwt.verify(token, JWT_SECRET);
    return { valid: true, expired: false };
  } catch (error: any) {
    if (error.name === "TokenExpiredError") {
      return { valid: false, expired: true };
    }
    return { valid: false, expired: false };
  }
}

/**
 * Express middleware to protect routes
 */
export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No token provided" });
  }

  const token = authHeader.split(" ")[1];
  const result = verifyToken(token);

  if (!result.valid) {
    if (result.expired) {
      return res.status(401).json({ error: "Token expired", expired: true });
    }
    return res.status(401).json({ error: "Invalid token" });
  }

  next();
}

/**
 * Hash a password (utility for generating new password hashes)
 */
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

export const auth = {
  verifyPassword,
  generateToken,
  verifyToken,
  authMiddleware,
  hashPassword,
};

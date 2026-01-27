import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import type { Request, Response, NextFunction } from "express";

/**
 * Authentication service using JWT tokens and bcrypt password hashing
 *
 * Required environment variables:
 * - ECHO_PASSWORD: The password for authentication (required!)
 * - JWT_SECRET: Secret for signing tokens (optional, auto-generated if not set)
 */

// JWT secret - auto-generated if not provided
const JWT_SECRET = process.env.JWT_SECRET || generateRandomSecret();
const JWT_EXPIRES_IN = "7d"; // Token expires in 7 days

// Generate a random secret if not provided (not ideal for production)
function generateRandomSecret(): string {
  return require("crypto").randomBytes(32).toString("hex");
}

// Get password from environment (required!)
function getPassword(): string {
  const password = process.env.ECHO_PASSWORD;
  if (!password) {
    console.error("⚠️  ECHO_PASSWORD not set in environment!");
    console.error("   Add ECHO_PASSWORD=your-password to your .env file");
    // Return empty string to prevent crashes, but auth will fail
    return "";
  }
  return password;
}

/**
 * Verify password against environment variable
 */
export async function verifyPassword(password: string): Promise<boolean> {
  const correctPassword = getPassword();
  if (!correctPassword) return false;
  return password === correctPassword;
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

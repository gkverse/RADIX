import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { db } from "../db/index";
import { users } from "../db/schema";
import { eq } from "drizzle-orm";

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not configured");
  }
  return secret;
}

// Middleware to verify JWT
export function verifyJWT(req: Request, res: Response, next: any) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "No token provided" });

  try {
    const payload = jwt.verify(token, getJwtSecret()) as { userId: string };
    req.userId = payload.userId;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

// POST /api/auth/register
router.post("/register", async (req: Request, res: Response) => {
  try {
    const { name, email, password } = registerSchema.parse(req.body);
    const normalizedEmail = email.trim().toLowerCase();
    console.log(`[auth] POST /register - ${normalizedEmail}`);

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existing.length > 0) {
      console.warn(`[auth] User already exists: ${normalizedEmail}`);
      return res.status(409).json({ error: "Email already registered" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [newUser] = await db
      .insert(users)
      .values({
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
      });

    const token = jwt.sign({ userId: newUser.id }, getJwtSecret(), {
      expiresIn: "7d",
    });

    console.log(`[auth] User registered: ${normalizedEmail} (${newUser.id})`);

    return res.status(201).json({
      token,
      user: newUser,
    });
  } catch (err: any) {
    const causeMsg = err?.cause?.message || err.message;
    console.error("[auth] Register error:", causeMsg);
    res.status(400).json({ error: causeMsg || "Registration failed" });
  }
});

// POST /api/auth/login
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const normalizedEmail = email.trim().toLowerCase();
    console.log(`[auth] POST /login - ${normalizedEmail}`);

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      console.warn(`[auth] Login failed: ${normalizedEmail} - invalid credentials`);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign({ userId: user.id }, getJwtSecret(), {
      expiresIn: "7d",
    });

    console.log(`[auth] User logged in: ${normalizedEmail}`);

    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err: any) {
    const causeMsg = err?.cause?.message || err.message;
    console.error("[auth] Login error:", causeMsg);
    res.status(400).json({ error: causeMsg || "Login failed" });
  }
});

// GET /api/auth/me
router.get("/me", verifyJWT, async (req: Request, res: Response) => {
  try {
    const rows = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(eq(users.id, req.userId!))
      .limit(1);

    if (rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.json(rows[0]);
  } catch (err: any) {
    console.error("[auth] Me error:", err.message);
    res.status(400).json({ error: "Failed to get user" });
  }
});

export default router;

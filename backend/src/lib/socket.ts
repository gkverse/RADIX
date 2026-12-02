import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { and, eq } from "drizzle-orm";
import { db } from "../db/index";
import { projectMembers } from "../db/schema";

let io: Server;

/**
 * Initialize Socket.io server.
 * Authenticates users via JWT and verifies project membership before joining rooms.
 */
export function initSocketServer(httpServer: any) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL
        ? process.env.FRONTEND_URL.split(",").map((s) => s.trim())
        : "http://localhost:5173",
      credentials: true,
    },
  });

  // Auth middleware — validate JWT on connection
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error("Missing auth token"));

      const secret = process.env.JWT_SECRET;
      if (!secret) return next(new Error("Server auth is not configured"));

      const payload = jwt.verify(token, secret) as { userId: string };
      socket.data.userId = payload.userId;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  // Connection events
  io.on("connection", (socket) => {
    console.log(`[socket] User ${socket.data.userId} connected`);

    // Join project room only if the user is a member of that project
    socket.on("join:project", async (projectId: string) => {
      if (typeof projectId !== "string" || !projectId.trim()) {
        socket.emit("error", { message: "Invalid projectId" });
        return;
      }

      try {
        const membership = await db
          .select({ id: projectMembers.id })
          .from(projectMembers)
          .where(
            and(
              eq(projectMembers.userId, socket.data.userId),
              eq(projectMembers.projectId, projectId),
            ),
          )
          .limit(1);

        if (membership.length === 0) {
          console.warn(
            `[socket] Forbidden join:project by ${socket.data.userId} for ${projectId}`,
          );
          socket.emit("error", {
            message: "Forbidden: not a member of this project",
          });
          return;
        }

        socket.join(`project:${projectId}`);
        console.log(
          `[socket] User ${socket.data.userId} joined project:${projectId}`,
        );
      } catch (err: any) {
        console.error("[socket] Membership check failed:", err.message);
        socket.emit("error", { message: "Failed to join project room" });
      }
    });

    // Leave project room
    socket.on("leave:project", (projectId: string) => {
      if (typeof projectId !== "string" || !projectId.trim()) return;
      socket.leave(`project:${projectId}`);
      console.log(
        `[socket] User ${socket.data.userId} left project:${projectId}`,
      );
    });

    // Disconnect
    socket.on("disconnect", () => {
      console.log(`[socket] User ${socket.data.userId} disconnected`);
    });
  });

  return io;
}

/**
 * Get Socket.io instance
 */
export function getSocketServer(): Server {
  if (!io) {
    throw new Error("Socket.io not initialized — call initSocketServer() first");
  }
  return io;
}

/**
 * Emit event to a specific project room
 */
export function emitToProject(projectId: string, eventName: string, data: any) {
  io?.to(`project:${projectId}`).emit(eventName, data);
}

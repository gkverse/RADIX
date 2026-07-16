import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'

let io: Server

/**
 * Initialize Socket.io server
 * Called from index.ts after HTTP server is created
 *
 * Authenticates users via JWT before allowing connections
 * Users join project-specific rooms to receive real-time updates
 */
export function initSocketServer(httpServer: any) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
    },
  })

  // Auth middleware — validate JWT on connection
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token
      if (!token) return next(new Error('Missing auth token'))

      const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string }
      socket.data.userId = payload.userId
      next()
    } catch (err) {
      next(new Error('Unauthorized'))
    }
  })

  // Connection events
  io.on('connection', (socket) => {
    console.log(`[socket] User ${socket.data.userId} connected`)

    // Join project room
    socket.on('join:project', (projectId: string) => {
      socket.join(`project:${projectId}`)
      console.log(`[socket] User ${socket.data.userId} joined project:${projectId}`)
    })

    // Leave project room
    socket.on('leave:project', (projectId: string) => {
      socket.leave(`project:${projectId}`)
      console.log(`[socket] User ${socket.data.userId} left project:${projectId}`)
    })

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`[socket] User ${socket.data.userId} disconnected`)
    })
  })

  return io
}

/**
 * Get Socket.io instance
 * Used by workers to emit events to clients
 */
export function getSocketServer(): Server {
  if (!io) {
    throw new Error('Socket.io not initialized — call initSocketServer() first')
  }
  return io
}

/**
 * Emit event to a project room
 * CRITICAL: Always emit to specific project room, never broadcast globally
 * This prevents users from seeing other projects' data
 */
export function emitToProject(projectId: string, eventName: string, data: any) {
  io?.to(`project:${projectId}`).emit(eventName, data)
}
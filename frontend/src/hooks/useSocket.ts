import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001'

let globalSocket: Socket | null = null

export function useSocket(projectId?: string) {
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    if (!globalSocket) {
      const token = localStorage.getItem('authToken')
      globalSocket = io(SOCKET_URL, {
        auth: { token },
        reconnection: true,
      })
    }

    socketRef.current = globalSocket

    if (projectId) {
      globalSocket.emit('join:project', projectId)
    }

    return () => {
      if (projectId) {
        globalSocket?.emit('leave:project', projectId)
      }
    }
  }, [projectId])

  return socketRef.current
}
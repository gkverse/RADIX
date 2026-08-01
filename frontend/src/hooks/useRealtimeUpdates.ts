import { useEffect } from 'react'
import { useSocket } from './useSocket'

interface RealtimeCallbacks {
  onIncidentNew?: (incident: any) => void
  onMetricsUpdate?: (metrics: any) => void
  onCommentNew?: (comment: any) => void
}

export function useRealtimeUpdates(projectId: string | undefined, callbacks: RealtimeCallbacks) {
  const socket = useSocket(projectId)

  useEffect(() => {
    if (!socket) return

    // Listen for new incidents
    if (callbacks.onIncidentNew) {
      socket.on('incident:new', (data) => {
        // Smooth animation: slide in from top
        callbacks.onIncidentNew?.(data)
      })
    }

    // Listen for metrics updates
    if (callbacks.onMetricsUpdate) {
      socket.on('metrics:update', (data) => {
        callbacks.onMetricsUpdate?.(data)
      })
    }

    // Listen for new comments
    if (callbacks.onCommentNew) {
      socket.on('comment:new', (data) => {
        callbacks.onCommentNew?.(data)
      })
    }

    return () => {
      socket.off('incident:new')
      socket.off('metrics:update')
      socket.off('comment:new')
    }
  }, [socket, callbacks])
}
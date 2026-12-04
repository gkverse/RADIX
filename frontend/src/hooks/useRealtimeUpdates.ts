import { useEffect, useRef } from 'react'
import { useSocket } from './useSocket'

interface RealtimeCallbacks {
  onIncidentNew?: (incident: any) => void
  onMetricsUpdate?: (metrics: any) => void
  onCommentNew?: (comment: any) => void
}

export function useRealtimeUpdates(projectId: string | undefined, callbacks: RealtimeCallbacks) {
  const socket = useSocket(projectId)
  const callbacksRef = useRef(callbacks)
  callbacksRef.current = callbacks

  useEffect(() => {
    if (!socket) return

    const handleIncidentNew = (data: any) => {
      callbacksRef.current.onIncidentNew?.(data)
    }
    const handleMetricsUpdate = (data: any) => {
      callbacksRef.current.onMetricsUpdate?.(data)
    }
    const handleCommentNew = (data: any) => {
      callbacksRef.current.onCommentNew?.(data)
    }

    socket.on('incident:new', handleIncidentNew)
    socket.on('metrics:update', handleMetricsUpdate)
    socket.on('comment:new', handleCommentNew)

    return () => {
      socket.off('incident:new', handleIncidentNew)
      socket.off('metrics:update', handleMetricsUpdate)
      socket.off('comment:new', handleCommentNew)
    }
  }, [socket])
}
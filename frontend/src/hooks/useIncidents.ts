import { useState, useEffect, useCallback } from 'react'
import { incidentsAPI } from '../lib/api'

export interface Incident {
  id: string
  projectId?: string
  serviceName: string
  title: string
  status: 'open' | 'investigating' | 'resolved'
  confidence: 'high' | 'medium' | 'low' | 'none'
  aiSummary?: string
  matchedRule?: string
  evidence?: any
  postmortem?: string
  postmortemGeneratedAt?: string
  summaryAccurate?: string | null
  createdAt: string
  resolvedAt?: string | null
  isPreview?: boolean
}

export function useIncidents(projectId?: string) {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refetch = useCallback(async () => {
    if (!projectId) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const res = await incidentsAPI.listByProject(projectId)
      const list = Array.isArray(res.data) ? res.data : res.data?.incidents || []
      setIncidents(list)
      setError('')
    } catch (err: any) {
      setError(err.message || 'Failed to load incidents')
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    refetch()
  }, [refetch])

  return { incidents, loading, error, setIncidents, refetch }
}

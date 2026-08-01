import { useState, useEffect } from 'react'
import { incidentsAPI } from '../lib/api'

interface Incident {
  id: string
  serviceName: string
  title: string
  status: 'open' | 'investigating' | 'resolved'
  confidence: 'high' | 'medium' | 'low' | 'none'
  aiSummary?: string
  evidence?: any
  createdAt: string
}

export function useIncidents() {
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        const res = await incidentsAPI.list()
        setIncidents(res.data)
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchIncidents()
  }, [])

  return { incidents, loading, error, setIncidents }
}

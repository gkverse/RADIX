import { useState, useEffect, useCallback } from 'react'
import { projectsAPI } from '../lib/api'

export interface Project {
  id: string
  name: string
  repoName?: string
  createdAt: string
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refetch = useCallback(async () => {
    setLoading(true)
    try {
      const res = await projectsAPI.list()
      const list = Array.isArray(res.data) ? res.data : res.data?.projects || []
      setProjects(list)
      setError('')
    } catch (err: any) {
      setError(err.message || 'Failed to fetch projects')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refetch()
  }, [refetch])

  // Retry periodically if backend was unreachable on initial load
  useEffect(() => {
    if (!error) return
    const timer = setInterval(() => {
      refetch()
    }, 5000)
    return () => clearInterval(timer)
  }, [error, refetch])

  return { projects, loading, error, refetch }
}

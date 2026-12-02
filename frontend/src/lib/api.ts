import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken')
      localStorage.removeItem('authUser')
      const publicPaths = ['/', '/login', '/register', '/status']
      const isPublic = publicPaths.some((p) =>
        p === '/' ? window.location.pathname === '/' : window.location.pathname.startsWith(p)
      )
      if (!isPublic) {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export const authAPI = {
  register: (name: string, email: string, password: string) =>
    api.post('/api/auth/register', { name, email, password }),
  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),
  me: () => api.get('/api/auth/me'),
}

export const projectsAPI = {
  create: (name: string, repoName?: string) =>
    api.post('/api/projects', { name, repoName }),
  list: () => api.get('/api/projects'),
  get: (id: string) => api.get(`/api/projects/${id}`),
  update: (id: string, data: { name?: string; repoName?: string }) =>
    api.patch(`/api/projects/${id}`, data),
  regenerateKey: (id: string) =>
    api.post(`/api/projects/${id}/regenerate-key`),
  saveSlackConfig: (projectId: string, payload: { webhookUrl: string; workspaceId?: string; channelId?: string }) =>
    api.post('/api/slack/config', {
      projectId,
      workspaceId: payload.workspaceId || 'default-workspace',
      channelId: payload.channelId || 'incidents',
      webhookUrl: payload.webhookUrl,
    }),
  getSlackConfig: (projectId: string) =>
    api.get(`/api/slack/config?projectId=${encodeURIComponent(projectId)}`),
  members: (projectId: string) =>
    api.get(`/api/projects/${projectId}/members`),
  invite: (projectId: string, email: string) =>
    api.post(`/api/projects/${projectId}/invite`, { email }),
  removeMember: (projectId: string, memberUserId: string) =>
    api.delete(`/api/projects/${projectId}/members/${memberUserId}`),
}

export const incidentsAPI = {
  listByProject: (projectId: string) =>
    api.get(`/api/projects/${projectId}/incidents`),
  get: (id: string) => api.get(`/api/incidents/${id}`),
  getSimilar: (id: string) => api.get(`/api/incidents/${id}/similar`),
  getComments: (id: string) => api.get(`/api/incidents/${id}/comments`),
  updateStatus: (id: string, status: 'open' | 'investigating' | 'resolved') =>
    api.patch(`/api/incidents/${id}/status`, { status }),
  addComment: (id: string, message: string) =>
    api.post(`/api/incidents/${id}/comments`, { message }),
  submitFeedback: (id: string, accurate: boolean) =>
    api.post(`/api/incidents/${id}/feedback`, { accurate }),
}

export const metricsAPI = {
  latest: (projectId: string) =>
    api.get('/api/events/metrics', { params: { projectId } }),
  logs: (projectId: string) =>
    api.get('/api/events/logs', { params: { projectId } }),
  simulateDeploy: (projectId: string, deployedBy?: string) =>
    api.post('/api/webhooks/simulate-deploy', { projectId, deployedBy }),
}

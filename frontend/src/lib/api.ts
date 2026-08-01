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
      window.location.href = '/login'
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
}

export const incidentsAPI = {
  list: () => api.get('/api/incidents'),
  get: (id: string) => api.get(`/api/incidents/${id}`),
  updateStatus: (id: string, status: 'open' | 'investigating' | 'resolved') =>
    api.patch(`/api/incidents/${id}`, { status }),
  addComment: (id: string, message: string) =>
    api.post(`/api/incidents/${id}/comments`, { message }),
}

export const metricsAPI = {
  latest: () => api.get('/api/events/metrics'),
}
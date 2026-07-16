export interface User {
  id: string
  email: string
  name: string
  passwordHash: string
  createdAt: Date
}
export interface Project {
  id: string
  name: string
  apiKeyHash: string
  repoName: string | null
  ownerId: string
  createdAt: Date
}
export interface ApiKeyAudit {
  id: string
  projectId: string
  action: 'generated' | 'regenerated' | 'revoked'
  regeneratedBy: string
  createdAt: Date
}

export interface ProjectMember {
  id: string
  projectId: string
  userId: string
  role: 'owner' | 'member'
  invitedAt: Date
}
export interface Metric {
  id: string
  projectId: string
  serviceName: string
  cpu: number
  errorRate: number
  responseTime: number
  dbLatency: number
  recordedAt: Date
}
export interface LogEntry {
  id: string
  projectId: string
  message: string
  level: 'info' | 'warn' | 'error'
  createdAt: Date
}
export interface Deployment {
  id: string
  projectId: string
  commitId: string
  commitSha: string
  deployedBy: string
  filesChanged: string[]
  timestamp: Date
}
export interface Incident {
  id: string
  projectId: string
  serviceName: string
  title: string
  status: 'open' | 'investigating' | 'resolved'
  aiSummary: string | null
  confidence: 'high' | 'medium' | 'low' | 'none'
  evidence: Record<string, unknown> | null
  postmortem: string | null
  postmortemGeneratedAt: Date | null
  summaryAccurate: string | null
  createdAt: Date
  resolvedAt: Date | null
}
export interface IncidentComment {
  id: string
  incidentId: string
  userId: string
  message: string
  createdAt: Date
}
declare global {
  namespace Express {
    interface Request {
      userId?: string
      projectId?: string
    }
  }
}
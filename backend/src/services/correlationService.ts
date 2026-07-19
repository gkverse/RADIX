import { db } from '../db'
import { metrics, logs, deployments, incidents } from '../db/schema'
import { desc, and, gte, eq } from 'drizzle-orm'
import { generateIncidentSummary } from './aiService'

export async function detectIncidents() {
  try {
    console.log('[correlation] Starting incident detection...')

    // Get metrics from last 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000)
    
    const recentMetrics = await db.query.metrics.findMany({
      where: (metrics, { gte }) => gte(metrics.recordedAt, fiveMinutesAgo),
      orderBy: (metrics) => [desc(metrics.recordedAt)],
      limit: 100,
    })

    const recentLogs = await db.query.logs.findMany({
      where: (logs, { gte }) => gte(logs.createdAt, fiveMinutesAgo),
      orderBy: (logs) => [desc(logs.createdAt)],
      limit: 100,
    })

    console.log(`[correlation] Found ${recentMetrics.length} metrics, ${recentLogs.length} logs`)

    // Analyze each project
    const projectIds = new Set([
      ...recentMetrics.map(m => m.projectId),
      ...recentLogs.map(l => l.projectId),
    ])

    for (const projectId of projectIds) {
      await analyzeProject(projectId, recentMetrics, recentLogs)
    }

  } catch (err: any) {
    console.error('[correlation] Detection failed:', err.message)
  }
}

async function analyzeProject(
  projectId: string,
  metrics: any[],
  logs: any[]
) {
  try {
    // Filter by project
    const projectMetrics = metrics.filter(m => m.projectId === projectId)
    const projectLogs = logs.filter(l => l.projectId === projectId)

    if (projectMetrics.length === 0 && projectLogs.length === 0) {
      return
    }

    // Detect anomalies
    const anomalies = detectAnomalies(projectMetrics, projectLogs)

    if (anomalies.length === 0) {
      console.log(`[correlation] No anomalies detected for project ${projectId}`)
      return
    }

    console.log(`[correlation] Found ${anomalies.length} anomalies for project ${projectId}`)

    // For each anomaly, create incident
    for (const anomaly of anomalies) {
      await createIncident(projectId, anomaly, projectMetrics, projectLogs)
    }
  } catch (err: any) {
    console.error(`[correlation] Analysis failed for project ${projectId}:`, err.message)
  }
}

function detectAnomalies(metrics: any[], logs: any[]) {
  const anomalies = []

  // Check for CPU spike (>80%)
  const highCpuMetrics = metrics.filter(m => m.cpu > 80)
  if (highCpuMetrics.length > 0) {
    anomalies.push({
      type: 'cpu_spike',
      severity: 'high',
      metric: highCpuMetrics[0],
      description: `CPU spike detected: ${highCpuMetrics[0].cpu}%`,
    })
  }

  // Check for error rate spike (>5%)
  const highErrorMetrics = metrics.filter(m => m.errorRate > 5)
  if (highErrorMetrics.length > 0) {
    anomalies.push({
      type: 'error_spike',
      severity: 'high',
      metric: highErrorMetrics[0],
      description: `Error rate spike detected: ${highErrorMetrics[0].errorRate}%`,
    })
  }

  // Check for slow response time (>500ms)
  const slowMetrics = metrics.filter(m => m.responseTime > 500)
  if (slowMetrics.length > 0) {
    anomalies.push({
      type: 'slow_response',
      severity: 'medium',
      metric: slowMetrics[0],
      description: `Response time spike detected: ${slowMetrics[0].responseTime}ms`,
    })
  }

  // Check for error logs
  const errorLogs = logs.filter(l => l.level === 'error')
  if (errorLogs.length >= 3) {
    anomalies.push({
      type: 'error_logs',
      severity: 'high',
      logs: errorLogs,
      description: `${errorLogs.length} error logs detected`,
    })
  }

  return anomalies
}

async function createIncident(
  projectId: string,
  anomaly: any,
  metrics: any[],
  logs: any[]
) {
  try {
    // Check if incident already exists
    const existing = await db.query.incidents.findFirst({
      where: (incidents, { eq, and }) =>
        and(
          eq(incidents.projectId, projectId),
          eq(incidents.title, anomaly.description)
        ),
    })

    if (existing) {
      console.log(`[correlation] Incident already exists: ${existing.id}`)
      return
    }

    // Find recent deployment (within 5 minutes)
    const incidentTime = new Date()
    const fiveMinutesAgo = new Date(incidentTime.getTime() - 5 * 60 * 1000)

    const recentDeployment = await db.query.deployments.findFirst({
      where: (deployments, { eq, and, gte }) =>
        and(
          eq(deployments.projectId, projectId),
          gte(deployments.timestamp, fiveMinutesAgo)
        ),
      orderBy: (deployments) => [deployments.timestamp],
    })

    console.log(
      `[correlation] Recent deployment: ${recentDeployment ? recentDeployment.commitSha.substring(0, 7) : 'none'}`
    )

    // Generate AI summary
    const aiSummary = await generateIncidentSummary(
      metrics[0]?.serviceName || 'unknown-service',
      anomaly.description,
      metrics,
      logs
    )

    // Add deployment info to evidence
    const evidence: any = {
      anomaly_type: anomaly.type,
      severity: anomaly.severity,
      metric_count: metrics.length,
      error_log_count: logs.filter(l => l.level === 'error').length,
    }

    if (recentDeployment) {
      evidence.deployment_correlation = {
        commitSha: recentDeployment.commitSha,
        deployedBy: recentDeployment.deployedBy,
        filesChanged: recentDeployment.filesChanged,
        timestamp: recentDeployment.timestamp,
      }
      evidence.likely_cause = 'Incident occurred shortly after deployment'
    }

    // Create incident
    const [incident] = await db
      .insert(incidents)
      .values({
        projectId: projectId as any,
        serviceName: metrics[0]?.serviceName || 'unknown-service',
        title: anomaly.description,
        status: 'investigating',
        confidence: recentDeployment ? 'high' : 'medium',
        aiSummary,
        evidence,
      })
      .returning()

    console.log(`[correlation] Incident created: ${incident.id}`)
  } catch (err: any) {
    console.error('[correlation] Failed to create incident:', err.message)
  }
}
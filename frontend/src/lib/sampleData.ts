import type { Incident } from '../hooks/useIncidents'

export interface ServiceMetricSummary {
  name: string
  status: 'healthy' | 'degraded' | 'down'
  errorRate: number
  responseTime: number
  dbLatency: number
  dbBaseline: number
  errorThreshold: number
  cpu: number
  readings: number[]
}

export const SAMPLE_SERVICES: ServiceMetricSummary[] = [
  {
    name: 'ecommerce-api',
    status: 'down',
    errorRate: 35.2,
    responseTime: 912,
    dbLatency: 670,
    dbBaseline: 45,
    errorThreshold: 4.0,
    cpu: 78,
    readings: [1.1, 1.4, 1.0, 1.3, 1.2, 1.6, 1.3, 1.5, 11.8, 35.2, 33.4, 30.8],
  },
  {
    name: 'auth-service',
    status: 'healthy',
    errorRate: 0.8,
    responseTime: 96,
    dbLatency: 28,
    dbBaseline: 24,
    errorThreshold: 3.5,
    cpu: 24,
    readings: [0.6, 0.7, 0.9, 0.8, 0.7, 0.8, 1.0, 0.7, 0.9, 0.8, 0.7, 0.8],
  },
  {
    name: 'payments',
    status: 'degraded',
    errorRate: 7.4,
    responseTime: 340,
    dbLatency: 142,
    dbBaseline: 48,
    errorThreshold: 4.0,
    cpu: 54,
    readings: [1.2, 1.4, 1.5, 1.8, 2.1, 2.4, 3.0, 4.1, 5.8, 7.4, 6.9, 7.1],
  },
  {
    name: 'search',
    status: 'healthy',
    errorRate: 1.1,
    responseTime: 120,
    dbLatency: 36,
    dbBaseline: 32,
    errorThreshold: 3.8,
    cpu: 31,
    readings: [0.9, 1.1, 1.0, 1.2, 1.0, 0.9, 1.1, 1.3, 1.0, 1.2, 1.1, 1.1],
  },
]

export const SAMPLE_INCIDENTS: Incident[] = [
  {
    id: 'preview-1',
    serviceName: 'ecommerce-api',
    title: 'Checkout failing after PaymentService.ts deploy',
    status: 'open',
    confidence: 'high',
    matchedRule: 'deploy_error_log',
    aiSummary:
      'Checkout is failing after the 3:02 PM deploy touching PaymentService.ts. DB latency jumped from 45 ms to 670 ms and the log shows a connection pool timeout. Check the new query in the deploy first.',
    evidence: {
      recentDeploy: {
        commitSha: 'abc123def456',
        deployedBy: 'Himanshu',
        filesChanged: ['PaymentService.ts', 'db/queries.ts'],
        minutesAgo: 3,
        timestamp: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
      },
      metricAnomaly: {
        metric: 'DB latency',
        baseline: 45,
        current: 670,
        stddev: 12.4,
        timestamp: new Date(Date.now() - 1 * 60 * 1000).toISOString(),
      },
      matchedLog: 'SQL Timeout: connection pool exhausted in checkout query',
    },
    createdAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    isPreview: true,
  },
  {
    id: 'preview-2',
    serviceName: 'ecommerce-api',
    title: 'Pool exhaustion after deploy',
    status: 'resolved',
    confidence: 'high',
    matchedRule: 'deploy_db_log',
    aiSummary: 'Pool exhaustion after deploy caused elevated DB wait times in checkout query.',
    evidence: {
      recentDeploy: {
        commitSha: '9f8e7d6c5b4a',
        deployedBy: 'Himanshu',
        filesChanged: ['db/pool.ts'],
        minutesAgo: 4,
      },
      metricAnomaly: {
        metric: 'DB latency',
        baseline: 44,
        current: 510,
      },
      matchedLog: 'connection pool timeout on checkout_orders',
    },
    createdAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
    resolvedAt: new Date(Date.now() - 3 * 3600 * 1000 + 9 * 60000).toISOString(),
    isPreview: true,
  },
  {
    id: 'preview-3',
    serviceName: 'ecommerce-api',
    title: 'Slow query on orders',
    status: 'resolved',
    confidence: 'medium',
    matchedRule: 'deploy_error',
    aiSummary: 'Slow query on orders table increased response latency after index change.',
    evidence: {
      recentDeploy: {
        commitSha: '4d2c1a0f8b9e',
        deployedBy: 'Garv',
        filesChanged: ['orders/repository.ts'],
        minutesAgo: 6,
      },
      metricAnomaly: {
        metric: 'DB latency',
        baseline: 45,
        current: 390,
      },
    },
    createdAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
    resolvedAt: new Date(Date.now() - 26 * 3600 * 1000 + 22 * 60000).toISOString(),
    isPreview: true,
  },
]

export const SAMPLE_COMMENTS = [
  {
    id: 'preview-comment-1',
    userId: 'preview-user',
    userName: 'Himanshu',
    message: 'Rolling back the deploy now.',
    createdAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
  },
]

export const SAMPLE_SIMILAR = [
  {
    id: 'preview-2',
    serviceName: 'ecommerce-api',
    title: 'Pool exhaustion after deploy',
    aiSummary: 'Pool exhaustion after deploy',
    confidence: 'high',
    status: 'resolved',
    durationMinutes: 9,
    resolvedAt: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
  {
    id: 'preview-3',
    serviceName: 'ecommerce-api',
    title: 'Slow query on orders',
    aiSummary: 'Slow query on orders',
    confidence: 'medium',
    status: 'resolved',
    durationMinutes: 22,
    resolvedAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
  },
]

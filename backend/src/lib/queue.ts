import { Queue, Worker } from 'bullmq'
import redis from './redis'
import { sendIncidentAlert } from '../services/emailService'
import { emitToProject } from './socket'

// Define queues (cast redis as any to avoid type issues)
export const incidentQueue = new Queue('incidents', { connection: redis as any })
export const correlationQueue = new Queue('correlation', { connection: redis as any })
export const notificationQueue = new Queue('notifications', { connection: redis as any })
export const emailQueue = new Queue('emails', { connection: redis as any })

// Initialize workers
export function initializeWorkers() {
  try {
    // Incident worker
    const incidentWorker = new Worker(
      'incidents',
      async (job: any) => {
        console.log(`[queue] Processing incident job: ${job.id}`)
        const { incidentId, projectId } = job.data
        emitToProject(projectId, 'incident:new', { incidentId })
        console.log(`[queue] Incident job completed: ${job.id}`)
      },
      { connection: redis as any }
    )

    // Correlation worker
    const correlationWorker = new Worker(
      'correlation',
      async (job: any) => {
        console.log(`[queue] Processing correlation job: ${job.id}`)
        console.log(`[queue] Correlation job completed: ${job.id}`)
      },
      { connection: redis as any }
    )

    // Notification worker
    const notificationWorker = new Worker(
      'notifications',
      async (job: any) => {
        console.log(`[queue] Processing notification job: ${job.id}`)
        const { projectId, message } = job.data
        emitToProject(projectId, 'notification', { message })
        console.log(`[queue] Notification job completed: ${job.id}`)
      },
      { connection: redis as any }
    )

    // Email worker
    const emailWorker = new Worker(
      'emails',
      async (job: any) => {
        console.log(`[queue] Processing email job: ${job.id}`)
        const { email, incidentTitle, serviceName } = job.data
        await sendIncidentAlert(email, incidentTitle, serviceName)
        console.log(`[queue] Email job completed: ${job.id}`)
      },
      { connection: redis as any }
    )

    console.log('[queue] Workers initialized')
    return { incidentWorker, correlationWorker, notificationWorker, emailWorker }
  } catch (err: any) {
    console.error('[queue] Failed to initialize workers:', err.message)
    return null
  }
}

// Producer functions
export async function addIncidentJob(data: any) {
  try {
    await incidentQueue.add('process-incident', data)
    console.log(`[queue] Incident job added: ${data.incidentId}`)
  } catch (err: any) {
    console.error('[queue] Failed to add incident job:', err.message)
  }
}

export async function addCorrelationJob(data: any) {
  try {
    await correlationQueue.add('correlate', data)
    console.log(`[queue] Correlation job added`)
  } catch (err: any) {
    console.error('[queue] Failed to add correlation job:', err.message)
  }
}

export async function addNotificationJob(data: any) {
  try {
    await notificationQueue.add('send-notification', data)
    console.log(`[queue] Notification job added`)
  } catch (err: any) {
    console.error('[queue] Failed to add notification job:', err.message)
  }
}

export async function addEmailJob(data: any) {
  try {
    await emailQueue.add('send-email', data)
    console.log(`[queue] Email job added: ${data.email}`)
  } catch (err: any) {
    console.error('[queue] Failed to add email job:', err.message)
  }
}
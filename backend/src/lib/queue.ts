import { Queue } from 'bullmq'
import redis from './redis'

// Define queues
export const incidentQueue = new Queue('incidents', { connection: redis })
export const correlationQueue = new Queue('correlation', { connection: redis })
export const notificationQueue = new Queue('notifications', { connection: redis })

// Helper: Add job to queue
export async function addIncidentJob(data: any) {
  await incidentQueue.add('process-incident', data)
}

export async function addCorrelationJob(data: any) {
  await correlationQueue.add('correlate', data)
}

export async function addNotificationJob(data: any) {
  await notificationQueue.add('send', data)
}
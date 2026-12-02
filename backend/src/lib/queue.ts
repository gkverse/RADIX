import { Queue, Worker, type Job } from "bullmq";
import { getBullMQConnectionOptions, isRedisAvailable } from "./redis";
import { analyseService } from "../workers/correlationWorker";
import { sendIncidentAlert } from "../services/emailService";
import { emitToProject } from "./socket";

export interface CorrelationJobData {
  projectId: string;
  serviceName: string;
  metricId?: string;
}

const DEFAULT_JOB_OPTIONS = {
  removeOnComplete: 100,
  removeOnFail: 50,
  attempts: 2,
  backoff: { type: "exponential" as const, delay: 1000 },
};

let correlationQueue: Queue<CorrelationJobData> | null = null;
let incidentQueue: Queue | null = null;
let notificationQueue: Queue | null = null;
let emailQueue: Queue | null = null;

let activeWorkers: Worker[] = [];

function createQueue<T = any>(name: string): Queue<T> | null {
  const connection = getBullMQConnectionOptions();
  if (!connection) return null;

  const q = new Queue<T>(name, {
    connection: { ...connection, enableOfflineQueue: false } as any,
    defaultJobOptions: DEFAULT_JOB_OPTIONS,
  });

  q.on("error", (err) => {
    console.warn(`[queue:${name}] Redis queue error:`, err.message);
  });

  return q;
}

export function getCorrelationQueue(): Queue<CorrelationJobData> | null {
  if (!correlationQueue) {
    correlationQueue = createQueue<CorrelationJobData>("correlation");
  }
  return correlationQueue;
}

/**
 * Job processor exported for both BullMQ Worker and unit tests.
 */
export async function processCorrelationJob(
  job: Pick<Job<CorrelationJobData>, "id" | "data">,
): Promise<void> {
  const { projectId, serviceName } = job.data || {};
  if (!projectId || !serviceName) return;
  await analyseService(projectId, serviceName);
}

/**
 * Initializes BullMQ workers when Redis is reachable.
 */
export function initializeWorkers() {
  const connection = getBullMQConnectionOptions();
  if (!connection) {
    console.warn("[queue] Cannot initialize BullMQ workers — REDIS_URL not set");
    return null;
  }

  if (activeWorkers.length > 0) {
    return activeWorkers;
  }

  const correlationWorker = new Worker<CorrelationJobData>(
    "correlation",
    async (job) => {
      console.log(
        `[queue] Processing correlation job ${job.id} (${job.data.serviceName})`,
      );
      await processCorrelationJob(job);
    },
    { connection: connection as any, concurrency: 5 },
  );

  const incidentWorker = new Worker(
    "incidents",
    async (job) => {
      const { incidentId, projectId } = job.data;
      emitToProject(projectId, "incident:new", { incidentId });
    },
    { connection: connection as any, concurrency: 5 },
  );

  const notificationWorker = new Worker(
    "notifications",
    async (job) => {
      const { projectId, message } = job.data;
      emitToProject(projectId, "notification", { message });
    },
    { connection: connection as any, concurrency: 5 },
  );

  const emailWorker = new Worker(
    "emails",
    async (job) => {
      const { email, incidentTitle, serviceName } = job.data;
      await sendIncidentAlert(email, incidentTitle, serviceName);
    },
    { connection: connection as any, concurrency: 2 },
  );

  activeWorkers = [
    correlationWorker,
    incidentWorker,
    notificationWorker,
    emailWorker,
  ];

  for (const worker of activeWorkers) {
    worker.on("failed", (job, err) => {
      console.error(
        `[queue:${worker.name}] Job ${job?.id ?? "unknown"} failed:`,
        err.message,
      );
    });
    worker.on("error", (err) => {
      console.warn(`[queue:${worker.name}] Worker error:`, err.message);
    });
  }

  console.log("[queue] ✅ BullMQ workers started (correlation, incidents, notifications, emails)");
  return { correlationWorker, incidentWorker, notificationWorker, emailWorker };
}

export async function addCorrelationJob(
  data: CorrelationJobData,
): Promise<boolean> {
  if (!isRedisAvailable()) return false;
  const q = getCorrelationQueue();
  if (!q) return false;
  try {
    await q.add("correlate", data);
    return true;
  } catch (err: any) {
    console.warn("[queue] Failed to enqueue correlation job:", err.message);
    return false;
  }
}

export async function addIncidentJob(data: any): Promise<boolean> {
  if (!isRedisAvailable()) return false;
  if (!incidentQueue) incidentQueue = createQueue("incidents");
  if (!incidentQueue) return false;
  try {
    await incidentQueue.add("process-incident", data);
    return true;
  } catch (err: any) {
    console.warn("[queue] Failed to add incident job:", err.message);
    return false;
  }
}

export async function addNotificationJob(data: any): Promise<boolean> {
  if (!isRedisAvailable()) return false;
  if (!notificationQueue) notificationQueue = createQueue("notifications");
  if (!notificationQueue) return false;
  try {
    await notificationQueue.add("send-notification", data);
    return true;
  } catch (err: any) {
    console.warn("[queue] Failed to add notification job:", err.message);
    return false;
  }
}

export async function addEmailJob(data: any): Promise<boolean> {
  if (!isRedisAvailable()) return false;
  if (!emailQueue) emailQueue = createQueue("emails");
  if (!emailQueue) return false;
  try {
    await emailQueue.add("send-email", data);
    return true;
  } catch (err: any) {
    console.warn("[queue] Failed to add email job:", err.message);
    return false;
  }
}

export async function closeQueues(): Promise<void> {
  await Promise.all([
    ...activeWorkers.map((w) => w.close().catch(() => {})),
    correlationQueue?.close().catch(() => {}),
    incidentQueue?.close().catch(() => {}),
    notificationQueue?.close().catch(() => {}),
    emailQueue?.close().catch(() => {}),
  ]);
  activeWorkers = [];
  correlationQueue = null;
  incidentQueue = null;
  notificationQueue = null;
  emailQueue = null;
}

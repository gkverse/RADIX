import axios from "axios";

export interface MetricPayload {
  serviceName: string;
  cpu: number;
  errorRate: number;
  responseTime: number;
  dbLatency: number;
  timestamp?: string;
}

export interface LogPayload {
  message: string;
  level: "info" | "warn" | "error";
  timestamp?: string;
}

function getConfig() {
  return {
    apiUrl: (process.env.RADIX_API_URL || "http://localhost:3001").replace(
      /\/$/,
      "",
    ),
    apiKey: process.env.RADIX_API_KEY || "",
    serviceName: process.env.SERVICE_NAME || "ecommerce-api",
  };
}

export async function sendMetric(
  payload: Omit<MetricPayload, "serviceName"> & { serviceName?: string },
): Promise<boolean> {
  const { apiUrl, apiKey, serviceName } = getConfig();
  if (!apiKey) {
    console.warn("[monitoring] RADIX_API_KEY not set — skipping metric");
    return false;
  }

  try {
    await axios.post(
      `${apiUrl}/api/events/metric`,
      {
        serviceName: payload.serviceName || serviceName,
        cpu: Number(payload.cpu.toFixed(1)),
        errorRate: Number(payload.errorRate.toFixed(1)),
        responseTime: Math.round(payload.responseTime),
        dbLatency: Math.round(payload.dbLatency),
        timestamp: payload.timestamp || new Date().toISOString(),
      },
      {
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey,
        },
        timeout: 5000,
      },
    );
    return true;
  } catch (err: any) {
    console.error(
      "[monitoring] Failed to send metric:",
      err.response?.data?.error || err.message,
    );
    return false;
  }
}

export async function sendLog(payload: LogPayload): Promise<boolean> {
  const { apiUrl, apiKey } = getConfig();
  if (!apiKey) {
    console.warn("[monitoring] RADIX_API_KEY not set — skipping log");
    return false;
  }

  try {
    await axios.post(
      `${apiUrl}/api/events/log`,
      {
        message: payload.message,
        level: payload.level,
        timestamp: payload.timestamp || new Date().toISOString(),
      },
      {
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": apiKey,
        },
        timeout: 5000,
      },
    );
    return true;
  } catch (err: any) {
    console.error(
      "[monitoring] Failed to send log:",
      err.response?.data?.error || err.message,
    );
    return false;
  }
}

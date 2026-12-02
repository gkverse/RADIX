import "dotenv/config";
import { sendMetric, sendLog } from "./src/monitoring";

type SimMode = "normal" | "break" | "external" | "cpu";

const argMode = process.argv
  .find((a) => a.startsWith("--mode="))
  ?.split("=")[1] as SimMode | undefined;
const mode: SimMode = argMode || "break";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function sendNormalBaseline(samples = 6) {
  console.log(`📊 Sending ${samples} healthy baseline readings...`);
  for (let i = 0; i < samples; i++) {
    await sendMetric({
      cpu: 24 + Math.random() * 6,
      errorRate: 1.2 + Math.random() * 0.8,
      responseTime: 110 + Math.random() * 20,
      dbLatency: 42 + Math.random() * 10,
    });
    await sleep(1000);
  }
}

async function run() {
  if (mode === "normal") {
    await sendNormalBaseline(10);
    return;
  }

  // Send healthy baseline first so baselineEngine has history (5+ readings)
  await sendNormalBaseline(6);

  if (mode === "break") {
    console.log("💥 Simulating DB/error outage spike...");
    await sendLog({
      level: "error",
      message: "SQL Timeout: connection pool exhausted in checkout query",
    });
    await sendMetric({
      cpu: 78,
      errorRate: 36,
      responseTime: 940,
      dbLatency: 710,
    });
  } else if (mode === "external") {
    console.log("🌐 Simulating external dependency failure...");
    await sendLog({
      level: "error",
      message: "ECONNREFUSED: payment gateway unreachable at api.stripe.com:443",
    });
    await sendMetric({
      cpu: 42,
      errorRate: 40,
      responseTime: 1050,
      dbLatency: 52,
    });
  } else if (mode === "cpu") {
    console.log("🔥 Simulating CPU traffic surge...");
    await sendMetric({
      cpu: 93,
      errorRate: 2.0,
      responseTime: 340,
      dbLatency: 48,
    });
  }

  console.log("✅ Simulation batch complete");
}

run().catch((err) => {
  console.error("[simulator] Failed:", err);
  process.exit(1);
});

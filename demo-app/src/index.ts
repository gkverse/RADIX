import "dotenv/config";
import express, { Request, Response } from "express";
import cors from "cors";
import { sendMetric, sendLog } from "./monitoring";
import { triggerSignedDeploy } from "./deployWebhook";

type FailureMode = "none" | "db" | "error" | "cpu" | "external";

const app = express();
app.use(cors());
app.use(express.json());

const SERVICE_NAME = process.env.SERVICE_NAME || "ecommerce-api";
let failureMode: FailureMode = "none";

const PRODUCTS = [
  { id: "prod-1", name: "Mechanical Keyboard", price: 129.99, stock: 24 },
  { id: "prod-2", name: "USB-C Monitor Hub", price: 69.5, stock: 41 },
  { id: "prod-3", name: "Ergonomic Desk Mat", price: 34.0, stock: 80 },
];

const ORDERS: { id: string; productId: string; total: number; createdAt: string }[] = [];

// Request telemetry counters reset every 5s
let windowRequests = 0;
let windowErrors = 0;
let windowLatencySum = 0;

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    if (req.path.startsWith("/admin") || req.path === "/health") return;
    windowRequests += 1;
    windowLatencySum += Date.now() - start;
    if (res.statusCode >= 500) {
      windowErrors += 1;
    }
  });
  next();
});

// ── Root Landing Page ─────────────────────────────────────────────────────────

app.get("/", (_req: Request, res: Response) => {
  res.type("html").send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>RADIX Demo Shop (${SERVICE_NAME})</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #0b0e14; color: #f1f5f9; margin: 0; padding: 32px; }
    .wrap { max-width: 720px; margin: 0 auto; }
    .card { background: #141923; border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; padding: 20px 24px; margin-bottom: 16px; }
    h1 { margin: 0 0 6px; font-size: 22px; }
    .muted { color: #94a3b8; font-size: 14px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; background: ${failureMode === "none" ? "rgba(34,197,94,0.16)" : "rgba(242,109,109,0.16)"}; color: ${failureMode === "none" ? "#4ade80" : "#f88383"}; }
    .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
    button, a.btn { cursor: pointer; border: 1px solid rgba(255,255,255,0.12); background: #1e2533; color: #f8fafc; padding: 8px 14px; border-radius: 10px; font-size: 13px; text-decoration: none; }
    button.danger { background: rgba(242,109,109,0.18); border-color: rgba(242,109,109,0.4); color: #fca5a5; }
    button.ok { background: rgba(34,197,94,0.18); border-color: rgba(34,197,94,0.4); color: #86efac; }
    button.accent { background: #ff7a1a; border-color: #ff7a1a; color: #0b0e14; font-weight: 600; }
    pre { background: #0e121a; padding: 12px; border-radius: 10px; font-size: 12px; overflow-x: auto; color: #cbd5e1; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>RADIX Demo App — ${SERVICE_NAME}</h1>
      <p class="muted">Running on port ${PORT} · Failure mode: <span class="badge" id="mode">${failureMode}</span></p>
      <div class="actions">
        <button class="accent" onclick="hit('/admin/deploy', 'POST')">Trigger Deploy</button>
        <button class="danger" onclick="hit('/admin/break?mode=db', 'POST')">Break (DB)</button>
        <button class="danger" onclick="hit('/admin/break?mode=external', 'POST')">Break (External)</button>
        <button class="danger" onclick="hit('/admin/break?mode=cpu', 'POST')">Break (CPU)</button>
        <button class="ok" onclick="hit('/admin/fix', 'POST')">Fix Service</button>
        <button onclick="hit('/checkout', 'POST')">Test Checkout</button>
        <a class="btn" href="/products">GET /products</a>
        <a class="btn" href="/health">GET /health</a>
      </div>
    </div>
    <div class="card">
      <div class="muted">Last response</div>
      <pre id="out">Click an action above to interact with the demo service.</pre>
    </div>
  </div>
  <script>
    async function hit(path, method) {
      const out = document.getElementById('out');
      out.textContent = 'Requesting ' + method + ' ' + path + '...';
      try {
        const res = await fetch(path, { method });
        const json = await res.json();
        out.textContent = JSON.stringify(json, null, 2);
        if (json.failureMode !== undefined) {
          document.getElementById('mode').textContent = json.failureMode;
        }
      } catch (e) {
        out.textContent = 'Error: ' + e.message;
      }
    }
  </script>
</body>
</html>`);
});

// ── Shop Routes ───────────────────────────────────────────────────────────────

app.get("/products", (_req: Request, res: Response) => {
  res.json({ products: PRODUCTS });
});

app.post("/login", (req: Request, res: Response) => {
  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ error: "email is required" });
  }
  return res.json({
    ok: true,
    user: { email, role: "customer" },
    token: "demo-session-token",
  });
});

app.get("/orders", (_req: Request, res: Response) => {
  res.json({ orders: ORDERS });
});

async function handleCheckout(req: Request, res: Response) {
  if (failureMode === "db") {
    const msg = "SQL Timeout: connection pool exhausted in checkout query";
    await sendLog({ level: "error", message: msg });
    return res.status(503).json({ error: msg });
  }

  if (failureMode === "external") {
    const msg = "ECONNREFUSED: payment gateway unreachable at api.stripe.com:443";
    await sendLog({ level: "error", message: msg });
    return res.status(502).json({ error: msg });
  }

  if (failureMode === "error") {
    const msg = "Unhandled checkout exception: order serialization failed";
    await sendLog({ level: "error", message: msg });
    return res.status(500).json({ error: msg });
  }

  const productId = req.body?.productId || "prod-1";
  const product = PRODUCTS.find((p) => p.id === productId) || PRODUCTS[0];
  const order = {
    id: `ord-${Date.now()}`,
    productId: product.id,
    total: product.price,
    createdAt: new Date().toISOString(),
  };
  ORDERS.unshift(order);
  return res.status(201).json({ order });
}

app.post("/checkout", handleCheckout);
app.get("/checkout", handleCheckout);

// ── Admin Failure Toggle Routes ───────────────────────────────────────────────

async function handleBreak(req: Request, res: Response) {
  const mode = (req.query.mode as FailureMode) || (req.body?.mode as FailureMode) || "db";
  if (!["db", "error", "cpu", "external"].includes(mode)) {
    return res.status(400).json({ error: "mode must be db, error, cpu, or external" });
  }
  failureMode = mode;

  const logMessage =
    mode === "external"
      ? "ECONNREFUSED: payment gateway unreachable at api.stripe.com:443"
      : mode === "cpu"
        ? "High CPU utilization detected in worker pool (>90%)"
        : "SQL Timeout: connection pool exhausted in checkout query";

  await sendLog({ level: "error", message: logMessage });
  console.warn(`[demo-app] Break enabled (mode=${failureMode})`);
  res.json({ status: "broken", failureMode });
}

async function handleFix(_req: Request, res: Response) {
  failureMode = "none";
  await sendLog({ level: "info", message: "Service recovered and operating normally" });
  console.log("[demo-app] Service fixed — returning to normal telemetry");
  res.json({ status: "healthy", failureMode });
}

app.post("/admin/break", handleBreak);
app.get("/admin/break", handleBreak);
app.post("/admin/fix", handleFix);
app.get("/admin/fix", handleFix);

async function handleDeploy(req: Request, res: Response) {
  try {
    const result = await triggerSignedDeploy({
      repoName: (req.body?.repoName as string) || (req.query.repo as string),
      projectId: (req.body?.projectId as string) || (req.query.projectId as string),
      author: (req.body?.author as string) || (req.query.author as string),
    });
    res.json({ status: "deployed", ...result });
  } catch (err: any) {
    res.status(500).json({ error: err.response?.data?.error || err.message });
  }
}

app.post("/admin/deploy", handleDeploy);
app.get("/admin/deploy", handleDeploy);

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: failureMode === "none" ? "healthy" : "degraded", failureMode });
});

// ── Background Telemetry Emitter (every 5s) ───────────────────────────────────

function buildTelemetrySnapshot() {
  const avgRt =
    windowRequests > 0 ? windowLatencySum / windowRequests : 115;
  const reqErrRate =
    windowRequests > 0 ? (windowErrors / windowRequests) * 100 : 0;

  windowRequests = 0;
  windowErrors = 0;
  windowLatencySum = 0;

  if (failureMode === "db") {
    return {
      cpu: 74 + Math.random() * 8,
      errorRate: Math.max(reqErrRate, 32 + Math.random() * 10),
      responseTime: Math.max(avgRt, 850 + Math.random() * 200),
      dbLatency: 650 + Math.random() * 180,
    };
  }
  if (failureMode === "external") {
    return {
      cpu: 45 + Math.random() * 10,
      errorRate: Math.max(reqErrRate, 38 + Math.random() * 12),
      responseTime: Math.max(avgRt, 980 + Math.random() * 150),
      dbLatency: 55 + Math.random() * 15,
    };
  }
  if (failureMode === "error") {
    return {
      cpu: 58 + Math.random() * 10,
      errorRate: Math.max(reqErrRate, 28 + Math.random() * 10),
      responseTime: Math.max(avgRt, 520 + Math.random() * 120),
      dbLatency: 70 + Math.random() * 20,
    };
  }
  if (failureMode === "cpu") {
    return {
      cpu: 91 + Math.random() * 6,
      errorRate: 1.5 + Math.random() * 1.5,
      responseTime: 320 + Math.random() * 80,
      dbLatency: 48 + Math.random() * 12,
    };
  }

  return {
    cpu: 22 + Math.random() * 10,
    errorRate: Math.max(reqErrRate, 0.8 + Math.random() * 1.2),
    responseTime: Math.max(avgRt, 95 + Math.random() * 35),
    dbLatency: 38 + Math.random() * 14,
  };
}

setInterval(async () => {
  const snapshot = buildTelemetrySnapshot();
  await sendMetric({
    serviceName: SERVICE_NAME,
    ...snapshot,
  });

  if (failureMode === "db") {
    await sendLog({
      level: "error",
      message: "SQL Timeout: connection pool exhausted in checkout query",
    });
  } else if (failureMode === "external") {
    await sendLog({
      level: "error",
      message: "ECONNREFUSED: payment gateway unreachable at api.stripe.com:443",
    });
  }
}, 5000);

const PORT = Number(process.env.PORT || 4000);
app.listen(PORT, () => {
  console.log(`🛒 Demo app running on http://localhost:${PORT}`);
  console.log(`   Break:  curl -X POST http://localhost:${PORT}/admin/break`);
  console.log(`   Fix:    curl -X POST http://localhost:${PORT}/admin/fix`);
  console.log(`   Deploy: curl -X POST http://localhost:${PORT}/admin/deploy`);
});

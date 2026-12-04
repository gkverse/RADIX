import crypto from "crypto";
import fs from "fs";
import path from "path";
import axios from "axios";

function loadSecretFromBackendEnv(): string | undefined {
  try {
    const envPath = path.resolve(process.cwd(), "..", "backend", ".env");
    if (!fs.existsSync(envPath)) return undefined;
    const raw = fs.readFileSync(envPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const m = line.match(/^GITHUB_WEBHOOK_SECRET=(.+)$/);
      if (m) return m[1].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    // Ignore fallback lookup errors
  }
  return undefined;
}

function getProjectIdFromApiKey(): string | undefined {
  const apiKey = process.env.RADIX_API_KEY?.trim();
  if (!apiKey) return undefined;
  const parts = apiKey.split("_");
  if (parts.length >= 3 && (parts[0] === "radix" || parts[0] === "eip")) {
    return parts[1];
  }
  return undefined;
}

export interface TriggerDeployOptions {
  apiUrl?: string;
  secret?: string;
  repoName?: string;
  projectId?: string;
  author?: string;
  filesChanged?: string[];
}

export async function triggerSignedDeploy(opts: TriggerDeployOptions = {}) {
  const apiUrl = (opts.apiUrl || process.env.RADIX_API_URL || "http://localhost:3001").replace(/\/$/, "");
  const secret =
    opts.secret ||
    process.env.GITHUB_WEBHOOK_SECRET?.trim() ||
    loadSecretFromBackendEnv();

  if (!secret || secret === "dev-secret") {
    throw new Error(
      "GITHUB_WEBHOOK_SECRET is required (set it in demo-app/.env or backend/.env)",
    );
  }

  const repoName = opts.repoName || process.env.RADIX_REPO_NAME || "gkverse/RADIX";
  const projectId =
    opts.projectId || process.env.RADIX_PROJECT_ID || getProjectIdFromApiKey();
  const author = opts.author || process.env.DEPLOY_AUTHOR || "Garv";
  const filesChanged = opts.filesChanged || ["src/PaymentService.ts", "src/db/queries.ts"];
  const commitSha = crypto.randomBytes(20).toString("hex");

  const payload = {
    ref: "refs/heads/master",
    repository: {
      full_name: repoName,
      name: repoName.split("/").pop() || repoName,
    },
    pusher: { name: author },
    head_commit: {
      id: commitSha,
      message: "fix: update checkout query and connection pool settings",
      timestamp: new Date().toISOString(),
      added: [],
      modified: filesChanged,
    },
  };

  const rawBody = JSON.stringify(payload);
  const signature =
    "sha256=" +
    crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

  const query = projectId ? `?projectId=${encodeURIComponent(projectId)}` : "";
  const url = `${apiUrl}/api/webhooks/github${query}`;

  const res = await axios.post(url, rawBody, {
    headers: {
      "Content-Type": "application/json",
      "x-github-event": "push",
      "x-hub-signature-256": signature,
    },
  });

  return {
    ...res.data,
    commitSha,
    repoName,
    author,
    filesChanged,
  };
}

import "dotenv/config";
import { triggerSignedDeploy } from "./src/deployWebhook";

function getArg(name: string): string | undefined {
  const prefix = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

async function main() {
  const repoName = getArg("repo");
  const projectId = getArg("projectId");
  const author = getArg("author");
  const filesArg = getArg("files");
  const filesChanged = filesArg
    ? filesArg.split(",").map((f) => f.trim()).filter(Boolean)
    : undefined;

  const result = await triggerSignedDeploy({
    repoName,
    projectId,
    author,
    filesChanged,
  });

  console.log("✅ Signed deployment webhook accepted:", {
    deploymentId: result.deploymentId,
    commitSha: result.commitSha.slice(0, 7),
    repoName: result.repoName,
    author: result.author,
    filesChanged: result.filesChanged,
  });
}

main().catch((err: any) => {
  console.error(
    "❌ Deploy webhook failed:",
    err.response?.data || err.message,
  );
  process.exit(1);
});

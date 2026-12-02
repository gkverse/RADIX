// DEPRECATED / UNUSED ON ACTIVE PATH:
// The active worker pipeline (src/workers/correlationWorker.ts) uses
// src/workers/aiSummary.ts with @anthropic-ai/sdk (ANTHROPIC_API_KEY) and
// a deterministic template fallback. This legacy Hugging Face helper is kept
// only for reference by unused correlationService.ts.
export async function generateIncidentSummary(
  serviceName: string,
  anomalyDescription: string,
  metrics: any[],
  logs: any[]
): Promise<string> {
  try {
    console.log(`[ai] Generating summary for ${serviceName}: ${anomalyDescription}`)

    const metricsText = metrics
      .slice(0, 5)
      .map(
        m =>
          `${m.serviceName}: cpu=${m.cpu}%, errors=${m.errorRate}%, responseTime=${m.responseTime}ms`
      )
      .join('\n')

    const logsText = logs
      .slice(0, 5)
      .map(l => `[${l.level}] ${l.message}`)
      .join('\n')

    const prompt = `You are an incident analysis expert. Analyze this incident and provide a brief, actionable summary.

Service: ${serviceName}
Anomaly: ${anomalyDescription}

Recent Metrics:
${metricsText || 'No metrics'}

Recent Logs:
${logsText || 'No logs'}

Provide a 2-3 sentence summary explaining:
1. What went wrong
2. Why it likely happened
3. What to check first

Be concise and technical.`

    // Use Hugging Face Inference API (FREE)
    const response = await fetch(
      'https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.1',
      {
        headers: { Authorization: `Bearer ${process.env.HUGGING_FACE_API_KEY}` },
        method: 'POST',
        body: JSON.stringify({ inputs: prompt }),
      }
    )

    if (!response.ok) {
      throw new Error(`Hugging Face API error: ${response.status}`)
    }

    const result: any = await response.json()
    const summary = result[0]?.generated_text || 'Could not generate summary'

    // Extract only the response (remove prompt from output)
    const cleanedSummary = summary
      .replace(prompt, '')
      .trim()
      .substring(0, 300)

    console.log(`[ai] Summary generated: ${cleanedSummary.substring(0, 50)}...`)
    return cleanedSummary
  } catch (err: any) {
    console.error('[ai] Summary generation failed:', err.message)
    return `Unable to generate summary: ${err.message}`
  }
}
import crypto from 'crypto'

/**
 * Generate a new API key in format: radix_<projectId>_<32-random-hex>
 *
 * CRITICAL: This is the RAW key - shown to user ONLY ONCE
 * Only the hash gets stored in the database
 *
 * Example: radix_550e8400e29b41d4a_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q
 */
export function generateApiKey(projectId: string): string {
  const randomBytes = crypto.randomBytes(32).toString('hex')
  return `radix_${projectId}_${randomBytes}`
}

/**
 * Hash an API key with SHA-256
 * This is what gets stored in the database - NEVER plaintext
 *
 * Input: raw API key from generateApiKey()
 * Output: 64-character hex string
 *
 * SECURITY: Hashing is one-way. We can never retrieve the original key.
 */
export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex')
}

/**
 * Verify GitHub webhook signature using HMAC-SHA256
 *
 * GitHub sends: X-Hub-Signature-256: sha256=<hex>
 * We compute: sha256=HMAC-SHA256(secret, raw_body)
 *
 * CRITICAL: Uses timingSafeEqual to prevent timing attacks
 * Regular == comparison leaks information about which bytes match
 */
export function verifyGitHubSignature(
  rawBody: Buffer,
  signature: string,
  secret: string
): boolean {
  try {
    // Compute expected signature
    const hmac = crypto.createHmac('sha256', secret)
    hmac.update(rawBody)
    const expected = 'sha256=' + hmac.digest('hex')

    // Use timing-safe comparison
    // timingSafeEqual throws if buffers are different lengths
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  } catch (err) {
    // Different lengths or comparison failed
    return false
  }
}
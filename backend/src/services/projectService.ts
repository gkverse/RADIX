import { eq } from 'drizzle-orm'
import { db } from '../db'
import { projects, apiKeyAudit, projectMembers } from '../db/schema'
import { generateApiKey, hashApiKey } from '../lib/crypto'

/**
 * Create a new project with an API key
 *
 * Process:
 * 1. Insert project with placeholder hash (we need the ID first)
 * 2. Generate raw API key using real projectId
 * 3. Hash it with SHA-256
 * 4. Update project with the hash
 * 5. Add user as owner in project_members
 * 6. Write audit log
 * 7. Return { projectId, rawKey }
 *
 * CRITICAL: Return raw key only once. Never store or return it again.
 */
export async function createProjectWithApiKey(name: string, ownerId: string) {
  try {
    // Step 1: Insert project with placeholder hash
    const [project] = await db
      .insert(projects)
      .values({
        name,
        apiKeyHash: 'placeholder', // temporary
        ownerId,
      })
      .returning()

    if (!project) {
      throw new Error('Failed to create project')
    }

    // Step 2: Generate key using real projectId
    const rawKey = generateApiKey(project.id)
    const hash = hashApiKey(rawKey)

    // Step 3: Update with real hash
    await db.update(projects).set({ apiKeyHash: hash }).where(eq(projects.id, project.id))

    // Step 4: Add user as owner
    await db.insert(projectMembers).values({
      projectId: project.id,
      userId: ownerId,
      role: 'owner',
    })

    // Step 5: Write audit log
    await db.insert(apiKeyAudit).values({
      projectId: project.id,
      action: 'generated',
      regeneratedBy: ownerId,
    })

    return {
      projectId: project.id,
      rawKey, // ← This is shown to user ONCE
      name: project.name,
    }
  } catch (err) {
    console.error('[createProjectWithApiKey] Error:', err)
    throw err
  }
}

/**
 * Regenerate API key for a project
 *
 * Process:
 * 1. Generate new key
 * 2. Hash it
 * 3. Update project with new hash
 * 4. Write audit log
 * 5. Return { rawKey }
 *
 * Old key becomes invalid immediately
 */
export async function regenerateApiKey(projectId: string, userId: string) {
  try {
    // Step 1: Generate new key
    const rawKey = generateApiKey(projectId)
    const hash = hashApiKey(rawKey)

    // Step 2: Update database
    await db.update(projects).set({ apiKeyHash: hash }).where(eq(projects.id, projectId))

    // Step 3: Write audit log
    await db.insert(apiKeyAudit).values({
      projectId,
      action: 'regenerated',
      regeneratedBy: userId,
    })

    return {
      rawKey, // ← This is shown to user ONCE
      warning: 'Old API key is now invalid. Update your apps immediately.',
    }
  } catch (err) {
    console.error('[regenerateApiKey] Error:', err)
    throw err
  }
}

/**
 * Get project by ID (for responses)
 * Returns masked API key - never raw
 */
export async function getProjectById(projectId: string) {
  try {
    const project = await db.query.projects.findFirst({
      where: eq(projects.id, projectId),
    })

    if (!project) {
      return null
    }

    return {
      id: project.id,
      name: project.name,
      repoName: project.repoName,
      apiKey: '••••••••••••••••••', // ← ALWAYS masked
      ownerId: project.ownerId,
      createdAt: project.createdAt,
    }
  } catch (err) {
    console.error('[getProjectById] Error:', err)
    throw err
  }
}
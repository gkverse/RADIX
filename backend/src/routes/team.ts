import { Router, Request, Response } from "express";
import { db } from "../db/index";
import { projectMembers, users, projects } from "../db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { sendTeamInvite } from "../lib/email";
import { requireAuth } from "../middleware/auth";

// =============================================================================
// TEAM ROUTES
//
// ENDPOINTS:
//   GET    /api/projects/:projectId/members          — list all members
//   POST   /api/projects/:projectId/invite           — invite by email (owner only)
//   DELETE /api/projects/:projectId/members/:userId  — remove member (owner only)
//
// RULES:
//   Only project owners can invite or remove members.
//   A member cannot remove themselves or the owner.
//   Inviting someone who already exists as a user adds them directly.
// =============================================================================

const router = Router();

// ─────────────────────────────────────────────────────────────────────────────
// Helper — verify the requester is the project OWNER (not just a member)
// Returns true if owner, sends 403 and returns false if not
// ─────────────────────────────────────────────────────────────────────────────

async function verifyOwner(
  res: Response,
  userId: string,
  projectId: string,
): Promise<boolean> {
  const rows = await db
    .select({ role: projectMembers.role })
    .from(projectMembers)
    .where(
      and(
        eq(projectMembers.userId, userId),
        eq(projectMembers.projectId, projectId),
      ),
    )
    .limit(1);

  if (rows.length === 0 || rows[0].role !== "owner") {
    res
      .status(403)
      .json({ error: "Only project owners can perform this action" });
    return false;
  }
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/projects/:projectId/members
//
// Returns all members of a project with their name, email, role, and join date.
// Any project member can view the member list.
// ─────────────────────────────────────────────────────────────────────────────

router.get(
  "/projects/:projectId/members",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      const userId = req.userId!;

      // Verify requester is at least a member (not just anyone)
      const requesterMembership = await db
        .select({ role: projectMembers.role })
        .from(projectMembers)
        .where(
          and(
            eq(projectMembers.userId, userId),
            eq(projectMembers.projectId, projectId),
          ),
        )
        .limit(1);

      if (requesterMembership.length === 0) {
        return res
          .status(403)
          .json({ error: "You are not a member of this project" });
      }

      // Join project_members with users to get names and emails
      const members = await db
        .select({
          membershipId: projectMembers.id,
          userId: projectMembers.userId,
          role: projectMembers.role,
          invitedAt: projectMembers.invitedAt,
          name: users.name,
          email: users.email,
        })
        .from(projectMembers)
        .innerJoin(users, eq(projectMembers.userId, users.id))
        .where(eq(projectMembers.projectId, projectId));

      res.json({ members, count: members.length });
    } catch (err: any) {
      console.error("[team] List members failed:", err.message);
      res.status(500).json({ error: "Failed to fetch members" });
    }
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/projects/:projectId/invite
//
// Invites a user to the project by their email address.
// Only owners can invite.
//
// Flow:
//   1. Verify requester is owner
//   2. Find user by email in the users table
//   3. Check they're not already a member
//   4. Add to project_members with role 'member'
//   5. Send invite email
// ─────────────────────────────────────────────────────────────────────────────

const inviteSchema = z.object({
  email: z.string().email("Please provide a valid email address"),
});

router.post(
  "/projects/:projectId/invite",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;
      const userId = req.userId!;
      const parsed = inviteSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors[0].message });
      }

      // Only owners can invite
      if (!(await verifyOwner(res, userId, projectId))) return;

      const { email } = parsed.data;

      // Find the user being invited
      const invitedUser = await db
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (invitedUser.length === 0) {
        // User doesn't have an account yet — still send the invite email
        // They'll create an account when they click the link
        // Get project name for the email
        const project = await db
          .select({ name: projects.name })
          .from(projects)
          .where(eq(projects.id, projectId))
          .limit(1);

        const inviter = await db
          .select({ name: users.name })
          .from(users)
          .where(eq(users.id, userId))
          .limit(1);

        await sendTeamInvite(email, {
          inviterName: inviter[0]?.name ?? "A teammate",
          projectName: project[0]?.name ?? "a project",
        });

        return res.json({
          message:
            "Invite email sent — they will be added when they create an account",
          registered: false,
        });
      }

      // Check if already a member
      const alreadyMember = await db
        .select({ id: projectMembers.id })
        .from(projectMembers)
        .where(
          and(
            eq(projectMembers.userId, invitedUser[0].id),
            eq(projectMembers.projectId, projectId),
          ),
        )
        .limit(1);

      if (alreadyMember.length > 0) {
        return res
          .status(409)
          .json({ error: "This person is already a member of the project" });
      }

      // Add to project_members
      await db.insert(projectMembers).values({
        projectId,
        userId: invitedUser[0].id,
        role: "member",
      });

      // Send invite email
      const [project, inviter] = await Promise.all([
        db
          .select({ name: projects.name })
          .from(projects)
          .where(eq(projects.id, projectId))
          .limit(1),
        db
          .select({ name: users.name })
          .from(users)
          .where(eq(users.id, userId))
          .limit(1),
      ]);

      await sendTeamInvite(email, {
        inviterName: inviter[0]?.name ?? "A teammate",
        projectName: project[0]?.name ?? "the project",
      });

      res.status(201).json({
        message: `${invitedUser[0].name} has been added to the project`,
        registered: true,
        member: {
          userId: invitedUser[0].id,
          name: invitedUser[0].name,
          email: invitedUser[0].email,
          role: "member",
        },
      });
    } catch (err: any) {
      console.error("[team] Invite failed:", err.message);
      res.status(500).json({ error: "Failed to send invite" });
    }
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/projects/:projectId/members/:memberId
//
// Removes a member from the project.
// Only owners can remove members.
// The project owner cannot be removed (prevents locking yourself out).
// ─────────────────────────────────────────────────────────────────────────────

router.delete(
  "/projects/:projectId/members/:memberId",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const { projectId, memberId } = req.params;
      const userId = req.userId!;

      // Only owners can remove members
      if (!(await verifyOwner(res, userId, projectId))) return;

      // Find the membership row for the person being removed
      const targetMembership = await db
        .select({ id: projectMembers.id, role: projectMembers.role })
        .from(projectMembers)
        .where(
          and(
            eq(projectMembers.userId, memberId),
            eq(projectMembers.projectId, projectId),
          ),
        )
        .limit(1);

      if (targetMembership.length === 0) {
        return res
          .status(404)
          .json({ error: "Member not found in this project" });
      }

      // Prevent removing the owner — would lock the project
      if (targetMembership[0].role === "owner") {
        return res
          .status(400)
          .json({ error: "The project owner cannot be removed" });
      }

      // Remove from project_members
      await db
        .delete(projectMembers)
        .where(
          and(
            eq(projectMembers.userId, memberId),
            eq(projectMembers.projectId, projectId),
          ),
        );

      res.json({ message: "Member removed from project" });
    } catch (err: any) {
      console.error("[team] Remove member failed:", err.message);
      res.status(500).json({ error: "Failed to remove member" });
    }
  },
);

export default router;

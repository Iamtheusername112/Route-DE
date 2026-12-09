import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { milestoneTemplates } from "@/db/seed";
import { passwordResets, users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { type GermanLevel, type PathwayId } from "@/lib/pathways";

export async function updateAccountProfile(
  userId: string,
  currentPathway: string,
  pathway: PathwayId,
  germanLevel: GermanLevel,
): Promise<void> {
  const db = getDb();

  if (pathway === currentPathway) {
    await db.update(users).set({ germanLevel }).where(eq(users.id, userId));
    return;
  }

  const steps = milestoneTemplates.filter((step) => step.pathway === pathway);
  if (steps.length === 0) {
    throw new Error("Pathway has no visa steps");
  }

  const values = sql.join(
    steps.map(
      (step) => sql`(${userId}, ${step.pathway}, ${step.stepCode}, ${step.title}, ${step.category})`,
    ),
    sql`, `,
  );

  await db.execute(sql`
    WITH updated AS (
      UPDATE users
      SET pathway = ${pathway}, german_level = ${germanLevel}
      WHERE id = ${userId}
      RETURNING id
    ),
    removed AS (
      DELETE FROM visa_milestones
      WHERE user_id = ${userId}
      RETURNING id
    )
    INSERT INTO visa_milestones (user_id, pathway, step_code, title, category)
    SELECT v.user_id, v.pathway, v.step_code, v.title, v.category
    FROM (VALUES ${values}) AS v(user_id, pathway, step_code, title, category)
  `);
}

export async function changeAccountPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<"ok" | "invalid" | "same"> {
  const db = getDb();
  const [user] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || !verifyPassword(currentPassword, user.passwordHash)) return "invalid";
  if (verifyPassword(newPassword, user.passwordHash)) return "same";

  await db.update(users).set({ passwordHash: hashPassword(newPassword) }).where(eq(users.id, userId));
  await db.delete(passwordResets).where(eq(passwordResets.userId, userId));
  return "ok";
}

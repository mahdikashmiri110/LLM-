import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { settings } from "@/db/schema";

export type AiSettings = {
  aiEnabled: boolean;
  aiModel: string | null;
};

const updateSettingsSchema = z.object({
  aiEnabled: z.boolean(),
  aiModel: z
    .string()
    .trim()
    .min(1)
    .optional()
    .or(z.literal("")),
});

export type UpdateAiSettingsInput = z.input<typeof updateSettingsSchema>;

function toAiSettings(row: { aiEnabled: boolean; aiModel: string | null }): AiSettings {
  return { aiEnabled: row.aiEnabled, aiModel: row.aiModel };
}

async function getOrCreateSettingsRow() {
  const existing = await db.query.settings.findFirst();
  if (existing) {
    return existing;
  }
  const [created] = await db.insert(settings).values({}).returning();
  return created;
}

// Caller's job to gate this behind requireRole("admin") for writes — this
// module, like every other feature here, doesn't itself check session/role.
export async function getAiSettings(): Promise<AiSettings> {
  return toAiSettings(await getOrCreateSettingsRow());
}

export async function updateAiSettings(input: UpdateAiSettingsInput): Promise<AiSettings> {
  const data = updateSettingsSchema.parse(input);
  const row = await getOrCreateSettingsRow();

  const [updated] = await db
    .update(settings)
    .set({ aiEnabled: data.aiEnabled, aiModel: data.aiModel || null, updatedAt: new Date() })
    .where(eq(settings.id, row.id))
    .returning();

  return toAiSettings(updated);
}

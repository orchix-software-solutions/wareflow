import { db, emailSettings, type EmailSettings, type NewEmailSettings } from "@wareflow/db";

export async function findEmailSettings(): Promise<EmailSettings | undefined> {
  return db.query.emailSettings.findFirst();
}

/** Find-or-create upsert — single-row table, same pattern as `general_settings`. */
export async function upsertEmailSettings(data: Partial<NewEmailSettings>): Promise<EmailSettings> {
  const existing = await findEmailSettings();
  if (existing) {
    const [updated] = await db
      .update(emailSettings)
      .set({ ...data, updatedAt: new Date() })
      .returning();
    return updated!;
  }
  const [created] = await db.insert(emailSettings).values(data).returning();
  return created!;
}

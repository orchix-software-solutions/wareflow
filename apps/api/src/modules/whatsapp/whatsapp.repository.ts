import { currentOrgId, db, whatsappSessions, type WhatsAppSession } from "@wareflow/db";
import { eq } from "drizzle-orm";

// One Evolution instance per organization. RLS scopes whatsapp_sessions to the
// current org, so "the" session row is this org's. The original single-tenant
// instance keeps its stored name ("wareflow-whatsapp"); new orgs get their own.
export async function whatsappInstanceName(): Promise<string> {
  const session = await findWhatsAppSession();
  if (session) return session.instanceName;
  const orgId = currentOrgId();
  if (!orgId) throw new Error("WhatsApp instance requested outside an organization context");
  return `wareflow-${orgId}`;
}

export async function findWhatsAppSession(): Promise<WhatsAppSession | undefined> {
  return db.query.whatsappSessions.findFirst();
}

export async function createWhatsAppSession(): Promise<WhatsAppSession> {
  const [created] = await db
    .insert(whatsappSessions)
    .values({ instanceName: await whatsappInstanceName() })
    .returning();
  return created!;
}

export async function updateWhatsAppSession(
  data: Partial<Omit<WhatsAppSession, "id" | "instanceName" | "createdAt">>,
): Promise<WhatsAppSession> {
  const instanceName = await whatsappInstanceName();
  const [updated] = await db
    .update(whatsappSessions)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(whatsappSessions.instanceName, instanceName))
    .returning();
  return updated!;
}

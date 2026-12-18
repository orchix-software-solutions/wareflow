import { db, idConfigurations } from "@wareflow/db";
import { eq, sql } from "drizzle-orm";
import type { IdConfiguration, NewIdConfiguration } from "@wareflow/db";

export async function findByModule(module: string): Promise<IdConfiguration | undefined> {
  return db.query.idConfigurations.findFirst({
    where: eq(idConfigurations.module, module),
  });
}

export async function findAll(): Promise<IdConfiguration[]> {
  return db.query.idConfigurations.findMany({
    orderBy: (t, { asc }) => [asc(t.module)],
  });
}

export async function upsertConfig(
  module: string,
  data: Partial<Omit<NewIdConfiguration, "id" | "module" | "createdAt" | "updatedAt">>,
): Promise<IdConfiguration> {
  const [row] = await db
    .insert(idConfigurations)
    .values({ module, ...data })
    .onConflictDoUpdate({
      target: [idConfigurations.organizationId, idConfigurations.module],
      set: { ...data, updatedAt: new Date() },
    })
    .returning();
  return row as IdConfiguration;
}

export async function incrementCounter(module: string): Promise<number> {
  const [row] = await db
    .update(idConfigurations)
    .set({
      currentCounter: sql`${idConfigurations.currentCounter} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(idConfigurations.module, module))
    .returning({ currentCounter: idConfigurations.currentCounter });
  return row?.currentCounter ?? 1;
}

import { eq } from "drizzle-orm";
import { db, organizations } from "@wareflow/db";

export async function findOrganizationById(id: string) {
  const [org] = await db.select().from(organizations).where(eq(organizations.id, id));
  return org;
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "org"
  );
}

/** Inserts an organization with a slug derived from its name, adding -2, -3... on conflict. */
export async function createOrganization(name: string) {
  const base = slugify(name);
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const [org] = await db
      .insert(organizations)
      .values({ name, slug })
      .onConflictDoNothing({ target: organizations.slug })
      .returning();
    if (org) return org;
  }
}

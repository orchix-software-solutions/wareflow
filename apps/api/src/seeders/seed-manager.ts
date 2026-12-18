import { db, organizations, withOrg } from "@wareflow/db";
import { asc } from "drizzle-orm";
import { findRoleByName } from "@/modules/roles/roles.repository";
import { isModuleSeeded, markModuleSeeded } from "@/modules/seed-tracker/seed-tracker.repository";
import { createOrganization } from "@/modules/organizations/organizations.repository";
import { findCompanySettings, upsertCompanySettings } from "@/modules/company/company.repository";
import { upsertGeneralSettings } from "@/modules/general/general.repository";
import { upsertEmailSettings } from "@/modules/email/email.repository";
import { getAllConfigurations } from "@/modules/id-configurations/id-configurations.service";
import { seedBranding } from "./branding.seeder";
import { seedThemeSettings } from "./theme.seeder";
import { seedOwnerRole, seedOwnerUser } from "./owner.seeder";
import { seedUnits, backfillUnitConversion } from "./units.seeder";
import { seedUnitCategories } from "./unit-categories.seeder";
import { seedProductTypes } from "./product-types.seeder";

export interface SeedLogger {
  info: (obj: unknown, msg?: string) => void;
  warn: (obj: unknown, msg?: string) => void;
}

/** Per-organization reference data, in dependency order. `key` is the legacy seed_trackers key. */
const ORG_STEPS: readonly { key: string; run: (log: SeedLogger) => Promise<unknown> }[] = [
  { key: "owner_role", run: () => seedOwnerRole() },
  { key: "theme_settings", run: seedThemeSettings },
  { key: "unit_categories", run: seedUnitCategories },
  { key: "units", run: seedUnits },
  { key: "units_conversion_backfill", run: backfillUnitConversion },
  { key: "product_types", run: seedProductTypes },
];

/**
 * Seeds everything a brand-new organization needs (roles, units, product types, theme, company /
 * general / email settings rows, id configurations). Must run inside `withOrg(orgId)`. Every step
 * is a find-or-create, so it is safe to re-run. Branding (storage uploads) is separate: see
 * `seedBranding(log, orgId)`.
 */
export async function seedNewOrganization(
  log: SeedLogger,
  profile: { companyName: string; email: string },
): Promise<void> {
  for (const step of ORG_STEPS) await step.run(log);
  if (!(await findCompanySettings()))
    await upsertCompanySettings(
      profile.companyName ? { companyName: profile.companyName, email: profile.email } : {},
    );
  await upsertGeneralSettings({});
  await upsertEmailSettings({});
  await getAllConfigurations();
}

/** Runs one legacy tracked step for the default org: skipped when seed_trackers already has it. */
async function runTracked(
  log: SeedLogger,
  key: string,
  run: () => Promise<unknown>,
): Promise<void> {
  if (await isModuleSeeded(key)) {
    log.info(`Skipped ${key} seed — already seeded`);
    return;
  }
  await run();
  await markModuleSeeded(key);
  log.info(`Seeded ${key}`);
}

/**
 * Startup seeding. seed_trackers is global, so it only tracks the Default organization's steps
 * (created by migration 0031; created here on a database that has no organization at all).
 * Other organizations are seeded once, at registration.
 */
export async function runSeedManager(log: SeedLogger): Promise<void> {
  const [existing] = await db
    .select()
    .from(organizations)
    .orderBy(asc(organizations.createdAt))
    .limit(1);
  const org = existing ?? (await createOrganization("Default organization"));

  await withOrg(org.id, async () => {
    for (const step of ORG_STEPS) await runTracked(log, step.key, () => step.run(log));

    const ownerRole = await findRoleByName("Owner");
    if (!ownerRole) {
      throw new Error("Owner role is missing after seed step — cannot seed owner user");
    }
    await runTracked(log, "owner_user", () => seedOwnerUser(ownerRole, org.id));

    if (!(await isModuleSeeded("branding"))) {
      if (await seedBranding(log)) {
        await markModuleSeeded("branding");
        log.info("Seeded branding");
      } else {
        log.warn("Branding seed incomplete — will retry on next startup");
      }
    } else {
      log.info("Skipped branding seed — already seeded");
    }
  });
}

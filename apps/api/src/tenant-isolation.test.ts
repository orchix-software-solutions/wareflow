/**
 * Tenant isolation: two orgs (Default = seeded clone data, B = freshly registered) must never see
 * or reference each other's rows. Runs as the non-superuser app role, so RLS is real.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { sql } from "drizzle-orm";
// postgres is a dependency of @wareflow/db only; resolve it from there for raw single-connection tests
import postgres from "../../../packages/db/node_modules/postgres";
import { db, withOrg } from "@wareflow/db";
import { register } from "@/modules/auth/auth.service";
import { createSalesOrder } from "@/modules/sales-orders/sales-orders.service";
import { recordStockMovement } from "@/modules/stock-movements/inventory-movement.service";
import { getCompanySettings, updateCompanySettings } from "@/modules/company/company.service";
import { dispatchWebhookEvent } from "@/modules/webhooks/webhooks.dispatcher";

if (!process.env.DATABASE_URL?.endsWith("/wareflow_test")) {
  throw new Error("Refusing to run: DATABASE_URL must point at wareflow_test");
}

const log = { info: () => {}, warn: () => {} };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rows = <T = any>(res: unknown) => Array.from(res as any[]) as T[];
const q = <T = Record<string, unknown>>(org: string, query: ReturnType<typeof sql>) =>
  withOrg(org, async () => rows<T>(await db.execute(query)));
const pgCode = (e: unknown) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (e as any)?.code ?? (e as any)?.cause?.code ?? "no-code";
/** Runs `fn` under `org` and returns the Postgres error code it fails with (test fails if it succeeds). */
async function failsWith(org: string, fn: () => Promise<unknown>): Promise<string> {
  try {
    await withOrg(org, fn);
  } catch (e) {
    return pgCode(e);
  }
  throw new Error("expected the operation to be rejected, but it succeeded");
}

let D: string; // Default org
let B: string; // freshly registered org
type Fx = {
  wh: string;
  cust: string;
  sup: string;
  prod: string;
  po: string;
  poi: string;
  gr: string;
  bom: string;
};
let fxD: Fx;
let fxB: Fx;

async function mkFixtures(org: string): Promise<Fx> {
  return withOrg(org, async () => {
    const one = async (query: ReturnType<typeof sql>) =>
      rows<{ id: string }>(await db.execute(query))[0]!.id;
    const tag = crypto.randomUUID().slice(0, 8);
    const wh = await one(
      sql`insert into warehouses(name) values (${"iso-wh-" + tag}) returning id`,
    );
    const cust = await one(
      sql`insert into customers(name) values (${"iso-cust-" + tag}) returning id`,
    );
    const sup = await one(
      sql`insert into suppliers(name) values (${"iso-sup-" + tag}) returning id`,
    );
    const prod = await one(
      sql`insert into products(name, sku, unit_id) select ${"iso-p-" + tag}, ${"ISO-" + tag}, id from units limit 1 returning id`,
    );
    const po = await one(
      sql`insert into purchase_orders(po_number, supplier_id, warehouse_id, order_date) values (${"ISO-PO-" + tag}, ${sup}, ${wh}, now()) returning id`,
    );
    const poi = await one(
      sql`insert into purchase_order_items(purchase_order_id, product_id, unit, quantity_ordered) values (${po}, ${prod}, 'pcs', 5) returning id`,
    );
    const gr = await one(
      sql`insert into goods_receipts(gr_number, purchase_order_id, warehouse_id, received_date) values (${"ISO-GR-" + tag}, ${po}, ${wh}, current_date) returning id`,
    );
    const bom = await one(
      sql`insert into boms(finished_good_product_id) values (${prod}) returning id`,
    );
    return { wh, cust, sup, prod, po, poi, gr, bom };
  });
}

const soInput = (f: { customerId: string; warehouseId: string; productId: string }) => ({
  customerId: f.customerId,
  warehouseId: f.warehouseId,
  orderDate: new Date(),
  items: [
    { productId: f.productId, quantityOrdered: 1, unitPrice: 10, discountAmount: 0, taxRate: 0 },
  ],
});

beforeAll(async () => {
  D = rows<{ id: string }>(
    await db.execute(sql`select id from organizations order by created_at limit 1`),
  )[0]!.id;
  const res = await register(
    {
      organizationName: "Isolation B",
      firstName: "Bea",
      lastName: "Bee",
      email: `iso-${crypto.randomUUID()}@b.test`,
      password: "Passw0rd!x",
    },
    log,
  );
  B = res.user.organization.id;
  expect(B).not.toBe(D);
  fxD = await mkFixtures(D);
  fxB = await mkFixtures(B);
});

afterAll(async () => {
  for (const [org, f] of [
    [D, fxD],
    [B, fxB],
  ] as const) {
    if (!f) continue;
    await q(org, sql`delete from sales_orders where internal_reference = 'iso-test'`).catch(
      () => {},
    );
    await q(org, sql`delete from boms where id = ${f.bom}`).catch(() => {});
    await q(org, sql`delete from goods_receipts where id = ${f.gr}`).catch(() => {});
    await q(org, sql`delete from purchase_orders where id = ${f.po}`).catch(() => {});
    await q(org, sql`delete from products where id = ${f.prod}`).catch(() => {});
    await q(org, sql`delete from suppliers where id = ${f.sup}`).catch(() => {});
    await q(org, sql`delete from customers where id = ${f.cust}`).catch(() => {});
    await q(org, sql`delete from warehouses where id = ${f.wh}`).catch(() => {});
  }
});

describe("RLS coverage and visibility", () => {
  test("every table with organization_id has ENABLED+FORCED RLS and a policy (except the documented exempt ones)", async () => {
    const res = rows<{ t: string }>(
      await db.execute(sql`
        select c.relname as t from pg_class c
        join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
        join pg_attribute a on a.attrelid = c.oid and a.attname = 'organization_id' and not a.attisdropped
        where c.relkind = 'r' and not (c.relrowsecurity and c.relforcerowsecurity)
        order by 1`),
    ).map((r) => r.t);
    expect(res.sort()).toEqual(["users"]); // users is the only intentionally exempt tenant-keyed table
  });

  test("under B, no row of any tenant table belongs to Default; every visible row is B's", async () => {
    const tables = rows<{ t: string }>(
      await db.execute(sql`
        select c.relname as t from pg_class c
        join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
        where c.relkind = 'r' and c.relrowsecurity and c.relforcerowsecurity
        order by 1`),
    ).map((r) => r.t);
    expect(tables.length).toBeGreaterThanOrEqual(30);
    // policies exist on each
    const withPolicy = rows<{ t: string }>(
      await db.execute(
        sql`select distinct tablename as t from pg_policies where schemaname='public'`,
      ),
    ).map((r) => r.t);
    expect(tables.filter((t) => !withPolicy.includes(t))).toEqual([]);

    const offenders: string[] = [];
    let defaultSawRows = 0;
    for (const t of tables) {
      const tbl = sql.raw(`"${t}"`);
      const [b] = await q<{ foreign_default: string; foreign_other: string; total: string }>(
        B,
        sql`select count(*) filter (where organization_id = ${D}) as foreign_default,
                   count(*) filter (where organization_id is distinct from ${B}) as foreign_other,
                   count(*) as total from ${tbl}`,
      );
      if (Number(b!.foreign_default) !== 0 || Number(b!.foreign_other) !== 0)
        offenders.push(`${t}: default=${b!.foreign_default} nonB=${b!.foreign_other}`);
      const [d] = await q<{ total: string }>(D, sql`select count(*) as total from ${tbl}`);
      defaultSawRows += Number(d!.total);
    }
    expect(offenders).toEqual([]);
    expect(defaultSawRows).toBeGreaterThan(0); // sanity: Default really has data to leak
  });
});

describe("no tenant context", () => {
  const url = process.env.DATABASE_URL!;
  const rejects = async (fn: () => Promise<unknown>) => {
    let err: unknown;
    try {
      await fn();
    } catch (e) {
      err = e;
    }
    expect(err).toBeDefined();
  };
  const orphanCount = () =>
    q<{ n: string }>(D, sql`select count(*) n from warehouses where name = 'iso-orphan'`);

  test("insert on a fresh connection fails", async () => {
    const c = postgres(url, { max: 1, onnotice: () => {} });
    try {
      await rejects(async () => void (await c`insert into warehouses(name) values ('iso-orphan')`));
    } finally {
      await c.end();
    }
    expect((await orphanCount())[0]!.n).toBe("0");
  });

  test("insert on a pooled connection that previously served a tenant fails (empty-string setting)", async () => {
    const c = postgres(url, { max: 1, onnotice: () => {} });
    try {
      await c.begin(async (tx) => {
        await tx`select set_config('app.org_id', ${B}, true)`;
        await tx`select 1`;
      });
      // same single connection, outside any transaction/tenant: setting is now '' (not unset)
      const [{ s }] = await c`select current_setting('app.org_id', true) as s`;
      expect(s === "" || s === null).toBe(true);
      await rejects(async () => void (await c`insert into warehouses(name) values ('iso-orphan')`));
      expect(await c`select count(*)::int as n from warehouses`).toEqual([{ n: 0 }]);
    } finally {
      await c.end();
    }
    expect((await orphanCount())[0]!.n).toBe("0");
  });

  test("under B, inserting a row explicitly stamped with Default's organization_id is rejected by RLS", async () => {
    const code = await failsWith(B, () =>
      db.execute(sql`insert into warehouses(name, organization_id) values ('iso-forged', ${D})`),
    );
    expect(code).toBe("42501");
  });
});

describe("cross-tenant references are rejected", () => {
  const FK = "23503";

  test("raw: sales_orders -> Default customer / warehouse", async () => {
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into sales_orders(so_number, customer_id, warehouse_id, order_date)
                       values ('ISO-X1', ${fxD.cust}, ${fxB.wh}, now())`),
      ),
    ).toBe(FK);
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into sales_orders(so_number, customer_id, warehouse_id, order_date)
                       values ('ISO-X2', ${fxB.cust}, ${fxD.wh}, now())`),
      ),
    ).toBe(FK);
  });

  test("raw: sales_order_items -> Default product / Default order", async () => {
    const [so] = await q<{ id: string }>(
      B,
      sql`insert into sales_orders(so_number, customer_id, warehouse_id, order_date, internal_reference)
          values (${"ISO-" + crypto.randomUUID()}, ${fxB.cust}, ${fxB.wh}, now(), 'iso-test') returning id`,
    );
    const [dso] = await q<{ id: string }>(
      D,
      sql`insert into sales_orders(so_number, customer_id, warehouse_id, order_date, internal_reference)
          values (${"ISO-" + crypto.randomUUID()}, ${fxD.cust}, ${fxD.wh}, now(), 'iso-test') returning id`,
    );
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into sales_order_items(sales_order_id, product_id, unit, quantity_ordered)
                       values (${so!.id}, ${fxD.prod}, 'pcs', 1)`),
      ),
    ).toBe(FK);
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into sales_order_items(sales_order_id, product_id, unit, quantity_ordered)
                       values (${dso!.id}, ${fxB.prod}, 'pcs', 1)`),
      ),
    ).toBe(FK);
  });

  test("raw: inventory and stock_movements -> Default product / warehouse", async () => {
    expect(
      await failsWith(B, () =>
        db.execute(
          sql`insert into inventory(product_id, warehouse_id, quantity) values (${fxD.prod}, ${fxB.wh}, 1)`,
        ),
      ),
    ).toBe(FK);
    expect(
      await failsWith(B, () =>
        db.execute(
          sql`insert into inventory(product_id, warehouse_id, quantity) values (${fxB.prod}, ${fxD.wh}, 1)`,
        ),
      ),
    ).toBe(FK);
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into stock_movements(movement_number, product_id, warehouse_id, type, quantity, reference_type)
                       values ('ISO-MOV', ${fxD.prod}, ${fxB.wh}, 'adjustment', 1, 'manual')`),
      ),
    ).toBe(FK);
  });

  test("raw: purchase_orders / purchase_order_items -> Default supplier / product / PO", async () => {
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into purchase_orders(po_number, supplier_id, warehouse_id, order_date)
                       values ('ISO-PX', ${fxD.sup}, ${fxB.wh}, now())`),
      ),
    ).toBe(FK);
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into purchase_order_items(purchase_order_id, product_id, unit, quantity_ordered)
                       values (${fxB.po}, ${fxD.prod}, 'pcs', 1)`),
      ),
    ).toBe(FK);
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into purchase_order_items(purchase_order_id, product_id, unit, quantity_ordered)
                       values (${fxD.po}, ${fxB.prod}, 'pcs', 1)`),
      ),
    ).toBe(FK);
  });

  test("raw: goods_receipts / goods_receipt_items -> Default PO / warehouse / product / receipt", async () => {
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into goods_receipts(gr_number, purchase_order_id, warehouse_id, received_date)
                       values ('ISO-GX', ${fxD.po}, ${fxB.wh}, current_date)`),
      ),
    ).toBe(FK);
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into goods_receipt_items(goods_receipt_id, purchase_order_item_id, product_id, quantity_received)
                       values (${fxB.gr}, ${fxB.poi}, ${fxD.prod}, 1)`),
      ),
    ).toBe(FK);
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into goods_receipt_items(goods_receipt_id, purchase_order_item_id, product_id, quantity_received)
                       values (${fxD.gr}, ${fxB.poi}, ${fxB.prod}, 1)`),
      ),
    ).toBe(FK);
  });

  test("raw: goods_receipt_items.purchase_order_item_id pointing at Default's PO item (plain FK today)", async () => {
    // Real gap if this succeeds: purchase_order_item_id is a plain FK, so a B receipt line can
    // reference Default's PO line. Rolled back via the thrown sentinel either way.
    let accepted = false;
    await withOrg(B, async () => {
      try {
        await db.transaction(async (tx) => {
          await tx.execute(sql`insert into goods_receipt_items(goods_receipt_id, purchase_order_item_id, product_id, quantity_received)
                               values (${fxB.gr}, ${fxD.poi}, ${fxB.prod}, 1)`);
          accepted = true;
          throw new Error("rollback");
        });
      } catch {
        /* rolled back */
      }
    });
    expect(accepted).toBe(false);
  });

  test("raw: boms / bom_components -> Default product / bom", async () => {
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into boms(finished_good_product_id) values (${fxD.prod})`),
      ),
    ).toBe(FK);
    const unitB = (await q<{ id: string }>(B, sql`select id from units limit 1`))[0]!.id;
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into bom_components(bom_id, raw_material_product_id, quantity, unit_id)
                       values (${fxB.bom}, ${fxD.prod}, 1, ${unitB})`),
      ),
    ).toBe(FK);
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into bom_components(bom_id, raw_material_product_id, quantity, unit_id)
                       values (${fxD.bom}, ${fxB.prod}, 1, ${unitB})`),
      ),
    ).toBe(FK);
  });

  test("service: createSalesOrder under B with Default's customer / warehouse / product is rejected", async () => {
    await expect(
      withOrg(B, () =>
        createSalesOrder(
          soInput({ customerId: fxD.cust, warehouseId: fxB.wh, productId: fxB.prod }),
          undefined,
        ),
      ),
    ).rejects.toThrow();
    await expect(
      withOrg(B, () =>
        createSalesOrder(
          soInput({ customerId: fxB.cust, warehouseId: fxD.wh, productId: fxB.prod }),
          undefined,
        ),
      ),
    ).rejects.toThrow();
    await expect(
      withOrg(B, () =>
        createSalesOrder(
          soInput({ customerId: fxB.cust, warehouseId: fxB.wh, productId: fxD.prod }),
          undefined,
        ),
      ),
    ).rejects.toThrow();
    expect(
      (
        await q<{ n: string }>(
          D,
          sql`select count(*) n from sales_orders where customer_id = ${fxD.cust} and internal_reference is distinct from 'iso-test'`,
        )
      )[0]!.n,
    ).toBe("0");
    expect(
      (
        await q<{ n: string }>(
          B,
          sql`select count(*) n from sales_orders where internal_reference is distinct from 'iso-test'`,
        )
      )[0]!.n,
    ).toBe("0");
  });

  test("service: recordStockMovement under B with Default's product / warehouse is rejected, no inventory written", async () => {
    for (const [productId, warehouseId] of [
      [fxD.prod, fxB.wh],
      [fxB.prod, fxD.wh],
      [fxD.prod, fxD.wh],
    ] as const) {
      await expect(
        withOrg(B, () =>
          recordStockMovement({
            productId,
            warehouseId,
            type: "adjustment",
            quantity: 5,
            referenceType: "manual",
          }),
        ),
      ).rejects.toThrow();
    }
    expect(
      (
        await q<{ n: string }>(
          D,
          sql`select count(*) n from inventory where product_id = ${fxD.prod}`,
        )
      )[0]!.n,
    ).toBe("0");
    expect((await q<{ n: string }>(B, sql`select count(*) n from inventory`))[0]!.n).toBe("0");
  });

  test("REPORT: non-composite FKs between tenant-keyed tables (can still cross tenants)", async () => {
    const list = rows<{ tbl: string; con: string; cols: string; ref: string }>(
      await db.execute(sql`
        select c.conrelid::regclass::text as tbl, c.conname as con,
               (select string_agg(a.attname, ',') from pg_attribute a where a.attrelid = c.conrelid and a.attnum = any(c.conkey)) as cols,
               c.confrelid::regclass::text as ref
        from pg_constraint c
        where c.contype = 'f'
          and exists (select 1 from pg_attribute a where a.attrelid = c.conrelid and a.attname = 'organization_id' and not a.attisdropped)
          and exists (select 1 from pg_attribute a where a.attrelid = c.confrelid and a.attname = 'organization_id' and not a.attisdropped)
          and not exists (select 1 from pg_attribute a where a.attrelid = c.conrelid and a.attnum = any(c.conkey) and a.attname = 'organization_id')
        order by 1, 2`),
    );
    console.log(
      `NON-COMPOSITE TENANT FKs (${list.length}):\n` +
        list.map((r) => `  ${r.tbl}(${r.cols}) -> ${r.ref}  [${r.con}]`).join("\n"),
    );
    expect(Array.isArray(list)).toBe(true); // informational: listing, not failing
  });
});

describe("per-org document numbering", () => {
  test("both orgs can each create sales orders; a number used in Default can be reused in B", async () => {
    const a = await withOrg(D, () =>
      createSalesOrder(
        {
          ...soInput({ customerId: fxD.cust, warehouseId: fxD.wh, productId: fxD.prod }),
          internalReference: "iso-test",
        },
        undefined,
      ),
    );
    const b = await withOrg(B, () =>
      createSalesOrder(
        {
          ...soInput({ customerId: fxB.cust, warehouseId: fxB.wh, productId: fxB.prod }),
          internalReference: "iso-test",
        },
        undefined,
      ),
    );
    expect(a.soNumber).toBeTruthy();
    expect(b.soNumber).toBeTruthy();
    // B numbers independently of Default: B's 2nd order is B's 1st + 1 regardless of Default's counter
    const b2 = await withOrg(B, () =>
      createSalesOrder(
        {
          ...soInput({ customerId: fxB.cust, warehouseId: fxB.wh, productId: fxB.prod }),
          internalReference: "iso-test",
        },
        undefined,
      ),
    );
    expect(b2.soNumber).not.toBe(b.soNumber);
    // DB-level: identical so_number allowed across orgs
    await q(
      B,
      sql`insert into sales_orders(so_number, customer_id, warehouse_id, order_date, internal_reference)
                   values (${a.soNumber}, ${fxB.cust}, ${fxB.wh}, now(), 'iso-test')`,
    );
    // ...but not twice within one org
    expect(
      await failsWith(B, () =>
        db.execute(sql`insert into sales_orders(so_number, customer_id, warehouse_id, order_date)
                       values (${a.soNumber}, ${fxB.cust}, ${fxB.wh}, now())`),
      ),
    ).toBe("23505");
  });
});

describe("settings", () => {
  test("B updating company settings does not change Default's", async () => {
    const before = await withOrg(D, () => getCompanySettings());
    await withOrg(B, () =>
      updateCompanySettings({
        companyName: "Isolation B Co",
        email: "b@b.test",
        phone: "123",
        website: "",
        taxId: "",
        addressLine1: "1 B St",
        addressLine2: "",
        city: "C",
        state: "S",
        country: "IN",
        postalCode: "1",
      }),
    );
    const afterD = await withOrg(D, () => getCompanySettings());
    const afterB = await withOrg(B, () => getCompanySettings());
    expect(afterB.companyName).toBe("Isolation B Co");
    expect(afterD).toEqual(before);
    expect(afterD.companyName).not.toBe("Isolation B Co");
  });
});

describe("connection reuse", () => {
  test("50 concurrent alternating Default/B reads only ever see their own org", async () => {
    const results = await Promise.all(
      Array.from({ length: 50 }, (_, i) => {
        const org = i % 2 === 0 ? D : B;
        return withOrg(org, async () => {
          await db.execute(sql`select pg_sleep(0.01)`);
          const seen = rows<{ o: string }>(
            await db.execute(sql`select distinct organization_id::text as o from units`),
          );
          const cur = rows<{ o: string }>(
            await db.execute(sql`select current_setting('app.org_id') as o`),
          );
          return { org, seen: seen.map((r) => r.o), cur: cur[0]!.o };
        });
      }),
    );
    for (const r of results) {
      expect(r.cur).toBe(r.org);
      expect(r.seen).toEqual([r.org]);
    }
  });
});

describe("webhooks", () => {
  test("an event emitted under B is delivered only to B's webhooks, and logged only in B", async () => {
    const hits: string[] = [];
    const server = Bun.serve({
      port: 0,
      fetch(req) {
        hits.push(new URL(req.url).pathname);
        return new Response("ok");
      },
    });
    const event = "iso.test";
    const mk = (org: string, path: string) =>
      q<{ id: string }>(
        org,
        sql`insert into webhooks(name, url, events, retry_attempts, timeout)
            values (${"iso-" + path}, ${`http://localhost:${server.port}/${path}`}, ${JSON.stringify([event])}::jsonb, 0, 5) returning id`,
      ).then((r) => r[0]!.id);
    const wD = await mk(D, "default");
    const wB = await mk(B, "b");
    try {
      await withOrg(B, async () => dispatchWebhookEvent(event, { hello: "b" }));
      const deadline = Date.now() + 5000;
      while (Date.now() < deadline) {
        const [r] = await q<{ n: string }>(
          B,
          sql`select count(*) n from webhook_deliveries where webhook_id = ${wB}`,
        );
        if (Number(r!.n) >= 1) break;
        await Bun.sleep(50);
      }
      await Bun.sleep(200); // give a wrongly-routed delivery time to show up
      expect(hits).toEqual(["/b"]);
      expect(
        (
          await q<{ n: string }>(
            B,
            sql`select count(*) n from webhook_deliveries where webhook_id = ${wB}`,
          )
        )[0]!.n,
      ).toBe("1");
      expect(
        (
          await q<{ n: string }>(
            D,
            sql`select count(*) n from webhook_deliveries where webhook_id = ${wD}`,
          )
        )[0]!.n,
      ).toBe("0");
      expect(
        (
          await q<{ n: string }>(
            D,
            sql`select count(*) n from webhook_deliveries where event = ${event}`,
          )
        )[0]!.n,
      ).toBe("0");
    } finally {
      await q(D, sql`delete from webhooks where id = ${wD}`);
      await q(B, sql`delete from webhooks where id = ${wB}`);
      server.stop(true);
    }
  });

  test("an event emitted outside any tenant context is dropped, not delivered", async () => {
    const hits: string[] = [];
    const server = Bun.serve({
      port: 0,
      fetch: (req) => (hits.push(new URL(req.url).pathname), new Response("ok")),
    });
    const id = (
      await q<{ id: string }>(
        D,
        sql`insert into webhooks(name, url, events, retry_attempts) values ('iso-drop', ${`http://localhost:${server.port}/x`}, '["iso.drop"]'::jsonb, 0) returning id`,
      )
    )[0]!.id;
    try {
      dispatchWebhookEvent("iso.drop", {});
      await Bun.sleep(300);
      expect(hits).toEqual([]);
    } finally {
      await q(D, sql`delete from webhooks where id = ${id}`);
      server.stop(true);
    }
  });
});

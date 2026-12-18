import type { FastifyReply, FastifyRequest } from "fastify";
import { sql } from "drizzle-orm";
import { db } from "@wareflow/db";
import { ApiResponse, HTTP_STATUS } from "@/core";

export interface InboxItem {
  id: string;
  kind: "out_of_stock" | "low_stock" | "so_overdue" | "so_to_ship" | "po_late";
  severity: "critical" | "warning" | "info";
  title: string;
  body: string;
  href: string;
  at: string;
}

const LIMIT = 30;

/**
 * "Needs attention" feed, derived live from operational data — no notifications
 * table. ponytail: recomputed per request; add a table + jobs if it needs history or push.
 */
export async function getInboxController(
  _request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const rows = await db.execute<{
    id: string;
    kind: InboxItem["kind"];
    title: string;
    body: string;
    href: string;
    at: Date | string;
  }>(sql`
    (
      SELECT 'stock-' || i.id AS id,
             CASE WHEN i.quantity = 0 THEN 'out_of_stock' ELSE 'low_stock' END AS kind,
             p.name AS title,
             CASE WHEN i.quantity = 0 THEN 'Out of stock in ' || w.name
                  ELSE i.quantity || ' left in ' || w.name || ' (min ' || p.reorder_level || ')' END AS body,
             '/dashboard/inventory/stock-overview/' || p.id AS href,
             i.updated_at AS at
      FROM inventory i
      JOIN products p ON p.id = i.product_id AND p.deleted_at IS NULL
      JOIN warehouses w ON w.id = i.warehouse_id
      WHERE i.quantity <= p.reorder_level AND p.reorder_level > 0
    )
    UNION ALL
    (
      SELECT 'so-' || so.id,
             CASE WHEN so.expected_delivery_date < now() THEN 'so_overdue' ELSE 'so_to_ship' END,
             so.so_number || ' · ' || c.name,
             CASE WHEN so.expected_delivery_date < now()
                  THEN 'Delivery overdue since ' || to_char(so.expected_delivery_date, 'DD Mon')
                  ELSE 'Confirmed and waiting to ship' END,
             '/dashboard/sales/orders/' || so.id,
             coalesce(so.expected_delivery_date, so.updated_at)
      FROM sales_orders so
      JOIN customers c ON c.id = so.customer_id
      WHERE so.deleted_at IS NULL AND so.status IN ('confirmed', 'partially_delivered')
    )
    UNION ALL
    (
      SELECT 'po-' || po.id, 'po_late',
             po.po_number || ' · ' || s.name,
             'Expected ' || to_char(po.expected_date, 'DD Mon') || ', not fully received',
             '/dashboard/purchases/purchase-orders/' || po.id,
             po.expected_date
      FROM purchase_orders po
      JOIN suppliers s ON s.id = po.supplier_id
      WHERE po.deleted_at IS NULL AND po.status IN ('sent', 'partially_received') AND po.expected_date < now()
    )
    ORDER BY at DESC
    LIMIT ${LIMIT}
  `);

  const severity: Record<InboxItem["kind"], InboxItem["severity"]> = {
    out_of_stock: "critical",
    so_overdue: "critical",
    low_stock: "warning",
    po_late: "warning",
    so_to_ship: "info",
  };

  const items: InboxItem[] = [...rows].map((r) => ({
    ...r,
    severity: severity[r.kind],
    at: new Date(r.at).toISOString(),
  }));
  reply.status(HTTP_STATUS.OK).send(ApiResponse.ok(items));
}

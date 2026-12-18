import { z } from "zod";

export const TREND_MONTH_OPTIONS = [3, 6, 12] as const;

export const dashboardQuerySchema = z.object({
  /** Inclusive start of the KPI window; defaults to 30 days back. */
  from: z.coerce.date().optional(),
  /** Inclusive end of the KPI window; defaults to today. */
  to: z.coerce.date().optional(),
  months: z.coerce
    .number()
    .int()
    .refine(
      (m): m is (typeof TREND_MONTH_OPTIONS)[number] =>
        TREND_MONTH_OPTIONS.includes(m as 3 | 6 | 12),
      {
        message: `months must be one of ${TREND_MONTH_OPTIONS.join(", ")}`,
      },
    )
    .optional(),
});

export type DashboardQuery = z.infer<typeof dashboardQuerySchema>;

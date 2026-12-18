import type { IdConfiguration } from "@/types/id-configuration";

function getDateStr(dateFormat: string | null): string {
  const now = new Date();
  const y = now.getFullYear().toString();
  const m = (now.getMonth() + 1).toString().padStart(2, "0");
  const d = now.getDate().toString().padStart(2, "0");
  switch (dateFormat) {
    case "YYYY":
      return y;
    case "YYYYMM":
      return y + m;
    case "YYYYMMDD":
      return y + m + d;
    case "DDMMYYYY":
      return d + m + y;
    default:
      return y + m + d;
  }
}

export function buildPreviewId(
  config: Partial<
    Pick<
      IdConfiguration,
      | "prefix"
      | "separator"
      | "format"
      | "counterDigits"
      | "startingCounter"
      | "dateFormat"
      | "randomLength"
    >
  >,
): string {
  const sep = !config.separator || config.separator === "none" ? "" : config.separator;
  const digits = config.counterDigits ?? 6;
  const start = config.startingCounter ?? 1;
  const counter = start.toString().padStart(digits, "0");
  const dateStr = getDateStr(config.dateFormat ?? null);
  const rLen = config.randomLength ?? 6;
  const random = "4".repeat(rLen);
  const prefix = config.prefix ?? "";

  switch (config.format) {
    case "counter_only":
      return counter;
    case "prefix_counter":
      return prefix ? [prefix, counter].join(sep) : counter;
    case "prefix_date_counter":
      return prefix ? [prefix, dateStr, counter].join(sep) : [dateStr, counter].join(sep);
    case "prefix_random":
      return prefix ? [prefix, random].join(sep) : random;
    case "prefix_date_random":
      return prefix ? [prefix, dateStr, random].join(sep) : [dateStr, random].join(sep);
    default:
      return prefix ? [prefix, counter].join(sep) : counter;
  }
}

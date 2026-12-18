export interface IdConfig {
  isEnabled: boolean;
  prefix: string;
  separator: string;
  format: string;
  counterDigits: number;
  startingCounter: number;
  currentCounter: number;
  dateFormat: string | null;
  randomLength: number | null;
}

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

export function generateId(config: IdConfig): string {
  if (!config.isEnabled) return "";
  const sep = config.separator === "none" ? "" : config.separator;
  const counter = config.currentCounter.toString().padStart(config.counterDigits, "0");
  const dateStr = getDateStr(config.dateFormat);
  const rLen = config.randomLength ?? 6;
  const random = Math.floor(Math.random() * Math.pow(10, rLen))
    .toString()
    .padStart(rLen, "0");
  const prefix = config.prefix;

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

export function previewId(
  config: Omit<IdConfig, "currentCounter"> & { currentCounter?: number },
): string {
  return generateId({
    ...config,
    isEnabled: true,
    currentCounter: config.currentCounter ?? config.startingCounter,
  });
}

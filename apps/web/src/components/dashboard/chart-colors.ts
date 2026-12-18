/**
 * Chart colors — deliberately NOT the themeable brand palette: series identity
 * must stay stable when a user switches the app theme. Every set below was run
 * through the colorblind/contrast checks on a white card surface.
 */

/** Two-series categorical (sales vs purchases): adjacent CVD ΔE 24.7, normal-vision 33.6. */
export const SERIES = {
  primary: "#2a78d6",
  secondary: "#eb6834",
} as const;

/**
 * Ordinal ramp for the sales-order pipeline (draft → delivered): one hue,
 * monotone lightness, every adjacent step ≥ 0.06 ΔL.
 */
export const PIPELINE_RAMP = ["#86b6ef", "#5598e7", "#2a78d6", "#1c5cab"] as const;

/**
 * Stock status. Red↔green sit in the CVD warn band, so these are only ever
 * shown WITH a visible text label (legend rows, badges) — never color alone.
 */
export const STATUS = {
  inStock: "#1baf7a",
  lowStock: "#eda100",
  outOfStock: "#e34948",
} as const;

/** Non-data ink: cancelled/neutral marks, hairline grid, axis text. */
export const NEUTRAL = "#94a3b8";
export const GRID = "#e2e8f0";
export const AXIS_TEXT = "#64748b";

export function compactNumber(value: number): string {
  return new Intl.NumberFormat(undefined, {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

/** Rounds up to a readable axis maximum (1, 2, 2.5 or 5 × a power of ten). */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const magnitude = 10 ** exponent;
  const fraction = value / magnitude;
  const nice =
    fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * magnitude;
}

/** Bar path with rounded top corners only — the data end is round, the baseline is flat. */
export function barPath(x: number, y: number, width: number, height: number, radius = 4): string {
  const r = Math.max(0, Math.min(radius, width / 2, height));
  const bottom = y + height;
  return [
    `M${x},${bottom}`,
    `L${x},${y + r}`,
    `Q${x},${y} ${x + r},${y}`,
    `L${x + width - r},${y}`,
    `Q${x + width},${y} ${x + width},${y + r}`,
    `L${x + width},${bottom}`,
    "Z",
  ].join(" ");
}

/** Sparkline geometry: a polyline over the values plus the area under it. */
export function sparkGeometry(
  values: number[],
  width: number,
  height: number,
): { line: string; area: string } | null {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);
  const points = values.map((v, i) => {
    const x = i * step;
    const y = height - ((v - min) / span) * (height - 2) - 1;
    return [x, y] as const;
  });
  const line = points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  return { line, area };
}

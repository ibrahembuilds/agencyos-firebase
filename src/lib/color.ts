export const DEFAULT_PRIMARY = "#6657E8";

type Rgb = [number, number, number];

function parseHex(hex: string | null | undefined): Rgb | null {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex ?? "");
  return match ? ([1, 2, 3].map((i) => parseInt(match[i], 16) / 255) as Rgb) : null;
}

export const isHexColor = (value: string) => parseHex(value) !== null;

/** Converts to the "H S% L%" form used by the CSS variables in index.css. */
export function hexToHsl(hex: string): string | null {
  const rgb = parseHex(hex);
  if (!rgb) return null;

  const [r, g, b] = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta + 6) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
  }

  return `${(h * 60).toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`;
}

/** WCAG relative luminance, from 0 (black) to 1 (white). */
function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Whether white or dark text is easier to read on the given background. */
export function readableTextOn(hex: string): "#ffffff" | "#0b0d17" {
  const rgb = parseHex(hex);
  if (!rgb) return "#ffffff";
  const background = luminance(rgb);
  const onWhite = 1.05 / (background + 0.05);
  const onDark = (background + 0.05) / (luminance(parseHex("#0b0d17")!) + 0.05);
  // Prefer white until it drops below the 3:1 contrast needed for buttons.
  return onWhite >= 3 || onWhite >= onDark ? "#ffffff" : "#0b0d17";
}

/** Applies the agency color to the whole page, including dialogs and menus. */
export function applyBrandColor(hex: string | null | undefined): void {
  const color = hex && isHexColor(hex) ? hex : DEFAULT_PRIMARY;
  const root = document.documentElement.style;
  root.setProperty("--primary", hexToHsl(color));
  root.setProperty("--ring", hexToHsl(color));
  root.setProperty("--primary-foreground", hexToHsl(readableTextOn(color)));
}

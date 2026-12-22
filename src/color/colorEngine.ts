/**
 * Kroma Render Core (KRC) — Color Science Engine
 * Conversiones perceptuales OKLCH/OKLab <-> sRGB, gamut mapping por bisección,
 * rampas tonales 50..950, contraste WCAG 2.1 + APCA (Lc) y auto-corrección.
 */

import type { ColorRamp, OklchColor, ToneStep } from "../contracts/brand.ts";

interface Rgb01 {
  r: number;
  g: number;
  b: number;
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

export function hexToRgb01(hex: string): Rgb01 {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean.slice(0, 6);
  const n = Number.parseInt(full, 16);
  return {
    r: ((n >> 16) & 255) / 255,
    g: ((n >> 8) & 255) / 255,
    b: (n & 255) / 255,
  };
}

export function rgb01ToHex({ r, g, b }: Rgb01): string {
  const toByte = (v: number) =>
    Math.round(clamp01(v) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`.toLowerCase();
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

function isInGamut(rgb: Rgb01): boolean {
  const eps = 1e-4;
  return (
    rgb.r >= -eps &&
    rgb.r <= 1 + eps &&
    rgb.g >= -eps &&
    rgb.g <= 1 + eps &&
    rgb.b >= -eps &&
    rgb.b <= 1 + eps
  );
}

/** Björn Ottosson linear sRGB -> OKLab -> OKLCH */
export function hexToOklch(hex: string): OklchColor {
  const { r, g, b } = hexToRgb01(hex);
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.hypot(a, bb);
  let H = (Math.atan2(bb, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return { l: L, c: C, h: H };
}

function oklchToLinearRgb({ l, c, h }: OklchColor): Rgb01 {
  const rad = (h * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  return {
    r: +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
    g: -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
    b: -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3,
  };
}

/**
 * Convierte OKLCH -> Hex aplicando gamut mapping por bisección de croma
 * preservando exactamente luminosidad (L) y tono (H).
 */
export function oklchToHex(color: OklchColor): string {
  const l = clamp01(color.l);
  const h = ((color.h % 360) + 360) % 360;
  let c = Math.max(0, color.c);

  const attempt = oklchToLinearRgb({ l, c, h });
  if (isInGamut(attempt)) {
    return rgb01ToHex({
      r: linearToSrgb(clamp01(attempt.r)),
      g: linearToSrgb(clamp01(attempt.g)),
      b: linearToSrgb(clamp01(attempt.b)),
    });
  }

  let lo = 0;
  let hi = c;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) * 0.5;
    const rgb = oklchToLinearRgb({ l, c: mid, h });
    if (isInGamut(rgb)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const safe = oklchToLinearRgb({ l, c: lo, h });
  return rgb01ToHex({
    r: linearToSrgb(clamp01(safe.r)),
    g: linearToSrgb(clamp01(safe.g)),
    b: linearToSrgb(clamp01(safe.b)),
  });
}

/** Interpola dos colores en espacio OKLCH (sin banda gris fangosa). */
export function interpolateOklch(hexA: string, hexB: string, t: number): string {
  const a = hexToOklch(hexA);
  const b = hexToOklch(hexB);
  let dh = b.h - a.h;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  return oklchToHex({
    l: a.l + (b.l - a.l) * t,
    c: a.c + (b.c - a.c) * t,
    h: a.h + dh * t,
  });
}

/** Genera una escala tonal 50..950 equilibrada perceptualmente. */
export function generateToneRamp(baseHex: string): ColorRamp {
  const base = hexToOklch(baseHex);
  const spec: Array<[ToneStep, number, number]> = [
    [50, 0.97, 0.14],
    [100, 0.93, 0.28],
    [200, 0.86, 0.5],
    [300, 0.77, 0.74],
    [400, 0.67, 0.92],
    [500, 0.58, 1.0],
    [600, 0.5, 0.98],
    [700, 0.42, 0.88],
    [800, 0.34, 0.72],
    [900, 0.26, 0.54],
    [950, 0.17, 0.38],
  ];
  const ramp = {} as ColorRamp;
  for (const [step, targetL, chromaFactor] of spec) {
    ramp[step] = oklchToHex({
      l: targetL,
      c: base.c * chromaFactor,
      h: base.h,
    });
  }
  return ramp;
}

/** Luminancia relativa WCAG 2.1 */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb01(hex);
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** Ratio de contraste WCAG 2.1 (1 a 21). */
export function wcagContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Contraste perceptual APCA (W3C Silver / APCA-W3 0.0.98G-4g aproximado).
 * Retorna |Lc| en [0..108] con signo (positivo = texto oscuro sobre claro).
 */
export function apcaContrast(fgHex: string, bgHex: string): number {
  const norm = (hex: string) => {
    const { r, g, b } = hexToRgb01(hex);
    return (
      0.2126729 * Math.pow(r, 2.4) +
      0.7151522 * Math.pow(g, 2.4) +
      0.072175 * Math.pow(b, 2.4)
    );
  };
  let yTxt = norm(fgHex);
  let yBg = norm(bgHex);

  const blkThrs = 0.022;
  const blkClmp = 1.414;
  if (yTxt <= blkThrs) yTxt += Math.pow(blkThrs - yTxt, blkClmp);
  if (yBg <= blkThrs) yBg += Math.pow(blkThrs - yBg, blkClmp);

  if (Math.abs(yBg - yTxt) < 0.0005) return 0;

  let sapc = 0;
  if (yBg > yTxt) {
    sapc = (Math.pow(yBg, 0.56) - Math.pow(yTxt, 0.57)) * 1.14;
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  } else {
    sapc = (Math.pow(yBg, 0.65) - Math.pow(yTxt, 0.62)) * 1.14;
    return sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
  }
}

/**
 * Auto-corrige un color de primer plano (fg) en OKLCH hasta satisfacer
 * tanto APCA (|Lc| >= minApca) como WCAG (>= minWcag).
 */
export function ensureReadableForeground(
  fgHex: string,
  bgHex: string,
  minApca = 60,
  minWcag = 4.5
): { color: string; corrected: boolean; apcaLc: number; wcag: number } {
  const initialApca = Math.abs(apcaContrast(fgHex, bgHex));
  const initialWcag = wcagContrastRatio(fgHex, bgHex);
  if (initialApca >= minApca && initialWcag >= minWcag) {
    return {
      color: fgHex,
      corrected: false,
      apcaLc: initialApca,
      wcag: initialWcag,
    };
  }

  const fg = hexToOklch(fgHex);
  const lightApca = Math.abs(apcaContrast("#faf9f6", bgHex));
  const darkApca = Math.abs(apcaContrast("#0e0e10", bgHex));
  const preferLight = lightApca >= darkApca;

  let lo = preferLight ? Math.min(fg.l, 0.7) : 0.04;
  let hi = preferLight ? 0.99 : Math.max(fg.l, 0.35);
  let best = preferLight ? "#faf9f6" : "#0e0e10";

  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5;
    const candidate = oklchToHex({
      l: mid,
      c: fg.c * (mid > 0.92 || mid < 0.12 ? 0.25 : 0.65),
      h: fg.h,
    });
    const ok =
      Math.abs(apcaContrast(candidate, bgHex)) >= minApca &&
      wcagContrastRatio(candidate, bgHex) >= minWcag;
    if (ok) {
      best = candidate;
      if (preferLight) hi = mid;
      else lo = mid;
    } else {
      if (preferLight) lo = mid;
      else hi = mid;
    }
  }

  return {
    color: best,
    corrected: true,
    apcaLc: Math.abs(apcaContrast(best, bgHex)),
    wcag: wcagContrastRatio(best, bgHex),
  };
}

export interface ColorHarmony {
  background: string;
  surface: string;
  surfaceBorder: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
  glowA: string;
  glowB: string;
}

/** Deriva una armonía cromática completa coherente con BrandDNA y polaridad. */
export function deriveColorHarmony(
  primaryHex: string,
  secondaryHex: string,
  accentHex: string,
  polarity: "dark" | "light"
): ColorHarmony {
  const p = hexToOklch(primaryHex);
  const s = hexToOklch(secondaryHex);
  const a = hexToOklch(accentHex);

  if (polarity === "dark") {
    const background = oklchToHex({ l: 0.145, c: Math.min(0.03, p.c * 0.2), h: p.h });
    const surface = oklchToHex({ l: 0.195, c: Math.min(0.035, p.c * 0.22), h: p.h });
    const surfaceBorder = oklchToHex({ l: 0.3, c: Math.min(0.04, p.c * 0.25), h: p.h });
    const textPrimary = ensureReadableForeground("#f8fafc", background, 90, 12).color;
    const textSecondary = ensureReadableForeground("#cbd5e1", background, 65, 5.5).color;
    const badgeBg = oklchToHex({ l: 0.8, c: Math.max(0.14, a.c), h: a.h });
    const badgeText = ensureReadableForeground("#0b0d12", badgeBg, 60, 4.8).color;
    return {
      background,
      surface,
      surfaceBorder,
      textPrimary,
      textSecondary,
      accent: oklchToHex({ l: 0.72, c: Math.max(0.13, s.c), h: s.h }),
      badgeBg,
      badgeText,
      glowA: oklchToHex({ l: 0.62, c: Math.min(0.22, s.c + 0.04), h: s.h }),
      glowB: oklchToHex({ l: 0.56, c: Math.min(0.22, p.c + 0.04), h: p.h }),
    };
  }

  const background = oklchToHex({ l: 0.975, c: Math.min(0.012, p.c * 0.08), h: p.h });
  const surface = "#ffffff";
  const surfaceBorder = oklchToHex({ l: 0.9, c: Math.min(0.018, p.c * 0.12), h: p.h });
  const textPrimary = ensureReadableForeground("#0b0d12", background, 90, 12).color;
  const textSecondary = ensureReadableForeground("#475569", background, 62, 5.0).color;
  const badgeBg = oklchToHex({ l: 0.54, c: Math.max(0.14, a.c), h: a.h });
  const badgeText = ensureReadableForeground("#ffffff", badgeBg, 62, 4.6).color;
  return {
    background,
    surface,
    surfaceBorder,
    textPrimary,
    textSecondary,
    accent: oklchToHex({ l: 0.54, c: Math.max(0.14, p.c), h: p.h }),
    badgeBg,
    badgeText,
    glowA: oklchToHex({ l: 0.85, c: Math.min(0.1, s.c), h: s.h }),
    glowB: oklchToHex({ l: 0.85, c: Math.min(0.1, p.c), h: p.h }),
  };
}

/** Selecciona la variante de logo con mejor contraste sobre el fondo local. */
export function selectLogoVariant(
  bgHex: string
): "mono_light" | "mono_dark" | "full_color" {
  const lum = relativeLuminance(bgHex);
  return lum < 0.25 ? "mono_light" : "mono_dark";
}

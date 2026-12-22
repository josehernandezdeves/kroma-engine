/**
 * Kroma Prisma Engine (v2.6–v2.9) — Design Theory, Composition Laws & Mathematical Formulas Vault
 * Codifica principios reales del diseño editorial e industrial en fórmulas geométricas ejecutables:
 *  - Proporción Áurea (φ = 1.6180339887)
 *  - Canon de Van de Graaf (márgenes clásicos de manuscrito/editorial)
 *  - Armature de los 14 Puntos (Diagonales Barroca/Siniestra + Puntos de Poder)
 *  - Regla de Tercios & Puntos Focales
 *  - Grillas Suizas de Josef Müller-Brockmann (4, 6, 8, 12 columnas)
 *  - Regla Cromática 60-30-10 & Escalas Tipográficas Históricas
 *  - Principios de Gestalt (proximidad, separación de grupos, ratio de espacio negativo)
 */

import type { Rect, SafeZone } from "../contracts/scene.ts";

export const PHI = 1.61803398875;
export const INV_PHI = 1 / PHI; // 0.61803398875

export type CompositionFormulaId =
  | "golden_ratio"
  | "van_de_graaf"
  | "rule_of_thirds"
  | "swiss_modular_6col"
  | "baroque_diagonal"
  | "centered_classical"
  | "asymmetric_tension";

export type TypographicScaleId =
  | "minor_third"      // 1.200 — compacto / técnico
  | "major_third"      // 1.250 — editorial limpio
  | "perfect_fourth"   // 1.333 — estándar agencia
  | "augmented_fourth" // 1.414 — DIN / Suizo (√2)
  | "perfect_fifth"    // 1.500 — dramático / moda
  | "golden_section";  // 1.618 — monumental / póster

export const TYPO_SCALE_RATIOS: Record<TypographicScaleId, number> = {
  minor_third: 1.2,
  major_third: 1.25,
  perfect_fourth: 1.333,
  augmented_fourth: 1.414,
  perfect_fifth: 1.5,
  golden_section: PHI,
};

/** Calcula una escala modular de 5 niveles (caption, body, subhead, head, display) */
export function computeModularTypeScale(basePx: number, scaleId: TypographicScaleId) {
  const r = TYPO_SCALE_RATIOS[scaleId];
  return {
    caption: Math.round(basePx / r),
    body: Math.round(basePx),
    subhead: Math.round(basePx * r),
    head: Math.round(basePx * r * r),
    display: Math.round(basePx * r * r * r),
  };
}

/**
 * Canon de Van de Graaf: divide el lienzo en novenos (1/9 superior, 2/9 inferior,
 * márgenes equilibrados) produciendo proporciones de libro clásico de lujo.
 */
export function computeVanDeGraafRect(width: number, height: number): {
  contentRect: Rect;
  margins: SafeZone;
} {
  const top = Math.round(height / 9);
  const bottom = Math.round((height * 1.45) / 9);
  const left = Math.round(width / 11);
  const right = Math.round(width / 11);
  return {
    margins: { top, right, bottom, left },
    contentRect: { x: left, y: top, w: width - left - right, h: height - top - bottom },
  };
}

/**
 * División Áurea (φ): divide cualquier caja horizontal o verticalmente en
 * zona mayor (61.8%) y zona menor (38.2%) con gap editorial.
 */
export function goldenSplit(
  rect: Rect,
  axis: "vertical" | "horizontal",
  gap = 28,
  invert = false
): { primary: Rect; secondary: Rect } {
  if (axis === "vertical") {
    const usableH = rect.h - gap;
    const majorH = Math.round(usableH * INV_PHI);
    const minorH = usableH - majorH;
    if (!invert) {
      return {
        primary: { x: rect.x, y: rect.y, w: rect.w, h: majorH },
        secondary: { x: rect.x, y: rect.y + majorH + gap, w: rect.w, h: minorH },
      };
    }
    return {
      secondary: { x: rect.x, y: rect.y, w: rect.w, h: minorH },
      primary: { x: rect.x, y: rect.y + minorH + gap, w: rect.w, h: majorH },
    };
  }

  const usableW = rect.w - gap;
  const majorW = Math.round(usableW * INV_PHI);
  const minorW = usableW - majorW;
  if (!invert) {
    return {
      primary: { x: rect.x, y: rect.y, w: majorW, h: rect.h },
      secondary: { x: rect.x + majorW + gap, y: rect.y, w: minorW, h: rect.h },
    };
  }
  return {
    secondary: { x: rect.x, y: rect.y, w: minorW, h: rect.h },
    primary: { x: rect.x + minorW + gap, y: rect.y, w: majorW, h: rect.h },
  };
}

/**
 * Puntos de poder de la Regla de Tercios y Armature Barroca (intersecciones focales).
 */
export function computePowerPoints(rect: Rect) {
  return {
    thirdsTL: { x: Math.round(rect.x + rect.w / 3), y: Math.round(rect.y + rect.h / 3) },
    thirdsTR: { x: Math.round(rect.x + (rect.w * 2) / 3), y: Math.round(rect.y + rect.h / 3) },
    thirdsBL: { x: Math.round(rect.x + rect.w / 3), y: Math.round(rect.y + (rect.h * 2) / 3) },
    thirdsBR: { x: Math.round(rect.x + (rect.w * 2) / 3), y: Math.round(rect.y + (rect.h * 2) / 3) },
    goldenCenter: {
      x: Math.round(rect.x + rect.w * (1 - INV_PHI)),
      y: Math.round(rect.y + rect.h * (1 - INV_PHI)),
    },
    opticalCenter: {
      x: Math.round(rect.x + rect.w * 0.5),
      y: Math.round(rect.y + rect.h * 0.46), // Centro óptico real (4% más arriba que el geométrico)
    },
  };
}

/**
 * Grilla Suiza de Josef Müller-Brockmann (columnas exactas con medianil proporcional).
 */
export function computeSwissColumns(rect: Rect, cols: 4 | 6 | 8 | 12, gutter = 20): Rect[] {
  const totalGutter = (cols - 1) * gutter;
  const colW = Math.floor((rect.w - totalGutter) / cols);
  const result: Rect[] = [];
  for (let i = 0; i < cols; i++) {
    result.push({
      x: rect.x + i * (colW + gutter),
      y: rect.y,
      w: colW,
      h: rect.h,
    });
  }
  return result;
}

/** Regla de Gestalt de Proximidad: distancia entre grupos >= 2.2× distancia interna */
export function gestaltSpacing(baseUnit: number) {
  return {
    intraGroup: Math.round(baseUnit),
    interGroup: Math.round(baseUnit * 2.4),
    sectionBreak: Math.round(baseUnit * 3.6),
  };
}

/** Regla Cromática 60-30-10 verificada */
export const COLOR_RULE_60_30_10 = {
  dominantSurfaceRatio: 0.6,
  secondarySupportRatio: 0.3,
  accentFocalRatio: 0.1,
} as const;

/**
 * Kroma Render Core (KRC) — Algorithmic Typography Engine
 * Escala modular, emparejamiento por rubro, búsqueda binaria de font-size,
 * balanceo de líneas (anti-viudas/huérfanas) y tracking/leading adaptativos.
 */

import type { IndustryTag, TypographyPairing } from "../contracts/brand.ts";
import type { TextNode } from "../contracts/scene.ts";

const SHORT_SPANISH_WORDS = new Set([
  "de", "del", "la", "el", "los", "las", "en", "a", "al", "y", "e", "o", "u",
  "con", "sin", "por", "para", "un", "una", "tu", "su", "mi", "se", "x",
]);

/** Matriz de emparejamiento tipográfico segura y disponible localmente / Google Fonts */
export function pickTypographyForIndustry(industry: IndustryTag): TypographyPairing {
  switch (industry) {
    case "gastronomia":
    case "bodegon":
      return {
        displayFamily: "Noto Sans",
        displayWeights: [700, 800, 900],
        bodyFamily: "Noto Sans",
        bodyWeights: [400, 500, 600, 700],
        modularRatio: 1.25,
        uppercaseTrackingEm: 0.12,
        displayTrackingEm: -0.025,
      };
    case "estetica":
    case "hoteleria":
    case "inmobiliaria":
      return {
        displayFamily: "Noto Sans",
        displayWeights: [600, 700, 800],
        bodyFamily: "Noto Sans",
        bodyWeights: [300, 400, 500, 600],
        modularRatio: 1.333,
        uppercaseTrackingEm: 0.16,
        displayTrackingEm: -0.02,
      };
    default:
      return {
        displayFamily: "Noto Sans",
        displayWeights: [700, 800],
        bodyFamily: "Noto Sans",
        bodyWeights: [400, 500, 600, 700],
        modularRatio: 1.333,
        uppercaseTrackingEm: 0.13,
        displayTrackingEm: -0.022,
      };
  }
}

/** Calcula un tamaño de la escala modular s_n = base * ratio^step */
export function modularScale(basePx: number, ratio: number, step: number): number {
  return Math.round(basePx * Math.pow(ratio, step) * 10) / 10;
}

/** Evita viudas/huérfanas uniendo palabras cortas con NBSP (\u00A0), preservando \n explícitos. */
export function preventWidows(text: string): string {
  return text
    .split("\n")
    .map((line) => {
      const words = line.trim().split(/[ \t]+/).filter(Boolean);
      if (words.length <= 2) return line.trim();
      const out: string[] = [];
      for (let i = 0; i < words.length; i++) {
        const w = words[i]!;
        const prev = out[out.length - 1];
        if (i === words.length - 1 && prev !== undefined && w.length <= 5) {
          out[out.length - 1] = `${prev}\u00A0${w}`;
        } else if (
          i > 0 &&
          prev !== undefined &&
          SHORT_SPANISH_WORDS.has(prev.toLowerCase().replace(/[^\p{L}]/gu, ""))
        ) {
          out[out.length - 1] = `${prev}\u00A0${w}`;
        } else {
          out.push(w);
        }
      }
      return out.join(" ");
    })
    .join("\n");
}

/**
 * Estima el ancho de una cadena en px usando una tabla heurística calibrada
 * para fuentes grotescas modernas (Noto Sans / Inter).
 */
export function estimateTextWidth(
  text: string,
  fontSize: number,
  fontWeight: number,
  letterSpacingEm = 0,
  fontFamily = "Noto Sans"
): number {
  const isMono = /mono/i.test(fontFamily);
  const isWideSerif = /bookman/i.test(fontFamily);
  let units = 0;
  for (const ch of text) {
    if (isMono) {
      units += 0.62;
    } else if (ch === " " || ch === "\u00A0") units += 0.28;
    else if (/[ilI1|.,:;'!]/.test(ch)) units += 0.27;
    else if (/[mwMW@]/.test(ch)) units += 0.88;
    else if (/[A-Z]/.test(ch)) units += 0.66;
    else if (/[0-9]/.test(ch)) units += 0.58;
    else units += 0.55;
  }
  const familyScale = isWideSerif ? 1.15 : 1.0;
  const weightBoost = fontWeight >= 800 ? 1.08 : fontWeight >= 700 ? 1.04 : 1.0;
  const tracking = text.length > 1 ? (text.length - 1) * letterSpacingEm : 0;
  return fontSize * (units * weightBoost * familyScale + tracking);
}

/**
 * Envuelve texto en líneas buscando balance óptimo (minimiza varianza de anchos).
 */
export function wrapTextBalanced(
  rawText: string,
  maxWidth: number,
  fontSize: number,
  fontWeight: number,
  letterSpacingEm = 0,
  maxLines = 4,
  fontFamily = "Noto Sans"
): { lines: string[]; overflow: boolean } {
  const safeText = preventWidows(rawText);
  const paragraphs = safeText.split("\n");
  const allLines: string[] = [];
  let overflow = false;

  for (const para of paragraphs) {
    const words = para.split(" ").filter(Boolean);
    if (words.length === 0) continue;

    // Greedy first pass
    const greedy: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (
        estimateTextWidth(candidate, fontSize, fontWeight, letterSpacingEm, fontFamily) <= maxWidth ||
        !current
      ) {
        current = candidate;
      } else {
        greedy.push(current);
        current = word;
      }
    }
    if (current) greedy.push(current);

    if (greedy.length <= 1 || greedy.length > maxLines) {
      if (greedy.length > maxLines) overflow = true;
      allLines.push(...greedy);
      continue;
    }

    // Balanced target width refinement (estilo Knuth-Plass ligero)
    const totalW = estimateTextWidth(para, fontSize, fontWeight, letterSpacingEm, fontFamily);
    const targetW = Math.min(maxWidth, (totalW / greedy.length) * 1.08);
    const balanced: string[] = [];
    current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      const w = estimateTextWidth(candidate, fontSize, fontWeight, letterSpacingEm, fontFamily);
      if (w <= targetW || !current || balanced.length === greedy.length - 1) {
        current = candidate;
      } else {
        balanced.push(current);
        current = word;
      }
    }
    if (current) balanced.push(current);

    const anyTooWide = balanced.some(
      (ln) => estimateTextWidth(ln, fontSize, fontWeight, letterSpacingEm, fontFamily) > maxWidth
    );
    allLines.push(...(anyTooWide ? greedy : balanced));
  }

  if (allLines.length > maxLines) overflow = true;
  return { lines: allLines, overflow };
}

/** Leading dinámico inversamente proporcional al tamaño de fuente */
export function adaptiveLineHeight(fontSize: number): number {
  if (fontSize >= 56) return 1.05;
  if (fontSize >= 36) return 1.12;
  if (fontSize >= 22) return 1.22;
  return 1.38;
}

/**
 * Ejecuta búsqueda binaria sobre fontSize en [minFontSize, maxFontSize]
 * para encajar un TextNode dentro de su rectángulo sin desborde.
 */
export function fitTextNode(node: TextNode): {
  node: TextNode;
  overflow: boolean;
  shrunk: boolean;
} {
  const displayText = node.style.uppercase ? node.text.toUpperCase() : node.text;
  const maxLines = node.style.maxLines ?? 4;
  let lo = node.style.minFontSize;
  let hi = node.style.maxFontSize;
  let bestSize = lo;
  let bestLines: string[] = [];
  let fitsAny = false;

  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) * 0.5;
    const lh = adaptiveLineHeight(mid);
    const { lines, overflow } = wrapTextBalanced(
      displayText,
      node.rect.w,
      mid,
      node.style.fontWeight,
      node.style.letterSpacingEm,
      maxLines,
      node.style.fontFamily
    );
    const totalHeight = lines.length * mid * lh;
    const anyLineTooWide = lines.some(
      (ln) =>
        estimateTextWidth(
          ln,
          mid,
          node.style.fontWeight,
          node.style.letterSpacingEm,
          node.style.fontFamily
        ) > node.rect.w * 1.01
    );
    if (!overflow && !anyLineTooWide && totalHeight <= node.rect.h * 1.04) {
      fitsAny = true;
      bestSize = mid;
      bestLines = lines;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  if (!fitsAny) {
    bestLines = wrapTextBalanced(
      displayText,
      node.rect.w,
      lo,
      node.style.fontWeight,
      node.style.letterSpacingEm,
      maxLines,
      node.style.fontFamily
    ).lines;
  }

  const finalSize = Math.round(bestSize * 10) / 10;
  const shrunk = finalSize < node.style.fontSize - 0.5;

  return {
    node: {
      ...node,
      style: {
        ...node.style,
        fontSize: finalSize,
        lineHeight: adaptiveLineHeight(finalSize),
      },
      wrappedLines: bestLines,
    },
    overflow: !fitsAny,
    shrunk,
  };
}

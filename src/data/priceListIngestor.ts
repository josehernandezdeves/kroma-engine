/**
 * Kroma Prisma Engine (v1.9) — Data-to-Design Ingestor (WhatsApp Dirty Lists & CSV)
 * Convierte listas sucias pegadas desde WhatsApp o CSV en categorías estructuradas,
 * normaliza tipografía en español, corrige errores frecuentes, limpia unidades
 * y detecta automáticamente el producto estrella (Anchor Pricing).
 */

import type { MenuCategory } from "../layout/multiCategoryMenu.ts";

export interface IngestedMenuResult {
  categories: MenuCategory[];
  totalItems: number;
  featuredItemName?: string;
  normalizationsApplied: number;
}

const SPANISH_ACCENT_FIXES: Array<[RegExp, string]> = [
  [/\bclasic([ao]s?)\b/gi, "clásic$1"],
  [/\bmas\b/gi, "más"],
  [/\bcafe\b/gi, "café"],
  [/\batun\b/gi, "atún"],
  [/\bjamon\b/gi, "jamón"],
  [/\blimon\b/gi, "limón"],
  [/\bmaracuya\b/gi, "maracuyá"],
  [/\bsalmon\b/gi, "salmón"],
  [/\bcoctel\b/gi, "cóctel"],
  [/\bcocteleria\b/gi, "coctelería"],
  [/\bproteina\b/gi, "proteína"],
  [/\bvolcan\b/gi, "volcán"],
  [/\btequenos\b/gi, "tequeños"],
  [/\baji\b/gi, "ají"],
];

/** Normaliza texto comercial en español: tildes, unidades (500 ml, 150 g), signo × y espacios */
export function normalizeSpanishCopy(text: string): { text: string; fixes: number } {
  let fixes = 0;
  // Quitar emojis y viñetas sucias de WhatsApp
  let s = text
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
    .replace(/^[\s\-•*·]+/, "")
    .replace(/\s+/g, " ")
    .trim();

  // Normalizar unidades ("500ml" -> "500 ml", "150gr" -> "150 g")
  const unitFixed = s
    .replace(/(\d+)\s*(ml|cl|oz)\b/gi, "$1 $2")
    .replace(/(\d+)\s*(?:grs?|g)\b/gi, "$1 g")
    .replace(/\b(\d+)\s*[xX]\s*(\d+)\b/g, "$1×$2");
  if (unitFixed !== s) {
    fixes++;
    s = unitFixed;
  }

  for (const [re, rep] of SPANISH_ACCENT_FIXES) {
    const next = s.replace(re, rep);
    if (next !== s) {
      fixes++;
      s = next;
    }
  }

  // Capitalizar primera letra
  if (s.length > 0) {
    s = s.charAt(0).toUpperCase() + s.slice(1);
  }
  return { text: s, fixes };
}

function smartTitleCase(s: string): string {
  const minor = new Set(["de", "del", "la", "las", "el", "los", "y", "con", "al", "en", "a"]);
  return s
    .split(/\s+/)
    .map((w, idx) => {
      const low = w.toLowerCase();
      if (idx > 0 && minor.has(low)) return low;
      return low.charAt(0).toUpperCase() + low.slice(1);
    })
    .join(" ");
}

/**
 * Ingiere una lista sucia de WhatsApp o CSV y devuelve categorías balanceadas listas
 * para `buildMultiCategoryMenu()` o `buildMultiPageCatalog()`.
 */
export function ingestDirtyPriceList(rawInput: string): IngestedMenuResult {
  const lines = rawInput
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const catMap = new Map<string, MenuCategory>();
  let currentCategory = "Especialidades";
  let totalItems = 0;
  let totalFixes = 0;
  let featuredItemName: string | undefined;

  const ensureCat = (name: string): MenuCategory => {
    const key = smartTitleCase(normalizeSpanishCopy(name).text);
    if (!catMap.has(key)) catMap.set(key, { title: key, items: [] });
    return catMap.get(key)!;
  };

  // Detectar si es CSV con encabezado (categoria,nombre,descripcion,precio)
  const isCsv =
    lines.length >= 2 &&
    lines[0]!.includes(",") &&
    /precio|price/i.test(lines[0]!);

  if (isCsv) {
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i]!.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      if (cols.length < 3) continue;
      const catName = cols[0] || "Selección";
      const normName = normalizeSpanishCopy(cols[1] ?? "");
      const normDesc = normalizeSpanishCopy(cols[2] ?? "");
      totalFixes += normName.fixes + normDesc.fixes;
      const priceUsd = Number.parseFloat((cols[3] ?? cols[2] ?? "0").replace(/[^0-9.,]/g, "").replace(",", "."));
      if (!Number.isFinite(priceUsd) || priceUsd <= 0) continue;

      const cat = ensureCat(catName);
      cat.items.push({
        name: smartTitleCase(normName.text),
        description: cols.length >= 4 ? normDesc.text : undefined,
        priceUsd,
      });
      totalItems++;
    }
  } else {
    // Modo texto libre de WhatsApp
    for (const rawLine of lines) {
      // Detectar si es encabezado de categoría (sin precio numérico)
      const priceMatch = rawLine.match(
        /(?:\$\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*(?:\$|usd|us\$))/i
      );
      if (!priceMatch) {
        const cleanHeader = rawLine.replace(/[:\-*_=]+/g, "").trim();
        if (cleanHeader.length >= 3 && cleanHeader.length <= 36) {
          currentCategory = cleanHeader;
        }
        continue;
      }

      const priceStr = (priceMatch[1] ?? priceMatch[2] ?? "0").replace(",", ".");
      const priceUsd = Number.parseFloat(priceStr);
      if (!Number.isFinite(priceUsd) || priceUsd <= 0) continue;

      const isStar = /\*(?:mas pedid|estrella|favorit|top|recomendad)/i.test(rawLine);

      // Separar nombre (antes del precio) y descripción (después del precio o tras "-")
      const priceIdx = rawLine.indexOf(priceMatch[0]);
      const beforePrice = rawLine.slice(0, priceIdx).replace(/[\-–:]+$/, "").trim();
      const afterPrice = rawLine
        .slice(priceIdx + priceMatch[0].length)
        .replace(/\*[^*]+\*/g, "")
        .replace(/^[\s\-–:,]+/, "")
        .trim();

      let namePart = beforePrice;
      let descPart = afterPrice;
      if (!descPart && /\s[-–:]\s/.test(beforePrice)) {
        const split = beforePrice.split(/\s[-–:]\s/);
        namePart = split[0]!.trim();
        descPart = split.slice(1).join(" · ").trim();
      }

      const normName = normalizeSpanishCopy(namePart);
      const normDesc = normalizeSpanishCopy(descPart);
      totalFixes += normName.fixes + normDesc.fixes;

      const finalName = smartTitleCase(normName.text) + (isStar ? "  ★" : "");
      if (isStar && !featuredItemName) featuredItemName = smartTitleCase(normName.text);

      const cat = ensureCat(currentCategory);
      cat.items.push({
        name: finalName,
        description: normDesc.text || undefined,
        priceUsd,
        highlighted: isStar,
      });
      totalItems++;
    }
  }

  return {
    categories: [...catMap.values()].filter((c) => c.items.length > 0),
    totalItems,
    featuredItemName,
    normalizationsApplied: totalFixes,
  };
}

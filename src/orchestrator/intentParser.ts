/**
 * Kroma Prisma Engine (v1.0) — Spanish Intent & Brief Parser
 * Extrae datos estructurados desde una solicitud en español natural
 * (mismo contrato que el AI Director emite vía Tool Calling).
 * Nunca trunca palabras por la mitad ni duplica cláusulas.
 */

import type { CanvasFormatId, MenuItemData } from "../contracts/scene.ts";

export type DesignIntent =
  | "promo_offer"
  | "menu_list"
  | "event_announcement"
  | "product_showcase";

export interface ParsedDesignBrief {
  rawPrompt: string;
  intent: DesignIntent;
  format: CanvasFormatId;
  kicker: string;
  lead: string;
  headline: string;
  subheadline: string;
  heroStat?: string;
  priceUsd: number;
  schedule: string;
  items: MenuItemData[];
}

/** Trunca respetando fronteras de palabras (jamás corta una palabra a la mitad) */
function truncateWords(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, " ").trim().replace(/[,;:\-–]+$/, "").trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 10 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\-–]+$/, "").trim();
}

function capitalizeFirst(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function parseSpanishBrief(params: {
  prompt: string;
  format?: CanvasFormatId;
  explicitItems?: MenuItemData[];
}): ParsedDesignBrief {
  const raw = params.prompt.trim();
  const lower = raw.toLowerCase();

  // 1. Detectar formato si viene mencionado en el texto
  let format: CanvasFormatId = params.format ?? "ig_post_portrait";
  if (!params.format) {
    if (/historia|story|estado|whatsapp|9:16/.test(lower)) format = "ig_story";
    else if (/banner|16:9|pantalla|tv|youtube/.test(lower)) format = "landscape_banner";
    else if (/cuadrad|1:1/.test(lower)) format = "ig_post_square";
    else if (/volante|flyer|a5|imprimir/.test(lower)) format = "flyer_a5";
  }

  // 2. Detectar intención comercial
  let intent: DesignIntent = "promo_offer";
  if (params.explicitItems && params.explicitItems.length >= 2) {
    intent = "menu_list";
  } else if (/menú|menu|carta|lista de precios/.test(lower)) {
    intent = "menu_list";
  } else if (/evento|noche de|gala|concierto|sesión|festival|carrera|10k/.test(lower)) {
    intent = "event_announcement";
  } else if (/nuevo|lanzamiento|colección|catálogo|disponible/.test(lower)) {
    intent = "product_showcase";
  }

  // 3. Extraer stat hero (2x1, 30%, 50% OFF, 10K)
  const statMatch = raw.match(/\b(\d+\s*[x×]\s*\d+|\d+%\s*(?:off)?|\d+k)\b/i);
  const heroStat = statMatch
    ? statMatch[1]!.replace(/x/i, "×").replace(/\s+/g, "").toUpperCase()
    : undefined;

  // 4. Extraer precio en USD ($16, 16$, $12.50, $12,50)
  const priceMatch = raw.match(/\$\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*\$/);
  const priceStr = (priceMatch?.[1] ?? priceMatch?.[2] ?? "15").replace(",", ".");
  const priceUsd = Number.parseFloat(priceStr) || 15;

  // 5. Extraer día, horario y ubicación limpiamente por separado
  const dayMatch = raw.match(
    /\b(lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo|todos los días|fines de semana)\b/i
  );
  const timeMatch = raw.match(
    /\b(?:de\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*(?:a|hasta|-|–)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm))\b/i
  );
  const locMatch = raw.match(/\ben\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)\b/);

  const schedParts: string[] = [];
  if (dayMatch?.[1]) schedParts.push(capitalizeFirst(dayMatch[1].toLowerCase()));
  if (timeMatch?.[1]) schedParts.push(timeMatch[1].replace(/\s+/g, " ").trim());
  if (locMatch?.[1]) schedParts.push(locMatch[1].trim());
  const schedule = schedParts.length > 0 ? schedParts.join(" · ") : "Válido esta semana";

  // 6. Construir kicker, headline y subheadline sin truncamientos ni duplicados
  const kicker =
    intent === "menu_list"
      ? "MENÚ & PRECIOS"
      : intent === "event_announcement"
        ? "EVENTO ESPECIAL"
        : heroStat
          ? `PROMO ${heroStat}`
          : "EDICIÓN ESPECIAL";

  // Separar cláusulas principales por ":" o "."
  const clauses = raw
    .split(/[:.;]\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  // Limpiar horarios, precios y ubicaciones de la cláusula de oferta (horario primero!)
  const stripMeta = (s: string) =>
    s
      .replace(
        /,?\s*(?:de\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*(?:a|hasta|-|–)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)/gi,
        ""
      )
      .replace(/,?\s*(?:por|a|desde)\s+\$\s*\d+(?:[.,]\d{1,2})?/gi, "")
      .replace(/,?\s*(?:por|a|desde)\s+\d+(?:[.,]\d{1,2})?\s*\$/gi, "")
      .replace(/,?\s*\ben\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?\b/g, "")
      .replace(/\b(\d+)\s*[xX]\s*(\d+)\b/g, "$1×$2")
      .replace(/\s+/g, " ")
      .replace(/^[,;\-\s]+|[,;\-\s]+$/g, "")
      .trim();

  let leadText = "";
  let headline: string;
  let subheadline: string;

  if (clauses.length >= 2) {
    const lead = stripMeta(clauses[0]!);
    const offer = stripMeta(clauses[1]!);
    leadText = truncateWords(capitalizeFirst(lead), 56);
    headline = truncateWords(capitalizeFirst(offer || lead), 34);
    // Evitar repetir el día en subheadline si lead ya lo menciona
    const subParts: string[] = [];
    if (lead && lead.toLowerCase() !== offer.toLowerCase()) {
      subParts.push(capitalizeFirst(lead));
    }
    for (const sp of schedParts) {
      if (!lead.toLowerCase().includes(sp.toLowerCase())) {
        subParts.push(sp);
      }
    }
    subheadline = truncateWords(subParts.join(" · ") || schedule, 88);
  } else {
    const cleaned = stripMeta(clauses[0] ?? raw);
    leadText = truncateWords(capitalizeFirst(cleaned), 56);
    headline = truncateWords(capitalizeFirst(cleaned), 34);
    subheadline = truncateWords(schedule, 88);
  }

  return {
    rawPrompt: raw,
    intent,
    format,
    kicker,
    lead: leadText || schedule,
    headline,
    subheadline,
    heroStat: heroStat ?? (intent === "promo_offer" ? "PROMO" : undefined),
    priceUsd,
    schedule,
    items: params.explicitItems ?? [],
  };
}

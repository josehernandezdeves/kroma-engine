/**
 * Kroma Prisma Engine (v1.0) — Intelligent Design Orchestrator & Diversity Ranker
 * Recibe un brand.json + un pedido en español + foto opcional + tasa BCV,
 * genera múltiples candidatos en distintos movimientos gráficos, ejecuta QA/Auto-Repair
 * y selecciona las 4 variantes con mayor calidad y distancia estructural.
 */

import { hexToOklch } from "../color/colorEngine.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type {
  CanvasFormatId,
  MenuItemData,
  QAReport,
  SceneGraph,
} from "../contracts/scene.ts";
import {
  buildEditorialPaperMenu,
  buildNeoBrutalistCafePoster,
  buildSwissPosterPromo,
} from "../layout/archetypes.ts";
import {
  buildArtDecoNightlifePoster,
  buildBauhausConstructivistPoster,
  buildRisographOverprintPoster,
} from "../layout/archetypesV3.ts";
import { buildMidCenturyModernPoster } from "../layout/archetypesV4A.ts";
import { buildTropicalModernismPoster } from "../layout/archetypesV4B.ts";
import { buildSmartAdaptedPhotoPoster } from "../layout/photoSmartArchetype.ts";
import { autoRepairScene } from "../qa/visualQaCritic.ts";
import { parseSpanishBrief, type ParsedDesignBrief } from "./intentParser.ts";

export interface OrchestrateRequest {
  brand: BrandDNA;
  prompt: string;
  format?: CanvasFormatId;
  photoPath?: string;
  logoSvgPath?: string;
  items?: MenuItemData[];
  bcvRate: number;
  bcvDate: string;
  variantCount?: number; // default 4
  workDir: string;
}

export interface OrchestratedVariant {
  rank: number;
  styleLabel: string;
  layoutId: string;
  diversityScore: number;
  qaReport: QAReport;
  scene: SceneGraph;
}

export interface OrchestrateResult {
  brief: ParsedDesignBrief;
  variants: OrchestratedVariant[];
}

/** Calcula la distancia estructural [0..1] entre dos escenas para maximizar diversidad */
function structuralDistance(a: SceneGraph, b: SceneGraph): number {
  let dist = 0;
  if (a.layoutId !== b.layoutId) dist += 0.45;
  if (a.polarity !== b.polarity) dist += 0.25;
  const bgA = hexToOklch(a.artboard.backgroundColor);
  const bgB = hexToOklch(b.artboard.backgroundColor);
  const lumDiff = Math.abs(bgA.l - bgB.l);
  dist += Math.min(0.2, lumDiff * 0.3);
  const hasPhotoA = a.nodes.some((n) => n.type === "image");
  const hasPhotoB = b.nodes.some((n) => n.type === "image");
  if (hasPhotoA !== hasPhotoB) dist += 0.15;
  return Math.min(1, Math.round(dist * 1000) / 1000);
}

/**
 * Orquestador principal v1.0:
 * Produce un pool de candidatos heterogéneos, audita/repara todos y elige
 * el set óptimo que maximiza QA + diversidad visual.
 */
export function orchestrateDesign(req: OrchestrateRequest): OrchestrateResult {
  const brief = parseSpanishBrief({
    prompt: req.prompt,
    format: req.format,
    explicitItems: req.items,
  });
  const count = req.variantCount ?? 4;
  const candidates: Array<{ label: string; scene: SceneGraph }> = [];

  // 1. Si hay foto real, siempre incluir variante CV Smart-Adapted (v0.9)
  if (req.photoPath) {
    const smart = buildSmartAdaptedPhotoPoster({
      brand: req.brand,
      rawPhotoPath: req.photoPath,
      logoSvgPath: req.logoSvgPath,
      format: brief.format,
      kicker: brief.kicker,
      headline: brief.headline,
      subheadline: brief.subheadline,
      priceUsd: brief.priceUsd,
      bcvRate: req.bcvRate,
      bcvDate: req.bcvDate,
      workDir: req.workDir,
    });
    candidates.push({ label: "Editorial Fotográfico (CV Smart)", scene: smart.scene });
  }

  // 2. Si es menú con ítems, priorizar Editorial Impreso
  if (brief.items.length >= 2) {
    candidates.push({
      label: "Menú Editorial Impreso",
      scene: buildEditorialPaperMenu({
        brand: req.brand,
        format: brief.format,
        sectionTitle: brief.headline,
        subtitle: brief.subheadline,
        items: brief.items,
        bcvRate: req.bcvRate,
        bcvDate: req.bcvDate,
      }),
    });
  }

  // 3. Candidato Suizo (alta legibilidad, polaridad clara + rojo/primario)
  candidates.push({
    label: "Estilo Internacional Suizo",
    scene: buildSwissPosterPromo({
      brand: req.brand,
      format: brief.format,
      kicker: brief.kicker,
      heroStat: brief.heroStat ?? `$${brief.priceUsd}`,
      headline: brief.headline,
      body: `${brief.lead}. Precios en $ y Bs. a tasa BCV vigente.`,
      priceUsd: brief.priceUsd,
      bcvRate: req.bcvRate,
      bcvDate: req.bcvDate,
      schedule: brief.schedule,
    }),
  });

  // 4. Candidato Neo-Brutalista (polaridad oscura cálida, ticket + starburst)
  candidates.push({
    label: "Afiche Neo-Brutalista",
    scene: buildNeoBrutalistCafePoster({
      brand: req.brand,
      format: brief.format,
      badgeTop: brief.kicker,
      headline: brief.headline,
      subheadline: brief.subheadline,
      comboItems: [
        brief.lead,
        "Precios en $ y Bs. a tasa BCV oficial",
        `Disponible en ${req.brand.contact.city ?? "tienda y delivery"}`,
      ],
      priceUsd: brief.priceUsd,
      bcvRate: req.bcvRate,
      bcvDate: req.bcvDate,
      hours: brief.schedule,
    }),
  });

  // 5. Candidato Modernismo Tropical Venezolano (Cruz-Diez / Leufert)
  candidates.push({
    label: "Modernismo Tropical Cinético",
    scene: buildTropicalModernismPoster({
      brand: req.brand,
      format: brief.format,
      museumTag: brief.kicker,
      headline: brief.headline,
      subheadline: brief.subheadline,
      dates: brief.schedule,
      priceUsd: brief.priceUsd,
      bcvRate: req.bcvRate,
      bcvDate: req.bcvDate,
    }),
  });

  // 6. Candidato Risograph Overprint (energético / cultural)
  candidates.push({
    label: "Risograph Duotone Overprint",
    scene: buildRisographOverprintPoster({
      brand: req.brand,
      format: brief.format,
      editionTag: brief.kicker,
      headline: brief.headline,
      subheadline: brief.subheadline,
      dateLine: brief.schedule.toUpperCase(),
      venueLine: (req.brand.contact.city ?? "MARGARITA").toUpperCase(),
      priceUsd: brief.priceUsd,
      bcvRate: req.bcvRate,
      bcvDate: req.bcvDate,
    }),
  });

  // 7. Candidatos extra según rubro (Art Deco / Mid-Century / Bauhaus)
  if (req.brand.industry === "gastronomia" || req.brand.industry === "eventos") {
    candidates.push({
      label: "Art Deco Nocturno",
      scene: buildArtDecoNightlifePoster({
        brand: req.brand,
        format: brief.format,
        kicker: brief.kicker,
        headline: brief.headline,
        subtitle: brief.lead,
        highlights: [brief.schedule, `Precios en $ y Bs. a tasa BCV`, req.brand.contact.city ?? "Isla de Margarita"],
        priceUsd: brief.priceUsd,
        priceLabel: "PRECIO ESPECIAL",
        bcvRate: req.bcvRate,
        bcvDate: req.bcvDate,
      }),
    });
  } else if (req.brand.industry === "hoteleria") {
    candidates.push({
      label: "Mid-Century Modern",
      scene: buildMidCenturyModernPoster({
        brand: req.brand,
        format: brief.format,
        kicker: brief.kicker,
        headline: brief.headline,
        subheadline: brief.subheadline,
        details: brief.schedule,
        priceUsd: brief.priceUsd,
        bcvRate: req.bcvRate,
        bcvDate: req.bcvDate,
      }),
    });
  } else {
    candidates.push({
      label: "Bauhaus Constructivista",
      scene: buildBauhausConstructivistPoster({
        brand: req.brand,
        format: brief.format,
        headline: brief.headline,
        subheadline: brief.subheadline,
        spineText: brief.kicker,
        details: brief.schedule,
        priceUsd: brief.priceUsd,
        bcvRate: req.bcvRate,
        bcvDate: req.bcvDate,
      }),
    });
  }

  // Ejecutar QA + Auto-Repair en todos los candidatos
  const evaluated = candidates.map((c) => {
    const repaired = autoRepairScene(c.scene, 2);
    return {
      label: c.label,
      scene: repaired.scene,
      report: repaired.report,
    };
  });

  // Selección Greedy Max-Diversity + High-QA:
  // 1er ganador = mejor QA (priorizando foto si existe)
  evaluated.sort((a, b) => b.report.score - a.report.score);
  const selected: typeof evaluated = [];
  if (evaluated[0]) selected.push(evaluated[0]);

  const remaining = evaluated.slice(1);
  while (selected.length < count && remaining.length > 0) {
    let bestIdx = 0;
    let bestScore = -1;
    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i]!;
      const minDist = Math.min(
        ...selected.map((s) => structuralDistance(s.scene, cand.scene))
      );
      const combined = (cand.report.score / 100) * 0.65 + minDist * 0.35;
      if (combined > bestScore) {
        bestScore = combined;
        bestIdx = i;
      }
    }
    selected.push(remaining.splice(bestIdx, 1)[0]!);
  }

  return {
    brief,
    variants: selected.map((s, idx) => ({
      rank: idx + 1,
      styleLabel: s.label,
      layoutId: s.scene.layoutId,
      diversityScore:
        idx === 0
          ? 1
          : Math.min(
              ...selected
                .slice(0, idx)
                .map((prev) => structuralDistance(prev.scene, s.scene))
            ),
      qaReport: s.report,
      scene: s.scene,
    })),
  };
}

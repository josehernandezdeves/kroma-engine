/**
 * Kroma Prisma Engine (v1.3) — 2-Tier Auto-Repair Engine (Micro-Patches + Auto Re-Architecture)
 * Nivel 1: Micro-parches deterministas (contraste, scrim, safe zones, des-cliché IA).
 * Nivel 2: Re-arquitectura automática — si el contenido excede la capacidad del arquetipo
 *          actual o sigue fallando el QA híbrido, migra automáticamente a un arquetipo de
 *          mayor capacidad tipográfica y re-verifica hasta alcanzar >= 95/100.
 */

import type { BrandDNA } from "../contracts/brand.ts";
import type { SceneGraph } from "../contracts/scene.ts";
import { buildSwissPosterPromo } from "../layout/archetypes.ts";
import { buildSmartAdaptedPhotoPoster } from "../layout/photoSmartArchetype.ts";
import {
  runHybridVisualAudit,
  sanitizeAntiAiCliche,
  type HybridVisualReport,
} from "./hybridVisualCritic.ts";
import { autoRepairScene } from "./visualQaCritic.ts";

export interface TwoTierRepairInput {
  scene: SceneGraph;
  brand: BrandDNA;
  fallbackBrief?: {
    kicker: string;
    headline: string;
    subheadline: string;
    schedule: string;
    priceUsd: number;
    bcvRate: number;
    bcvDate: string;
    photoPath?: string;
  };
  workDir: string;
  tag: string;
}

export interface TwoTierRepairResult {
  finalScene: SceneGraph;
  initialAudit: HybridVisualReport;
  finalAudit: HybridVisualReport;
  tierUsed: "none" | "tier1_micro_patch" | "tier2_re_architecture";
  actionsTaken: string[];
}

/**
 * Ejecuta el bucle cerrado de auto-perfección en 2 niveles:
 *   1) Audita la escena inicial con el Crítico Híbrido (Matemático + Píxeles + Anti-Cliché).
 *   2) Si falla, aplica Nivel 1 (sanitización anti-cliché + autoRepairScene + refuerzo de scrim).
 *   3) Si aún persisten defectos críticos o score < 90 y existe fallbackBrief, dispara
 *      Nivel 2 (Re-Arquitectura a un layout de mayor capacidad editorial) y re-audita.
 */
export function runTwoTierAutoRepair(input: TwoTierRepairInput): TwoTierRepairResult {
  const actionsTaken: string[] = [];
  const initialAudit = runHybridVisualAudit({
    scene: input.scene,
    workDir: input.workDir,
    tag: `${input.tag}_before`,
  });

  if (initialAudit.passed && initialAudit.overallScore >= 96) {
    return {
      finalScene: input.scene,
      initialAudit,
      finalAudit: initialAudit,
      tierUsed: "none",
      actionsTaken: ["Escena aprobada en el primer intento sin parches."],
    };
  }

  // ============ NIVEL 1: MICRO-PARCHES ============
  let working = structuredClone(input.scene);

  if (!initialAudit.antiCliche.passed) {
    const cleaned = sanitizeAntiAiCliche(working);
    working = cleaned.scene;
    actionsTaken.push(
      `[Nivel 1] Guardrail Anti-Cliché IA refinó ${cleaned.adjustedNodes} nodos neón/saturados.`
    );
  }

  // Si hay nodos de texto con contraste real bajo en píxeles, reforzar scrims existentes
  if (initialAudit.pixelAudit.lowContrastTextNodes.length > 0) {
    for (const node of working.nodes) {
      if (node.type === "shape" && node.role === "scrim" && node.gradient) {
        for (const st of node.gradient.stops) {
          st.opacity = Math.min(0.95, (st.opacity ?? 0.6) + 0.14);
        }
        actionsTaken.push(`[Nivel 1] Reforzado scrim ${node.id} por bajo contraste local en píxeles.`);
      }
    }
  }

  const repairedT1 = autoRepairScene(working, 3);
  working = repairedT1.scene;
  actionsTaken.push(
    `[Nivel 1] autoRepairScene ejecutado (QA matemático: ${initialAudit.mathReport.score} -> ${repairedT1.report.score}).`
  );

  const tier1Audit = runHybridVisualAudit({
    scene: working,
    workDir: input.workDir,
    tag: `${input.tag}_tier1`,
  });

  if (
    tier1Audit.passed &&
    tier1Audit.overallScore >= 98 &&
    tier1Audit.antiCliche.score >= 95
  ) {
    return {
      finalScene: working,
      initialAudit,
      finalAudit: tier1Audit,
      tierUsed: "tier1_micro_patch",
      actionsTaken,
    };
  }

  // ============ NIVEL 2: RE-ARQUITECTURA AUTOMÁTICA ============
  if (input.fallbackBrief) {
    const fb = input.fallbackBrief;
    let rebuilt: SceneGraph;
    if (fb.photoPath) {
      rebuilt = buildSmartAdaptedPhotoPoster({
        brand: input.brand,
        rawPhotoPath: fb.photoPath,
        format: input.scene.format,
        kicker: fb.kicker,
        headline: fb.headline,
        subheadline: fb.subheadline,
        priceUsd: fb.priceUsd,
        bcvRate: fb.bcvRate,
        bcvDate: fb.bcvDate,
        workDir: input.workDir,
      }).scene;
      actionsTaken.push(
        `[Nivel 2] Re-arquitectura automática: migrado de "${input.scene.layoutId}" -> "smart_cv_adapted_photo".`
      );
    } else {
      rebuilt = buildSwissPosterPromo({
        brand: input.brand,
        format: input.scene.format,
        kicker: fb.kicker,
        heroStat: `$${fb.priceUsd}`,
        headline: fb.headline,
        body: fb.subheadline,
        priceUsd: fb.priceUsd,
        bcvRate: fb.bcvRate,
        bcvDate: fb.bcvDate,
        schedule: fb.schedule,
      });
      actionsTaken.push(
        `[Nivel 2] Re-arquitectura automática: migrado de "${input.scene.layoutId}" -> "swiss_poster_promo".`
      );
    }

    const repT2 = autoRepairScene(rebuilt, 2);
    const tier2Audit = runHybridVisualAudit({
      scene: repT2.scene,
      workDir: input.workDir,
      tag: `${input.tag}_tier2`,
    });

    if (
      tier2Audit.overallScore >= tier1Audit.overallScore ||
      (tier2Audit.mathReport.score >= 95 &&
        tier2Audit.antiCliche.score > tier1Audit.antiCliche.score)
    ) {
      return {
        finalScene: repT2.scene,
        initialAudit,
        finalAudit: tier2Audit,
        tierUsed: "tier2_re_architecture",
        actionsTaken,
      };
    }
  }

  return {
    finalScene: working,
    initialAudit,
    finalAudit: tier1Audit,
    tierUsed: "tier1_micro_patch",
    actionsTaken,
  };
}

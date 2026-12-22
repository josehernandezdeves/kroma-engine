/**
 * Kroma Prisma OS (v1.5) — Headless SDK Facade (`@kroma/prisma`)
 * Punto de entrada unificado para conectar:
 *   1. App Web (`kroma-design.lat`) con editor visual en vivo
 *   2. Bot de WhatsApp (brief de texto/voz -> arte en segundos)
 *   3. API Headless para Agencias y E-commerce
 */

import { join } from "node:path";
import { extractBrandDNA, type ExtractBrandInput } from "../brand/brandDnaBuilder.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import type { SceneGraph } from "../contracts/scene.ts";
import { buildCampaignPack, type CampaignPackInput } from "../layout/campaignPack.ts";
import { buildSeamlessCarousel, type CarouselInput } from "../layout/carouselEngine.ts";
import { buildMultiPageCatalog, exportMultiPageCatalogPdf, type MultiPageCatalogInput } from "../layout/catalogEngine.ts";
import { exportMotionReel, type MotionReelInput } from "../motion/motionReelEngine.ts";
import { orchestrateDesign, type OrchestrateRequest, type OrchestratedVariant } from "../orchestrator/designOrchestrator.ts";
import { patchSceneText, updateSceneBcvRate } from "../pricing/bcvReRender.ts";
import { exportPrintReadyPackage } from "../print/prepPrintEngine.ts";
import { auditSceneQA } from "../qa/visualQaCritic.ts";
import { BrandMemoryGraph } from "./brandMemoryGraph.ts";
import {
  PrismaRenderCache,
  PrismaTelemetry,
  type CachedRenderResult,
  type TelemetrySummary,
} from "./renderCacheTelemetry.ts";

export interface PrismaOSConfig {
  memoryStorePath: string;
}

export class KromaPrismaOS {
  readonly memory: BrandMemoryGraph;
  readonly cache: PrismaRenderCache;
  readonly telemetry: PrismaTelemetry;

  constructor(config: PrismaOSConfig) {
    this.memory = new BrandMemoryGraph(config.memoryStorePath);
    this.cache = new PrismaRenderCache();
    this.telemetry = new PrismaTelemetry();
  }

  /** 1. Onboarding automático de marca desde logo real */
  onboardBrand(input: ExtractBrandInput) {
    const t0 = performance.now();
    const res = extractBrandDNA(input);
    this.telemetry.record({
      operation: "onboard_brand",
      brandId: input.brandId,
      elapsedMs: Math.round((performance.now() - t0) * 100) / 100,
    });
    return res;
  }

  /** 2. Orquestación inteligente enriquecida con Brand Memory Graph + Preferencias del Cliente */
  createMemoryAwareVariants(req: OrchestrateRequest): {
    brief: ReturnType<typeof orchestrateDesign>["brief"];
    variants: Array<OrchestratedVariant & { feedHarmonyScore: number }>;
  } {
    const t0 = performance.now();
    const res = orchestrateDesign(req);
    const enriched = res.variants
      .map((v) => ({
        ...v,
        feedHarmonyScore: this.memory.scoreFeedHarmony(req.brand.brandId, v.scene),
      }))
      .sort(
        (a, b) =>
          b.qaReport.score * 0.55 +
          b.feedHarmonyScore * 45 -
          (a.qaReport.score * 0.55 + a.feedHarmonyScore * 45)
      )
      .map((v, idx) => ({ ...v, rank: idx + 1 }));

    this.telemetry.record({
      operation: "orchestrate_memory_aware",
      brandId: req.brand.brandId,
      layoutId: enriched[0]?.layoutId,
      qaScore: enriched[0]?.qaReport.score,
      elapsedMs: Math.round((performance.now() - t0) * 100) / 100,
    });
    return { brief: res.brief, variants: enriched };
  }

  /** 3. Renderizar con Caché Content-Hash determinista + registro en Memoria de Feed */
  renderAndRemember(params: {
    brand: BrandDNA;
    scene: SceneGraph;
    outDir: string;
    fileBaseName: string;
    recordToFeed?: boolean;
  }): CachedRenderResult {
    const qa = auditSceneQA(params.scene);
    const exported = this.cache.exportOrReuse({
      scene: params.scene,
      outDir: params.outDir,
      fileBaseName: params.fileBaseName,
    });

    if (params.recordToFeed !== false) {
      this.memory.recordPublished(params.brand.brandId, params.scene, qa.score, exported.pngPath);
    }

    this.telemetry.record({
      operation: "render_scene",
      brandId: params.brand.brandId,
      layoutId: params.scene.layoutId,
      qaScore: qa.score,
      cacheHit: exported.cacheHit,
      elapsedMs: exported.elapsedMs,
    });

    return exported;
  }

  /** 4. Registrar preferencia del cliente para mejorar futuras recomendaciones */
  recordFeedback(brandId: string, layoutId: string, action: "selected" | "edited" | "rejected") {
    return this.memory.recordClientFeedback(brandId, layoutId, action);
  }

  /** 5. Re-render BCV en 1 clic ($0 IA, < 3ms) */
  refreshBcvRate(scene: SceneGraph, newBcvRate: number, newBcvDate: string) {
    const res = updateSceneBcvRate({ scene, newBcvRate, newBcvDate });
    this.telemetry.record({
      operation: "bcv_1click_refresh",
      brandId: scene.brandId,
      layoutId: scene.layoutId,
      elapsedMs: res.elapsedMs,
    });
    return res;
  }

  /** 6. Patching textual en vivo */
  patchText(scene: SceneGraph, nodeId: string, newText: string) {
    return patchSceneText(scene, nodeId, newText);
  }

  /** 7. Exportadores avanzados v1.1 – v1.4 unificados */
  createCampaignPack(input: CampaignPackInput) {
    return buildCampaignPack(input);
  }

  createSeamlessCarousel(input: CarouselInput) {
    return buildSeamlessCarousel(input);
  }

  createMultiPageCatalog(input: MultiPageCatalogInput, outDir: string, fileBaseName: string) {
    const pages = buildMultiPageCatalog(input);
    return exportMultiPageCatalogPdf({ pages, outDir, fileBaseName });
  }

  exportPrintCmyk(scene: SceneGraph, outDir: string, fileBaseName: string, bleedMm = 3) {
    return exportPrintReadyPackage({ scene, outDir, fileBaseName, bleedMm });
  }

  exportReel(input: MotionReelInput) {
    return exportMotionReel(input);
  }

  getTelemetrySummary(): TelemetrySummary {
    return this.telemetry.summarize();
  }
}

export function createPrismaOS(workDir: string): KromaPrismaOS {
  return new KromaPrismaOS({
    memoryStorePath: join(workDir, "brand-memory-graph.json"),
  });
}

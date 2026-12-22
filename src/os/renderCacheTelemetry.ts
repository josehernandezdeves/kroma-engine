/**
 * Kroma Prisma OS (v1.5) — Deterministic Content-Hash Render Cache & Live Telemetry
 * Garantiza re-entregas instantáneas (< 2ms, costo $0) cuando el SHA-256 del SceneGraph + BCV
 * coincide con un render previo, y mide métricas operativas reales de calidad y latencia.
 */

import { existsSync } from "node:fs";
import { computeSceneContentHash, exportSceneAssets, type ExportResult } from "../compiler/exporter.ts";
import type { SceneGraph } from "../contracts/scene.ts";

export interface CachedRenderResult extends ExportResult {
  cacheHit: boolean;
  elapsedMs: number;
}

export interface TelemetryEvent {
  operation: string;
  brandId: string;
  layoutId?: string;
  qaScore?: number;
  cacheHit?: boolean;
  elapsedMs: number;
  timestamp: string;
}

export interface TelemetrySummary {
  totalOperations: number;
  totalRenders: number;
  cacheHits: number;
  cacheHitRatePct: number;
  avgRenderMs: number;
  avgCacheHitMs: number;
  avgQaScore: number;
  perfectQaRatePct: number;
}

export class PrismaRenderCache {
  private readonly map = new Map<string, ExportResult>();

  exportOrReuse(params: {
    scene: SceneGraph;
    outDir: string;
    fileBaseName: string;
    pngScale?: number;
  }): CachedRenderResult {
    const t0 = performance.now();
    const hash = computeSceneContentHash(params.scene);
    const cached = this.map.get(hash);

    if (cached && cached.pngPath && existsSync(cached.pngPath) && existsSync(cached.svgPath)) {
      return {
        ...cached,
        cacheHit: true,
        elapsedMs: Math.round((performance.now() - t0) * 1000) / 1000,
      };
    }

    const exported = exportSceneAssets(params);
    this.map.set(hash, exported);
    return {
      ...exported,
      cacheHit: false,
      elapsedMs: Math.round((performance.now() - t0) * 100) / 100,
    };
  }
}

export class PrismaTelemetry {
  private readonly events: TelemetryEvent[] = [];

  record(ev: Omit<TelemetryEvent, "timestamp">): void {
    this.events.push({ ...ev, timestamp: new Date().toISOString() });
  }

  summarize(): TelemetrySummary {
    const renders = this.events.filter((e) => e.cacheHit !== undefined);
    const hits = renders.filter((e) => e.cacheHit === true);
    const misses = renders.filter((e) => e.cacheHit === false);
    const qaEvents = this.events.filter((e) => typeof e.qaScore === "number");
    const perfectQa = qaEvents.filter((e) => (e.qaScore ?? 0) >= 98);

    const avg = (arr: number[]) =>
      arr.length === 0 ? 0 : Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 100) / 100;

    return {
      totalOperations: this.events.length,
      totalRenders: renders.length,
      cacheHits: hits.length,
      cacheHitRatePct:
        renders.length === 0 ? 0 : Math.round((hits.length / renders.length) * 1000) / 10,
      avgRenderMs: avg(misses.map((m) => m.elapsedMs)),
      avgCacheHitMs: avg(hits.map((h) => h.elapsedMs)),
      avgQaScore: avg(qaEvents.map((q) => q.qaScore!)),
      perfectQaRatePct:
        qaEvents.length === 0 ? 0 : Math.round((perfectQa.length / qaEvents.length) * 1000) / 10,
    };
  }
}

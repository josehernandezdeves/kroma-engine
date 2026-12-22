/**
 * Kroma Prisma OS (v1.5) — Brand Memory Graph & Instagram Feed Grid Curator
 * Recuerda las últimas piezas publicadas por cada marca y aprende las preferencias
 * del cliente (estilos elegidos, editados o descartados) para que el grid completo
 * de Instagram (3×3 / 9–18 piezas) luzca curado por una agencia de diseño.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { SceneGraph } from "../contracts/scene.ts";

export interface PublishedPieceRecord {
  sceneId: string;
  layoutId: string;
  polarity: "dark" | "light";
  hasPhoto: boolean;
  qaScore: number;
  createdAt: string;
  pngPath?: string;
}

export interface BrandMemoryState {
  brandId: string;
  history: PublishedPieceRecord[];
  /** Pesos aprendidos por layoutId [0.2 .. 2.0], base = 1.0 */
  styleWeights: Record<string, number>;
  updatedAt: string;
}

export class BrandMemoryGraph {
  private readonly storePath: string;
  private states: Record<string, BrandMemoryState> = {};

  constructor(storePath: string) {
    this.storePath = storePath;
    if (existsSync(storePath)) {
      try {
        this.states = JSON.parse(readFileSync(storePath, "utf-8"));
      } catch {
        this.states = {};
      }
    }
  }

  private persist(): void {
    mkdirSync(dirname(this.storePath), { recursive: true });
    writeFileSync(this.storePath, JSON.stringify(this.states, null, 2), "utf-8");
  }

  getBrandState(brandId: string): BrandMemoryState {
    if (!this.states[brandId]) {
      this.states[brandId] = {
        brandId,
        history: [],
        styleWeights: {},
        updatedAt: new Date().toISOString(),
      };
    }
    return this.states[brandId]!;
  }

  /** Registra una pieza publicada en la memoria del feed (mantiene ventana de las últimas 18) */
  recordPublished(
    brandId: string,
    scene: SceneGraph,
    qaScore: number,
    pngPath?: string
  ): void {
    const state = this.getBrandState(brandId);
    state.history.push({
      sceneId: scene.sceneId,
      layoutId: scene.layoutId,
      polarity: scene.polarity,
      hasPhoto: scene.nodes.some((n) => n.type === "image" || (n.type === "text" && Boolean(n.knockoutImageSrc))),
      qaScore,
      createdAt: new Date().toISOString(),
      pngPath,
    });
    if (state.history.length > 18) {
      state.history = state.history.slice(-18);
    }
    state.updatedAt = new Date().toISOString();
    this.persist();
  }

  /** Aprende de las decisiones reales del cliente */
  recordClientFeedback(
    brandId: string,
    layoutId: string,
    action: "selected" | "edited" | "rejected"
  ): number {
    const state = this.getBrandState(brandId);
    const cur = state.styleWeights[layoutId] ?? 1.0;
    const delta = action === "selected" ? 0.18 : action === "edited" ? 0.08 : -0.22;
    const next = Math.max(0.25, Math.min(2.0, Math.round((cur + delta) * 100) / 100));
    state.styleWeights[layoutId] = next;
    state.updatedAt = new Date().toISOString();
    this.persist();
    return next;
  }

  /**
   * Puntúa [0..1] qué tan bien encaja un candidato en el siguiente espacio del grid 3×3:
   * - Penaliza repetir el mismo layoutId en las últimas 3 publicaciones.
   * - Premia alternancia de polaridad (dark <-> light) en el grid 3×3 (tanto horizontal como vertical).
   * - Incorpora el peso aprendido por preferencias del cliente.
   */
  scoreFeedHarmony(brandId: string, candidate: SceneGraph): number {
    const state = this.getBrandState(brandId);
    const hist = state.history;
    const prefWeight = state.styleWeights[candidate.layoutId] ?? 1.0;
    let score = 0.65 * Math.min(1.25, prefWeight);

    if (hist.length === 0) return Math.min(1, Math.round(score * 1000) / 1000);

    const last1 = hist[hist.length - 1];
    const last3 = hist.slice(-3);
    const aboveInGrid = hist.length >= 3 ? hist[hist.length - 3] : undefined;

    // 1. No repetir layoutId en los últimos 3 posts
    if (last3.some((h) => h.layoutId === candidate.layoutId)) {
      score -= 0.42;
    } else {
      score += 0.15;
    }

    // 2. Alternancia de polaridad horizontal (vecino izquierdo en el grid 3×3)
    if (last1 && last1.polarity !== candidate.polarity) {
      score += 0.16;
    } else if (last1 && last1.polarity === candidate.polarity) {
      score -= 0.1;
    }

    // 3. Alternancia vertical en la fila superior del grid 3×3
    if (aboveInGrid && aboveInGrid.polarity !== candidate.polarity) {
      score += 0.1;
    }

    // 4. Equilibrar posts con foto y puramente tipográficos
    const candHasPhoto = candidate.nodes.some(
      (n) => n.type === "image" || (n.type === "text" && Boolean(n.knockoutImageSrc))
    );
    if (last1 && last1.hasPhoto !== candHasPhoto) {
      score += 0.08;
    }

    return Math.max(0, Math.min(1, Math.round(score * 1000) / 1000));
  }
}

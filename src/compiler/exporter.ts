/**
 * Kroma Render Core (KRC) — Multi-Backend Exporter & Content-Hash Cache
 * Soporta exportación inmediata local a SVG, PDF vectorial y PNG 2x vía rsvg-convert.
 * Deja listo el contrato para Playwright/Chromium (MVP web) y Typst (V2).
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { SceneGraph } from "../contracts/scene.ts";
import { compileSceneToSvg } from "./svgCompiler.ts";

export interface ExportResult {
  contentHash: string;
  svgPath: string;
  pdfPath?: string;
  pngPath?: string;
  backend: "rsvg-convert" | "svg-only";
}

export function computeSceneContentHash(scene: SceneGraph): string {
  const payload = JSON.stringify({
    brandId: scene.brandId,
    brandVersion: scene.brandVersion,
    layoutId: scene.layoutId,
    format: scene.format,
    bcvRate: scene.metadata.bcvRate,
    nodes: scene.nodes,
  });
  return createHash("sha256").update(payload).digest("hex").slice(0, 16);
}

/** Exporta un SceneGraph a SVG + PDF vectorial + PNG de alta densidad */
export function exportSceneAssets(params: {
  scene: SceneGraph;
  outDir: string;
  fileBaseName: string;
  pngScale?: number; // ej. 2 para 2x
}): ExportResult {
  const { scene, outDir, fileBaseName, pngScale = 2 } = params;
  mkdirSync(outDir, { recursive: true });

  const contentHash = computeSceneContentHash(scene);
  const svgContent = compileSceneToSvg(scene);
  const svgPath = join(outDir, `${fileBaseName}.svg`);
  writeFileSync(svgPath, svgContent, "utf-8");

  const pdfPath = join(outDir, `${fileBaseName}.pdf`);
  const pngPath = join(outDir, `${fileBaseName}.png`);

  try {
    execFileSync("rsvg-convert", ["-f", "pdf", "-o", pdfPath, svgPath], {
      stdio: "pipe",
    });
    execFileSync(
      "rsvg-convert",
      [
        "-w",
        String(Math.round(scene.artboard.width * pngScale)),
        "-o",
        pngPath,
        svgPath,
      ],
      { stdio: "pipe" }
    );
    return {
      contentHash,
      svgPath,
      pdfPath,
      pngPath,
      backend: "rsvg-convert",
    };
  } catch {
    return {
      contentHash,
      svgPath,
      backend: "svg-only",
    };
  }
}

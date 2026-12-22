/**
 * Kroma Prisma Engine (v2.3) — Motion Graphics 2.0: Multi-Scene 9:16 Reel Director
 * Dirige y compila anuncios verticales 9:16 en video H.264 (.mp4) con 3 escenas encadenadas:
 *   - Escena 1 (Gancho): Foto Ken Burns + titular cinético
 *   - Escena 2 (Oferta): Transición wipe + contador numérico animado + sello circular rotando
 *   - Escena 3 (Cierre): Transición cross-fade + CTA + Contacto + Tasa BCV
 * Exporta MP4 H.264 real (ffmpeg) + Storyboard de 6 keyframes para verificación visual.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compileSceneToSvg } from "../compiler/svgCompiler.ts";
import type { SceneGraph } from "../contracts/scene.ts";

export interface ReelSceneCue {
  scene: SceneGraph;
  durationSec: number;
  transitionIn?: "none" | "fade" | "slide_up";
  /** ID de nodo numérico que se animará como contador cinético (ej. "$16" o "2×1" o "30% OFF") */
  counterNodeId?: string;
  counterTargetNumber?: number;
  counterPrefix?: string;
  counterSuffix?: string;
  /** ID de nodo que rotará suavemente durante la escena (ej. sello circular) */
  rotateNodeId?: string;
}

export interface MultiSceneReelInput {
  cues: ReelSceneCue[];
  outDir: string;
  fileBaseName: string;
  fps?: number;         // default 20fps
  renderWidth?: number; // default 540px (540×960)
}

export interface MultiSceneReelResult {
  mp4Path: string;
  storyboardPngPath: string;
  totalDurationSec: number;
  frameCount: number;
  fps: number;
  elapsedMs: number;
}

function easeOutQuint(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 5);
}

function animateSceneFrame(cue: ReelSceneCue, localSec: number): SceneGraph {
  const frame: SceneGraph = structuredClone(cue.scene);
  const progress = Math.min(1, localSec / Math.max(0.1, cue.durationSec));
  const transDur = 0.42;
  const transProg = easeOutQuint(localSec / transDur);

  for (const node of frame.nodes) {
    // 1. Foto de fondo: zoom Ken Burns suave
    if (node.role === "product_photo" && node.type === "image") {
      const zoom = 1 + 0.06 * progress;
      const nw = node.rect.w * zoom;
      const nh = node.rect.h * zoom;
      node.rect.x -= (nw - node.rect.w) * 0.5;
      node.rect.y -= (nh - node.rect.h) * 0.5;
      node.rect.w = nw;
      node.rect.h = nh;
      continue;
    }

    if (node.role === "background" || node.role === "scrim") continue;

    // 2. Rotación suave para sellos circulares
    if (cue.rotateNodeId && node.id === cue.rotateNodeId) {
      node.rotationDeg = (node.rotationDeg ?? 0) + progress * 28;
    }

    // 3. Contador numérico cinético (0 -> targetNumber durante los primeros 0.9s)
    if (
      cue.counterNodeId &&
      node.id === cue.counterNodeId &&
      node.type === "text" &&
      cue.counterTargetNumber !== undefined
    ) {
      const countProg = easeOutQuint(localSec / 0.95);
      const val = Math.round(cue.counterTargetNumber * countProg);
      const txt = `${cue.counterPrefix ?? ""}${val}${cue.counterSuffix ?? ""}`;
      node.text = txt;
      node.wrappedLines = [txt];
    }

    // 4. Entrada escalonada por rol + transición de escena
    const roleDelay =
      node.role === "kicker"
        ? 0.05
        : node.role === "headline"
          ? 0.16
          : node.role === "subheadline" || node.role === "body"
            ? 0.30
            : node.role === "price_primary" || node.role === "price_secondary" || node.role === "cta"
              ? 0.42
              : 0.22;

    const e = easeOutQuint((localSec - roleDelay) / 0.55);
    const baseOp = node.opacity ?? 1;
    node.opacity = baseOp * e * (cue.transitionIn === "fade" ? transProg : 1);

    const slideExtra = cue.transitionIn === "slide_up" ? 80 * (1 - transProg) : 0;
    node.rect.y += 34 * (1 - e) + slideExtra;
  }

  return frame;
}

/**
 * Compila múltiples escenas encadenadas en un único Reel MP4 H.264 vertical 9:16
 * + Storyboard de 6 fotogramas clave (2 por escena).
 */
export function exportMultiSceneReel(input: MultiSceneReelInput): MultiSceneReelResult {
  const t0 = performance.now();
  const fps = input.fps ?? 20;
  const renderWidth = input.renderWidth ?? 540;

  mkdirSync(input.outDir, { recursive: true });
  const framesDir = join(input.outDir, `_v23_frames_${input.fileBaseName}`);
  mkdirSync(framesDir, { recursive: true });

  const framePngs: string[] = [];
  let frameIdx = 0;
  let totalDurationSec = 0;

  for (const cue of input.cues) {
    totalDurationSec += cue.durationSec;
    const cueFrames = Math.max(4, Math.round(cue.durationSec * fps));
    for (let f = 0; f < cueFrames; f++) {
      const localSec = f / fps;
      const frameScene = animateSceneFrame(cue, localSec);
      const svgPath = join(framesDir, `f_${String(frameIdx).padStart(4, "0")}.svg`);
      const pngPath = join(framesDir, `f_${String(frameIdx).padStart(4, "0")}.png`);
      writeFileSync(svgPath, compileSceneToSvg(frameScene), "utf-8");
      execFileSync("rsvg-convert", ["-f", "png", "-w", String(renderWidth), "-o", pngPath, svgPath]);
      framePngs.push(pngPath);
      frameIdx++;
    }
  }

  const mp4Path = join(input.outDir, `${input.fileBaseName}.mp4`);
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-framerate",
    String(fps),
    "-i",
    join(framesDir, "f_%04d.png"),
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-crf",
    "20",
    mp4Path,
  ]);

  // Storyboard de 6 keyframes distribuidos en las 3 escenas
  const picks = [0.08, 0.28, 0.42, 0.62, 0.78, 0.96].map((r) =>
    Math.min(framePngs.length - 1, Math.floor(framePngs.length * r))
  );
  const storyboardPngPath = join(input.outDir, `${input.fileBaseName}-storyboard-6f.png`);
  execFileSync("python3", [
    "-c",
    `
import sys
from PIL import Image
imgs = [Image.open(p).convert("RGB").resize((270, 480), Image.Resampling.LANCZOS) for p in sys.argv[2:]]
pad = 14
out = Image.new("RGB", (len(imgs)*270 + (len(imgs)+1)*pad, 480 + pad*2), (18, 18, 20))
for i, im in enumerate(imgs):
    out.paste(im, (pad + i*(270+pad), pad))
out.save(sys.argv[1], "PNG", optimize=True)
`,
    storyboardPngPath,
    ...picks.map((idx) => framePngs[idx]!),
  ]);

  rmSync(framesDir, { recursive: true, force: true });

  return {
    mp4Path,
    storyboardPngPath,
    totalDurationSec: Math.round(totalDurationSec * 10) / 10,
    frameCount: framePngs.length,
    fps,
    elapsedMs: Math.round(performance.now() - t0),
  };
}

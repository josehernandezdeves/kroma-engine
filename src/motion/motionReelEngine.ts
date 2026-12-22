/**
 * Kroma Prisma Engine (v1.4) — Deterministic Motion Stills / Reels Engine (9:16 MP4)
 * Convierte cualquier SceneGraph estático en un video vertical H.264 (.mp4) listo para
 * Instagram Reels / TikTok / Estados de WhatsApp, con entradas tipográficas escalonadas
 * por rol editorial, curva easeOutQuint y zoom Ken Burns sutil sobre la fotografía.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compileSceneToSvg } from "../compiler/svgCompiler.ts";
import type { NodeRole, SceneGraph } from "../contracts/scene.ts";

export interface MotionReelInput {
  scene: SceneGraph;
  outDir: string;
  fileBaseName: string;
  durationSec?: number; // default 3.0s
  fps?: number;         // default 20fps (60 frames -> rápido y fluido)
  renderWidth?: number; // default 540px (9:16 = 540×960)
}

export interface MotionReelResult {
  mp4Path: string;
  storyboardPngPath: string;
  frameCount: number;
  fps: number;
  durationSec: number;
  elapsedMs: number;
}

/** Curva de aceleración editorial easeOutQuint */
function easeOutQuint(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 5);
}

/** Ventana de entrada temporal (startSec, durationSec) según rol editorial */
function entranceWindow(role: NodeRole): { start: number; dur: number; dy: number } {
  switch (role) {
    case "kicker":
    case "logo":
      return { start: 0.12, dur: 0.55, dy: 24 };
    case "headline":
      return { start: 0.28, dur: 0.72, dy: 46 };
    case "subheadline":
    case "body":
      return { start: 0.56, dur: 0.65, dy: 30 };
    case "price_primary":
    case "price_secondary":
    case "badge":
    case "cta":
      return { start: 0.82, dur: 0.6, dy: 36 };
    case "footer":
    case "bcv_stamp":
      return { start: 1.08, dur: 0.5, dy: 16 };
    default:
      return { start: 0.0, dur: 0.4, dy: 0 };
  }
}

/** Construye el SceneGraph interpolado en el instante tSec */
function buildFrameScene(base: SceneGraph, tSec: number, durationSec: number): SceneGraph {
  const frame: SceneGraph = structuredClone(base);
  const globalProg = Math.min(1, tSec / Math.max(0.1, durationSec));

  for (const node of frame.nodes) {
    if (node.role === "product_photo" && node.type === "image") {
      // Zoom Ken Burns sutil (1.00 -> 1.055) centrado
      const zoom = 1 + 0.055 * globalProg;
      const newW = node.rect.w * zoom;
      const newH = node.rect.h * zoom;
      node.rect.x -= (newW - node.rect.w) * 0.5;
      node.rect.y -= (newH - node.rect.h) * 0.5;
      node.rect.w = newW;
      node.rect.h = newH;
      continue;
    }
    if (node.role === "background" || node.role === "scrim") continue;

    // Las cajas de decoración del precio acompañan la entrada del precio
    const effectiveRole: NodeRole =
      node.id.includes("price") || node.id.includes("badge")
        ? "price_primary"
        : node.role;
    const win = entranceWindow(effectiveRole);
    const localT = (tSec - win.start) / win.dur;
    const eased = easeOutQuint(localT);
    const baseOp = node.opacity ?? 1;

    node.opacity = baseOp * eased;
    node.rect.y += win.dy * (1 - eased);
  }

  return frame;
}

/**
 * Compila un SceneGraph estático en un video MP4 H.264 real (Reels / WhatsApp Status)
 * + genera una tira storyboard de 4 fotogramas clave para inspección visual.
 */
export function exportMotionReel(input: MotionReelInput): MotionReelResult {
  const t0 = performance.now();
  const durationSec = input.durationSec ?? 3.0;
  const fps = input.fps ?? 20;
  const renderWidth = input.renderWidth ?? 540;
  const frameCount = Math.round(durationSec * fps);

  mkdirSync(input.outDir, { recursive: true });
  const framesDir = join(input.outDir, `_frames_${input.fileBaseName}`);
  mkdirSync(framesDir, { recursive: true });

  const framePngs: string[] = [];
  for (let f = 0; f < frameCount; f++) {
    const tSec = f / fps;
    const frameScene = buildFrameScene(input.scene, tSec, durationSec);
    const svgStr = compileSceneToSvg(frameScene);
    const svgPath = join(framesDir, `f_${String(f).padStart(4, "0")}.svg`);
    const pngPath = join(framesDir, `f_${String(f).padStart(4, "0")}.png`);
    writeFileSync(svgPath, svgStr, "utf-8");
    execFileSync("rsvg-convert", ["-f", "png", "-w", String(renderWidth), "-o", pngPath, svgPath]);
    framePngs.push(pngPath);
  }

  // Compilar video MP4 H.264 real (yuv420p, compatible con Instagram/WhatsApp/iOS/Android)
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

  // Generar storyboard de 4 fotogramas clave (10%, 30%, 55%, 95%)
  const keyIndices = [
    Math.floor(frameCount * 0.1),
    Math.floor(frameCount * 0.3),
    Math.floor(frameCount * 0.55),
    frameCount - 1,
  ];
  const storyboardPngPath = join(input.outDir, `${input.fileBaseName}-storyboard.png`);
  execFileSync("python3", [
    "-c",
    `
import sys
from PIL import Image
imgs = [Image.open(p).convert("RGB") for p in sys.argv[2:]]
tw, th = imgs[0].size
pad = 18
out = Image.new("RGB", (len(imgs) * tw + (len(imgs) + 1) * pad, th + pad * 2), (20, 20, 22))
for i, im in enumerate(imgs):
    out.paste(im, (pad + i * (tw + pad), pad))
out.save(sys.argv[1], "PNG", optimize=True)
`,
    storyboardPngPath,
    ...keyIndices.map((idx) => framePngs[idx]!),
  ]);

  // Limpiar frames temporales para no llenar el disco
  rmSync(framesDir, { recursive: true, force: true });

  return {
    mp4Path,
    storyboardPngPath,
    frameCount,
    fps,
    durationSec,
    elapsedMs: Math.round(performance.now() - t0),
  };
}

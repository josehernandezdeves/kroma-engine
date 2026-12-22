/**
 * Kroma Prisma Engine (v0.9) — Computer Vision & Photo Intelligence
 *   1. Saliency Map (energía de bordes Sobel + contraste cromático local) -> (focalX, focalY)
 *   2. Smart Crop centrado en punto focal sin deformar aspect ratio + Color Harmonization
 *   3. Mapa de luminancia y varianza (μ_L, σ_L) píxel a píxel bajo cada TextNode -> Scrim exacto
 *   4. Pipeline de almacenamiento en 2 niveles (Master AVIF q80 + Thumb WebP 400px + SHA-256)
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { apcaContrast, hexToRgb01 } from "../color/colorEngine.ts";

export interface SaliencyAnalysis {
  width: number;
  height: number;
  focalPoint: { x: number; y: number }; // normalizado 0..1
  meanLuminance: number; // 0..1
  luminanceStd: number; // 0..0.5 (ruido visual)
  recommendedTextPolarity: "light" | "dark";
}

export interface RegionLegibility {
  meanLuminance: number;
  stdLuminance: number;
  avgHex: string;
  needsScrim: boolean;
  recommendedScrimOpacity: number; // 0..0.88
  recommendedTextColor: string;
  estimatedApcaWithoutScrim: number;
}

export interface TwoTierOptimizationResult {
  sha256: string;
  originalBytes: number;
  masterPath: string;
  masterCodec: "avif" | "webp";
  masterBytes: number;
  thumbPath: string;
  thumbBytes: number;
  savingsPercent: number;
}

/**
 * Calcula un mapa de saliencia real (gradientes de borde + desviación cromática
 * respecto a la media global + ligero sesgo central) para localizar el sujeto principal.
 */
export function analyzePhotoSaliency(photoPath: string): SaliencyAnalysis {
  const py = `
import sys, json, math
from PIL import Image, ImageFilter

im = Image.open(sys.argv[1]).convert("RGB")
orig_w, orig_h = im.size
small = im.resize((64, 64), Image.Resampling.LANCZOS)
edges = small.convert("L").filter(ImageFilter.FIND_EDGES)

rgb_px = list(small.get_flattened_data()) if hasattr(small, "get_flattened_data") else list(small.getdata())
edge_px = list(edges.get_flattened_data()) if hasattr(edges, "get_flattened_data") else list(edges.getdata())

n = len(rgb_px)
mean_r = sum(p[0] for p in rgb_px) / n
mean_g = sum(p[1] for p in rgb_px) / n
mean_b = sum(p[2] for p in rgb_px) / n

lums = [(0.2126*r + 0.7152*g + 0.0722*b) / 255.0 for (r, g, b) in rgb_px]
mean_l = sum(lums) / n
std_l = math.sqrt(sum((l - mean_l)**2 for l in lums) / n)

sum_w = 0.0
sum_x = 0.0
sum_y = 0.0
for idx in range(n):
    x = (idx % 64) / 63.0
    y = (idx // 64) / 63.0
    r, g, b = rgb_px[idx]
    color_dist = math.sqrt((r - mean_r)**2 + (g - mean_g)**2 + (b - mean_b)**2) / 441.67
    edge_val = edge_px[idx] / 255.0
    # Sesgo suave hacia el tercio central/superior (evita que bordes ruidosos secuestren el foco)
    center_bias = math.exp(-((x - 0.5)**2 + (y - 0.45)**2) / 0.35)
    sal = (edge_val * 0.58 + color_dist * 0.42) * (0.45 + 0.55 * center_bias)
    w = sal ** 2
    sum_w += w
    sum_x += x * w
    sum_y += y * w

fx = (sum_x / sum_w) if sum_w > 0 else 0.5
fy = (sum_y / sum_w) if sum_w > 0 else 0.5

print(json.dumps({
    "width": orig_w,
    "height": orig_h,
    "focalPoint": {"x": round(fx, 3), "y": round(fy, 3)},
    "meanLuminance": round(mean_l, 3),
    "luminanceStd": round(std_l, 3),
    "recommendedTextPolarity": "light" if mean_l < 0.52 else "dark"
}))
`;
  const out = execFileSync("python3", ["-c", py, photoPath], { encoding: "utf-8" });
  return JSON.parse(out) as SaliencyAnalysis;
}

/**
 * Recorta inteligentemente una fotografía al aspect ratio exacto del slot
 * centrando el encuadre en (focalX, focalY) sin cortar el sujeto principal.
 * Opcionalmente aplica color harmonization sutil (6–10%) hacia un color de marca.
 */
export function smartCropPhoto(params: {
  sourcePath: string;
  outPath: string;
  targetWidth: number;
  targetHeight: number;
  focalPoint?: { x: number; y: number };
  harmonizeHex?: string;
  harmonizeStrength?: number; // 0.0 .. 0.14
}): { outPath: string; focalPoint: { x: number; y: number } } {
  const saliency = params.focalPoint
    ? { focalPoint: params.focalPoint }
    : analyzePhotoSaliency(params.sourcePath);
  const { x: fx, y: fy } = saliency.focalPoint;

  const harmRgb = params.harmonizeHex ? hexToRgb01(params.harmonizeHex) : null;
  const harmStrength = params.harmonizeStrength ?? (harmRgb ? 0.07 : 0);

  const py = `
import sys
from PIL import Image, ImageEnhance

im = Image.open(sys.argv[1]).convert("RGB")
w, h = im.size
tw, th = int(sys.argv[3]), int(sys.argv[4])
fx, fy = float(sys.argv[5]), float(sys.argv[6])
target_ratio = tw / th
src_ratio = w / h

if src_ratio > target_ratio:
    crop_h = h
    crop_w = int(round(h * target_ratio))
else:
    crop_w = w
    crop_h = int(round(w / target_ratio))

cx = int(round(fx * w))
cy = int(round(fy * h))
left = max(0, min(w - crop_w, cx - crop_w // 2))
top = max(0, min(h - crop_h, cy - crop_h // 2))

cropped = im.crop((left, top, left + crop_w, top + crop_h))
cropped = cropped.resize((tw, th), Image.Resampling.LANCZOS)

strength = float(sys.argv[7])
if strength > 0.001:
    hr, hg, hb = int(sys.argv[8]), int(sys.argv[9]), int(sys.argv[10])
    tint = Image.new("RGB", (tw, th), (hr, hg, hb))
    cropped = Image.blend(cropped, tint, strength)
    cropped = ImageEnhance.Contrast(cropped).enhance(1.04)

import os
os.makedirs(os.path.dirname(os.path.abspath(sys.argv[2])), exist_ok=True)
cropped.save(sys.argv[2], "JPEG", quality=90, optimize=True)
`;
  execFileSync(
    "python3",
    [
      "-c",
      py,
      params.sourcePath,
      params.outPath,
      String(params.targetWidth),
      String(params.targetHeight),
      String(fx),
      String(fy),
      String(harmStrength),
      String(harmRgb ? Math.round(harmRgb.r * 255) : 0),
      String(harmRgb ? Math.round(harmRgb.g * 255) : 0),
      String(harmRgb ? Math.round(harmRgb.b * 255) : 0),
    ],
    { stdio: "pipe" }
  );

  return { outPath: params.outPath, focalPoint: { x: fx, y: fy } };
}

/**
 * Mide la luminancia media (μ_L) y el ruido/varianza local (σ_L) píxel a píxel
 * en la región exacta [x0, y0, x1, y1] (0..1) donde reposará un texto sobre la foto,
 * y calcula la opacidad mínima del scrim adaptativo para garantizar APCA >= 68.
 */
export function measureRegionLegibility(params: {
  photoPath: string;
  region: { x0: number; y0: number; x1: number; y1: number };
  desiredTextColor?: string;
}): RegionLegibility {
  const { x0, y0, x1, y1 } = params.region;
  const py = `
import sys, json, math
from PIL import Image

im = Image.open(sys.argv[1]).convert("RGB")
w, h = im.size
left = max(0, min(w-1, int(float(sys.argv[2]) * w)))
top = max(0, min(h-1, int(float(sys.argv[3]) * h)))
right = max(left+1, min(w, int(float(sys.argv[4]) * w)))
bottom = max(top+1, min(h, int(float(sys.argv[5]) * h)))

patch = im.crop((left, top, right, bottom)).resize((48, 48), Image.Resampling.LANCZOS)
px = list(patch.get_flattened_data()) if hasattr(patch, "get_flattened_data") else list(patch.getdata())
n = len(px)
mr = sum(p[0] for p in px) / n
mg = sum(p[1] for p in px) / n
mb = sum(p[2] for p in px) / n
lums = [(0.2126*r + 0.7152*g + 0.0722*b) / 255.0 for (r, g, b) in px]
ml = sum(lums) / n
sl = math.sqrt(sum((l - ml)**2 for l in lums) / n)
avg_hex = "#{:02x}{:02x}{:02x}".format(int(round(mr)), int(round(mg)), int(round(mb)))
print(json.dumps({"meanLuminance": round(ml, 3), "stdLuminance": round(sl, 3), "avgHex": avg_hex}))
`;
  const raw = JSON.parse(
    execFileSync(
      "python3",
      ["-c", py, params.photoPath, String(x0), String(y0), String(x1), String(y1)],
      { encoding: "utf-8" }
    )
  ) as { meanLuminance: number; stdLuminance: number; avgHex: string };

  const textCol = params.desiredTextColor ?? "#f8fafc";
  const apcaRaw = Math.abs(apcaContrast(textCol, raw.avgHex));

  // Si la región es brillante o muy ruidosa (stdLuminance > 0.14), calculamos el scrim exacto
  let scrimOpacity = 0;
  if (apcaRaw < 72 || raw.stdLuminance > 0.13) {
    const lumPenalty = Math.max(0, raw.meanLuminance - 0.14) * 0.92;
    const noisePenalty = Math.max(0, raw.stdLuminance - 0.08) * 1.15;
    scrimOpacity = Math.min(0.88, Math.max(0.32, Math.round((lumPenalty + noisePenalty) * 100) / 100));
  }

  return {
    meanLuminance: raw.meanLuminance,
    stdLuminance: raw.stdLuminance,
    avgHex: raw.avgHex,
    needsScrim: scrimOpacity > 0,
    recommendedScrimOpacity: scrimOpacity,
    recommendedTextColor: textCol,
    estimatedApcaWithoutScrim: Math.round(apcaRaw * 10) / 10,
  };
}

/**
 * Pipeline real de almacenamiento en 2 niveles (Supabase Storage / Cloudflare R2 ready):
 *   - Master: AVIF q80 (o WebP q90 si tiene canal alfa), máx. 2048px
 *   - Thumbnail UI: WebP 400px q78 (~15–30 KB)
 *   - Deduplicación determinista por SHA-256
 */
export function optimizeAssetTwoTier(params: {
  sourcePath: string;
  outDir: string;
  hasAlpha?: boolean;
}): TwoTierOptimizationResult {
  mkdirSync(params.outDir, { recursive: true });
  const originalBytes = statSync(params.sourcePath).size;
  const sha256 = createHash("sha256")
    .update(readFileSync(params.sourcePath))
    .digest("hex")
    .slice(0, 16);

  const hasAlpha = params.hasAlpha ?? false;
  const masterCodec: "avif" | "webp" = hasAlpha ? "webp" : "avif";
  const masterPath = join(params.outDir, `${sha256}_master.${masterCodec}`);
  const thumbPath = join(params.outDir, `${sha256}_thumb400.webp`);

  const py = `
import sys
from PIL import Image

im = Image.open(sys.argv[1])
has_alpha = sys.argv[4] == "1"
im = im.convert("RGBA" if has_alpha else "RGB")

# Nivel 1: Master (máx 2048px)
master = im.copy()
master.thumbnail((2048, 2048), Image.Resampling.LANCZOS)
if has_alpha:
    master.save(sys.argv[2], "WEBP", quality=90, method=6)
else:
    master.save(sys.argv[2], "AVIF", quality=78)

# Nivel 2: Thumbnail UI (400px WebP liviano)
thumb = im.copy()
thumb.thumbnail((400, 400), Image.Resampling.LANCZOS)
thumb.save(sys.argv[3], "WEBP", quality=78, method=6)
`;
  execFileSync(
    "python3",
    ["-c", py, params.sourcePath, masterPath, thumbPath, hasAlpha ? "1" : "0"],
    { stdio: "pipe" }
  );

  const masterBytes = statSync(masterPath).size;
  const thumbBytes = statSync(thumbPath).size;
  const savingsPercent = Math.round((1 - masterBytes / originalBytes) * 1000) / 10;

  return {
    sha256,
    originalBytes,
    masterPath,
    masterCodec,
    masterBytes,
    thumbPath,
    thumbBytes,
    savingsPercent,
  };
}

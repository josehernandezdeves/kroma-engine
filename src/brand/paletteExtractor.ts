/**
 * Kroma Prisma Engine (v0.8) — Perceptual Palette Extractor & WhatsApp Logo Rescuer
 * Extrae paletas reales desde logos PNG/JPG/WebP/SVG usando:
 *   1. Detección perimetral de fondo sólido (descarta fondos blancos/negros de JPGs de WhatsApp)
 *   2. Clustering K-Means++ en espacio CIELAB ponderado por área × croma
 *   3. Fusión perceptual por distancia CIEDE2000 (ΔE_00 < 14)
 *   4. Rescate de logo: recorte de fondo sólido + generación de variantes full_color / mono_light / mono_dark
 */

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import {
  generateToneRamp,
  hexToOklch,
  oklchToHex,
  rgb01ToHex,
} from "../color/colorEngine.ts";
import type { BrandPalette, LogoVariantAsset } from "../contracts/brand.ts";

interface LabColor {
  L: number;
  a: number;
  b: number;
}

interface SamplePixel {
  r: number;
  g: number;
  b: number;
  lab: LabColor;
  chroma: number;
  weight: number;
}

function srgbToLinear(v: number): number {
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

/** sRGB [0..1] -> CIE L*a*b* (D65) */
export function rgb01ToLab(r: number, g: number, b: number): LabColor {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const x = (0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb) / 0.95047;
  const y = (0.2126729 * lr + 0.7151522 * lg + 0.072175 * lb) / 1.0;
  const z = (0.0193339 * lr + 0.119192 * lg + 0.9503041 * lb) / 1.08883;

  const f = (t: number) =>
    t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;

  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return {
    L: 116 * fy - 16,
    a: 500 * (fx - fy),
    b: 200 * (fy - fz),
  };
}

/** Distancia perceptual CIEDE2000 (ΔE_00) simplificada de alta precisión */
export function deltaE2000(c1: LabColor, c2: LabColor): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const deg = (r: number) => (r * 180) / Math.PI;

  const C1 = Math.hypot(c1.a, c1.b);
  const C2 = Math.hypot(c2.a, c2.b);
  const Cbar = (C1 + C2) * 0.5;
  const Cbar7 = Math.pow(Cbar, 7);
  const G = 0.5 * (1 - Math.sqrt(Cbar7 / (Cbar7 + Math.pow(25, 7))));

  const a1p = (1 + G) * c1.a;
  const a2p = (1 + G) * c2.a;
  const C1p = Math.hypot(a1p, c1.b);
  const C2p = Math.hypot(a2p, c2.b);

  const hAngle = (b: number, ap: number) => {
    if (b === 0 && ap === 0) return 0;
    const h = deg(Math.atan2(b, ap));
    return h >= 0 ? h : h + 360;
  };
  const h1p = hAngle(c1.b, a1p);
  const h2p = hAngle(c2.b, a2p);

  const dLp = c2.L - c1.L;
  const dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) {
    const diff = h2p - h1p;
    if (Math.abs(diff) <= 180) dhp = diff;
    else if (diff > 180) dhp = diff - 360;
    else dhp = diff + 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dhp * 0.5));

  const Lbarp = (c1.L + c2.L) * 0.5;
  const Cbarp = (C1p + C2p) * 0.5;
  let hbarp = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hbarp *= 0.5;
    else if (h1p + h2p < 360) hbarp = (h1p + h2p + 360) * 0.5;
    else hbarp = (h1p + h2p - 360) * 0.5;
  }

  const T =
    1 -
    0.17 * Math.cos(rad(hbarp - 30)) +
    0.24 * Math.cos(rad(2 * hbarp)) +
    0.32 * Math.cos(rad(3 * hbarp + 6)) -
    0.2 * Math.cos(rad(4 * hbarp - 63));

  const dTheta = 30 * Math.exp(-Math.pow((hbarp - 275) / 25, 2));
  const Cbarp7 = Math.pow(Cbarp, 7);
  const RC = 2 * Math.sqrt(Cbarp7 / (Cbarp7 + Math.pow(25, 7)));
  const SL = 1 + (0.015 * Math.pow(Lbarp - 50, 2)) / Math.sqrt(20 + Math.pow(Lbarp - 50, 2));
  const SC = 1 + 0.045 * Cbarp;
  const SH = 1 + 0.015 * Cbarp * T;
  const RT = -Math.sin(rad(2 * dTheta)) * RC;

  return Math.sqrt(
    Math.pow(dLp / SL, 2) +
      Math.pow(dCp / SC, 2) +
      Math.pow(dHp / SH, 2) +
      RT * (dCp / SC) * (dHp / SH)
  );
}

/** Decodifica cualquier logo (PNG/JPG/WebP/SVG) a un buffer RGBA compacto (máx 96x96) */
function decodeLogoToRgba(logoPath: string, scratchDir: string): {
  width: number;
  height: number;
  rgba: Uint8Array;
  hasSolidBackground: boolean;
} {
  mkdirSync(scratchDir, { recursive: true });
  let rasterPath = logoPath;
  if (extname(logoPath).toLowerCase() === ".svg") {
    rasterPath = join(scratchDir, "_svg_raster.png");
    execFileSync("rsvg-convert", ["-w", "160", "-o", rasterPath, logoPath], {
      stdio: "pipe",
    });
  }

  const pyScript = `
import sys, json
from PIL import Image, ImageFilter
im = Image.open(sys.argv[1]).convert("RGBA")
im.thumbnail((96, 96), Image.Resampling.LANCZOS)
w, h = im.size
px = list(im.get_flattened_data()) if hasattr(im, "get_flattened_data") else list(im.getdata())
# Detectar si el perímetro es opaco y uniforme (ej. JPG de WhatsApp con fondo sólido)
border = []
for x in range(w):
    border.append(px[x])
    border.append(px[(h-1)*w + x])
for y in range(h):
    border.append(px[y*w])
    border.append(px[y*w + (w-1)])
opaque_border = [p for p in border if p[3] > 200]
has_solid_bg = len(opaque_border) > len(border) * 0.85
print(json.dumps({"w": w, "h": h, "solid": has_solid_bg, "data": [c for p in px for c in p]}))
`;
  const rawJson = execFileSync("python3", ["-c", pyScript, rasterPath], {
    encoding: "utf-8",
    maxBuffer: 10 * 1024 * 1024,
  });
  const parsed = JSON.parse(rawJson) as {
    w: number;
    h: number;
    solid: boolean;
    data: number[];
  };
  return {
    width: parsed.w,
    height: parsed.h,
    rgba: Uint8Array.from(parsed.data),
    hasSolidBackground: parsed.solid,
  };
}

export interface ExtractedColorCluster {
  hex: string;
  lab: LabColor;
  chroma: number;
  share: number; // 0..1
}

/**
 * Ejecuta K-Means++ determinista en CIELAB ponderado por croma y fusiona por ΔE_00.
 */
export function extractDominantColors(
  logoPath: string,
  scratchDir: string,
  k = 6
): { clusters: ExtractedColorCluster[]; hasSolidBackground: boolean } {
  const { width, height, rgba, hasSolidBackground } = decodeLogoToRgba(
    logoPath,
    scratchDir
  );

  // Calcular color promedio de borde para filtrar fondo sólido (JPG de WhatsApp)
  let bgLab: LabColor | null = null;
  if (hasSolidBackground) {
    let br = 0;
    let bg = 0;
    let bb = 0;
    let bc = 0;
    const sampleAt = (x: number, y: number) => {
      const idx = (y * width + x) * 4;
      if ((rgba[idx + 3] ?? 0) > 200) {
        br += (rgba[idx] ?? 0) / 255;
        bg += (rgba[idx + 1] ?? 0) / 255;
        bb += (rgba[idx + 2] ?? 0) / 255;
        bc++;
      }
    };
    for (let x = 0; x < width; x++) {
      sampleAt(x, 0);
      sampleAt(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
      sampleAt(0, y);
      sampleAt(width - 1, y);
    }
    if (bc > 0) bgLab = rgb01ToLab(br / bc, bg / bc, bb / bc);
  }

  const samples: SamplePixel[] = [];
  for (let i = 0; i < rgba.length; i += 4) {
    const a = (rgba[i + 3] ?? 0) / 255;
    if (a < 0.55) continue;
    const r = (rgba[i] ?? 0) / 255;
    const g = (rgba[i + 1] ?? 0) / 255;
    const b = (rgba[i + 2] ?? 0) / 255;
    const lab = rgb01ToLab(r, g, b);
    if (bgLab && deltaE2000(lab, bgLab) < 16) continue; // descartar fondo sólido
    const chroma = Math.hypot(lab.a, lab.b);
    const weight = 1 + 0.06 * chroma; // prioriza colores vivos de marca sobre grises/artefactos
    samples.push({ r, g, b, lab, chroma, weight });
  }

  if (samples.length === 0) {
    return {
      clusters: [{ hex: "#2563eb", lab: rgb01ToLab(0.145, 0.388, 0.922), chroma: 70, share: 1 }],
      hasSolidBackground,
    };
  }

  // Inicialización K-Means++ determinista (elige el pixel más cromático primero)
  const centroids: LabColor[] = [];
  const sortedByChroma = [...samples].sort((a, b) => b.chroma - a.chroma);
  centroids.push({ ...sortedByChroma[0]!.lab });

  const targetK = Math.min(k, samples.length);
  while (centroids.length < targetK) {
    let bestSample = samples[0]!;
    let bestDist = -1;
    for (let i = 0; i < samples.length; i += 3) {
      const s = samples[i]!;
      let minD = Infinity;
      for (const c of centroids) {
        const d = Math.hypot(s.lab.L - c.L, s.lab.a - c.a, s.lab.b - c.b);
        if (d < minD) minD = d;
      }
      const score = minD * s.weight;
      if (score > bestDist) {
        bestDist = score;
        bestSample = s;
      }
    }
    centroids.push({ ...bestSample.lab });
  }

  // 10 iteraciones de K-Means ponderado
  const assignments = new Int32Array(samples.length);
  for (let iter = 0; iter < 10; iter++) {
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i]!;
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < centroids.length; c++) {
        const cen = centroids[c]!;
        const d = Math.hypot(s.lab.L - cen.L, s.lab.a - cen.a, s.lab.b - cen.b);
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      assignments[i] = bestC;
    }

    for (let c = 0; c < centroids.length; c++) {
      let sL = 0, sA = 0, sB = 0, sW = 0;
      for (let i = 0; i < samples.length; i++) {
        if (assignments[i] !== c) continue;
        const s = samples[i]!;
        sL += s.lab.L * s.weight;
        sA += s.lab.a * s.weight;
        sB += s.lab.b * s.weight;
        sW += s.weight;
      }
      if (sW > 0) {
        centroids[c] = { L: sL / sW, a: sA / sW, b: sB / sW };
      }
    }
  }

  // Construir clusters con RGB promedio real
  const rawClusters: ExtractedColorCluster[] = [];
  for (let c = 0; c < centroids.length; c++) {
    let sr = 0, sg = 0, sb = 0, count = 0;
    for (let i = 0; i < samples.length; i++) {
      if (assignments[i] !== c) continue;
      const s = samples[i]!;
      sr += s.r;
      sg += s.g;
      sb += s.b;
      count++;
    }
    if (count === 0) continue;
    const r = sr / count;
    const g = sg / count;
    const b = sb / count;
    const lab = rgb01ToLab(r, g, b);
    rawClusters.push({
      hex: rgb01ToHex({ r, g, b }),
      lab,
      chroma: Math.hypot(lab.a, lab.b),
      share: count / samples.length,
    });
  }

  // Ordenar por relevancia (share × boost de croma) y fusionar por ΔE_00 < 14
  rawClusters.sort(
    (a, b) => b.share * (1 + b.chroma * 0.05) - a.share * (1 + a.chroma * 0.05)
  );
  const merged: ExtractedColorCluster[] = [];
  for (const cl of rawClusters) {
    const existing = merged.find((m) => deltaE2000(m.lab, cl.lab) < 14);
    if (existing) {
      existing.share += cl.share;
    } else {
      merged.push({ ...cl });
    }
  }

  return { clusters: merged, hasSolidBackground };
}

/** Convierte clusters extraídos en una BrandPalette completa con rampas OKLCH 50..950 */
export function buildPaletteFromClusters(
  clusters: ExtractedColorCluster[]
): BrandPalette {
  const chromatic = clusters.filter((c) => c.chroma >= 14);
  const primaryCluster = chromatic[0] ?? clusters[0]!;
  const pOklch = hexToOklch(primaryCluster.hex);

  // Asegurar que primary no sea casi negro ni casi blanco
  const primary = oklchToHex({
    l: Math.max(0.28, Math.min(0.68, pOklch.l)),
    c: Math.max(0.06, pOklch.c),
    h: pOklch.h,
  });

  // Secondary: 2do cluster cromático distinto o análogo refinado en OKLCH
  const secondaryCluster = chromatic.find(
    (c) => deltaE2000(c.lab, primaryCluster.lab) >= 22
  );
  const secondary = secondaryCluster
    ? secondaryCluster.hex
    : oklchToHex({
        l: Math.max(0.32, Math.min(0.62, pOklch.l - 0.06)),
        c: Math.max(0.05, pOklch.c * 0.72),
        h: (pOklch.h + 32) % 360,
      });

  // Accent: 3er cluster distinto o complementario dividido en OKLCH
  const accentCluster = chromatic.find(
    (c) =>
      deltaE2000(c.lab, primaryCluster.lab) >= 26 &&
      (!secondaryCluster || deltaE2000(c.lab, secondaryCluster.lab) >= 22)
  );
  const accent = accentCluster
    ? accentCluster.hex
    : oklchToHex({
        l: 0.64,
        c: Math.min(0.2, Math.max(0.11, pOklch.c * 0.95)),
        h: (pOklch.h + 150) % 360,
      });

  // Neutros teñidos sutilmente con el tono de la marca (nunca #000/#fff estériles)
  const neutralDark = oklchToHex({ l: 0.16, c: Math.min(0.025, pOklch.c * 0.16), h: pOklch.h });
  const neutralLight = oklchToHex({ l: 0.968, c: Math.min(0.015, pOklch.c * 0.1), h: pOklch.h });

  return {
    primary,
    secondary,
    accent,
    neutralDark,
    neutralLight,
    ramps: {
      primary: generateToneRamp(primary),
      secondary: generateToneRamp(secondary),
      accent: generateToneRamp(accent),
      neutral: generateToneRamp(neutralDark),
    },
  };
}

/**
 * Rescata un logo raster (ej. JPG de WhatsApp con fondo blanco/sólido):
 * aplica flood-fill desde las esquinas para eliminar el fondo sólido, recorta el
 * bounding box exacto de la tinta y genera 3 variantes limpias (color, blanco, negro).
 */
export function rescueAndGenerateLogoVariants(params: {
  logoPath: string;
  outDir: string;
  brandId: string;
}): LogoVariantAsset[] {
  const { logoPath, outDir, brandId } = params;
  mkdirSync(outDir, { recursive: true });

  let sourceForRescue = logoPath;
  const isSvg = extname(logoPath).toLowerCase() === ".svg";
  if (isSvg) {
    sourceForRescue = join(outDir, `${brandId}-raster-base.png`);
    execFileSync("rsvg-convert", ["-w", "512", "-o", sourceForRescue, logoPath], {
      stdio: "pipe",
    });
  }

  const outColor = join(outDir, `${brandId}-logo-color.png`);
  const outLight = join(outDir, `${brandId}-logo-light.png`);
  const outDark = join(outDir, `${brandId}-logo-dark.png`);

  const pyRescue = `
import sys, json
from collections import deque
from PIL import Image

im = Image.open(sys.argv[1]).convert("RGBA")
w, h = im.size
px = im.load()

# Detectar si tiene fondo sólido opaco en las 4 esquinas
corners = [px[0,0], px[w-1,0], px[0,h-1], px[w-1,h-1]]
opaque_corners = [c for c in corners if c[3] > 210]
if len(opaque_corners) >= 3:
    bg_r = sum(c[0] for c in opaque_corners) / len(opaque_corners)
    bg_g = sum(c[1] for c in opaque_corners) / len(opaque_corners)
    bg_b = sum(c[2] for c in opaque_corners) / len(opaque_corners)
    # Flood-fill BFS desde los bordes para quitar solo el fondo exterior
    visited = [[False]*w for _ in range(h)]
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h-1))
    for y in range(h):
        q.append((0, y)); q.append((w-1, y))
    tol = 42
    while q:
        x, y = q.popleft()
        if x < 0 or x >= w or y < 0 or y >= h or visited[y][x]:
            continue
        visited[y][x] = True
        r, g, b, a = px[x, y]
        dist = ((r - bg_r)**2 + (g - bg_g)**2 + (b - bg_b)**2) ** 0.5
        if a < 30 or dist <= tol:
            px[x, y] = (r, g, b, 0)
            q.append((x+1, y)); q.append((x-1, y))
            q.append((x, y+1)); q.append((x, y-1))

# Recortar bounding box ajustado de tinta visible
bbox = im.getbbox()
if bbox:
    im = im.crop(bbox)

rw, rh = im.size
im.save(sys.argv[2], "PNG")

# Variantes monocromas inteligentes: si el logo tiene detalles internos muy claros
# (ej. triángulo blanco dentro de un emblema circular), los recorta como knockout
# para que el emblema siga siendo 100% reconocible en monocromo!
rgba_px = list(im.get_flattened_data()) if hasattr(im, "get_flattened_data") else list(im.getdata())
opaque_lums = [0.2126*r + 0.7152*g + 0.0722*b for (r, g, b, a) in rgba_px if a > 120]
has_contrast_range = (max(opaque_lums) - min(opaque_lums)) > 90 if opaque_lums else False

knockout_alpha = []
for (r, g, b, a) in rgba_px:
    if a < 20:
        knockout_alpha.append(0)
    elif has_contrast_range and (0.2126*r + 0.7152*g + 0.0722*b) > 215:
        knockout_alpha.append(0)
    else:
        knockout_alpha.append(a)

alpha_img = Image.new("L", (rw, rh))
alpha_img.putdata(knockout_alpha)

light = Image.new("RGBA", (rw, rh), (248, 250, 252, 255))
light.putalpha(alpha_img)
light.save(sys.argv[3], "PNG")

dark = Image.new("RGBA", (rw, rh), (18, 18, 18, 255))
dark.putalpha(alpha_img)
dark.save(sys.argv[4], "PNG")

print(json.dumps({"w": rw, "h": rh, "aspect": round(rw / max(1, rh), 4)}))
`;

  const metaStr = execFileSync(
    "python3",
    ["-c", pyRescue, sourceForRescue, outColor, outLight, outDark],
    { encoding: "utf-8" }
  );
  const meta = JSON.parse(metaStr) as { w: number; h: number; aspect: number };

  const sha = (p: string) =>
    createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 16);

  return [
    {
      id: `${brandId}_full_color`,
      variant: "full_color",
      src: outColor,
      aspectRatio: meta.aspect,
      minWidthPx: 44,
      clearSpaceFactor: 0.25,
      sha256: sha(outColor),
    },
    {
      id: `${brandId}_mono_light`,
      variant: "mono_light",
      src: outLight,
      aspectRatio: meta.aspect,
      minWidthPx: 44,
      clearSpaceFactor: 0.25,
      sha256: sha(outLight),
    },
    {
      id: `${brandId}_mono_dark`,
      variant: "mono_dark",
      src: outDark,
      aspectRatio: meta.aspect,
      minWidthPx: 44,
      clearSpaceFactor: 0.25,
      sha256: sha(outDark),
    },
  ];
}

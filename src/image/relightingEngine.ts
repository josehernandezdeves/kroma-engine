/**
 * Kroma Prisma Engine (v1.9) — Studio Subject Relighting & Directional Rim-Light Engine
 * Aplica iluminación de estudio direccional con color configurable sobre cualquier producto recortado:
 *  - Rim Light físico direccional calculado desde el gradiente de la silueta alfa (solo ilumina la cara hacia la luz)
 *  - Key Light especular sobre las altas luces del material (cuero, metal, plástico)
 *  - Desplazamiento coherente de la sombra proyectada en dirección opuesta a la fuente de luz
 */

import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export type LightDirection = "top_left" | "top_right" | "bottom_left" | "rim_top";

export interface StudioLightingConfig {
  /** Color de la luz de estudio en hex (ej. "#ff3b2f", "#38bdf8", "#f59e0b") */
  lightHex: string;
  /** Dirección de la fuente de luz principal */
  direction: LightDirection;
  /** Intensidad de la luz [0.15 .. 1.0], default 0.72 */
  intensity?: number;
  /** Tinte ambiental sutil en el ciclorama de fondo (default true) */
  tintBackdrop?: boolean;
}

/** Devuelve vector unitario hacia la fuente de luz y offset coherente de la sombra opuesta */
export function getLightVectors(direction: LightDirection): {
  lx: number;
  ly: number;
  shadowDx: number;
  shadowDy: number;
  backdropOriginX: number; // 0..1
  backdropOriginY: number; // 0..1
} {
  switch (direction) {
    case "top_right":
      return { lx: 0.78, ly: -0.62, shadowDx: -24, shadowDy: 24, backdropOriginX: 0.82, backdropOriginY: 0.18 };
    case "bottom_left":
      return { lx: -0.78, ly: 0.62, shadowDx: 24, shadowDy: -18, backdropOriginX: 0.18, backdropOriginY: 0.80 };
    case "rim_top":
      return { lx: 0.0, ly: -1.0, shadowDx: 0, shadowDy: 28, backdropOriginX: 0.5, backdropOriginY: 0.14 };
    case "top_left":
    default:
      return { lx: -0.78, ly: -0.62, shadowDx: 24, shadowDy: 24, backdropOriginX: 0.18, backdropOriginY: 0.18 };
  }
}

/**
 * Re-ilumina un PNG RGBA recortado con rim-light direccional físico + key-light especular
 * en el color elegido (`lightHex`), devolviendo la ruta del PNG re-iluminado.
 */
export function applyStudioRelighting(params: {
  cutoutPngPath: string;
  outRelitPngPath: string;
  lighting: StudioLightingConfig;
}): string {
  mkdirSync(dirname(params.outRelitPngPath), { recursive: true });
  const intensity = Math.max(0.1, Math.min(1.0, params.lighting.intensity ?? 0.72));
  const vec = getLightVectors(params.lighting.direction);
  const clean = params.lighting.lightHex.replace("#", "");
  const lr = Number.parseInt(clean.slice(0, 2), 16) || 255;
  const lg = Number.parseInt(clean.slice(2, 4), 16) || 255;
  const lb = Number.parseInt(clean.slice(4, 6), 16) || 255;

  const py = `
import sys, math
from PIL import Image, ImageFilter

src = sys.argv[1]
dst = sys.argv[2]
lr, lg, lb = int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
lx, ly = float(sys.argv[6]), float(sys.argv[7])
intensity = float(sys.argv[8])

im = Image.open(src).convert("RGBA")
w, h = im.size
r_ch, g_ch, b_ch, a_ch = im.split()

# 1. Crear mapa de distancia interior suave desde el contorno alfa para calcular normales 2D
a_blur = a_ch.filter(ImageFilter.GaussianBlur(10))
abpx = a_blur.load()
ipx = im.load()

for y in range(h):
    ym = max(0, y - 3)
    yp = min(h - 1, y + 3)
    for x in range(w):
        r, g, b, a = ipx[x, y]
        if a < 16:
            continue
        xm = max(0, x - 3)
        xp = min(w - 1, x + 3)

        # Gradiente de la silueta alfa apunta hacia ADENTRO del objeto; -grad apunta hacia AFUERA (normal de borde)
        gx = (abpx[xp, y] - abpx[xm, y]) / 255.0
        gy = (abpx[x, yp] - abpx[x, ym]) / 255.0
        nx, ny = -gx, -gy
        nlen = math.sqrt(nx * nx + ny * ny)

        # Factor de rim-light direccional (solo donde la normal mira hacia la fuente de luz)
        rim = 0.0
        if nlen > 0.03:
            dot = (nx * lx + ny * ly) / nlen
            if dot > 0.0:
                rim = min(1.0, (dot ** 1.35) * min(1.0, nlen * 3.8))

        # Factor de dirección espacial global (cara del objeto más cercana a la luz)
        u = (x / max(1, w - 1)) * 2.0 - 1.0
        v = (y / max(1, h - 1)) * 2.0 - 1.0
        spatial = max(0.0, min(1.0, (u * lx + v * ly) * 0.5 + 0.55))

        # Luminancia local (para tintar reflejos especulares en cuero/metal sin lavar negros profundos)
        lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0
        spec = max(0.0, (lum - 0.16) / 0.84) * spatial

        # Combinación óptica: rim-light intenso en el contorno + key-light especular en los brillos
        add_factor = intensity * (rim * 0.82 + spec * 0.42)
        if add_factor > 0.004:
            # Screen-like blend que respeta el detalle del material
            nr = r + (255 - r) * (lr / 255.0) * add_factor
            ng = g + (255 - g) * (lg / 255.0) * add_factor
            nb = b + (255 - b) * (lb / 255.0) * add_factor
            ipx[x, y] = (
                max(0, min(255, int(round(nr)))),
                max(0, min(255, int(round(ng)))),
                max(0, min(255, int(round(nb)))),
                a,
            )

im.save(dst, "PNG", optimize=True)
`;

  execFileSync("python3", [
    "-c",
    py,
    params.cutoutPngPath,
    params.outRelitPngPath,
    String(lr),
    String(lg),
    String(lb),
    String(vec.lx),
    String(vec.ly),
    String(intensity),
  ]);

  return params.outRelitPngPath;
}

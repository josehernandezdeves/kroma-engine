/**
 * Kroma Prisma Engine (v1.6) — Product Subject Cutout & 2-Layer Studio Shadow Engine
 * Extrae sujetos/productos de fotos de estudio con:
 *  - Modelo de fondo bilineal (interpola las 4 esquinas para eliminar gradientes de iluminación de estudio)
 *  - BFS Flood-Fill perceptual + limpieza de componentes conexos (descarta islas/parches sueltos)
 *  - Alpha Matting suave + Descontaminación de halo (Color Spill Removal)
 *  - Síntesis física de sombra proyectada (Cast Shadow) desde la silueta real del sujeto
 */

import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export interface CutoutInput {
  sourcePath: string;
  outCutoutPngPath: string;
  outShadowPngPath: string;
  /** Tolerancia perceptual contra el modelo bilineal de fondo [24..80] */
  tolerance?: number;
  /** Radio de suavizado de sombra proyectada (px) */
  shadowBlur?: number;
  /** Opacidad máxima de la sombra proyectada [0..1] */
  shadowOpacity?: number;
}

export interface CutoutResult {
  cutoutPngPath: string;
  shadowPngPath: string;
  width: number;
  height: number;
  aspectRatio: number;
  foregroundCoveragePct: number;
}

/**
 * Ejecuta recorte real de sujeto con modelo bilineal de iluminación de estudio,
 * limpieza de islas desconectadas y generación de sombra física proyectada.
 */
export function extractProductCutout(input: CutoutInput): CutoutResult {
  mkdirSync(dirname(input.outCutoutPngPath), { recursive: true });
  mkdirSync(dirname(input.outShadowPngPath), { recursive: true });

  const tolerance = input.tolerance ?? 44;
  const shadowBlur = input.shadowBlur ?? 22;
  const shadowOpacity = input.shadowOpacity ?? 0.40;

  const py = `
import sys, json, math
from collections import deque
from PIL import Image, ImageFilter

src_path = sys.argv[1]
out_cutout = sys.argv[2]
out_shadow = sys.argv[3]
tol = float(sys.argv[4])
shadow_blur = float(sys.argv[5])
shadow_op = float(sys.argv[6])

im = Image.open(src_path).convert("RGBA")
max_dim = 1100
if max(im.size) > max_dim:
    scale = max_dim / max(im.size)
    im = im.resize((int(round(im.width * scale)), int(round(im.height * scale))), Image.Resampling.LANCZOS)

w, h = im.size
px = im.load()

# 1. Muestrear las 4 esquinas (parche 16x16) para modelar el gradiente de iluminación de estudio
def patch_median(x0, y0, x1, y1):
    rs, gs, bs = [], [], []
    for yy in range(max(0, y0), min(h, y1)):
        for xx in range(max(0, x0), min(w, x1)):
            r, g, b, _ = px[xx, yy]
            rs.append(r); gs.append(g); bs.append(b)
    rs.sort(); gs.sort(); bs.sort()
    m = len(rs) // 2
    return (rs[m], gs[m], bs[m])

tl = patch_median(0, 0, 20, 20)
tr = patch_median(w - 20, 0, w, 20)
bl = patch_median(0, h - 20, 20, h)
br = patch_median(w - 20, h - 20, w, h)

def expected_bg(x, y):
    u = x / max(1, w - 1)
    v = y / max(1, h - 1)
    r = (1 - u) * (1 - v) * tl[0] + u * (1 - v) * tr[0] + (1 - u) * v * bl[0] + u * v * br[0]
    g = (1 - u) * (1 - v) * tl[1] + u * (1 - v) * tr[1] + (1 - u) * v * bl[1] + u * v * br[1]
    b = (1 - u) * (1 - v) * tl[2] + u * (1 - v) * tr[2] + (1 - u) * v * bl[2] + u * v * br[2]
    return (r, g, b)

def color_dist(r, g, b, r2, g2, b2):
    # Distancia euclidiana normalizada [0..255]
    dr = r - r2
    dg = g - g2
    db = b - b2
    return math.sqrt((dr * dr + dg * dg + db * db) / 3.0)

import colorsys

# Detectar si es fondo de estudio blanco/gris neutro o ciclorama de color saturado (ej. amarillo/rojo)
corner_lums = [(0.299*c[0] + 0.587*c[1] + 0.114*c[2]) for c in (tl, tr, bl, br)]
corner_sats = [(max(c) - min(c)) for c in (tl, tr, bl, br)]
is_light_studio = (sum(corner_lums) / 4.0 > 185.0) and (sum(corner_sats) / 4.0 < 28.0)
avg_bg = (sum(c[0] for c in (tl, tr, bl, br)) / 4.0, sum(c[1] for c in (tl, tr, bl, br)) / 4.0, sum(c[2] for c in (tl, tr, bl, br)) / 4.0)
bg_h, bg_s, bg_v = colorsys.rgb_to_hsv(avg_bg[0] / 255.0, avg_bg[1] / 255.0, avg_bg[2] / 255.0)
is_colored_studio = (not is_light_studio) and (bg_s > 0.38) and (bg_v > 0.35)

# 2. BFS Flood-Fill desde los 4 bordes comparando cada píxel contra el plano bilineal expected_bg(x, y)
visited = bytearray(w * h)
is_bg = bytearray(w * h)
q = deque()

def is_bg_pixel(x, y, r, g, b, pr=None, pg=None, pb=None):
    if is_light_studio:
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        sat = max(r, g, b) - min(r, g, b)
        if lum > 172 and sat < 30:
            return True
    if is_colored_studio:
        ph, ps, pv = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
        dh = min(abs(ph - bg_h), 1.0 - abs(ph - bg_h))
        # Sombras proyectadas sobre un ciclorama de color conservan el mismo tono y alta saturación
        if dh < 0.065 and ps > 0.42 and pv > 0.20:
            return True
    er, eg, eb = expected_bg(x, y)
    d_plane = color_dist(r, g, b, er, eg, eb)
    if d_plane <= tol:
        return True
    if pr is not None:
        d_local = color_dist(r, g, b, pr, pg, pb)
        if d_local <= tol * 0.32 and d_plane <= tol * 1.65:
            return True
    return False

def try_seed(x, y):
    idx = y * w + x
    if visited[idx]:
        return
    r, g, b, _ = px[x, y]
    if is_bg_pixel(x, y, r, g, b):
        visited[idx] = 1
        is_bg[idx] = 1
        q.append((x, y, r, g, b))

for x in range(w):
    try_seed(x, 0)
    try_seed(x, h - 1)
for y in range(h):
    try_seed(0, y)
    try_seed(w - 1, y)

while q:
    cx, cy, pr, pg, pb = q.popleft()
    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
        if 0 <= nx < w and 0 <= ny < h:
            nidx = ny * w + nx
            if visited[nidx]:
                continue
            r, g, b, _ = px[nx, ny]
            if is_bg_pixel(nx, ny, r, g, b, pr, pg, pb):
                visited[nidx] = 1
                is_bg[nidx] = 1
                q.append((nx, ny, r, g, b))

# 3. Limpieza de componentes conexos: conservar solo el sujeto principal (componentes >= 8% del mayor)
fg_vis = bytearray(w * h)
components = []
for y in range(h):
    row = y * w
    for x in range(w):
        idx = row + x
        if is_bg[idx] or fg_vis[idx]:
            continue
        comp = []
        cq = deque([(x, y)])
        fg_vis[idx] = 1
        while cq:
            ux, uy = cq.popleft()
            comp.append(uy * w + ux)
            for vx, vy in ((ux + 1, uy), (ux - 1, uy), (ux, uy + 1), (ux, uy - 1)):
                if 0 <= vx < w and 0 <= vy < h:
                    vidx = vy * w + vx
                    if not is_bg[vidx] and not fg_vis[vidx]:
                        fg_vis[vidx] = 1
                        cq.append((vx, vy))
        components.append(comp)

if components:
    max_len = max(len(c) for c in components)
    for comp in components:
        if len(comp) < max(60, int(max_len * 0.08)):
            for idx in comp:
                is_bg[idx] = 1

# 4. Construir canal alfa suave (erosión 1px + blur ligero + contraste de borde)
alpha_vals = [0 if is_bg[i] else 255 for i in range(w * h)]
alpha_im = Image.new("L", (w, h))
alpha_im.putdata(alpha_vals)
alpha_im = alpha_im.filter(ImageFilter.MinFilter(3))
alpha_im = alpha_im.filter(ImageFilter.GaussianBlur(1.1))

apx = alpha_im.load()
for y in range(h):
    for x in range(w):
        a = apx[x, y]
        if a < 28:
            apx[x, y] = 0
        elif a > 228:
            apx[x, y] = 255
        else:
            apx[x, y] = int((a - 28) * 255 / 200)

# 5. Descontaminación de color (Color Spill Removal) contra el plano bilineal real
for y in range(h):
    for x in range(w):
        a = apx[x, y]
        r, g, b, _ = px[x, y]
        if 0 < a < 255:
            er, eg, eb = expected_bg(x, y)
            af = max(0.3, a / 255.0)
            nr = max(0, min(255, int(round((r - (1.0 - af) * er) / af))))
            ng = max(0, min(255, int(round((g - (1.0 - af) * eg) / af))))
            nb = max(0, min(255, int(round((b - (1.0 - af) * eb) / af))))
            px[x, y] = (nr, ng, nb, a)
        else:
            px[x, y] = (r, g, b, a)

# 6. Recortar al bounding box óptico del sujeto
bbox = alpha_im.getbbox()
if bbox:
    pad = 4
    bx0 = max(0, bbox[0] - pad)
    by0 = max(0, bbox[1] - pad)
    bx1 = min(w, bbox[2] + pad)
    by1 = min(h, bbox[3] + pad)
    cutout = im.crop((bx0, by0, bx1, by1))
    alpha_crop = alpha_im.crop((bx0, by0, bx1, by1))
else:
    cutout = im
    alpha_crop = alpha_im

cutout.save(out_cutout, "PNG", optimize=True)

# 7. Sintetizar sombra física proyectada (Cast Shadow)
cw, ch = cutout.size
spad = int(math.ceil(shadow_blur * 2.4))
sh_w, sh_h = cw + spad * 2, ch + spad * 2
sh_alpha = Image.new("L", (sh_w, sh_h), 0)
sh_alpha.paste(alpha_crop, (spad, spad))
sh_alpha = sh_alpha.filter(ImageFilter.GaussianBlur(shadow_blur))
sh_alpha = sh_alpha.point(lambda v: int(v * shadow_op))

shadow_im = Image.new("RGBA", (sh_w, sh_h), (8, 6, 5, 0))
shadow_im.putalpha(sh_alpha)
shadow_im.save(out_shadow, "PNG", optimize=True)

fg_pixels = sum(1 for v in alpha_vals if v > 128)
cov_pct = round((fg_pixels / (w * h)) * 100.0, 1)

print(json.dumps({
    "width": cw,
    "height": ch,
    "aspectRatio": round(cw / max(1, ch), 4),
    "foregroundCoveragePct": cov_pct
}))
`;

  const out = execFileSync(
    "python3",
    [
      "-c",
      py,
      input.sourcePath,
      input.outCutoutPngPath,
      input.outShadowPngPath,
      String(tolerance),
      String(shadowBlur),
      String(shadowOpacity),
    ],
    { encoding: "utf-8" }
  ).trim();

  const parsed = JSON.parse(out) as {
    width: number;
    height: number;
    aspectRatio: number;
    foregroundCoveragePct: number;
  };

  return {
    cutoutPngPath: input.outCutoutPngPath,
    shadowPngPath: input.outShadowPngPath,
    ...parsed,
  };
}

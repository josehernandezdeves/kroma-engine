/**
 * Kroma Render Core (KRC) — Procedural Vector & Gradient Synthesizer
 * Generadores deterministas con semilla (seed) para decoraciones de marca
 * de calidad editorial: ondas Bézier, blobs orgánicos, halftones y gradientes OKLCH.
 */

import { interpolateOklch } from "../color/colorEngine.ts";
import type { MotifFamily } from "../contracts/brand.ts";
import type { ShapeNode } from "../contracts/scene.ts";

/** PRNG determinista Mulberry32 */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Genera una curva Bézier cúbica suave para acentos/ondas editoriales */
export function buildOrganicWavePath(
  width: number,
  height: number,
  baseY: number,
  amplitude: number,
  seed: number
): string {
  const rng = createSeededRng(seed);
  const p1y = baseY - amplitude * (0.6 + rng() * 0.8);
  const p2y = baseY + amplitude * (0.6 + rng() * 0.8);
  const endY = baseY + (rng() - 0.5) * amplitude * 0.4;
  return [
    `M 0 ${baseY.toFixed(1)}`,
    `C ${(width * 0.32).toFixed(1)} ${p1y.toFixed(1)}, ${(width * 0.68).toFixed(1)} ${p2y.toFixed(1)}, ${width.toFixed(1)} ${endY.toFixed(1)}`,
    `L ${width.toFixed(1)} ${height.toFixed(1)}`,
    `L 0 ${height.toFixed(1)} Z`,
  ].join(" ");
}

/** Genera un blob orgánico cerrado mediante armónicos polares suaves */
export function buildOrganicBlobPath(
  cx: number,
  cy: number,
  radius: number,
  seed: number,
  lobes = 6
): string {
  const rng = createSeededRng(seed);
  const phase1 = rng() * Math.PI * 2;
  const phase2 = rng() * Math.PI * 2;
  const points: Array<{ x: number; y: number }> = [];
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    const mod =
      1 +
      0.14 * Math.sin(theta * lobes + phase1) +
      0.08 * Math.cos(theta * (lobes - 2) + phase2);
    points.push({
      x: cx + Math.cos(theta) * radius * mod,
      y: cy + Math.sin(theta) * radius * mod,
    });
  }
  const first = points[0]!;
  let d = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  for (let i = 0; i < points.length; i++) {
    const p0 = points[i]!;
    const p1 = points[(i + 1) % points.length]!;
    const midX = (p0.x + p1.x) * 0.5;
    const midY = (p0.y + p1.y) * 0.5;
    d += ` Q ${p0.x.toFixed(1)} ${p0.y.toFixed(1)}, ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  return `${d} Z`;
}

/** Genera un sello/estrella dentada de imprenta (starburst) */
export function buildStarburstPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 18
): string {
  const coords: string[] = [];
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    coords.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `${coords.join(" ")} Z`;
}

/** Genera un arco arquitectónico (Mediterranean arch) para diseño editorial/lujo */
export function buildArchPath(x: number, y: number, w: number, h: number): string {
  const r = w * 0.5;
  const straightBottom = y + h;
  const archBaseY = y + r;
  return [
    `M ${x.toFixed(1)} ${straightBottom.toFixed(1)}`,
    `L ${x.toFixed(1)} ${archBaseY.toFixed(1)}`,
    `A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(x + w).toFixed(1)} ${archBaseY.toFixed(1)}`,
    `L ${(x + w).toFixed(1)} ${straightBottom.toFixed(1)}`,
    "Z",
  ].join(" ");
}

/** Genera un diamante / estrella editorial de 4 puntas (✦) */
export function buildFourPointStarPath(cx: number, cy: number, r: number): string {
  const inner = r * 0.22;
  return [
    `M ${cx} ${cy - r}`,
    `Q ${cx + inner} ${cy - inner}, ${cx + r} ${cy}`,
    `Q ${cx + inner} ${cy + inner}, ${cx} ${cy + r}`,
    `Q ${cx - inner} ${cy + inner}, ${cx - r} ${cy}`,
    `Q ${cx - inner} ${cy - inner}, ${cx} ${cy - r}`,
    "Z",
  ].join(" ");
}

/**
 * Genera una matriz de puntos Halftone modulada por gradiente (estilo Risograph).
 * Retorna un único <path> SVG liviano y 100% vectorial.
 */
export function buildHalftoneDotsPath(params: {
  x: number;
  y: number;
  w: number;
  h: number;
  step: number;
  maxRadius: number;
  direction?: "top-down" | "left-right" | "radial";
}): string {
  const { x, y, w, h, step, maxRadius, direction = "top-down" } = params;
  const parts: string[] = [];
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const maxDist = Math.hypot(w * 0.5, h * 0.5);

  for (let py = y + step * 0.5; py < y + h; py += step) {
    for (let px = x + step * 0.5; px < x + w; px += step) {
      let t = 0.5;
      if (direction === "top-down") t = 1 - (py - y) / h;
      else if (direction === "left-right") t = 1 - (px - x) / w;
      else t = 1 - Math.hypot(px - cx, py - cy) / maxDist;

      const r = Math.max(0.6, maxRadius * Math.max(0, Math.min(1, t)));
      if (r < 0.8) continue;
      parts.push(
        `M ${(px - r).toFixed(1)} ${py.toFixed(1)} a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(r * 2).toFixed(1)} 0 a ${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-r * 2).toFixed(1)} 0`
      );
    }
  }
  return parts.join(" ");
}

/**
 * Genera un marco arquitectónico escalonado Art Deco (stepped corners).
 */
export function buildArtDecoSteppedFramePath(
  x: number,
  y: number,
  w: number,
  h: number,
  step = 28
): string {
  const r = x + w;
  const b = y + h;
  const s = step;
  const s2 = step * 0.55;
  return [
    `M ${x + s} ${y}`,
    `L ${r - s} ${y}`,
    `L ${r - s} ${y + s2}`,
    `L ${r - s2} ${y + s2}`,
    `L ${r - s2} ${y + s}`,
    `L ${r} ${y + s}`,
    `L ${r} ${b - s}`,
    `L ${r - s2} ${b - s}`,
    `L ${r - s2} ${b - s2}`,
    `L ${r - s} ${b - s2}`,
    `L ${r - s} ${b}`,
    `L ${x + s} ${b}`,
    `L ${x + s} ${b - s2}`,
    `L ${x + s2} ${b - s2}`,
    `L ${x + s2} ${b - s}`,
    `L ${x} ${b - s}`,
    `L ${x} ${y + s}`,
    `L ${x + s2} ${y + s}`,
    `L ${x + s2} ${y + s2}`,
    `L ${x + s} ${y + s2}`,
    "Z",
  ].join(" ");
}

/**
 * Genera rayos radiales Art Deco (sunburst) desde un foco (cx, cy).
 */
export function buildSunburstRaysPath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  rayCount = 19,
  startDeg = -180,
  endDeg = 0
): string {
  const parts: string[] = [];
  for (let i = 0; i < rayCount; i++) {
    const t = rayCount === 1 ? 0.5 : i / (rayCount - 1);
    const deg = startDeg + (endDeg - startDeg) * t;
    const rad = (deg * Math.PI) / 180;
    const x1 = cx + Math.cos(rad) * innerR;
    const y1 = cy + Math.sin(rad) * innerR;
    const x2 = cx + Math.cos(rad) * outerR;
    const y2 = cy + Math.sin(rad) * outerR;
    parts.push(`M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  }
  return parts.join(" ");
}

/**
 * Homenaje a Carlos Cruz-Diez (Physichromie) y Jesús Soto:
 * Genera barras cromáticas verticales paralelas con ritmo óptico vibrante.
 */
export function buildKineticBarsNodes(params: {
  idPrefix: string;
  x: number;
  y: number;
  w: number;
  h: number;
  colors: string[];
  barWidth?: number;
  gap?: number;
  zIndex?: number;
}): ShapeNode[] {
  const { idPrefix, x, y, w, h, colors, barWidth = 10, gap = 4, zIndex = 3 } = params;
  const nodes: ShapeNode[] = [];
  let cursor = x;
  let idx = 0;
  while (cursor + barWidth <= x + w + 0.5) {
    const color = colors[idx % colors.length]!;
    nodes.push({
      id: `${idPrefix}_${idx}`,
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex,
      shape: "rect",
      fill: color,
      rect: { x: cursor, y, w: barWidth, h },
    });
    cursor += barWidth + gap;
    idx++;
  }
  return nodes;
}

/**
 * Genera una cenefa geométrica de Azulejo Mediterráneo (rombos y rosetas).
 */
export function buildAzulejoFriezePath(
  x: number,
  y: number,
  w: number,
  tileSize = 36
): string {
  const parts: string[] = [];
  const count = Math.floor(w / tileSize);
  const startX = x + (w - count * tileSize) * 0.5;
  const half = tileSize * 0.5;
  const inner = tileSize * 0.24;

  for (let i = 0; i < count; i++) {
    const tx = startX + i * tileSize;
    const cx = tx + half;
    const cy = y + half;
    // Marco exterior + rombo + cruz floral
    parts.push(
      `M ${tx} ${y} L ${tx + tileSize} ${y} L ${tx + tileSize} ${y + tileSize} L ${tx} ${y + tileSize} Z`
    );
    parts.push(
      `M ${cx} ${y + 3} L ${tx + tileSize - 3} ${cy} L ${cx} ${y + tileSize - 3} L ${tx + 3} ${cy} Z`
    );
    parts.push(
      `M ${cx - inner} ${cy} L ${cx + inner} ${cy} M ${cx} ${cy - inner} L ${cx} ${cy + inner}`
    );
  }
  return parts.join(" ");
}

/**
 * Sol geométrico rebanado estilo 80s / Hiroshi Nagai (franjas horizontales crecientes).
 */
export function buildSlicedSunPath(cx: number, cy: number, r: number): string {
  // Generamos el círculo y lo partimos en bandas horizontales con cortes crecientes abajo
  const bands: string[] = [];
  const topY = cy - r;
  const botY = cy + r;
  const slices = [
    { y0: 0.0, y1: 0.48 },
    { y0: 0.51, y1: 0.62 },
    { y0: 0.66, y1: 0.74 },
    { y0: 0.79, y1: 0.85 },
    { y0: 0.91, y1: 0.96 },
  ];
  for (const s of slices) {
    const yA = topY + (botY - topY) * s.y0;
    const yB = topY + (botY - topY) * s.y1;
    const dyA = Math.min(r, Math.abs(yA - cy));
    const dyB = Math.min(r, Math.abs(yB - cy));
    const dxA = Math.sqrt(Math.max(0, r * r - dyA * dyA));
    const dxB = Math.sqrt(Math.max(0, r * r - dyB * dyB));
    if (s.y0 === 0) {
      bands.push(
        `M ${(cx - dxB).toFixed(1)} ${yB.toFixed(1)} A ${r} ${r} 0 1 1 ${(cx + dxB).toFixed(1)} ${yB.toFixed(1)} Z`
      );
    } else {
      bands.push(
        `M ${(cx - dxA).toFixed(1)} ${yA.toFixed(1)} L ${(cx + dxA).toFixed(1)} ${yA.toFixed(1)} L ${(cx + dxB).toFixed(1)} ${yB.toFixed(1)} L ${(cx - dxB).toFixed(1)} ${yB.toFixed(1)} Z`
      );
    }
  }
  return bands.join(" ");
}

/** Zigzag geométrico Memphis Milano (Ettore Sottsass) */
export function buildMemphisZigzagPath(
  x: number,
  y: number,
  teeth: number,
  stepX: number,
  ampY: number
): string {
  const pts: string[] = [`M ${x} ${y}`];
  for (let i = 1; i <= teeth; i++) {
    const px = x + i * stepX;
    const py = i % 2 === 1 ? y - ampY : y;
    pts.push(`L ${px} ${py}`);
  }
  return pts.join(" ");
}

/** Bandas onduladas Op-Art / Pop 60s (Bridget Riley / Milton Glaser) */
export function buildOpArtWavesPath(
  x: number,
  y: number,
  w: number,
  lineCount: number,
  gapY: number,
  amp: number
): string {
  const parts: string[] = [];
  for (let i = 0; i < lineCount; i++) {
    const ly = y + i * gapY;
    const c1x = x + w * 0.25;
    const c2x = x + w * 0.5;
    const c3x = x + w * 0.75;
    parts.push(
      `M ${x} ${ly} Q ${c1x} ${ly - amp}, ${c2x} ${ly} T ${x + w} ${ly}`
    );
    void c3x;
  }
  return parts.join(" ");
}

/**
 * Sintetiza una capa de decoraciones vectoriales respetando el motivo de marca
 * y evitando saturar la zona de lectura.
 */
export function synthesizeDecorations(params: {
  width: number;
  height: number;
  motif: MotifFamily;
  colorA: string;
  colorB: string;
  polarity: "dark" | "light";
  seed: number;
}): ShapeNode[] {
  const { width, height, motif, colorA, colorB, polarity, seed } = params;
  const rng = createSeededRng(seed);
  const midBlend = interpolateOklch(colorA, colorB, 0.5);
  const glowOpacity = polarity === "dark" ? 0.24 : 0.14;
  const nodes: ShapeNode[] = [];

  // Glow radial A (esquina superior izquierda/derecha)
  nodes.push({
    id: "deco_glow_a",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 1,
    shape: "circle",
    rect: {
      x: width * (0.55 + rng() * 0.2),
      y: -height * 0.12,
      w: width * 0.75,
      h: width * 0.75,
    },
    gradient: {
      kind: "radial",
      stops: [
        { offset: 0, color: colorA, opacity: glowOpacity },
        { offset: 0.65, color: midBlend, opacity: glowOpacity * 0.35 },
        { offset: 1, color: colorA, opacity: 0 },
      ],
    },
  });

  // Glow radial B (esquina inferior opuesta)
  nodes.push({
    id: "deco_glow_b",
    type: "shape",
    role: "decoration",
    priority: 1,
    zIndex: 2,
    shape: "circle",
    rect: {
      x: -width * 0.22,
      y: height * 0.62,
      w: width * 0.7,
      h: width * 0.7,
    },
    gradient: {
      kind: "radial",
      stops: [
        { offset: 0, color: colorB, opacity: glowOpacity * 0.9 },
        { offset: 1, color: colorB, opacity: 0 },
      ],
    },
  });

  if (motif === "organico") {
    nodes.push({
      id: "deco_blob",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "path",
      rect: { x: 0, y: 0, w: width, h: height },
      pathData: buildOrganicBlobPath(
        width * 0.88,
        height * 0.14,
        width * 0.22,
        seed + 17
      ),
      fill: colorA,
      opacity: polarity === "dark" ? 0.09 : 0.07,
    });
  } else if (motif === "geometrico" || motif === "editorial") {
    nodes.push({
      id: "deco_wave",
      type: "shape",
      role: "decoration",
      priority: 1,
      zIndex: 3,
      shape: "path",
      rect: { x: 0, y: 0, w: width, h: height },
      pathData: buildOrganicWavePath(
        width,
        height,
        height * 0.84,
        height * 0.045,
        seed + 31
      ),
      fill: midBlend,
      opacity: polarity === "dark" ? 0.07 : 0.05,
    });
  }

  return nodes;
}

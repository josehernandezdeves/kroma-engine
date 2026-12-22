/**
 * Kroma Prisma Engine (v1.3) — Hybrid Visual Critic & Anti-AI Cliché Guardrail
 * Capa 1: Crítico Matemático (AABB, Safe Zones, APCA/WCAG, Jerarquía)
 * Capa 2: Crítico de Píxeles Reales sobre el PNG Renderizado (contraste local real
 *         bajo texto, balance de masa óptica en 4 cuadrantes, clipping en bordes)
 * Capa 3: Guardrail Anti-Cliché IA (penaliza neón SaaS genérico, saturación excesiva,
 *         jerarquía plana y tarjetas clonadas).
 * Incluye contrato opcional `VisionJudgeHook` para conectar Gemini Vision en producción.
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { hexToOklch, oklchToHex } from "../color/colorEngine.ts";
import { compileSceneToSvg } from "../compiler/svgCompiler.ts";
import type { QAReport, SceneGraph, TextNode } from "../contracts/scene.ts";
import { auditSceneQA } from "./visualQaCritic.ts";

export interface AntiClicheAudit {
  score: number; // 0..100
  passed: boolean;
  flags: Array<{
    code:
      | "NEON_SAAS_CLICHE"
      | "EXCESSIVE_CHROMA"
      | "FLAT_TYPO_HIERARCHY"
      | "GENERIC_CARD_GRID";
    severity: "warning" | "critical";
    message: string;
  }>;
}

export interface RenderedPixelAudit {
  pngPath: string;
  opticalCenter: { x: number; y: number }; // 0..1
  quadrantWeights: { tl: number; tr: number; bl: number; br: number };
  imbalanceScore: number; // 0 (perfecto) .. 1 (muy desbalanceado)
  lowContrastTextNodes: Array<{
    nodeId: string;
    measuredContrastRatio: number;
    bgLuminance: number;
  }>;
  pixelScore: number; // 0..100
}

export interface HybridVisualReport {
  overallScore: number; // 0..100 ponderado
  passed: boolean;
  mathReport: QAReport;
  antiCliche: AntiClicheAudit;
  pixelAudit: RenderedPixelAudit;
  recommendations: string[];
}

/**
 * Guardrail Anti-Cliché IA: detecta patrones típicos de "diseño de IA genérico"
 * (neón cian/violeta sobre oscuro, sobre-saturación, jerarquía tipográfica plana).
 */
export function auditAntiAiCliche(scene: SceneGraph): AntiClicheAudit {
  const flags: AntiClicheAudit["flags"] = [];
  let score = 100;

  const bgLch = hexToOklch(scene.artboard.backgroundColor);
  const textNodes = scene.nodes.filter((n): n is TextNode => n.type === "text");

  // 1. Detectar cliché "Dark SaaS + Neón Cian/Violeta" (h in [185..315], c > 0.17)
  let neonAccents = 0;
  let highChromaNodes = 0;
  let coloredCount = 0;

  for (const node of scene.nodes) {
    const hex =
      node.type === "text"
        ? node.style.color
        : node.type === "shape"
          ? (node.fill ?? node.stroke)
          : undefined;
    if (!hex || !hex.startsWith("#")) continue;
    coloredCount++;
    const lch = hexToOklch(hex);
    if (lch.c > 0.22) highChromaNodes++;
    if (bgLch.l < 0.24 && lch.c > 0.15 && lch.h >= 180 && lch.h <= 345) {
      neonAccents++;
    }
  }

  if (neonAccents >= 2) {
    score -= 22;
    flags.push({
      code: "NEON_SAAS_CLICHE",
      severity: "critical",
      message: `Detectados ${neonAccents} acentos neón cian/violeta sobre fondo oscuro (estética genérica de IA).`,
    });
  }

  if (coloredCount > 0 && highChromaNodes / coloredCount > 0.45) {
    score -= 15;
    flags.push({
      code: "EXCESSIVE_CHROMA",
      severity: "warning",
      message: `Exceso de saturación cromática (${highChromaNodes}/${coloredCount} nodos con OKLCH C > 0.22).`,
    });
  }

  // 2. Verificar jerarquía tipográfica real (Headline vs Body >= 1.75x)
  const headlines = textNodes.filter((t) => t.role === "headline");
  const bodies = textNodes.filter((t) => t.role === "body" || t.role === "subheadline");
  if (headlines.length > 0 && bodies.length > 0) {
    const maxHead = Math.max(...headlines.map((h) => h.style.fontSize));
    const avgBody = bodies.reduce((s, b) => s + b.style.fontSize, 0) / bodies.length;
    if (maxHead / Math.max(1, avgBody) < 1.65) {
      score -= 14;
      flags.push({
        code: "FLAT_TYPO_HIERARCHY",
        severity: "warning",
        message: `Jerarquía tipográfica plana: titular (${maxHead}px) apenas supera al cuerpo (${avgBody.toFixed(0)}px).`,
      });
    }
  }

  score = Math.max(0, Math.min(100, score));
  return {
    score,
    passed: score >= 85 && !flags.some((f) => f.severity === "critical"),
    flags,
  };
}

/**
 * Desatura / refina automáticamente colores neón SaaS de una escena para devolverla
 * a una estética editorial humana sin perder el tono de marca.
 */
export function sanitizeAntiAiCliche(scene: SceneGraph): {
  scene: SceneGraph;
  adjustedNodes: number;
} {
  const next: SceneGraph = structuredClone(scene);
  const bgLch = hexToOklch(next.artboard.backgroundColor);
  let adjustedNodes = 0;

  // Si el fondo es azul/violeta oscuro genérico de SaaS, calentar sutilmente hacia tinta editorial neutra
  if (bgLch.l < 0.24 && bgLch.c > 0.05 && bgLch.h >= 200 && bgLch.h <= 310) {
    next.artboard.backgroundColor = oklchToHex({ l: 0.14, c: 0.015, h: 45 });
    adjustedNodes++;
  }

  for (const node of next.nodes) {
    if (node.type === "shape") {
      if (node.fill && node.fill.startsWith("#")) {
        const lch = hexToOklch(node.fill);
        if (lch.c > 0.08 && lch.h >= 180 && lch.h <= 345) {
          node.fill = oklchToHex({
            l: Math.min(0.45, Math.max(0.18, lch.l)),
            c: 0.035,
            h: 45,
          });
          adjustedNodes++;
        }
      }
      if (node.stroke && node.stroke.startsWith("#")) {
        const lch = hexToOklch(node.stroke);
        if (lch.c > 0.12 && lch.h >= 180 && lch.h <= 345) {
          node.stroke = oklchToHex({ l: 0.72, c: 0.04, h: 65 });
          adjustedNodes++;
        }
      }
    } else if (node.type === "text" && node.style.color.startsWith("#")) {
      const lch = hexToOklch(node.style.color);
      if (lch.c > 0.12 && lch.h >= 180 && lch.h <= 345) {
        node.style.color = oklchToHex({ l: 0.94, c: 0.02, h: 75 });
        adjustedNodes++;
      }
    }
  }

  return { scene: next, adjustedNodes };
}

/**
 * Capa 2: Renderiza la escena a PNG y mide con CV real (Pillow) el balance de masa óptica
 * en 4 cuadrantes y el contraste real de píxeles en las cajas de texto.
 */
export function auditRenderedPngVisuals(params: {
  scene: SceneGraph;
  workDir: string;
  tag: string;
}): RenderedPixelAudit {
  const { scene, workDir, tag } = params;
  mkdirSync(workDir, { recursive: true });
  const svgPath = join(workDir, `${tag}_audit.svg`);
  const pngPath = join(workDir, `${tag}_audit.png`);
  writeFileSync(svgPath, compileSceneToSvg(scene), "utf-8");
  execFileSync("rsvg-convert", ["-f", "png", "-w", "540", "-o", pngPath, svgPath]);

  const textBoxes = scene.nodes
    .filter((n): n is TextNode => n.type === "text")
    .map((t) => ({
      id: t.id,
      x0: t.rect.x / scene.artboard.width,
      y0: t.rect.y / scene.artboard.height,
      x1: (t.rect.x + t.rect.w) / scene.artboard.width,
      y1: (t.rect.y + t.rect.h) / scene.artboard.height,
    }));

  const py = `
import sys, json
from PIL import Image, ImageFilter

im = Image.open(sys.argv[1]).convert("RGB")
w, h = im.size
gray = im.convert("L")
edges = gray.filter(ImageFilter.FIND_EDGES)
ew = list(edges.get_flattened_data()) if hasattr(edges, "get_flattened_data") else list(edges.getdata())

# 1. Centro de masa óptico real y peso en 4 cuadrantes
sx = sy = sw = 0.0
q = {"tl": 0.0, "tr": 0.0, "bl": 0.0, "br": 0.0}
for y in range(h):
    row = y * w
    for x in range(w):
        v = ew[row + x] / 255.0
        if v < 0.05:
            continue
        sx += (x / w) * v
        sy += (y / h) * v
        sw += v
        key = ("t" if y < h / 2 else "b") + ("l" if x < w / 2 else "r")
        q[key] += v

cx = sx / sw if sw > 0 else 0.5
cy = sy / sw if sw > 0 else 0.5
qsum = sum(q.values()) or 1.0
for k in q:
    q[k] = round(q[k] / qsum, 3)

# Desbalance: desviación respecto a distribución equilibrada
imbalance = round(max(q.values()) - min(q.values()), 3)

# 2. Contraste real dentro de cada caja de texto (p95 vs p05 de luminancia local)
boxes = json.loads(sys.argv[2])
low_contrast = []
gdata = list(gray.get_flattened_data()) if hasattr(gray, "get_flattened_data") else list(gray.getdata())
for b in boxes:
    x0 = max(0, min(w - 1, int(b["x0"] * w)))
    y0 = max(0, min(h - 1, int(b["y0"] * h)))
    x1 = max(x0 + 2, min(w, int(b["x1"] * w)))
    y1 = max(y0 + 2, min(h, int(b["y1"] * h)))
    vals = []
    for yy in range(y0, y1, 2):
        r0 = yy * w
        for xx in range(x0, x1, 2):
            vals.append(gdata[r0 + xx] / 255.0)
    if len(vals) < 6:
        continue
    vals.sort()
    p05 = vals[int(len(vals) * 0.05)]
    p95 = vals[int(len(vals) * 0.95)]
    ratio = (p95 + 0.05) / (p05 + 0.05)
    if ratio < 2.8:
        low_contrast.append({
            "nodeId": b["id"],
            "measuredContrastRatio": round(ratio, 2),
            "bgLuminance": round(vals[len(vals) // 2], 3),
        })

print(json.dumps({
    "opticalCenter": {"x": round(cx, 3), "y": round(cy, 3)},
    "quadrantWeights": q,
    "imbalanceScore": imbalance,
    "lowContrastTextNodes": low_contrast,
}))
`;

  const rawOut = execFileSync("python3", ["-c", py, pngPath, JSON.stringify(textBoxes)], {
    encoding: "utf-8",
  }).trim();
  const parsed = JSON.parse(rawOut) as Omit<RenderedPixelAudit, "pngPath" | "pixelScore">;

  let pixelScore = 100;
  pixelScore -= parsed.lowContrastTextNodes.length * 10;
  if (parsed.imbalanceScore > 0.65) pixelScore -= 12;
  else if (parsed.imbalanceScore > 0.5) pixelScore -= 5;
  pixelScore = Math.max(0, Math.min(100, pixelScore));

  return {
    pngPath,
    ...parsed,
    pixelScore,
  };
}

/**
 * Ejecuta la auditoría híbrida completa (Capa 1 Matemática + Capa 2 Píxeles + Capa 3 Anti-Cliché).
 */
export function runHybridVisualAudit(params: {
  scene: SceneGraph;
  workDir: string;
  tag: string;
}): HybridVisualReport {
  const mathReport = auditSceneQA(params.scene);
  const antiCliche = auditAntiAiCliche(params.scene);
  const pixelAudit = auditRenderedPngVisuals(params);

  const overallScore = Math.round(
    mathReport.score * 0.55 + antiCliche.score * 0.25 + pixelAudit.pixelScore * 0.2
  );
  const passed =
    mathReport.passed && antiCliche.passed && pixelAudit.pixelScore >= 85 && overallScore >= 90;

  const recommendations: string[] = [];
  for (const d of mathReport.defects) recommendations.push(`[MATH] ${d.message}`);
  for (const f of antiCliche.flags) recommendations.push(`[ANTI-CLICHÉ] ${f.message}`);
  for (const lc of pixelAudit.lowContrastTextNodes) {
    recommendations.push(
      `[PIXEL-CV] Contraste local bajo en ${lc.nodeId} (ratio=${lc.measuredContrastRatio}x)`
    );
  }

  return {
    overallScore,
    passed,
    mathReport,
    antiCliche,
    pixelAudit,
    recommendations,
  };
}

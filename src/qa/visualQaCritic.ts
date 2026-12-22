/**
 * Kroma Render Core (KRC) — Visual QA Critic & Auto-Repair Loop
 * Evalúa invariantes matemáticos (0–100) y ejecuta reparaciones deterministas
 * antes de entregar cualquier variante al usuario.
 */

import {
  apcaContrast,
  ensureReadableForeground,
  wcagContrastRatio,
} from "../color/colorEngine.ts";
import type { QADefect, QAReport, SceneGraph, SceneNode } from "../contracts/scene.ts";
import {
  computeVisualCenter,
  findCollisions,
  solveLayoutConstraints,
} from "../layout/layoutSolver.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";

function normalizeFontFamily(family: string): string {
  return family.replace(/\s+(Display|Condensed|Narrow|Text)$/i, "").trim();
}

/** Calcula el AABB real considerando rotationDeg alrededor del centro del nodo */
function getEffectiveRect(node: SceneNode): { x: number; y: number; w: number; h: number } {
  const { x, y, w, h } = node.rect;
  const deg = node.rotationDeg ?? 0;
  if (deg === 0) return { x, y, w, h };
  const rad = (deg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const effW = w * cos + h * sin;
  const effH = w * sin + h * cos;
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  return { x: cx - effW * 0.5, y: cy - effH * 0.5, w: effW, h: effH };
}

function isOutsideSafeZone(node: SceneNode, scene: SceneGraph): boolean {
  const { width, height, safeZone } = scene.artboard;
  const tol = 2;
  const r = getEffectiveRect(node);
  // Footer / BCV stamp dentro de banda inferior a sangre completa: margen mínimo 28px
  if (node.role === "footer" || node.role === "bcv_stamp") {
    return (
      r.x < 28 ||
      r.x + r.w > width - 28 ||
      r.y + r.h > height - 24
    );
  }
  return (
    r.x < safeZone.left - tol ||
    r.y < safeZone.top - tol ||
    r.x + r.w > width - safeZone.right + tol ||
    r.y + r.h > height - safeZone.bottom + tol
  );
}

/** Audita un SceneGraph completo y genera reporte 0–100 */
export function auditSceneQA(scene: SceneGraph): QAReport {
  const defects: QADefect[] = [];
  const { width, height, backgroundColor } = scene.artboard;

  // 1. Colisiones AABB
  const collisions = findCollisions(scene.nodes);
  for (const { a, b } of collisions) {
    defects.push({
      code: "COLLISION_AABB",
      severity: "critical",
      nodeIds: [a.id, b.id],
      message: `Colisión detectada entre ${a.id} y ${b.id}`,
      repairable: true,
      suggestedAction: "solve_layout_constraints",
    });
  }

  // 2. Safe zones + Contraste + Familias tipográficas
  let safeZoneViolations = 0;
  let minApcaLc = 108;
  let minWcagRatio = 21;
  const fontFamilies = new Set<string>();
  let occupiedArea = 0;

  for (const node of scene.nodes) {
    if (
      node.role !== "background" &&
      node.role !== "decoration" &&
      node.role !== "scrim" &&
      node.role !== "product_photo"
    ) {
      if (isOutsideSafeZone(node, scene)) {
        safeZoneViolations++;
        defects.push({
          code: "SAFE_ZONE_VIOLATION",
          severity: "critical",
          nodeIds: [node.id],
          message: `${node.id} excede la zona segura del formato ${scene.format}`,
          repairable: true,
          suggestedAction: "clamp_to_safe_zone",
        });
      }
      occupiedArea += node.rect.w * node.rect.h;
    }

    if (node.type === "text") {
      fontFamilies.add(normalizeFontFamily(node.style.fontFamily));
      const bg = node.effectiveBgColor ?? backgroundColor;
      const apca = Math.abs(apcaContrast(node.style.color, bg));
      const wcag = wcagContrastRatio(node.style.color, bg);
      minApcaLc = Math.min(minApcaLc, apca);
      minWcagRatio = Math.min(minWcagRatio, wcag);

      const isLarge = node.style.fontSize >= 28;
      const minApcaReq = isLarge ? 45 : 60;
      const minWcagReq = isLarge ? 3.0 : 4.5;

      if (apca < minApcaReq) {
        defects.push({
          code: "CONTRAST_APCA",
          severity: "critical",
          nodeIds: [node.id],
          message: `Contraste APCA insuficiente en ${node.id}: Lc=${apca.toFixed(1)} (< ${minApcaReq})`,
          repairable: true,
          suggestedAction: "enforce_contrast",
        });
      }
      if (wcag < minWcagReq) {
        defects.push({
          code: "CONTRAST_WCAG",
          severity: "warning",
          nodeIds: [node.id],
          message: `Contraste WCAG insuficiente en ${node.id}: ${wcag.toFixed(2)}:1 (< ${minWcagReq}:1)`,
          repairable: true,
          suggestedAction: "enforce_contrast",
        });
      }
      if (!node.text.trim()) {
        defects.push({
          code: "MISSING_DATA",
          severity: "critical",
          nodeIds: [node.id],
          message: `Nodo de texto vacío: ${node.id}`,
          repairable: false,
        });
      }
    }
  }

  if (fontFamilies.size > 2) {
    defects.push({
      code: "FONT_LIMIT_EXCEEDED",
      severity: "warning",
      nodeIds: [],
      message: `Se detectaron ${fontFamilies.size} familias tipográficas (máx. 2 recomendado)`,
      repairable: false,
    });
  }

  // 3. Jerarquía monotónica básica (headline > body)
  const headline = scene.nodes.find((n) => n.type === "text" && n.role === "headline");
  const subhead = scene.nodes.find((n) => n.type === "text" && n.role === "subheadline");
  if (
    headline?.type === "text" &&
    subhead?.type === "text" &&
    headline.style.fontSize <= subhead.style.fontSize
  ) {
    defects.push({
      code: "HIERARCHY_NON_MONOTONIC",
      severity: "warning",
      nodeIds: [headline.id, subhead.id],
      message: "El titular debe ser mayor que el subtítulo",
      repairable: true,
      suggestedAction: "refit_typography",
    });
  }

  // 4. Balance visual y whitespace
  const totalArea = width * height;
  const whitespaceRatio = Math.max(0, Math.min(1, 1 - occupiedArea / totalArea));
  const visualCenter = computeVisualCenter(scene.nodes, width, height);

  // Cálculo de score
  let score = 100;
  for (const d of defects) {
    score -= d.severity === "critical" ? 18 : d.severity === "warning" ? 7 : 2;
  }
  score = Math.max(0, Math.min(100, Math.round(score)));

  return {
    score,
    passed: defects.every((d) => d.severity !== "critical") && score >= 80,
    metrics: {
      collisionCount: collisions.length,
      safeZoneViolations,
      minApcaLc: Math.round(minApcaLc * 10) / 10,
      minWcagRatio: Math.round(minWcagRatio * 100) / 100,
      whitespaceRatio: Math.round(whitespaceRatio * 1000) / 1000,
      visualCenter: { x: visualCenter.x, y: visualCenter.y },
      balanceDeviation: visualCenter.deviation,
    },
    defects,
  };
}

/**
 * Bucle cerrado de auto-reparación determinista (hasta maxIterations).
 * Corrige contraste en OKLCH, colisiones AABB, tipografía y safe zones.
 */
export function autoRepairScene(
  inputScene: SceneGraph,
  maxIterations = 3
): { scene: SceneGraph; report: QAReport; repairs: string[] } {
  let scene: SceneGraph = structuredClone(inputScene);
  const allRepairs: string[] = [];

  for (let iter = 0; iter < maxIterations; iter++) {
    const report = auditSceneQA(scene);
    if (report.passed && report.defects.length === 0) {
      scene.metadata.qaReport = report;
      scene.metadata.appliedRepairs = allRepairs;
      return { scene, report, repairs: allRepairs };
    }

    // 1. Auto-corrección de contraste OKLCH/APCA/WCAG
    scene.nodes = scene.nodes.map((node) => {
      if (node.type !== "text") return node;
      const bg = node.effectiveBgColor ?? scene.artboard.backgroundColor;
      const isLarge = node.style.fontSize >= 28;
      const check = ensureReadableForeground(
        node.style.color,
        bg,
        isLarge ? 45 : 60,
        isLarge ? 3.0 : 4.5
      );
      if (check.corrected) {
        allRepairs.push(`contrast_fix:${node.id}(${node.style.color}->${check.color})`);
        return {
          ...node,
          style: { ...node.style, color: check.color },
        };
      }
      return node;
    });

    // 2. Resolución de colisiones AABB
    const solved = solveLayoutConstraints(scene);
    scene = solved.scene;
    allRepairs.push(...solved.fixesApplied);

    // 3. Re-fit tipográfico en nodos con overflow o tras movimiento
    scene.nodes = scene.nodes.map((node) => {
      if (node.type !== "text") return node;
      return fitTextNode(node).node;
    });

    // 4. Clamp de seguridad a safeZone
    const { width, height, safeZone } = scene.artboard;
    scene.nodes = scene.nodes.map((node) => {
      if (
        node.role === "background" ||
        node.role === "decoration" ||
        node.role === "scrim" ||
        node.locked
      ) {
        return node;
      }
      const next = { ...node.rect };
      if (next.x < safeZone.left) next.x = safeZone.left;
      if (next.y < safeZone.top) next.y = safeZone.top;
      if (next.x + next.w > width - safeZone.right) {
        next.x = Math.max(safeZone.left, width - safeZone.right - next.w);
      }
      if (next.y + next.h > height - safeZone.bottom) {
        next.y = Math.max(safeZone.top, height - safeZone.bottom - next.h);
      }
      if (
        next.x !== node.rect.x ||
        next.y !== node.rect.y
      ) {
        allRepairs.push(`safe_zone_clamp:${node.id}`);
        return { ...node, rect: next };
      }
      return node;
    });
  }

  const finalReport = auditSceneQA(scene);
  scene.metadata.qaReport = finalReport;
  scene.metadata.appliedRepairs = allRepairs;
  return { scene, report: finalReport, repairs: allRepairs };
}

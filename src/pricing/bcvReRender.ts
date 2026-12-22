/**
 * Kroma Prisma Engine (v1.0) — 1-Click Live BCV Re-Renderer & Granular Scene Patcher
 * Recalcula todos los precios en Bs. y sellos BCV de un scene.json guardado
 * en < 2ms y con costo $0 en IA, re-ajustando tipografía y validando QA.
 */

import type { SceneGraph } from "../contracts/scene.ts";
import {
  buildBcvStamp,
  formatDualPrice,
  type RoundingStrategy,
} from "../pricing/bcvPricing.ts";
import { autoRepairScene } from "../qa/visualQaCritic.ts";
import { fitTextNode } from "../typography/typographyEngine.ts";

/** Extrae el valor USD numérico de un string tipo "$16", "$12,50" o "$18 · Bs. 987,30" */
function extractUsdFromText(text: string): number | null {
  const m = text.match(/\$\s*(\d+(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:\.\d{1,2})?)/);
  if (!m || !m[1]) return null;
  const raw = m[1];
  // Formato venezolano "1.250,50" -> "1250.50"
  const normalized = raw.includes(",")
    ? raw.replace(/\./g, "").replace(",", ".")
    : raw;
  const val = Number.parseFloat(normalized);
  return Number.isFinite(val) ? val : null;
}

/**
 * Actualiza la tasa BCV de un SceneGraph existente en 1 clic sin volver a llamar a la IA.
 * Detecta automáticamente pares price_primary ($USD) -> price_secondary (Bs.) y bcv_stamp.
 */
export function updateSceneBcvRate(params: {
  scene: SceneGraph;
  newBcvRate: number;
  newBcvDate: string;
  rounding?: RoundingStrategy;
}): { scene: SceneGraph; updatedNodes: string[]; elapsedMs: number } {
  const t0 = performance.now();
  const next: SceneGraph = structuredClone(params.scene);
  const rounding = params.rounding ?? "exact_2dec";
  const updatedNodes: string[] = [];

  // Mapear USD por sufijo numérico o último USD visto
  const usdByIndex = new Map<string, number>();
  let primaryUsdFallback: number | null = null;

  for (const node of next.nodes) {
    if (node.type === "text" && node.role === "price_primary") {
      const usd = extractUsdFromText(node.text);
      if (usd !== null) {
        if (primaryUsdFallback === null) primaryUsdFallback = usd;
        const idxMatch = node.id.match(/_(\d+)$/);
        if (idxMatch?.[1]) usdByIndex.set(idxMatch[1], usd);

        // Si el propio price_primary incluye "· Bs." en línea, actualizarlo también
        if (/Bs\./i.test(node.text)) {
          const dual = formatDualPrice(usd, params.newBcvRate, rounding);
          node.text = node.text.replace(/Bs\.\s*[\d.,]+/i, dual.bsText);
          Object.assign(node, fitTextNode(node).node);
          updatedNodes.push(node.id);
        }
      }
    }
  }

  for (const node of next.nodes) {
    if (node.type !== "text") continue;

    if (node.role === "price_secondary") {
      const idxMatch = node.id.match(/_(\d+)$/);
      const usd =
        (idxMatch?.[1] ? usdByIndex.get(idxMatch[1]) : null) ?? primaryUsdFallback;
      if (usd !== null) {
        const dual = formatDualPrice(usd, params.newBcvRate, rounding);
        if (/Tasa BCV:/i.test(node.text)) {
          node.text = `${dual.bsText}  ·  ${buildBcvStamp(params.newBcvRate, params.newBcvDate)}`;
        } else {
          node.text = dual.bsText;
        }
        Object.assign(node, fitTextNode(node).node);
        updatedNodes.push(node.id);
      }
    } else if (node.role === "bcv_stamp" || /Tasa BCV:/i.test(node.text)) {
      const newStamp = buildBcvStamp(params.newBcvRate, params.newBcvDate);
      node.text = /Tasa BCV:[^·\n]+(?:·\s*\d{2}\/\d{2}\/\d{4})?/i.test(node.text)
        ? node.text.replace(
            /Tasa BCV:[\s\S]*?(?=\s{2,}·|$)/i,
            newStamp
          )
        : newStamp;
      Object.assign(node, fitTextNode(node).node);
      updatedNodes.push(node.id);
    }
  }

  next.metadata.bcvRate = params.newBcvRate;
  next.metadata.bcvDate = params.newBcvDate;
  const repaired = autoRepairScene(next, 2);
  const elapsedMs = Math.round((performance.now() - t0) * 100) / 100;

  return { scene: repaired.scene, updatedNodes, elapsedMs };
}

/** Aplica un parche textual o de precio puntual en vivo sobre un scene.json */
export function patchSceneText(
  scene: SceneGraph,
  nodeId: string,
  newText: string
): SceneGraph {
  const next: SceneGraph = structuredClone(scene);
  for (const node of next.nodes) {
    if (node.id === nodeId && node.type === "text") {
      node.text = newText;
      let fit = fitTextNode(node);
      // Si el texto nuevo es mucho más largo que el original y desborda su caja,
      // flexibilizar minFontSize (y maxLines si era 1) para garantizar 0 colisiones visuales.
      if (fit.overflow) {
        node.style.maxLines = Math.max(node.style.maxLines ?? 2, 2);
        node.style.minFontSize = Math.min(
          node.style.minFontSize,
          Math.max(16, Math.floor(node.rect.h / (node.style.maxLines * 1.45)))
        );
        fit = fitTextNode(node);
      }
      Object.assign(node, fit.node);
    }
  }
  return autoRepairScene(next, 2).scene;
}

/**
 * Kroma Prisma Engine (v1.0) — Demo End-to-End:
 * 1. Brief en español natural + Foto real + Brand DNA extraído de logo JPG
 *    -> Orquestador v1.0 selecciona 4 variantes diversas (100/100 QA).
 * 2. Re-render BCV en 1 Clic (54.85 -> 61.20 Bs./$) en < 5ms con $0 IA.
 * 3. Patching textual en vivo sobre scene.json.
 */

import fs from "node:fs";
import path from "node:path";
import { extractBrandDNA } from "./brand/brandDnaBuilder.ts";
import { exportSceneAssets } from "./compiler/exporter.ts";
import { buildEditorialPaperMenu } from "./layout/archetypes.ts";
import { orchestrateDesign } from "./orchestrator/designOrchestrator.ts";
import { patchSceneText, updateSceneBcvRate } from "./pricing/bcvReRender.ts";
import { auditSceneQA, autoRepairScene } from "./qa/visualQaCritic.ts";

const OUT_DIR = path.resolve("out/v10-orchestrator");
fs.mkdirSync(OUT_DIR, { recursive: true });

console.log("=== Kroma Prisma Engine v1.0 — Orquestador + Variantes + BCV 1-Clic ===\n");

// 1. Extraer Brand DNA automático desde logo real JPG (de v0.8)
const logoJpg = path.resolve("out/v08-brand-dna/whatsapp-logo-fuego-y-sal.jpg");
const extracted = extractBrandDNA({
  brandId: "fuego-y-sal",
  name: "Fuego & Sal",
  tagline: "Sushi Bar & Coctelería de Autor",
  industry: "gastronomia",
  logoPath: logoJpg,
  contact: {
    instagram: "@fuegoysal.mgta",
    whatsapp: "+58 412-555-8821",
    city: "Pampatar, Margarita",
  },
  assetsOutDir: path.join(OUT_DIR, "brand-work"),
});

console.log(
  `Brand DNA extraído: ${extracted.brand.name} | primary=${extracted.brand.palette.primary} secondary=${extracted.brand.palette.secondary}`
);

// 2. Orquestar 4 variantes diversas desde 1 prompt natural en español + foto
const prompt =
  "Viernes de sushi y coctelería: 2x1 en rolls especiales por $16, de 6pm a 11pm en Pampatar";
const sushiPhoto = path.resolve("assets/stock/sushi.jpg");

const tStart = performance.now();
const result = orchestrateDesign({
  brand: extracted.brand,
  prompt,
  format: "ig_post_portrait",
  photoPath: sushiPhoto,
  bcvRate: 54.85,
  bcvDate: "22/12/2026",
  variantCount: 4,
  workDir: path.join(OUT_DIR, "smart-work"),
});
const orchMs = Math.round((performance.now() - tStart) * 100) / 100;

console.log(`\nBrief parseado en ${orchMs}ms:`);
console.log(JSON.stringify(result.brief, null, 2));
console.log("\n=== 4 Variantes Seleccionadas (Max-Diversity + High-QA) ===");

const qaSummaries: Array<{ name: string; score: number; passed: boolean; collisions: number; safe: number }> = [];

for (const v of result.variants) {
  const baseName = `0${v.rank}-var-${v.layoutId}`;
  const exp = exportSceneAssets({ scene: v.scene, outDir: OUT_DIR, fileBaseName: baseName });
  const r = v.qaReport;
  const col = r.metrics.collisionCount;
  const safe = r.metrics.safeZoneViolations;
  qaSummaries.push({ name: baseName, score: r.score, passed: r.passed, collisions: col, safe });
  console.log(
    `  #${v.rank} [${v.styleLabel}] layout=${v.layoutId} | diversity=${v.diversityScore} | QA=${r.score}/100 (col=${col}, safe=${safe}) -> ${path.basename(exp.pngPath ?? exp.svgPath)}`
  );
  if (r.defects.length > 0) {
    for (const iss of r.defects) {
      console.log(`      ⚠ [${iss.severity}] ${iss.code}: ${iss.message}`);
    }
  }
}

// 3. Prueba de Re-Render BCV en 1 Clic (54.85 -> 61.20 Bs./$) sobre Variante #1
console.log("\n=== Re-Render BCV en 1 Clic (54.85 -> 61.20 Bs./$, $0 IA) ===");
const var1 = result.variants[0]!;
const bcvUpdate1 = updateSceneBcvRate({
  scene: var1.scene,
  newBcvRate: 61.2,
  newBcvDate: "23/12/2026",
});
const qaBcv1 = auditSceneQA(bcvUpdate1.scene);
const expBcv1 = exportSceneAssets({ scene: bcvUpdate1.scene, outDir: OUT_DIR, fileBaseName: "05-var1-bcv-61-20" });
qaSummaries.push({
  name: "05-var1-bcv-61-20",
  score: qaBcv1.score,
  passed: qaBcv1.passed,
  collisions: qaBcv1.metrics.collisionCount,
  safe: qaBcv1.metrics.safeZoneViolations,
});
console.log(
  `  Variante #1 actualizada en ${bcvUpdate1.elapsedMs}ms | nodos=${bcvUpdate1.updatedNodes.join(", ")} | QA=${qaBcv1.score}/100 -> ${path.basename(expBcv1.pngPath ?? expBcv1.svgPath)}`
);

// 4. Prueba de Re-Render BCV en 1 Clic sobre Menú Multi-Ítem (6 precios a la vez)
const menuSceneInitial = autoRepairScene(
  buildEditorialPaperMenu({
    brand: extracted.brand,
    format: "ig_post_portrait",
    sectionTitle: "BARRA DE SUSHI & BRASAS",
    subtitle: "Selección nocturna de la casa — Pampatar",
    items: [
      { name: "Roll Pampatar Acevichado", description: "Pesca del día, aguacate y leche de tigre", priceUsd: 16 },
      { name: "Tataki de Atún Rojo", description: "Costra de sésamo negro y ponzu cítrico", priceUsd: 14.5 },
      { name: "Gyozas de Cerdo Ibérico", description: "6 unidades al vapor y plancha con aceite de chile", priceUsd: 11 },
      { name: "Tiradito de Pargo", description: "Ají margariteño, lima fresca y cilantro", priceUsd: 15 },
      { name: "Cóctel Yuzu Spritz", description: "Sake seco, yuzu japonés y espumante", priceUsd: 9 },
    ],
    bcvRate: 54.85,
    bcvDate: "22/12/2026",
  }),
  2
).scene;

const bcvUpdateMenu = updateSceneBcvRate({
  scene: menuSceneInitial,
  newBcvRate: 61.2,
  newBcvDate: "23/12/2026",
});
const qaMenuBcv = auditSceneQA(bcvUpdateMenu.scene);
const expMenuBcv = exportSceneAssets({ scene: bcvUpdateMenu.scene, outDir: OUT_DIR, fileBaseName: "06-menu-bcv-61-20" });
qaSummaries.push({
  name: "06-menu-bcv-61-20",
  score: qaMenuBcv.score,
  passed: qaMenuBcv.passed,
  collisions: qaMenuBcv.metrics.collisionCount,
  safe: qaMenuBcv.metrics.safeZoneViolations,
});
console.log(
  `  Menú 5 ítems actualizado en ${bcvUpdateMenu.elapsedMs}ms | nodos=${bcvUpdateMenu.updatedNodes.length} | QA=${qaMenuBcv.score}/100 -> ${path.basename(expMenuBcv.pngPath ?? expMenuBcv.svgPath)}`
);

// 5. Prueba de Patching en vivo (edición puntual de titular)
const var2 = result.variants[1]!;
const headlineNode = var2.scene.nodes.find((n) => n.type === "text" && n.role === "headline");
if (headlineNode && headlineNode.type === "text") {
  const patched = patchSceneText(var2.scene, headlineNode.id, "NOCHE DE SUSHI & SAKE");
  const qaPatched = auditSceneQA(patched);
  const expPatched = exportSceneAssets({ scene: patched, outDir: OUT_DIR, fileBaseName: "07-var2-patched-live" });
  qaSummaries.push({
    name: "07-var2-patched-live",
    score: qaPatched.score,
    passed: qaPatched.passed,
    collisions: qaPatched.metrics.collisionCount,
    safe: qaPatched.metrics.safeZoneViolations,
  });
  console.log(
    `  Patching en vivo (${headlineNode.id}) -> "NOCHE DE SUSHI & SAKE" | QA=${qaPatched.score}/100 -> ${path.basename(expPatched.pngPath ?? expPatched.svgPath)}`
  );
}

console.log("\n=== Resumen Final QA v1.0 ===");
const all100 = qaSummaries.every((s) => s.score === 100 && s.passed && s.collisions === 0 && s.safe === 0);
for (const s of qaSummaries) {
  console.log(`  ${s.score === 100 ? "✅" : "❌"} ${s.name}: ${s.score}/100 (col=${s.collisions}, safe=${s.safe})`);
}
console.log(all100 ? "\n🎉 TODOS LOS OUTPUTS v1.0 EN 100/100 QA." : "\n⚠ HAY ASPECTOS POR REFINAR.");

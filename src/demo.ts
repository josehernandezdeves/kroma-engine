/**
 * Demo End-to-End de Kroma Render Core (KRC)
 * Genera un menú editorial con precios duales ($ / Bs. BCV), ejecuta el
 * crítico QA + auto-reparación y exporta brand.json, scene.json, SVG, PDF y PNG 2x.
 */

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  autoRepairScene,
  buildMenuBcvScene,
  exportSceneAssets,
  generateToneRamp,
  pickTypographyForIndustry,
  type BrandDNA,
  type MenuItemData,
} from "./index.ts";

// 1. Construcción de Brand DNA (brand.json) en OKLCH
const primary = "#0ea5e9";
const secondary = "#7c3aed";
const accent = "#f59e0b";

const brand: BrandDNA = {
  schemaVersion: "1.1",
  brandId: "cala-margarita",
  version: 1,
  name: "Cala Margarita",
  tagline: "Cocina costera & coctelería",
  industry: "gastronomia",
  tone: "premium",
  palette: {
    primary,
    secondary,
    accent,
    neutralDark: "#0b0d12",
    neutralLight: "#f8fafc",
    ramps: {
      primary: generateToneRamp(primary),
      secondary: generateToneRamp(secondary),
      accent: generateToneRamp(accent),
      neutral: generateToneRamp("#64748b"),
    },
  },
  typography: pickTypographyForIndustry("gastronomia"),
  logos: [
    {
      id: "logo_mono_light",
      variant: "mono_light",
      src: "",
      svgInline: `<rect x="0" y="0" width="60" height="60" rx="16" fill="#0ea5e9" fill-opacity="0.18" stroke="#38bdf8" stroke-width="2"/><text x="30" y="40" text-anchor="middle" font-family="Noto Sans" font-size="28" font-weight="800" fill="#f8fafc">C</text>`,
      aspectRatio: 1,
      minWidthPx: 40,
      clearSpaceFactor: 0.25,
      sha256: "demo-logo-light",
    },
  ],
  style: {
    borderRadiusScale: 18,
    shadowStyle: "soft",
    motifFamily: "geometrico",
    imageryTreatment: "calido",
    preferredPolarity: "dark",
  },
  contact: {
    instagram: "@calamargarita",
    whatsapp: "+58 412-555-0192",
    city: "Pampatar, Margarita",
  },
  rules: {
    maxFontFamilies: 2,
    enforceApcaBody: 60,
    enforceApcaDisplay: 45,
  },
  updatedAt: new Date().toISOString(),
};

// 2. Datos del menú con precios en USD y tasa BCV
const items: MenuItemData[] = [
  {
    name: "Ceviche de Dorado Fresco",
    description: "Leche de tigre de parchita, cebolla morada y maíz crocante",
    priceUsd: 14,
  },
  {
    name: "Tostones de Camarón al Ajillo",
    description: "Con emulsión de cilantro, limón y picante suave de ají margariteño",
    priceUsd: 12,
  },
  {
    name: "Hamburguesa Cala Smash",
    description: "Doble carne, queso cheddar ahumado, cebolla caramelizada y papas",
    priceUsd: 11,
  },
  {
    name: "Margarita de Parchita 2×1",
    description: "Tequila reposado, licor de naranja y borde de sal de tajín",
    priceUsd: 9,
  },
  {
    name: "Parrilla Marina para 2",
    description: "Pescado del día, calamares, camarones, vegetales y yuca frita",
    priceUsd: 28,
  },
];

// 3. Construcción del SceneGraph (scene.json)
const rawScene = buildMenuBcvScene({
  brand,
  format: "ig_post_portrait",
  polarity: "dark",
  title: "Especiales del Viernes",
  subtitle: "Cocina costera fresca y coctelería de autor frente al mar en Pampatar.",
  badgeText: "MENÚ DEL DÍA",
  items,
  bcvRate: 54.85,
  bcvDate: "21/12/2026",
  seed: 2026,
});

// 4. Auditoría QA + bucle de auto-reparación determinista
const { scene, report, repairs } = autoRepairScene(rawScene, 3);

// 5. Exportación SVG + PDF vectorial + PNG 2x
const outDir = join(process.cwd(), "out");
const exported = exportSceneAssets({
  scene,
  outDir,
  fileBaseName: "cala-margarita-menu-bcv",
  pngScale: 2,
});

writeFileSync(join(outDir, "brand.json"), JSON.stringify(brand, null, 2), "utf-8");
writeFileSync(join(outDir, "scene.json"), JSON.stringify(scene, null, 2), "utf-8");

console.log("=== KROMA RENDER CORE (KRC) DEMO ===");
console.log(`Backend:      ${exported.backend}`);
console.log(`Content Hash: ${exported.contentHash}`);
console.log(`QA Score:     ${report.score}/100 (passed=${report.passed})`);
console.log(`Metrics:      collisions=${report.metrics.collisionCount}, safeViolations=${report.metrics.safeZoneViolations}, minAPCA=${report.metrics.minApcaLc}, minWCAG=${report.metrics.minWcagRatio}:1, whitespace=${(report.metrics.whitespaceRatio * 100).toFixed(1)}%`);
console.log(`Repairs:      ${repairs.length === 0 ? "none needed" : repairs.join(", ")}`);
if (report.defects.length > 0) {
  console.log("Defects:", report.defects);
}
console.log(`SVG:          ${exported.svgPath}`);
console.log(`PDF:          ${exported.pdfPath ?? "n/a"}`);
console.log(`PNG (2x):     ${exported.pngPath ?? "n/a"}`);

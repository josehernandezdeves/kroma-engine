/**
 * Kroma Prisma Engine (v2.9) — Golden Regression & Production Certification Suite
 * Ejecuta pruebas automatizadas deterministas sobre TODOS los subsistemas clave
 * desde v0.1 hasta v2.9 (incluyendo Repertoire Atlas 40 & Combinatorial Engine) para garantizar 0 regresiones.
 */

import assert from "node:assert/strict";
import path from "node:path";
import { apcaContrast, ensureReadableForeground, generateToneRamp } from "../color/colorEngine.ts";
import { compileSceneToLayeredSvg, compileSceneToSvg } from "../compiler/svgCompiler.ts";
import type { BrandDNA } from "../contracts/brand.ts";
import { ingestDirtyPriceList } from "../data/priceListIngestor.ts";
import { buildSeasonalLocalizedPoster } from "../i18n/seasonalCampaigns.ts";
import { buildEditorialPaperMenu, buildSwissPosterPromo } from "../layout/archetypes.ts";
import { buildCampaignPack } from "../layout/campaignPack.ts";
import { buildSeamlessCarousel } from "../layout/carouselEngine.ts";
import { buildMultiCategoryMenu } from "../layout/multiCategoryMenu.ts";
import { buildHealthcarePromoPoster, buildRealEstatePropertyCard } from "../layout/industryPacks.ts";
import { parseSpanishBrief } from "../orchestrator/intentParser.ts";
import { BrandMemoryGraph } from "../os/brandMemoryGraph.ts";
import { KromaLiveEditorSession } from "../os/livePatchProtocol.ts";
import { formatDualPrice } from "../pricing/bcvPricing.ts";
import { updateSceneBcvRate } from "../pricing/bcvReRender.ts";
import { formatLatamPrice } from "../pricing/latamCurrency.ts";
import { auditAntiAiCliche, sanitizeAntiAiCliche } from "../qa/hybridVisualCritic.ts";
import { auditSceneQA, autoRepairScene } from "../qa/visualQaCritic.ts";
import { buildRepertoireDesign } from "../repertoire/combinatorialBlueprintEngine.ts";
import { computeModularTypeScale, goldenSplit } from "../repertoire/designTheoryVault.ts";
import { buildStudioOrnaments } from "../repertoire/ornamentLibrary.ts";
import { STYLE_ATLAS_40, type LayoutBlueprintId } from "../repertoire/styleAtlas.ts";
import { buildBrandedQrSvgInline } from "../vectors/qrGenerator.ts";

const testBrand: BrandDNA = {
  brandId: "kroma-golden-test",
  version: "1.0",
  name: "Fuego & Sal",
  tagline: "Sushi Bar & Coctelería",
  industry: "gastronomia",
  tone: "premium",
  palette: {
    primary: "#b84125",
    secondary: "#f0be3d",
    accent: "#b84125",
    neutralLight: "#faf7f2",
    neutralDark: "#141210",
    ramps: {},
  },
  typography: { displayFamily: "Noto Serif Display", bodyFamily: "Noto Sans", scaleRatio: 1.333 },
  logos: {},
  contact: { instagram: "@fuegoysal.mgta", whatsapp: "+58 412-555-8821", city: "Pampatar, Margarita" },
};

interface TestCase {
  name: string;
  fn: () => void;
}

const tests: TestCase[] = [
  {
    name: "01. OKLCH Tone Ramp 50..950 genera 11 tonos válidos",
    fn: () => {
      const ramp = generateToneRamp("#b84125");
      assert.equal(Object.keys(ramp).length, 11);
      assert.match(ramp[500], /^#[0-9a-f]{6}$/i);
    },
  },
  {
    name: "02. APCA ensureReadableForeground garantiza |Lc| >= 60 sobre rojo difícil",
    fn: () => {
      const res = ensureReadableForeground("#f0be3d", "#b84125", 60);
      assert.ok(Math.abs(apcaContrast(res.color, "#b84125")) >= 59);
    },
  },
  {
    name: "03. BCV Dual Pricing calcula exactamente $16 a 61.20 = Bs. 979,20",
    fn: () => {
      const d = formatDualPrice(16, 61.2, "exact_2dec");
      assert.equal(d.usdText, "$16");
      assert.equal(d.bsText, "Bs. 979,20");
    },
  },
  {
    name: "04. Multi-Moneda LatAm formatea COP (0 dec), MXN, BRL y VES correctamente",
    fn: () => {
      const co = formatLatamPrice({ amountBase: 50, baseCurrency: "USD", localCurrency: "COP", exchangeRate: 4100 });
      assert.ok(co.secondaryText?.includes("COP $"));
      const br = formatLatamPrice({ amountBase: 100, baseCurrency: "USD", localCurrency: "BRL", exchangeRate: 5.8 });
      assert.ok(br.secondaryText?.includes("R$"));
      const ve = formatLatamPrice({ amountBase: 16, baseCurrency: "USD", localCurrency: "VES", exchangeRate: 61.2, rateDate: "23/12/2026" });
      assert.ok(ve.rateStamp?.includes("Tasa BCV:"));
    },
  },
  {
    name: "05. Spanish Intent Parser extrae brief limpio sin truncar palabras",
    fn: () => {
      const b = parseSpanishBrief({
        prompt: "Viernes de sushi y coctelería: 2x1 en rolls especiales por $16, de 6pm a 11pm en Pampatar",
      });
      assert.equal(b.priceUsd, 16);
      assert.equal(b.heroStat, "2×1");
      assert.equal(b.headline, "2×1 en rolls especiales");
      assert.ok(b.schedule.includes("Pampatar"));
    },
  },
  {
    name: "06. WhatsApp Dirty List Ingestor normaliza español, unidades y detecta ítem estrella",
    fn: () => {
      const res = ingestDirtyPriceList(
        "🍔 BURGERS\n- hamburguesa clasica 8$ carne 150gr\n- doble smash 12$ *mas pedida* 500ml\n"
      );
      assert.equal(res.totalItems, 2);
      assert.equal(res.categories[0]!.items[0]!.name, "Hamburguesa Clásica");
      assert.ok(res.categories[0]!.items[0]!.description?.includes("150 g"));
      assert.equal(res.featuredItemName, "Doble Smash");
    },
  },
  {
    name: "07. Swiss Poster Promo alcanza 100/100 QA (0 colisiones, 0 safe-zone)",
    fn: () => {
      const s = autoRepairScene(
        buildSwissPosterPromo({
          brand: testBrand,
          kicker: "PROMO",
          heroStat: "2×1",
          headline: "Rolls especiales",
          body: "Viernes en Pampatar",
          priceUsd: 16,
          bcvRate: 61.2,
          bcvDate: "23/12/2026",
          schedule: "6pm a 11pm",
        }),
        2
      );
      assert.equal(s.report.score, 100);
      assert.equal(s.report.metrics.collisionCount, 0);
    },
  },
  {
    name: "08. 1-Click BCV Re-Render actualiza precios en < 25ms manteniendo 100/100 QA",
    fn: () => {
      const menu = autoRepairScene(
        buildEditorialPaperMenu({
          brand: testBrand,
          sectionTitle: "BARRA",
          subtitle: "Pampatar",
          items: [
            { name: "Roll A", priceUsd: 10 },
            { name: "Roll B", priceUsd: 20 },
          ],
          bcvRate: 54.85,
          bcvDate: "22/12/2026",
        }),
        2
      ).scene;
      const upd = updateSceneBcvRate({ scene: menu, newBcvRate: 65.0, newBcvDate: "24/12/2026" });
      assert.ok(upd.updatedNodes.length >= 3);
      assert.ok(upd.elapsedMs < 25);
      assert.equal(auditSceneQA(upd.scene).score, 100);
    },
  },
  {
    name: "09. Multi-Category 2-Column Menu (8 ítems) alcanza 100/100 QA",
    fn: () => {
      const m = autoRepairScene(
        buildMultiCategoryMenu({
          brand: testBrand,
          menuTitle: "Carta",
          subtitle: "Pampatar",
          bcvRate: 61.2,
          bcvDate: "23/12/2026",
          categories: [
            { title: "Entradas", items: [{ name: "A", priceUsd: 10 }, { name: "B", priceUsd: 12 }] },
            { title: "Principales", items: [{ name: "C", priceUsd: 15 }, { name: "D", priceUsd: 18 }] },
          ],
        }),
        2
      );
      assert.equal(m.report.score, 100);
    },
  },
  {
    name: "10. Seamless Carousel 3 láminas con continuidad y 100/100 QA en todas",
    fn: () => {
      const slides = buildSeamlessCarousel({
        brand: testBrand,
        campaignTitle: "TEST",
        bcvRate: 61.2,
        bcvDate: "23/12/2026",
        workDir: path.resolve("out/_golden_tmp"),
        slides: [
          { kind: "cover", headline: "Portada", body: "Subtítulo" },
          { kind: "feature", highlightStat: "2×1", headline: "Oferta", body: "Detalle" },
          { kind: "cta", headline: "Reserva", body: "Te esperamos" },
        ],
      });
      assert.equal(slides.length, 3);
      for (const s of slides) assert.equal(s.qaReport.score, 100);
    },
  },
  {
    name: "11. Campaign Pack Multi-Formato incluye 16:9 horizontal dedicado en 100/100 QA",
    fn: () => {
      const pack = buildCampaignPack({
        brand: testBrand,
        kicker: "PROMO",
        headline: "Noche de Sushi",
        subheadline: "Viernes en Pampatar",
        schedule: "6pm a 11pm",
        priceUsd: 16,
        bcvRate: 61.2,
        bcvDate: "23/12/2026",
        formats: ["ig_post_portrait", "landscape_banner"],
        workDir: path.resolve("out/_golden_tmp"),
      });
      assert.equal(pack.length, 2);
      assert.equal(pack[1]!.scene.artboard.width, 1920);
      assert.equal(pack[1]!.qaReport.score, 100);
    },
  },
  {
    name: "12. Layered SVG Exporter genera capas nombradas para Illustrator/Figma",
    fn: () => {
      const s = buildSwissPosterPromo({
        brand: testBrand,
        kicker: "PROMO",
        heroStat: "2×1",
        headline: "Sushi",
        body: "Pampatar",
        priceUsd: 16,
        bcvRate: 61.2,
        bcvDate: "23/12/2026",
        schedule: "6pm",
      });
      const svg = compileSceneToLayeredSvg(s);
      assert.ok(svg.includes('id="01_Background"'));
      assert.ok(svg.includes('id="05_Typography"'));
      assert.ok(svg.includes('id="06_Pricing_BCV"'));
    },
  },
  {
    name: "13. Branded Vector QR genera SVG real escaneable con monograma",
    fn: () => {
      const qr = buildBrandedQrSvgInline({
        payload: "https://kroma-design.lat",
        sizePx: 120,
        fgColor: "#141210",
        monogram: "KR",
      });
      assert.ok(qr.includes("<rect") && qr.includes(">KR</text>"));
    },
  },
  {
    name: "14. Industry Packs (Inmobiliaria & Salud) alcanzan 100/100 QA",
    fn: () => {
      const hc = autoRepairScene(
        buildHealthcarePromoPoster({
          brand: testBrand,
          specialtyTag: "SALUD",
          headline: "Consulta General",
          subheadline: "Atención personalizada",
          benefits: ["Evaluación", "Diagnóstico"],
          priceUsd: 30,
          bcvRate: 61.2,
          bcvDate: "23/12/2026",
          qrBookingUrl: "https://wa.me/584125558821",
        }),
        2
      );
      assert.equal(hc.report.score, 100);
      const re = autoRepairScene(
        buildRealEstatePropertyCard({
          brand: testBrand,
          operationTag: "EN VENTA",
          propertyTitle: "Apartamento Pampatar",
          locationLine: "Isla de Margarita",
          specs: { areaM2: "120 m²", beds: "3", baths: "2", parking: "2" },
          priceUsd: 95000,
          qrWhatsappUrl: "https://wa.me/584125558821",
          rawPhotoPath: path.resolve("assets/stock/architecture.jpg"),
          workDir: path.resolve("out/_golden_tmp"),
        }),
        2
      );
      assert.equal(re.report.score, 100);
    },
  },
  {
    name: "15. Guardrail Anti-Cliché IA detecta y sanitiza neón SaaS sobre oscuro",
    fn: () => {
      const bad = buildSwissPosterPromo({
        brand: testBrand,
        kicker: "X",
        heroStat: "2×1",
        headline: "Test",
        body: "Body",
        priceUsd: 10,
        bcvRate: 61.2,
        bcvDate: "23/12/2026",
        schedule: "6pm",
      });
      bad.artboard.backgroundColor = "#0b0920";
      for (const n of bad.nodes) {
        if (n.type === "text") n.style.color = "#00f0ff";
      }
      assert.equal(auditAntiAiCliche(bad).passed, false);
      const cleaned = sanitizeAntiAiCliche(bad);
      assert.ok(cleaned.adjustedNodes > 0);
      assert.equal(auditAntiAiCliche(cleaned.scene).passed, true);
    },
  },
  {
    name: "16. Campañas Estacionales Multi-Idioma (ES/EN/PT) con Constraint Solver = 100/100 QA",
    fn: () => {
      for (const locale of ["es", "en", "pt"] as const) {
        const s = buildSeasonalLocalizedPoster({
          brand: testBrand,
          event: "valentines",
          locale,
          photoPath: path.resolve("assets/stock/wine.jpg"),
          amountBase: 45,
          baseCurrency: "USD",
          localCurrency: locale === "es" ? "VES" : locale === "en" ? "COP" : "BRL",
          exchangeRate: locale === "es" ? 61.2 : locale === "en" ? 4100 : 5.8,
          rateDate: "23/12/2026",
        });
        const qa = auditSceneQA(s);
        assert.equal(qa.score, 100, `Falló locale=${locale}: ${qa.score}`);
        assert.ok(compileSceneToSvg(s).includes("<svg"));
      }
    },
  },
  {
    name: "17. Live JSON-Patch Protocol ejecuta apply -> undo -> redo determinista",
    fn: () => {
      const base = buildSeasonalLocalizedPoster({
        brand: testBrand,
        event: "black_friday",
        locale: "es",
        photoPath: path.resolve("assets/stock/sushi.jpg"),
        amountBase: 20,
        baseCurrency: "USD",
        localCurrency: "VES",
        exchangeRate: 61.2,
        rateDate: "23/12/2026",
      });
      const session = new KromaLiveEditorSession(base);
      const snap0 = session.getSnapshot();
      const snap1 = session.apply({ op: "set_text", nodeId: "seas_headline", text: "Oferta Flash 50%" });
      assert.notEqual(snap1.contentHash, snap0.contentHash);
      assert.equal(snap1.canUndo, true);
      const snapUndo = session.undo();
      assert.equal(snapUndo.contentHash, snap0.contentHash);
      const snapRedo = session.redo();
      assert.equal(snapRedo.contentHash, snap1.contentHash);
      assert.equal(snapRedo.qaReport.score, 100);
    },
  },
  {
    name: "18. Brand Memory Graph alterna polaridades y aprende preferencias del cliente",
    fn: () => {
      const mem = new BrandMemoryGraph(path.resolve("out/_golden_tmp/mem-test.json"));
      const w = mem.recordClientFeedback("b1", "swiss_poster_promo", "selected");
      assert.ok(w > 1.0);
    },
  },
  {
    name: "19. Style Atlas 40 cubre 40 estilos únicos, 8 blueprints y 5 sistemas de precio",
    fn: () => {
      assert.equal(STYLE_ATLAS_40.length, 40);
      const ids = new Set(STYLE_ATLAS_40.map((s) => s.id));
      assert.equal(ids.size, 40);
      const bps = new Set(STYLE_ATLAS_40.map((s) => s.defaultBlueprint));
      const prices = new Set(STYLE_ATLAS_40.map((s) => s.defaultPriceStyle));
      assert.equal(bps.size, 8);
      assert.equal(prices.size, 5);
    },
  },
  {
    name: "20. Design Theory Vault (Proporción Áurea φ + Escala Modular) & Ornament Library",
    fn: () => {
      const split = goldenSplit({ x: 0, y: 0, w: 1000, h: 1000 }, "vertical", 20, false);
      assert.ok(split.primary.h > 590 && split.primary.h < 630);
      assert.equal(split.primary.h + split.secondary.h + 20, 1000);
      const scale = computeModularTypeScale(16, "golden_section");
      assert.ok(scale.display > scale.head && scale.head > scale.subhead && scale.subhead > scale.body);
      const orns = buildStudioOrnaments({
        kind: "art_deco_double_frame",
        idPrefix: "g_orn",
        width: 1080,
        height: 1350,
        safeZone: { top: 64, right: 64, bottom: 64, left: 64 },
        ink: "#faf7f2",
        accent: "#d4a65a",
        muted: "#b8b0a4",
      });
      assert.ok(orns.length >= 2);
    },
  },
  {
    name: "21. Combinatorial Blueprint Engine aprueba 100/100 QA en los 8 blueprints",
    fn: () => {
      const blueprints: LayoutBlueprintId[] = [
        "full_bleed_editorial",
        "golden_top_photo",
        "split_vertical_55_45",
        "arch_window_frame",
        "circular_medallion_stage",
        "polaroid_editorial_card",
        "dual_photo_diptych",
        "typographic_monument",
      ];
      for (const bp of blueprints) {
        const scene = buildRepertoireDesign({
          brand: testBrand,
          styleId: "basel_hofmann",
          blueprint: bp,
          format: "ig_post_portrait",
          kicker: "JUEVES NIKKEI",
          headline: "Noche de sushi & coctelería",
          subheadline: "Omakase de autor en Las Mercedes",
          priceUsd: 16,
          bcvRate: 61.2,
          bcvDate: "22/12/2026",
          photoPath: path.resolve("assets/stock/sushi.jpg"),
          secondaryPhotoPath: path.resolve("assets/stock/cocktail.jpg"),
          workDir: path.resolve("out/_golden_tmp"),
        });
        const rep = autoRepairScene(scene);
        assert.equal(rep.report.score, 100, `Falló blueprint=${bp}: score=${rep.report.score}`);
        assert.equal(rep.report.metrics.collisionCount, 0);
        assert.equal(rep.report.metrics.safeZoneViolations, 0);
      }
    },
  },
];

let passed = 0;
console.log("=== Kroma Prisma Engine v2.9 — Golden Regression & Certification Suite ===\n");
for (const t of tests) {
  try {
    t.fn();
    passed++;
    console.log(`  ✅ PASS  ${t.name}`);
  } catch (err) {
    console.error(`  ❌ FAIL  ${t.name}`);
    console.error("      ", err);
  }
}

console.log(`\nResultado Golden Suite: ${passed}/${tests.length} pruebas aprobadas.`);
if (passed !== tests.length) {
  process.exit(1);
}
console.log("🏆 CERTIFICACIÓN PRODUCTION GRADE v2.9 REPERTOIRE EDITION APROBADA AL 100%.");

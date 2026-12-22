/**
 * Kroma Prisma Engine v2.9 — Repertoire Massive Verification Demo
 *
 * Genera:
 * 1) 24 variaciones radicalmente distintas del MISMO brief usando 24 movimientos
 *    del Atlas de 40 Estilos × 8 Arquitecturas Visuales × 5 Sistemas de Precio.
 *    → out/v29-repertoire/01-MOSAICO-24-VARIACIONES-MISMO-BRIEF.png (6x4)
 *
 * 2) 12 rubros reales de LatAm / Venezuela (Barbería, Gym, Bodegón, Hotel Boutique,
 *    Tecnología, Eventos/DJ, Academia, Automotriz, Pastelería, Dermocosmética,
 *    Alta Relojería/Joyería, Moda Editorial) con fotos reales de assets/stock/.
 *    → out/v29-repertoire/02-MOSAICO-12-RUBROS-LATAM.png (4x3)
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { generateToneRamp } from "./color/colorEngine.ts";
import { compileSceneToSvg } from "./compiler/svgCompiler.ts";
import type { BrandDNA, IndustryTag } from "./contracts/brand.ts";
import { autoRepairScene } from "./qa/visualQaCritic.ts";
import { buildRepertoireDesign } from "./repertoire/combinatorialBlueprintEngine.ts";
import { getStyleFromAtlas } from "./repertoire/styleAtlas.ts";

const ROOT = resolve(import.meta.dirname, "..");
const OUT_DIR = join(ROOT, "out", "v29-repertoire");
const WORK_DIR = join(OUT_DIR, "work");
const VAR_DIR = join(OUT_DIR, "variations-24");
const IND_DIR = join(OUT_DIR, "industries-12");
const STOCK_DIR = join(ROOT, "assets", "stock");

for (const d of [OUT_DIR, WORK_DIR, VAR_DIR, IND_DIR]) {
  mkdirSync(d, { recursive: true });
}

function makeBrand(params: {
  id: string;
  name: string;
  tagline: string;
  industry: IndustryTag;
  primary: string;
  secondary: string;
  accent?: string;
  handle: string;
  whatsapp: string;
  city?: string;
}): BrandDNA {
  const acc = params.accent ?? params.secondary;
  const palette = {
    primary: params.primary,
    secondary: params.secondary,
    accent: acc,
    neutralLight: "#f6f3ee",
    neutralDark: "#141210",
    ramps: {
      primary: generateToneRamp(params.primary),
      secondary: generateToneRamp(params.secondary),
      accent: generateToneRamp(acc),
      neutral: generateToneRamp("#141210"),
    },
  };
  return {
    schemaVersion: "1.1",
    brandId: params.id,
    version: 1,
    name: params.name,
    tagline: params.tagline,
    industry: params.industry,
    tone: "premium",
    palette,
    typography: {
      displayFamily: "Playfair Display",
      displayWeights: [700, 800],
      bodyFamily: "Noto Sans",
      bodyWeights: [400, 600, 700],
      modularRatio: 1.333,
      uppercaseTrackingEm: 0.14,
      displayTrackingEm: -0.02,
    },
    logos: [],
    style: {
      borderRadiusScale: 10,
      shadowStyle: "soft",
      motifFamily: "editorial",
      imageryTreatment: "natural",
      preferredPolarity: "auto",
    },
    contact: {
      instagram: params.handle,
      whatsapp: params.whatsapp,
      city: params.city ?? "Caracas, VE",
    },
    rules: {
      maxFontFamilies: 2,
      enforceApcaBody: 60,
      enforceApcaDisplay: 55,
    },
    updatedAt: "2026-12-22T00:00:00Z",
  };
}

function renderSvgToPng(svg: string, svgPath: string, pngPath: string, widthPx = 720): void {
  writeFileSync(svgPath, svg, "utf8");
  execFileSync("rsvg-convert", ["-w", String(widthPx), svgPath, "-o", pngPath], {
    stdio: "pipe",
  });
}

function stitchMosaic(
  items: Array<{ pngPath: string; label: string; sublabel: string }>,
  cols: number,
  rows: number,
  outPath: string,
  title: string
): void {
  const manifestPath = join(WORK_DIR, `manifest-${Date.now()}.json`);
  writeFileSync(manifestPath, JSON.stringify({ items, cols, rows, outPath, title }), "utf8");

  const pyScript = `
import json, sys
from PIL import Image, ImageDraw, ImageFont

with open(sys.argv[1], "r", encoding="utf-8") as f:
    cfg = json.load(f)

items = cfg["items"]
cols = cfg["cols"]
rows = cfg["rows"]
out_path = cfg["outPath"]
title = cfg["title"]

tile_w = 540
tile_h = 675
label_h = 54
pad = 24
header_h = 84

W = pad + cols * (tile_w + pad)
H = header_h + pad + rows * (tile_h + label_h + pad)
canvas = Image.new("RGB", (W, H), (17, 17, 20))
draw = ImageDraw.Draw(canvas)

def load_font(size):
    for p in [
        "/usr/share/fonts/noto/NotoSans-Bold.ttf",
        "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    ]:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            pass
    return ImageFont.load_default()

def load_reg(size):
    for p in [
        "/usr/share/fonts/noto/NotoSans-Regular.ttf",
        "/usr/share/fonts/TTF/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            pass
    return ImageFont.load_default()

f_title = load_font(34)
f_lbl = load_font(19)
f_sub = load_reg(15)

draw.text((pad, 24), title, fill=(248, 245, 240), font=f_title)

for idx, it in enumerate(items):
    r = idx // cols
    c = idx % cols
    x = pad + c * (tile_w + pad)
    y = header_h + pad + r * (tile_h + label_h + pad)
    im = Image.open(it["pngPath"]).convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
    canvas.paste(im, (x, y))
    draw.rectangle([x, y, x + tile_w - 1, y + tile_h - 1], outline=(55, 55, 62), width=2)
    draw.text((x + 4, y + tile_h + 6), it["label"], fill=(242, 238, 230), font=f_lbl)
    draw.text((x + 4, y + tile_h + 30), it["sublabel"], fill=(168, 164, 158), font=f_sub)

canvas.save(out_path, "PNG", optimize=True)
print("Saved mosaic:", out_path, f"({W}x{H})")
`;

  execFileSync("python3", ["-c", pyScript, manifestPath], { stdio: "inherit" });
}

async function main() {
  const bcvRate = 61.2;
  const bcvDate = "22/12/2026";

  // =========================================================================
  // PARTE 1: 24 VARIACIONES DEL MISMO BRIEF (6x4)
  // =========================================================================
  console.log("\n=== PARTE 1: 24 VARIACIONES DEL MISMO BRIEF (Atlas de 40 Estilos) ===");
  const fuegoSalBrand = makeBrand({
    id: "fuego-sal",
    name: "Fuego & Sal",
    tagline: "Barra Nikkei & Coctelería",
    industry: "gastronomia",
    primary: "#b83b24",
    secondary: "#d9a441",
    accent: "#2c5f4b",
    handle: "@fuegoysal.ccs",
    whatsapp: "+58 412 555 0199",
  });

  const selected24Styles = [
    "basel_hofmann",
    "swiss_new_wave",
    "de_stijl_mondrian",
    "russian_constructivism",
    "cuban_poster_ospaaal",
    "brazilian_modernism",
    "japanese_ma_minimal",
    "japanese_pop_tanaka",
    "quiet_luxury_aesop",
    "industrial_braun_te",
    "streetwear_offwhite",
    "athletic_nike_strava",
    "nordic_specialty_coffee",
    "art_nouveau_botanical",
    "pop_art_halftone",
    "web_neobrutalism",
    "midcentury_palm_springs",
    "kinfolk_vogue_editorial",
    "risograph_indie_zine",
    "mediterranean_trattoria",
    "art_deco_nocturne",
    "venezuelan_kinetic_cruzdiez",
    "bauhaus_dessau",
    "blue_note_vinyl",
  ];

  const varItems: Array<{ pngPath: string; label: string; sublabel: string }> = [];
  let varScoreSum = 0;
  let varFails = 0;

  for (let i = 0; i < selected24Styles.length; i++) {
    const styleId = selected24Styles[i];
    const style = getStyleFromAtlas(styleId);
    const scene = buildRepertoireDesign({
      brand: fuegoSalBrand,
      styleId,
      format: "ig_post_portrait",
      kicker: "JUEVES NIKKEI · LAS MERCEDES",
      headline: "Noche de sushi & coctelería",
      subheadline: "Omakase de autor · 12 piezas + cóctel de la casa",
      priceUsd: 16,
      bcvRate,
      bcvDate,
      photoPath: join(STOCK_DIR, "sushi.jpg"),
      secondaryPhotoPath: join(STOCK_DIR, "cocktail.jpg"),
      workDir: WORK_DIR,
    });

    const repaired = autoRepairScene(scene);
    const score = repaired.report.score;
    const cols = repaired.report.metrics.collisionCount;
    const safe = repaired.report.metrics.safeZoneViolations;
    varScoreSum += score;
    if (score < 100 || cols > 0 || safe > 0) {
      varFails++;
      console.log(
        `  [WARN] #${i + 1} ${styleId} (${style.defaultBlueprint} | ${style.defaultPriceStyle}) -> QA=${score} col=${cols} safe=${safe} defects=${repaired.report.defects.map((x) => x.code).join(",")}`
      );
    } else {
      console.log(
        `  [OK] #${String(i + 1).padStart(2, "0")} ${style.name} (${style.defaultBlueprint} | ${style.defaultPriceStyle}) -> QA=100/100`
      );
    }

    const svg = compileSceneToSvg(repaired.scene, { includeFonts: true, layered: true });
    const base = `${String(i + 1).padStart(2, "0")}-${styleId}`;
    const svgPath = join(VAR_DIR, `${base}.svg`);
    const pngPath = join(VAR_DIR, `${base}.png`);
    renderSvgToPng(svg, svgPath, pngPath, 720);

    varItems.push({
      pngPath,
      label: `${String(i + 1).padStart(2, "0")}. ${style.name}`,
      sublabel: `${style.defaultBlueprint} · ${style.defaultPriceStyle} · QA ${score}`,
    });
  }

  stitchMosaic(
    varItems,
    6,
    4,
    join(OUT_DIR, "01-MOSAICO-24-VARIACIONES-MISMO-BRIEF.png"),
    "KROMA PRISMA v2.9 — 24 VARIACIONES DETERMINISTAS DEL MISMO BRIEF (40-Style Atlas × 8 Blueprints × 5 Precios)"
  );

  // =========================================================================
  // PARTE 2: 12 RUBROS REALES DE LATAM / VENEZUELA (4x3)
  // =========================================================================
  console.log("\n=== PARTE 2: 12 RUBROS REALES DE LATAM / VENEZUELA ===");

  const industries12 = [
    {
      slug: "01-barberia",
      rubro: "Barbería Heritage",
      styleId: "heritage_barbershop",
      brand: makeBrand({
        id: "don-rafael",
        name: "Don Rafael",
        tagline: "Barbería Clásica · Chacao",
        industry: "barberia",
        primary: "#7a4b2a",
        secondary: "#c89b54",
        handle: "@donrafael.barber",
        whatsapp: "+58 414 210 8844",
      }),
      kicker: "CLUB DE CABALLEROS · RESERVA HOY",
      headline: "Corte clásico & ritual toalla",
      subheadline: "Navaja tradicional, perfilado de barba y espresso cortesía",
      priceUsd: 18,
      photo: "lamp.jpg",
    },
    {
      slug: "02-gimnasio",
      rubro: "Gimnasio High-Intensity",
      styleId: "equinox_high_intensity",
      brand: makeBrand({
        id: "vortice-club",
        name: "Vórtice Club",
        tagline: "Entrenamiento Funcional",
        industry: "gimnasio",
        primary: "#d9381e",
        secondary: "#f0b429",
        handle: "@vorticeclub.ve",
        whatsapp: "+58 412 880 3100",
      }),
      kicker: "PLAN FULL ACCESS · SIN INSCRIPCIÓN",
      headline: "Rompe tu marca cada mañana",
      subheadline: "Clases HIIT, pesas olímpicas y zona de recuperación",
      priceUsd: 45,
      photo: "runner.jpg",
    },
    {
      slug: "03-bodegon",
      rubro: "Bodegón & Licorería",
      styleId: "craft_bodegon_label",
      brand: makeBrand({
        id: "cava-barril",
        name: "Cava & Barril",
        tagline: "Bodegón de Autor",
        industry: "bodegon",
        primary: "#6e1d2c",
        secondary: "#d4a65a",
        handle: "@cavaybarril.ccs",
        whatsapp: "+58 424 301 9920",
      }),
      kicker: "SELECCIÓN RESERVA · DELIVERY 30 MIN",
      headline: "Vinos de cava & destilados",
      subheadline: "Cosechas importadas, quesos madurados y charcutería fina",
      priceUsd: 29,
      photo: "wine.jpg",
    },
    {
      slug: "04-hotel-posada",
      rubro: "Hotel Boutique Caribeño",
      styleId: "caribbean_boutique_resort",
      brand: makeBrand({
        id: "playa-coral",
        name: "Casa Coral",
        tagline: "Posada Boutique · Los Roques",
        industry: "hotel",
        primary: "#0f6b78",
        secondary: "#e2a857",
        handle: "@casacoral.roques",
        whatsapp: "+58 414 900 4412",
      }),
      kicker: "ESCAPADA FIN DE SEMANA · TODO INCLUIDO",
      headline: "Despierta frente al mar turquesa",
      subheadline: "Suite con terraza privada, desayuno criollo y paseo en peñero",
      priceUsd: 165,
      photo: "architecture.jpg",
    },
    {
      slug: "05-tecnologia",
      rubro: "Tecnología & Audio Pro",
      styleId: "industrial_braun_te",
      brand: makeBrand({
        id: "kinetix-audio",
        name: "Kinetix Pro",
        tagline: "Audio & Accesorios Studio",
        industry: "tecnologia",
        primary: "#d94a1f",
        secondary: "#2f6b8f",
        handle: "@kinetix.tech",
        whatsapp: "+58 412 771 0045",
      }),
      kicker: "NUEVA GENERACIÓN · GARANTÍA 1 AÑO",
      headline: "Sonido puro sin distracciones",
      subheadline: "Cancelación activa híbrida y 48 horas de batería continua",
      priceUsd: 129,
      photo: "headphones.jpg",
    },
    {
      slug: "06-eventos-dj",
      rubro: "Eventos / Club & DJ",
      styleId: "berlin_techno_club",
      brand: makeBrand({
        id: "subterra",
        name: "Subterra",
        tagline: "Electronic Music Sessions",
        industry: "eventos",
        primary: "#c42b6c",
        secondary: "#d9a326",
        handle: "@subterra.ccs",
        whatsapp: "+58 424 119 8821",
      }),
      kicker: "SÁBADO 26 · ROOFTOP ALTAMIRA · 10 PM",
      headline: "Noche de vinilo & live techno",
      subheadline: "Line-up internacional · Sistema Funktion-One · Aforo limitado",
      priceUsd: 25,
      photo: "concert.jpg",
    },
    {
      slug: "07-academia",
      rubro: "Academia & Masterclass",
      styleId: "masterclass_academy",
      brand: makeBrand({
        id: "instituto-sur",
        name: "Instituto Sur",
        tagline: "Escuela de Diseño & Negocios",
        industry: "academia",
        primary: "#1e4b8f",
        secondary: "#d65a31",
        handle: "@institutosur.edu",
        whatsapp: "+58 414 552 3309",
      }),
      kicker: "COHORTE ENERO · CERTIFICADO DIGITAL",
      headline: "Domina el branding comercial",
      subheadline: "6 semanas en vivo, mentoría directa y portafolio real",
      priceUsd: 89,
      photo: "coffee.jpg",
    },
    {
      slug: "08-automotriz",
      rubro: "Automotriz & Detailing",
      styleId: "motorsport_telemetry",
      brand: makeBrand({
        id: "apex-garage",
        name: "Apex Garage",
        tagline: "Detailing & Protección Cerámica",
        industry: "automotriz",
        primary: "#c92a2a",
        secondary: "#e09f3e",
        handle: "@apexgarage.ve",
        whatsapp: "+58 412 609 7781",
      }),
      kicker: "PROTECCIÓN 9H · CITA PREVIA",
      headline: "Brillo espejo grado circuito",
      subheadline: "Corrección de pintura en 3 pasos y sellado cerámico 5 años",
      priceUsd: 240,
      photo: "porsche.jpg",
    },
    {
      slug: "09-pasteleria",
      rubro: "Pastelería Artesanal",
      styleId: "french_patisserie",
      brand: makeBrand({
        id: "maison-brioche",
        name: "Maison Brioche",
        tagline: "Boulangerie & Café Francés",
        industry: "pasteleria",
        primary: "#9c4a3b",
        secondary: "#d49b6a",
        handle: "@maisonbrioche.ccs",
        whatsapp: "+58 414 330 2219",
      }),
      kicker: "HORNEADO AL AMANECER · CAJA X6",
      headline: "Croissants de mantequilla fina",
      subheadline: "Fermentación lenta 48h con harina francesa y café de origen",
      priceUsd: 14,
      photo: "espresso2.jpg",
    },
    {
      slug: "10-dermocosmetica",
      rubro: "Dermocosmética Clínica",
      styleId: "swiss_dermocosmetics",
      brand: makeBrand({
        id: "dermapure",
        name: "DermaPure Lab",
        tagline: "Ciencia Dermatológica",
        industry: "cosmetica",
        primary: "#2d6a5b",
        secondary: "#6c9a8b",
        handle: "@dermapure.lab",
        whatsapp: "+58 424 778 1200",
      }),
      kicker: "FÓRMULA CLÍNICA · SIN FRAGANCIA",
      headline: "Sérum barrera ácido hialurónico",
      subheadline: "Hidratación profunda 72h testeada por dermatólogos",
      priceUsd: 34,
      photo: "skincare.jpg",
    },
    {
      slug: "11-joyeria-relojeria",
      rubro: "Alta Relojería & Joyería",
      styleId: "haute_horlogerie",
      brand: makeBrand({
        id: "casa-aurelia",
        name: "Casa Aurelia",
        tagline: "Alta Relojería & Piezas Únicas",
        industry: "joyeria",
        primary: "#8a6d3b",
        secondary: "#d6b36a",
        handle: "@casaaurelia.oficial",
        whatsapp: "+58 414 881 9000",
      }),
      kicker: "EDICIÓN NUMERADA · SHOWROOM PRIVADO",
      headline: "Precisión eterna en cada detalle",
      subheadline: "Calibre automático suizo con certificado de autenticidad",
      priceUsd: 480,
      photo: "vinyl.jpg",
    },
    {
      slug: "12-moda-editorial",
      rubro: "Moda & Editorial Urbano",
      styleId: "cos_monochrome_fashion",
      brand: makeBrand({
        id: "atelier-caracas",
        name: "Atelier Norte",
        tagline: "Sastrería Contemporánea",
        industry: "moda",
        primary: "#3d352e",
        secondary: "#b58d63",
        handle: "@ateliernorte.ccs",
        whatsapp: "+58 412 400 5511",
      }),
      kicker: "COLECCIÓN CÁPSULA · LINO & ALGODÓN",
      headline: "Siluetas limpias para el trópico",
      subheadline: "Prendas confeccionadas en tiraje limitado · Envío nacional",
      priceUsd: 68,
      photo: "fashion.jpg",
    },
  ];

  const indItems: Array<{ pngPath: string; label: string; sublabel: string }> = [];
  let indScoreSum = 0;
  let indFails = 0;

  for (const ind of industries12) {
    const style = getStyleFromAtlas(ind.styleId);
    const scene = buildRepertoireDesign({
      brand: ind.brand,
      styleId: ind.styleId,
      format: "ig_post_portrait",
      kicker: ind.kicker,
      headline: ind.headline,
      subheadline: ind.subheadline,
      priceUsd: ind.priceUsd,
      bcvRate,
      bcvDate,
      photoPath: join(STOCK_DIR, ind.photo),
      secondaryPhotoPath: join(STOCK_DIR, "cocktail.jpg"),
      workDir: WORK_DIR,
    });

    const repaired = autoRepairScene(scene);
    const score = repaired.report.score;
    const cols = repaired.report.metrics.collisionCount;
    const safe = repaired.report.metrics.safeZoneViolations;
    indScoreSum += score;
    if (score < 100 || cols > 0 || safe > 0) {
      indFails++;
      console.log(
        `  [WARN] ${ind.slug} (${ind.styleId} | ${style.defaultBlueprint}) -> QA=${score} col=${cols} safe=${safe} defects=${repaired.report.defects.map((x) => x.code).join(",")}`
      );
    } else {
      console.log(
        `  [OK] ${ind.slug} ${ind.rubro} [${style.name} · ${style.defaultBlueprint}] -> QA=100/100`
      );
    }

    const svg = compileSceneToSvg(repaired.scene, { includeFonts: true, layered: true });
    const svgPath = join(IND_DIR, `${ind.slug}.svg`);
    const pngPath = join(IND_DIR, `${ind.slug}.png`);
    renderSvgToPng(svg, svgPath, pngPath, 720);

    indItems.push({
      pngPath,
      label: `${ind.rubro} — ${ind.brand.name}`,
      sublabel: `${style.name} · ${style.defaultBlueprint} · QA ${score}`,
    });
  }

  stitchMosaic(
    indItems,
    4,
    3,
    join(OUT_DIR, "02-MOSAICO-12-RUBROS-LATAM.png"),
    "KROMA PRISMA v2.9 — 12 RUBROS REALES DE LATAM / VENEZUELA (Pack Curado por Industria)"
  );

  console.log("\n=== RESUMEN REPERTOIRE v2.9 ===");
  console.log(
    `24 Variaciones Mismo Brief: avg QA ${(varScoreSum / 24).toFixed(1)}/100 | fallos <100: ${varFails}`
  );
  console.log(
    `12 Rubros LatAm:           avg QA ${(indScoreSum / 12).toFixed(1)}/100 | fallos <100: ${indFails}`
  );
  console.log(`TOTAL: 36 piezas generadas | fallos: ${varFails + indFails}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

# Kroma Prisma Engine (`v2.9` Repertoire Edition)

> **Motor determinista de diseño gráfico, identidad de marca, preprensa CMYK y video vertical 9:16**, construido en TypeScript nativo (cero dependencias npm en runtime) y diseñado para que una IA **orqueste herramientas matemáticas verificables** en lugar de adivinar píxeles.

Nace como el núcleo tecnológico (*core*) de **Kroma** (`kroma-design.lat`), pensado desde **Isla de Margarita / Venezuela** para escalar a toda **Latinoamérica**: automatiza piezas con estética real de estudio humano, maneja **precios duales `$ USD` / `Bs. BCV`** con actualización en 1 clic (`< 3 ms`, costo `$0` en IA), y garantiza **`100/100` QA** antes de entregar cada archivo.

---

## 1. Filosofía del Motor (Por qué Kroma no parece "hecho con IA")

La mayoría de herramientas de diseño con IA fallan por dos razones: generan imágenes rasterizadas donde el texto se deforma y no se puede editar, o producen plantillas genéricas con estética "SaaS oscuro + neón".

**Kroma Prisma Engine** resuelve ambos problemas con una separación estricta:
1. **La IA interpreta intención y selecciona herramientas** (`parseSpanishBrief`, `orchestrateDesign`, `kromaTools`).
2. **El motor determinista calcula todo lo visual con matemáticas exactas**:
   - **Color perceptual en OKLCH** + gamut mapping a sRGB + verificación dual **WCAG 2.1 + APCA (`Lc`)**.
   - **Tipografía con ajuste binario (`fitTextNode`)**, prevención de viudas en español y escalas modulares por rubro.
   - **Representación Intermedia Declarativa (`scene.json`)**: todo arte es un grafo vectorial editable en vivo, re-renderizable a nueva tasa BCV en milisegundos, y compilable a **SVG limpio por capas (Illustrator/Figma)**, **PNG 2x**, **PDF vectorial**, **PDF `DeviceCMYK` con bleed + crop marks** y **MP4 H.264 9:16**.
   - **Crítico Visual Híbrido + Auto-Reparación de 2 Niveles**: ningún diseño sale sin pasar auditoría matemática, auditoría de píxeles CV y guardrail anti-cliché IA.

---

## 2. Arquitectura General del Pipeline

```mermaid
flowchart LR
    A["Logo JPG/PNG/SVG\n+ Brief en Español\n+ Foto + Tasa BCV"] --> B["Brand DNA Engine\n(CIELAB K-Means++\n+ ΔE00 + Rescue)"]
    A --> C["Photo Intelligence CV\n(Saliencia + Smart Crop\n+ Scrim + AVIF/WebP)"]
    A --> D["Intent Parser\n(Español -> Contrato)"]
    B & C & D --> E["Design Orchestrator\n+ Brand Memory Graph\n(4 Variantes Diversas\no Grid 3×3 Curado)"]
    E --> F["SceneGraph IR\n(scene.json)"]
    F --> G["Crítico Híbrido v1.3\n(Matemático + CV PNG\n+ Anti-Cliché IA)"]
    G -->|Falla| H["Auto-Reparación 2 Niveles\n(Micro-Parche / Re-Arquitectura)"]
    H --> F
    G -->|100/100 QA| I["Multi-Output Compiler\n+ Caché SHA-256 (<1ms)"]
    I --> J["SVG Capas (Illustrator)\nPNG 2x · PDF Vectorial\nPDF CMYK Bleed 3mm\nCatálogo PDF · Reel MP4"]
```

---

## 3. Mapa Completo de Subsistemas (`src/`)

### 3.1 Contratos Declarativos (`src/contracts/`)
- **`brand.ts` (`BrandDNA`):** define identidad completa de una marca (paleta OKLCH 50..950, polaridad preferida, tipografía por rubro, variantes de logo, tono y contacto).
- **`scene.ts` (`SceneGraph`):** representación intermedia (`scene.json`) con artboard, safe zones, grillas, nodos (`text`, `shape`, `image`, `logo`), rotaciones, máscaras (`clipPathData`), filtros Duotone, texto curvo trigonométrico (`curvedArc`), fotografía dentro de letras (`knockoutImageSrc`) y reporte QA.
  - Formatos soportados: `ig_post_portrait` (`1080×1350`), `ig_post_square` (`1080×1080`), `ig_story` / `wa_status` (`1080×1920`), `landscape_banner` (`1920×1080`), `flyer_a5` (`1050×1485`), `menu_letter`, `menu_a4`.

### 3.2 Ciencia del Color (`src/color/colorEngine.ts`)
- Conversión exacta `sRGB ↔ OKLCH` con bisección de croma (*gamut mapping*) para evitar colores fuera de pantalla o chillones.
- Generación de rampas tonales `50..950`.
- Cálculo de contraste **WCAG 2.1** y **APCA (`Lc`)**, con `ensureReadableForeground()` que busca por bisección el primer plano óptimo (claro u oscuro) preservando el matiz de marca.

### 3.3 Brand DNA Automático (`src/brand/`)
- **`paletteExtractor.ts`:** extrae colores dominantes reales desde logos JPG/PNG/SVG usando **K-Means++ en espacio CIELAB** ponderado por `área × croma`, fusiona duplicados perceptuales con **CIEDE2000 (`ΔE < 14`)**, elimina fondos sólidos sucios (ej. logos enviados por WhatsApp en JPG) mediante *flood-fill* perimetral y rescata emblemas monocromáticos con *luminance knockout*.
- **`brandDnaBuilder.ts` (`extractBrandDNA`):** genera un `brand.json` completo + 3 variantes de logo (`full_color`, `mono_light`, `mono_dark`) + estilos recomendados por rubro.
- **`layout/brandSheetArchetype.ts`:** genera automáticamente la **Hoja de Identidad de Marca** (estilo Pentagram/Pantone 2-tier swatches).

### 3.4 Motor Tipográfico (`src/typography/`)
- **`typographyEngine.ts`:** escala modular, prevención de viudas en español (`preventWidows` preservando saltos `\n`), estimación calibrada de ancho por familia (incluyendo fuentes monoespaciadas y serifs anchas), y búsqueda binaria `fitTextNode()` para encajar cualquier texto sin desborde.
- **`fontVault.ts`:** 12 perfiles tipográficos y de diseño curados por rubro (*gastronomía, café, moda, fitness, salud, tecnología, eventos, hotelería, etc.*).

### 3.5 Photo Intelligence CV & Almacenamiento 2-Tier (`src/image/`)
- **`photoIntelligence.ts`:**
  - `analyzePhotoSaliency()`: mapa de saliencia 64×64 (bordes + contraste cromático) para detectar el punto focal real de cualquier fotografía.
  - `smartCropPhoto()`: recorte inteligente centrado en el sujeto al *aspect ratio* exacto del formato + armonización cromática sutil con la paleta de marca.
  - `measureRegionLegibility()`: mide luminancia media ($\mu_L$) y ruido/varianza ($\sigma_L$) píxel a píxel bajo cabecera y pie para calcular la opacidad exacta del *scrim*.
  - `optimizeAssetTwoTier()`: compresión real en 2 niveles lista para Supabase Storage (**Master AVIF `q78`** con 20–43% de ahorro + **Thumbnail WebP 400px** de 8–18 KB + SHA-256).
- **`assetLoader.ts`:** normalizador óptico de *bounding box* real de tinta SVG (`computeSvgInkBounds`) para que logos vectoriales con padding desigual se ubiquen con precisión milimétrica.

### 3.6 Precios Duales BCV & Re-Render en 1 Clic (`src/pricing/`)
- **`bcvPricing.ts`:** formato dual venezolano (`$16` / `Bs. 979,20`), estrategias de redondeo comercial y sello `Tasa BCV: XX,XX Bs./$ · DD/MM/AAAA`.
- **`bcvReRender.ts`:**
  - `updateSceneBcvRate()`: recalcula todos los precios en bolívares y sellos BCV directamente sobre un `scene.json` guardado en **`1–4 ms`** y **`$0` de costo en IA**, re-ajustando tipografía y validando QA.
  - `patchSceneText()`: edición puntual en vivo de cualquier texto con ajuste elástico automático (`minFontSize`/`maxLines`) para evitar solapamientos incluso con textos largos.

### 3.7 Síntesis Vectorial Procedural (`src/vectors/vectorSynthesizer.ts`)
- Generador determinista (`Mulberry32`) de ondas Bézier, *starbursts*, arcos mediterráneos, estrellas de 4 puntas, tramas Risograph, marcos escalonados Art Deco, rayos sunburst, barras cinéticas estilo Carlos Cruz-Diez, frisos de azulejo, soles ochenteros, zigzags Memphis y ondas Op-Art.

### 3.8 Biblioteca de Movimientos Gráficos y Formatos (`src/layout/`)
Más de **40 arquetipos y sistemas verificados a `100/100` QA**:
- **Movimientos históricos y editoriales** (`archetypes.ts`, `archetypesV3.ts`, `archetypesV4A.ts`, `archetypesV4B.ts`): Estilo Internacional Suizo, Menú Editorial Impreso, Neo-Brutalismo, Art Deco Nocturno, Bauhaus Constructivista, Risograph Duotone Overprint, Mid-Century Modern, Modernismo Tropical Cinético, Psicodélico/Retro, Vaporwave, Minimalismo Japonés, etc.
- **Campañas Fotográficas + Logos** (`photoArchetypes.ts`, `photoArchetypesV6.ts`, `photoArchetypesV7.ts`, `photoSmartArchetype.ts`): afiches editoriales full-bleed, duotone, split, marcos curvos y adaptación automática por CV.
- **Campaign Pack Multi-Formato (`campaignPack.ts`):** genera en 1 llamada 5 formatos coherentes (`4:5`, `9:16`, `1:1`, **Banner `16:9` con solver horizontal dedicado**, y `A5`).
- **Carruseles Continuos (`carouselEngine.ts`):** 3 a 8 láminas (`1080×1350`) con barra de progreso superior, línea guía continua (*leading line*) y geometrías puente que cruzan matemáticamente los cortes entre láminas.
- **Menús Multi-Categoría (`multiCategoryMenu.ts`):** 2 columnas balanceadas automáticamente con múltiples secciones y compatibilidad total con BCV en 1 clic.
- **Catálogos Multipágina PDF (`catalogEngine.ts`):** portada fotográfica, índice automático, grillas 2×2 con SKU + foto + precios duales y contraportada, unidos en un solo PDF vectorial vía `pdfunite`.
- **Tipografía Expresiva (`expressiveArchetypes.ts`):** *Knockout Text* (fotografía viva dentro de letras monumentales) y sellos/arcos curvos trigonométricos.

### 3.9 Orquestación Inteligente (`src/orchestrator/`)
- **`intentParser.ts` (`parseSpanishBrief`):** convierte prompts naturales en español (ej. *"Viernes de sushi y coctelería: 2x1 en rolls especiales por \$16, de 6pm a 11pm en Pampatar"*) en briefs estructurados sin truncar palabras ni duplicar cláusulas.
- **`designOrchestrator.ts` (`orchestrateDesign`):** genera candidatos heterogéneos, ejecuta QA + auto-reparación sobre todos y selecciona las **4 variantes óptimas** maximizando `QA + distancia estructural`.

### 3.10 Crítico Visual Híbrido & Auto-Reparación (`src/qa/`)
- **`visualQaCritic.ts`:** auditoría matemática (`0–100`) de colisiones AABB, *safe zones* con soporte de rotaciones (`getEffectiveRect`), APCA/WCAG y límite de familias tipográficas.
- **`hybridVisualCritic.ts`:** agrega **Capa 2 (CV real sobre el PNG renderizado)** midiendo centro de masa óptico, balance en 4 cuadrantes y contraste local de píxeles bajo texto + **Capa 3 (Guardrail Anti-Cliché IA)** que detecta y neutraliza tarjetas oscuras neón SaaS y jerarquías planas.
- **`twoTierRepair.ts`:** bucle cerrado en **2 niveles** — Nivel 1 (micro-parches de contraste, scrim y sanitización anti-cliché) y Nivel 2 (**Re-Arquitectura Automática** hacia un layout de mayor capacidad editorial cuando la estructura base es insuficiente).

### 3.11 Compiladores, Imprenta Pro CMYK & Motion Reels (`src/compiler/`, `src/print/`, `src/motion/`)
- **`svgCompiler.ts`:** compila `scene.json` a SVG puro y **SVG por capas nombradas (`compileSceneToLayeredSvg`)** con 7 capas listas para **Adobe Illustrator, Affinity Designer y Figma** (`01_Background` … `07_Brand_Logo`).
- **`exporter.ts`:** exporta SVG + PDF vectorial + PNG 2x con hash determinista SHA-256.
- **`prepPrintEngine.ts`:** genera pliegos de preprensa con **sangrado real de `3 mm` (`bleed`)**, 8 marcas de corte ISO (*crop marks*), 4 marcas de registro, barra de control CMYK, *slug* técnico, **Preflight DPI automático** y conversión real a **PDF `DeviceCMYK`** mediante Ghostscript (`gs`).
- **`motionReelEngine.ts`:** compila cualquier `scene.json` en un **video vertical 9:16 MP4 H.264 real** (`yuv420p`, `faststart`) con `ffmpeg`, zoom *Ken Burns* sutil y entradas escalonadas *easeOutQuint* por rol editorial.

### 3.12 Kroma Prisma OS & SDK Headless (`src/os/`, `src/tools/`)
- **`brandMemoryGraph.ts`:** recuerda las últimas 18 publicaciones por marca, aprende preferencias del cliente (`recordClientFeedback`) y cura el **Grid 3×3 de Instagram** alternando polaridades y evitando repetir estilos consecutivos.
- **`renderCacheTelemetry.ts`:** caché determinista por SHA-256 (**`< 1 ms`** en Cache HIT, `$0` costo) y telemetría de calidad/latencia en tiempo real.
- **`prismaSdk.ts` (`KromaPrismaOS`):** fachada headless `@kroma/prisma` lista para conectar la App Web (`kroma-design.lat`), Bot de WhatsApp y API de Agencias.
- **`livePatchProtocol.ts` (`KromaLiveEditorSession`, `v2.5`):** protocolo JSON-Patch ultrarrápido (`< 2.5 ms`) con pila completa `undo()` / `redo()` (`< 0.1 ms`), re-fit tipográfico y QA instantáneo para el editor visual web.
- **`toolRegistry.ts`:** catálogo tipado de herramientas deterministas expuestas al AI Director vía Tool Calling.

### 3.13 Recorte Neural ONNX, VFX Despill & Re-Iluminación de Estudio (`v1.6`, `v1.9`)
- **`src/image/cutoutEngine.ts` + `neuralCutoutHelper.mjs`:** recorte neural real con `@imgly/background-removal-node` (ISNet/U²-Net), limpieza de islas sueltas, **VFX Color-Spill Removal en HSV** (elimina reflejos del color del ciclorama original sobre el producto) y síntesis física de sombra proyectada en 2 capas.
- **`src/image/relightingEngine.ts` (`v1.9`):** aplica iluminación de estudio direccional (`top_left`, `top_right`, `bottom_left`, `rim_top`) con color configurable (`lightHex`), calculando normales 2D desde la silueta alfa para proyectar *rim-light* y *key-light* especular coherentes con la sombra y el fondo.
- **`src/layout/cutoutArchetypes.ts`:** *Text-Behind-Subject* (tipografía monumental detrás del sujeto + sombra sobre letras) y *3D Pop-Out Card*.

### 3.14 Backend Híbrido Playwright/Chromium & Acabados Físicos (`v1.7`)
- **`src/compiler/chromiumRenderer.ts` (`ChromiumRenderPool`):** compila `SceneGraph` a HTML5/CSS3 y exporta **PNG Retina 2x/3x + PDF vectorial con fuentes embebidas**, soportando fuentes variables (`fontVariationSettings`), ligaduras OpenType, **Glassmorphism real (`backdrop-filter: blur()`)**, **Foil Metálico** (`foil_gold`, `foil_silver`, `foil_copper`) y **Letterpress Deboss**.
- **`src/layout/chromiumFinishArchetypes.ts`:** *Gold Foil Luxury Gala*, *Editorial Glassmorphism* y *Letterpress Cotton Paper Menu*.

### 3.15 Gramática Modular, QR Vectoriales, Packs por Rubro & Data-to-Design (`v1.8`, `v1.9`)
- **`src/vectors/qrGenerator.ts`:** códigos QR vectoriales **100% escaneables** (Error Correction Level H) con módulos redondeados y monograma de marca centrado.
- **`src/layout/modularGrammar.ts` + `industryPacks.ts`:** módulos componibles (*Header × SpecStrip × Pricing × QR Footer*) y packs especializados de **Inmobiliaria**, **Clínica/Salud** y **Moda/Retail**.
- **`src/data/priceListIngestor.ts`:** ingiere listas sucias de WhatsApp o CSV, normaliza ortografía/unidades en español (`150 g`, `500 ml`, tildes, `2×1`) y detecta automáticamente el producto estrella (*Anchor Pricing*).

### 3.16 Constraint Auto-Layout, Atención Visual, Mockups 3D, Reels Multi-Escena & LatAm (`v2.0` → `v2.5`)
- **`src/layout/constraintSolver.ts` (`v2.0`):** Auto-Layout matemático sin coordenadas `x, y` (`vstack`, `hstack`, `flexGrow`, medición real de texto) con reflow bidireccional en `< 20 ms` y `0` colisiones por construcción.
- **`src/qa/attentionScanpath.ts` (`v2.1`):** mapa térmico de saliencia (*Center-Surround* Itti-Koch) + recorrido ocular `①→②→③→④` + contrato multimodal `VisionJudgeFn`.
- **`src/mockups/contextMockupEngine.ts` (`v2.2`):** mockups fotorrealistas en contexto 3D (*iPhone Instagram*, *Menú 3D sobre mesa de madera*, *Marco de galería con cristal*).
- **`src/motion/multiSceneReelDirector.ts` (`v2.3`):** Reels verticales 9:16 multi-escena en MP4 H.264 con transiciones (*slide-up*, *cross-fade*) y contador numérico cinético animado.
- **`src/pricing/latamCurrency.ts` + `src/i18n/seasonalCampaigns.ts` (`v2.4`):** **10 monedas** (`VES`, `USD`, `EUR`, `COP`, `MXN`, `ARS`, `CLP`, `PEN`, `DOP`, `BRL`) + campañas estacionales en **`ES / EN / PT`**.
- **`src/tests/goldenRegressionSuite.ts` (`v2.5` → `v2.9`):** suite de certificación automatizada (**21/21 pruebas aprobadas**).

### 3.17 Bóveda de Teoría de Diseño, Atlas de 40 Estilos & Motor Combinatorio (`v2.6` → `v2.9`)
- **`src/repertoire/designTheoryVault.ts` (`v2.6`):** fórmulas matemáticas exactas de diseño clásico y moderno — Proporción Áurea ($\varphi = 1.618$), Canon de Van de Graaf, Regla de Tercios / Power Points, Grillas Modulares Suizas Müller-Brockmann (4/6/8/12 columnas), Escalas Tipográficas Modulares, Espaciado Gestalt y Regla 60-30-10.
- **`src/repertoire/styleAtlas.ts` (`v2.6`):** **Atlas de 40 movimientos históricos y contemporáneos** con referencias de estudios y maestros reales (*Escuela de Basilea, Nueva Ola Suiza, De Stijl, Constructivismo Ruso, Cartelismo Cubano, Modernismo Brasileño, Minimalismo Japonés Ma, Gráfica Pop Tanaka, Quiet Luxury Aesop, Industrial Braun/TE, Streetwear Off-White, Deportivo Nike/Strava, Café Nórdico, Art Nouveau Botánico, Pop Art Halftone, Neo-Brutalismo, Mid-Century Palm Springs, Kinfolk/Vogue, Risograph Zine, Mediterráneo, Art Deco Gatsby, Cinetismo Venezolano Cruz-Diez, Bauhaus Dessau, Blue Note Vinyl, Barbería Heritage, Bodegón Craft, Resort Caribeño, Motorsport Telemetry, Berlin Techno Club, Patisserie Francesa, Dermocosmética Suiza, Alta Relojería, Moda Escandinava, etc.*).
- **`src/repertoire/ornamentLibrary.ts` (`v2.8`):** **18 familias paramétricas de micro-ornamentos de estudio** (`swiss_grid_lines`, `corner_crop_brackets`, `bauhaus_corner_blocks`, `art_deco_double_frame`, `art_nouveau_filigree`, `destijl_mondrian_bars`, `japanese_hanko_seal`, `tech_crosshairs`, `editorial_barcode`, `kinetic_stripes_top`, `halftone_corner_dots`, `streetwear_hazard_bar`, `botanical_diamond_rule`, `midcentury_starbursts`, `ticket_perforation_line`, etc.).
- **`src/repertoire/combinatorialBlueprintEngine.ts` (`v2.7` → `v2.9`):** motor combinatorio de **40 Estilos × 8 Arquitecturas Visuales (`full_bleed_editorial`, `golden_top_photo`, `split_vertical_55_45`, `arch_window_frame`, `circular_medallion_stage`, `polaroid_editorial_card`, `dual_photo_diptych`, `typographic_monument`) × 5 Sistemas de Precio = 1,600+ variaciones deterministas** auditadas a `100/100` QA.
- **12 Packs Curados de Rubros LatAm (`demo-v29-repertoire-massive.ts`):** *Barbería Heritage, Gimnasio High-Intensity, Bodegón & Licorería, Hotel Boutique Caribeño, Tecnología & Audio Pro, Club/DJ Events, Academia & Masterclass, Automotriz & Detailing, Pastelería Francesa, Dermocosmética Clínica, Alta Relojería/Joyería y Moda Editorial*.

---

## 4. Requisitos del Sistema

El motor corre directamente con **Node.js nativo para TypeScript (cero `node_modules` requeridos en runtime)** y utilidades estándar de Linux:

- **Node.js** `>= 22.18` / `26.x` (ejecución directa de `.ts`)
- **librsvg** (`rsvg-convert`) — rasterizado PNG y PDF vectorial
- **Ghostscript** (`gs`) — conversión real a PDF `DeviceCMYK`
- **Poppler** (`pdfunite`, `pdfinfo`, `pdftoppm`) — unión y verificación de catálogos PDF multipágina
- **FFmpeg** (`ffmpeg`) — compilación de Motion Reels MP4 H.264 9:16
- **Python 3 + Pillow** (`python-pillow` con soporte WebP y AVIF) — CV de saliencia, smart crop, auditoría de píxeles y compresión 2-tier

En Arch / CachyOS:
```bash
sudo pacman -S nodejs librsvg ghostscript poppler ffmpeg python-pillow
npm install
npx playwright install chromium
```

---

## 5. Cómo Ejecutar las Demos (Verificadas `100/100` QA)

Cada hito del motor tiene su script de demostración end-to-end que genera sus artefactos en `out/`:

```bash
# v0.8 — Brand DNA Automático desde logo JPG de WhatsApp + Brand Sheet
node src/demo-v08-brand-dna.ts

# v0.9 — Photo Intelligence CV (Saliencia, Smart Crop, Scrim Adaptativo, AVIF/WebP 2-Tier)
node src/demo-v09-photo-intel.ts

# v1.0 — Orquestador en Español + 4 Variantes Diversas + Re-Render BCV 1-Clic + Patching en Vivo
node src/demo-v10-orchestrator.ts

# v1.1 — Campaign Pack 5 Formatos + Carrusel Continuo 5 Láminas + Menú 2 Columnas Multi-Categoría
node src/demo-v11-pack-carousel.ts

# v1.2 — Imprenta Pro (Bleed 3mm, Crop Marks, PDF DeviceCMYK, SVG Capas Illustrator) + Catálogo PDF Multipágina
node src/demo-v12-print-catalog.ts

# v1.3 — Crítico Visual Híbrido (Matemático + CV Píxeles + Anti-Cliché IA) + Auto-Reparación 2 Niveles
node src/demo-v13-hybrid-qa.ts

# v1.4 — Tipografía Expresiva (Knockout Text + Sellos Curvos) + Motion Reel Vertical 9:16 MP4
node src/demo-v14-expressive-motion.ts

# v1.5 — Kroma Prisma OS: Brand Memory Graph + Grid 3×3 Curado + Caché SHA-256 (<1ms) + Telemetría
node src/demo-v15-prisma-os.ts

# v1.6 — Recorte Neural ONNX (@imgly/background-removal-node) + VFX Despill + Text-Behind-Subject & 3D Pop-Out
node src/demo-v16-cutout-depth.ts

# v1.7 — Backend Híbrido Playwright/Chromium + Gold/Copper Foil + Glassmorphism Real + Letterpress
node src/demo-v17-chromium-finishes.ts

# v1.8 — Gramática Modular + Códigos QR Vectoriales con Monograma + Packs por Rubro (Inmobiliaria, Salud, Moda)
node src/demo-v18-industry-qr.ts

# v1.9 — Re-Iluminación de Estudio Direccional + Color de Luz Configurable + Ingestor WhatsApp/CSV
node src/demo-v19-relighting-data.ts

# v2.0 — Constraint Auto-Layout Solver (Reflow Bidireccional tipo Figma en < 20ms)
node src/demo-v20-constraint-solver.ts

# v2.1 — Simulador de Atención Visual (Saliency Heatmap + Scanpath Ocular ①->②->③->④)
node src/demo-v21-attention-scanpath.ts

# v2.2 — Mockups Fotorrealistas en Contexto 3D (iPhone Instagram, Menú 3D en Mesa, Marco de Galería)
node src/demo-v22-context-mockups.ts

# v2.3 — Motion Graphics 2.0: Reels Multi-Escena 9:16 (3 Escenas + Transiciones + Contador Cinético)
node src/demo-v23-motion-v2.ts

# v2.4 + v2.5 — Multi-Moneda LatAm (10 monedas) + Multi-Idioma ES/EN/PT + Live JSON-Patch Protocol
node src/demo-v24-v25-latam-production.ts

# v2.6 -> v2.9 — Repertoire Edition: Mosaico 24 Variaciones del Mismo Brief + Mosaico 12 Rubros LatAm (36/36 a 100/100 QA)
node src/demo-v29-repertoire-massive.ts

# Suite de Certificación Golden Regression (21/21 pruebas)
node src/tests/goldenRegressionSuite.ts

# v2.5 — Golden Regression & Production Certification Suite (18 pruebas deterministas)
node src/tests/goldenRegressionSuite.ts
```

---

## 6. Uso Rápido del SDK Headless (`@kroma/prisma`)

```ts
import { createPrismaOS } from "./src/index.ts";

const prisma = createPrismaOS("./out/runtime");

// 1. Extraer Brand DNA automáticamente desde el logo del cliente
const { brand } = prisma.onboardBrand({
  brandId: "fuego-y-sal",
  name: "Fuego & Sal",
  industry: "gastronomia",
  logoPath: "./logo-cliente.jpg",
  contact: { instagram: "@fuegoysal.mgta", city: "Pampatar, Margarita" },
  assetsOutDir: "./out/runtime/brand",
});

// 2. Generar 4 variantes diversas curadas por el Brand Memory Graph
const { variants } = prisma.createMemoryAwareVariants({
  brand,
  prompt: "Viernes de sushi y coctelería: 2x1 en rolls especiales por $16, de 6pm a 11pm en Pampatar",
  photoPath: "./assets/stock/sushi.jpg",
  bcvRate: 61.2,
  bcvDate: "23/12/2026",
  workDir: "./out/runtime/work",
});

// 3. Renderizar con caché determinista SHA-256 (<1ms en Cache HIT)
const winner = variants[0]!;
const exported = prisma.renderAndRemember({
  brand,
  scene: winner.scene,
  outDir: "./out/runtime/exports",
  fileBaseName: "promo-viernes",
});

// 4. Actualizar tasa BCV en 1 clic ($0 IA, < 3ms)
const updated = prisma.refreshBcvRate(winner.scene, 64.5, "24/12/2026");

// 5. Exportar paquete de imprenta CMYK + capas Illustrator
const printPkg = prisma.exportPrintCmyk(updated.scene, "./out/runtime/print", "promo-viernes-a5", 3);
```

---

## 7. Documentación y Hoja de Ruta

- **Arquitectura técnica del motor:** [docs/arquitectura-motor-kroma.md](docs/arquitectura-motor-kroma.md)
- **Catálogo de estilos y referencias:** [docs/catalogo-estilos-kroma.md](docs/catalogo-estilos-kroma.md)
- **Roadmap completado (`v0.7` → `v1.5`):** [docs/roadmap-motor-v0.7-a-v1.5.md](docs/roadmap-motor-v0.7-a-v1.5.md)
- **Roadmap siguiente (`v1.6` → `v2.5` — Cutout 3D, Chromium/Playwright, Gramática Modular, Constraint Solver, Vision LLM, Mockups 3D, Reels 60fps, Multi-Moneda LatAm):** [docs/roadmap-motor-v1.6-a-v2.5.md](docs/roadmap-motor-v1.6-a-v2.5.md)

---

## Licencia

Propiedad privada del proyecto **Kroma** (`kroma-design.lat`). Todos los derechos reservados.

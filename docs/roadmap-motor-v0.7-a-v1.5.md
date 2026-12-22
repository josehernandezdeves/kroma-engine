# Hoja de Ruta del Motor — Kroma Prisma Engine (`v0.7` → `v1.5`)

> **Estado:** ✅ **COMPLETADO AL 100%** (todas las versiones `v0.7` → `v1.5` implementadas, verificadas visualmente en `100/100` QA y superadas por el release `v2.5.0`).
> **Objetivo:** Construir el motor determinista de diseño gráfico más potente, versátil y anti-cliché de LatAm antes de lanzar la app web. La web será la vitrina; **el motor son los huevos de oro**.

---

## Punto de Partida — `v0.7` (Completado)

* **Núcleo:** 28 módulos TypeScript sin dependencias externas en runtime.
* **Color & Tipografía:** `OKLCH ↔ sRGB`, *gamut mapping*, rampas `50..950`, contraste WCAG 2.1 + APCA (`Lc`), escala modular, *auto-fit* binario, anti-viudas en español y métricas calibradas.
* **Precios locales:** conversión `$` / `Bs. BCV` con redondeo comercial y sello de fecha.
* **Gráficos & Fotos:** grano de papel `<feTurbulence>`, Risograph `multiply`, Duotone `<feColorMatrix>`, `clipPath` (arco, círculo, diagonal, Art Deco), *halftones*, barras cinéticas Cruz-Diez, normalizador óptico de logos SVG (`computeSvgInkBounds`).
* **Calidad:** Crítico QA `0–100` con AABB rotado + *Auto-Repair* + **38 piezas verificadas (`100/100`)** en 5 formatos (`1:1`, `4:5`, `9:16`, `16:9`, `A5`).

---

## `v0.8` — Brand DNA Automático & Ingesta Real

**Meta:** Que el cliente suba un logo (aunque sea un JPG de WhatsApp) + nombre + rubro y el motor construya un `brand.json` impecable sin intervención manual.

* **Extractor de paleta real desde imágenes (`extract_brand_dna`):**
  * Pre-filtrado de fondo perimetral (*flood-fill* + histograma de bordes) y limpieza de artefactos de compresión JPEG.
  * Clustering **K-Means++ en CIELAB** ponderado por `área × croma` + fusión perceptual por $\Delta E_{2000} < 10$.
  * Clasificación automática de `primary`, `secondary`, `accent` y `neutrals` + generación de rampas OKLCH `50..950`.
* **Rescate y normalización de logos "malos" (WhatsApp JPGs):**
  * Detección automática de fondo sólido para remoción de fondo en logos raster.
  * Generación automática de las 4 variantes (`full_color`, `mono_light`, `mono_dark`, `badge_pill`) cuando el negocio solo entrega 1 archivo.
  * Detección de *aspect ratio* y cálculo automático de `clear_space` y tamaño mínimo legible.
* **Gestor de tipografías de estudio (`Font Vault`):**
  * Descarga y caché local de una biblioteca curada de **30+ fuentes de nivel agencia** (Google Fonts + open-source: *Playfair Display, Instrument Serif, Cormorant Garamond, Syne, Space Grotesk, Clash Display, Bebas Neue, Oswald, Plus Jakarta Sans, JetBrains Mono, Fraunces, Bricolage Grotesque*).
  * Verificador automático de glifos en español y símbolos monetarios (`$`, `Bs.`, `€`, `×`, `ñ`, tildes, `tabular-nums`).
* **Perfilador por rubro:** reglas de afinidad automática entre 15+ rubros (gastronomía, bodegón, estética, gimnasio, hotel, moda, clínica, tecnología, eventos) y estilos/tipografías compatibles.

---

## `v0.9` — Visión por Computador & Inteligencia Fotográfica

**Meta:** Que cualquier foto real tomada con teléfono por un comercio se integre como si hubiera pasado por Photoshop y un director de arte.

* **Saliency Map & Smart Crop (`analyze_image_saliency`):**
  * Detección de rostros, platos y sujetos principales para calcular `(focal_x, focal_y)` real.
  * Recorte inteligente que nunca corta cabezas, ojos, copas ni logos dentro del producto.
* **Mapa de luminancia y varianza local píxel a píxel:**
  * Analiza exactamente el rectángulo de la foto que cae detrás de cada `TextNode` ($\mu_L$ y $\sigma_L^2$).
  * Calcula la opacidad, dirección y altura exacta del *scrim* adaptativo (solo donde hace falta para garantizar APCA $\ge 65$, sin oscurecer de más la foto).
* **Recorte de fondo de alta precisión (`cutout_and_harmonize`):**
  * Integración pluggable con **BiRefNet / ISNet (ONNX local)** o API de gama alta.
  * *Alpha matting* en bordes difíciles (cabello, vidrio, humo, hojas) + **defringing** (elimina el halo del fondo original).
* **Integración fotorrealista en escena:**
  * Sombras sintéticas de 2 capas (*ambient occlusion* pegada a la base + sombra direccional acorde a la luz del arquetipo).
  * **Color Harmonization:** ajuste sutil de temperatura, exposición y saturación del producto recortado para que pertenezca cromáticamente al fondo.
* **Pipeline de almacenamiento en 2 niveles (Supabase Storage / R2):**
  * Compresión automática a **Master AVIF (`q80`, máx. 2048px)** / **WebP lossless (`q90`)** para transparencias + **Thumbnail WebP `400px`** + deduplicación por `SHA-256`.

---

## `v1.0` — IA Orquestadora, DSL de Plantillas & BCV en Vivo (Core de Producción)

**Meta:** Darle al motor una frase en español + `brand.json` y que devuelva **4 variantes radicalmente distintas** listas para publicar.

* **Protocolo de IA Director de Arte (`orchestrate_design`):**
  * La IA interpreta la intención, extrae datos estructurados (precios, descuentos, horarios, ítems de menú), redacta copy respetando límites por slot y llama únicamente a herramientas del `Tool Registry`.
  * **Selector de Diversidad Estructural (`rank_diverse_variants`):** genera 6–8 candidatos internos y selecciona las **3–4 variantes con mayor distancia estructural** entre sus `scene.json` (distinto movimiento gráfico, distinta polaridad claro/oscuro, distinto uso de foto/tipografía).
* **Motor de Plantillas Declarativas (Kroma Layout DSL):**
  * Evolución de funciones individuales a un **DSL JSON/YAML paramétrico** con reglas de cardinalidad (`1–4`, `5–9`, `10–18`, `19+` ítems) para escalar de **38 a 60+ arquetipos** mantenibles y versionados.
* **Motor BCV en vivo + Re-render en 1 clic:**
  * Conector con caché horario para la tasa oficial del BCV + soporte de redondeo comercial por negocio.
  * **Re-render determinista masivo:** cuando sube el BCV, actualiza todos los menús y listas guardadas de un cliente en milisegundos con **costo `$0` en IA**.
* **Edición granular en vivo sobre `scene.json`:**
  * API de parches (`patch_scene`) para cambiar un precio, título, foto o color y re-ejecutar `fit_typography` + `audit_scene_qa` en `< 20ms`.

---

## `v1.1` — Multi-Formato Automático (Campaign Pack & Carruseles)

**Meta:** Multiplicar el valor percibido del cliente: de un solo pedido salen todas las piezas de su campaña listas para publicar.

* **Responsive Design Reflow (`reflow_scene_to_format`):**
  * Un mismo brief genera automáticamente el **Campaign Pack sincronizado**:
    * `IG Feed 4:5` (`1080×1350`)
    * `IG Story / WhatsApp Status 9:16` (`1080×1920`)
    * `IG Square 1:1` (`1080×1080`)
    * `Banner Web / TV 16:9` (`1920×1080`)
    * `Flyer Imprimible A5` (`1050×1485`)
  * No estira ni recorta a lo bruto: reasigna la grilla, *safe zones* y escala modular por formato.
* **Motor de Carruseles Multi-Slide (3 a 10 láminas):**
  * Portada gancho + láminas intermedias con continuidad visual (líneas que cruzan de slide a slide, paginación `01 / 06`, ritmo tipográfico consistente) + lámina de cierre con CTA y contacto.
* **Generador de Menús de Múltiples Categorías:**
  * Soporta secciones (*Entradas, Principales, Cócteles, Postres*) con equilibrio automático de columnas.

---

## `v1.2` — Calidad Imprenta Pro & Compilador Multi-Backend

**Meta:** Que tanto un community manager como una agencia o imprenta profesional puedan usar las salidas de Kroma sin tocar nada.

* **Playwright / Chromium Worker Pool (Exportación MVP/Pro):**
  * Pool de páginas pre-calentadas con fuentes locales en RAM, soporte de `backdrop-filter`, fuentes variables, CSS Grid avanzado y exportación **PNG 2x / 3x / 4x** + **PDF vectorial con fuentes embebidas**.
* **Backend Typst (Rust) para Catálogos y Menús Multipágina:**
  * Compilación en milisegundos de catálogos de **4 a 60 páginas**, tablas de precios BCV masivas, índices automáticos y encabezados/pies de página dinámicos.
* **Prep-Print real para imprenta física:**
  * Exportación **CMYK** con perfiles ICC (*FOGRA39 / SWOP*), sangrado real (`bleed 3mm`), marcas de corte (*crop marks*), marcas de registro y *preflight* automático (alerta si alguna foto queda por debajo de `300 DPI`).
* **Exportador `.svg` limpio por capas nombradas:**
  * Genera archivos `.svg` estructurados (`<g id="Background">`, `<g id="Typography">`, `<g id="Pricing">`, `<g id="Logo">`) listos para abrir y retocar en **Adobe Illustrator, Affinity Designer o Figma** (plan Agencia/CM).

---

## `v1.3` — Crítico Visual Híbrido (Matemático + Vision LLM) & Auto-Perfección

**Meta:** Que el motor tenga "ojo de director de arte" propio y nunca entregue una pieza mediocre.

* **Auditoría Dual en Cascada:**
  1. **Capa 1 — Crítico Matemático (`0–100`):** colisiones AABB, *safe zones* rotadas, APCA/WCAG, balance por centro de masa óptico $(\bar{x}, \bar{y})$, *whitespace ratio* mínimo, densidad textual y *DPI check*.
  2. **Capa 2 — Crítico Estético Multimodal (Vision QA):** inspecciona el PNG renderizado para detectar fallos que las matemáticas no ven (*"el texto pisa un detalle brillante de la foto"*, *"la composición se siente cargada arriba"*, *"el tono visual no encaja con el rubro"*).
* **Bucle de Auto-Reparación de 2 Niveles:**
  * **Nivel 1 (micro-parches):** ajusta *scrim*, *tracking*, tamaño o posición de un nodo.
  * **Nivel 2 (re-arquitectura):** si el contenido es demasiado largo o incompatible, cambia automáticamente a un arquetipo de mayor capacidad y re-evalúa.
* **Guardrail Anti-Cliché IA:** penaliza combinaciones genéricas (tarjetas oscuras con bordes de neón, gradientes sin intención, saturación excesiva) para preservar siempre estética de estudio humano.

---

## `v1.4` — Tipografía Expresiva, Fondos IA Controlados & Motion Stills (Reels)

**Meta:** Funciones "wow" que separan a Kroma de cualquier competidor en el mercado.

* **Fondos Limpios con IA + Verificación OCR (`generate_clean_background`):**
  * *Prompt Compiler* determinista derivado de `brand.json` (paleta OKLCH, dirección de luz, textura, zonas de baja frecuencia reservadas para texto).
  * **Post-check OCR automático:** si el modelo generativo coló letras o marcas fantasma en el fondo, el motor lo descarta y regenera automáticamente.
* **Tipografía Expresiva de Estudio:**
  * Texto sobre curvas y sellos circulares (`<textPath>`).
  * *Knockout text* (fotografía visible dentro de letras monumentales).
  * *Drop caps* editoriales, ligaduras OpenType y *optical kerning* avanzado.
* **Motor de Motion Stills / Reels (`export_motion_reel`):**
  * Convierte cualquier `scene.json` estático en un **video vertical `9:16` de 5–8 segundos** (MP4/WebM a 60 fps) con animaciones tipográficas deterministas (entradas de revista, *kinetic stripes*, pulso sutil de precio) — perfecto para Reels y Estados de WhatsApp sin saber After Effects.

---

## `v1.5` — "El Motor Locura": Kroma Prisma OS

**Meta:** El motor deja de ser un generador de piezas sueltas y se convierte en el **Director Creativo permanente** de cada negocio.

* **Memoria de Feed & Coherencia de Campaña (`Brand Memory Graph`):**
  * Recuerda las últimas 9–18 piezas generadas por cada negocio para asegurar que el **grid completo de Instagram** se vea curado por una agencia (alterna polaridades, ritmos y familias de layout sin repetir el mismo diseño dos días seguidos).
* **Aprendizaje por Preferencias del Cliente:**
  * Registra qué variantes elige, edita o descarta cada marca y ajusta los pesos de recomendación de estilos y micro-preferencias automáticamente.
* **Motor de Caché Distribuido & Render Ultra-Rápido:**
  * Content-hash determinista `SHA256(brand_ver || scene_json || bcv_rate || asset_hashes)` → re-entregas instantáneas en `< 50ms` y costo `$0`.
  * Telemetría de calidad en tiempo real (latencia por etapa, tasa de aprobación en 1er intento, puntaje QA promedio).
* **SDK & API Headless (`@kroma/prisma`):**
  * Empaquetado listo para conectar **múltiples frentes** sobre el mismo motor:
    1. **App Web** (`kroma-design.lat`) con editor visual en vivo.
    2. **Bot de WhatsApp** (el dueño manda una nota de voz o lista de precios y recibe el arte listo en 15 segundos).
    3. **API para Agencias y E-commerce** (Shopify / WooCommerce / Google Sheets → catálogos y promos automáticas).

# Arquitectura del Motor de Creación de Material Gráfico — Kroma Prisma Engine (`v2.5.0`)

> **Estado de implementación:** ✅ Implementado y certificado en `src/` hasta **`v2.5.0` Production Grade** (`18/18` Golden Regression Suite, ver [README.md](../README.md)).
> **Tesis central:** La inteligencia artificial **no dibuja píxeles ni inventa coordenadas**. La IA actúa exclusivamente como **Director de Arte / Orquestador** sobre un motor gráfico determinista, paramétrico y matemáticamente verificable. Dado el mismo `brand.json`, los mismos datos y el mismo `scene.json`, el motor produce **exactamente** el mismo arte vectorial con nitidez de Illustrator.

---

## 1. Arquitectura General y Pipeline de 8 Etapas

El motor se diseña como un **pipeline compilador en DAG (Grafo Acíclico Dirigido)** donde cada etapa transforma una representación intermedia estrictamente tipada y validada:

```mermaid
flowchart TD
    A["1. Ingesta de Solicitud + Assets\n(lenguaje natural, fotos, logo, tasa BCV)"] --> B["2. Brand DNA Engine\n(brand.json: OKLCH, WCAG/APCA, fuentes)"]
    B --> C["3. IA Orquestadora (Director de Arte)\n(Tool Calling estructurado, cero píxeles)"]
    C --> D["4. Copy & Data Formatter\n(límites, jerarquía, $ / Bs. BCV)"]
    C --> E["5. Image & Asset Pipeline\n(saliency, recorte, armonización, fondos IA)"]
    C --> F["6. Layout & Constraint Solver\n(grillas, slot grammar, colisiones, balance)"]
    D --> F
    E --> F
    F --> G["7. Color, Type & Vector Synthesizer\n(escalas, auto-fit, gradientes OKLCH, primitivas)"]
    G --> H["8. Visual QA Critic & Auto-Repair Loop\n(invariantes 0–100 + corrección iterativa)"]
    H -->|Fallo reparable| G
    H -->|Fallo estructural| F
    H -->|Aprobado| I["9. Multi-Backend Compiler\n(DOM Preview / Playwright PNG+PDF / Typst / SVG)"]
```

### Principios de Ingeniería
* **Determinismo e idempotencia:** ningún cálculo geométrico, tipográfico o de contraste depende de azar no controlado. Toda variación estética usa semillas (`seed`) explícitas en `scene.json`.
* **Separación de intenciones:** la IA decide *qué* comunicar, *qué tono* usar y *qué dirección visual* explorar; el motor calcula *dónde* va cada elemento, *qué tamaño* tiene y *si cumple las leyes de diseño*.
* **Diseño por invariantes:** ninguna pieza llega al usuario con texto cortado, contraste ilegible, logo deformado o colisión de capas.

---

## 2. Los Dos Contratos de Datos Nucleares

### 2.1 `brand.json` (ADN de Marca)
Representa la memoria visual persistente del negocio:
* **Identidad:** nombre, rubro, eslogan, tono de voz (formal, cercano, premium, urbano, técnico), palabras permitidas/prohibidas, datos de contacto y redes.
* **Sistema cromático en OKLCH:**
  * `primary`, `secondary`, `accent`, `neutral_dark`, `neutral_light`, `semantic` (promo, alerta, éxito).
  * Escalas tonales `50..950` precalculadas y *gamut-mapped* a sRGB.
  * Mapa de combinaciones aprobadas (`bg -> fg` con puntuación APCA/WCAG).
* **Sistema tipográfico:** `display_font`, `body_font`, `numeric_font` (opcional tabular), pesos permitidos, `tracking_rules`, `ratio` modular preferido.
* **Biblioteca de logos:** variantes (`full_color`, `mono_light`, `mono_dark`, `badge`), `aspect_ratio`, `min_width_px`, `clear_space_factor` y `sha256`.
* **Estilo gráfico:** `border_radius_scale`, `shadow_style` (flat, soft, elevated), `motif_family` (geométrico, orgánico, editorial, minimal) e `imagery_treatment` (cálido, frío, alto contraste, natural).

### 2.2 `scene.json` (Representación Intermedia Declarativa — IR)
Es la **fuente única de verdad** independiente del renderizador. Un mismo `scene.json` puede pintarse en el navegador (React/DOM), exportarse por Playwright/Chromium, compilarse con Typst o volcarse a SVG limpio:
* **Canvas / Artboard:** dimensiones lógicas (`w`, `h`), unidad (`px` o `mm`), `dpi`, `bleed`, `safe_zones` (dependientes de plataforma: IG Story, Feed 4:5, WhatsApp Status, A4/Carta).
* **Grid Spec:** tipo de grilla, columnas, filas, `gutter`, márgenes, ejes áureos.
* **Árbol de nodos (`nodes[]`)** con `id`, `role` (`headline`, `price_primary`, `price_secondary`, `logo`, `product_photo`, `scrim`, `decoration`, `cta`, `footer`), `z_index`, `transform`, `constraints`, `style_tokens` (referencias a `brand.json`, nunca hexadecimales sueltos salvo excepciones validadas) y `data_binding` (ej. `{{bcv.rate}}`, `{{item.price_usd}}`).
* **Metadatos de calidad:** `qa_score`, `applied_repairs[]`, `seed`, `engine_version`, `content_hash`.

---

## 3. Motor de Color Computacional (Color Science Engine)

Todo cálculo cromático ocurre en espacios perceptuales (**OKLCH** y **CIELAB**), nunca en RGB/HSL crudo.

### 3.1 Extracción Robusta de Paleta desde Logos
Muchos clientes suben logos como JPG comprimidos de WhatsApp o capturas de pantalla. El extractor ejecuta:
1. **Pre-filtrado de fondo:** detección de borde exterior dominante mediante *flood-fill* / histograma perimetral para descartar fondo blanco, negro o sólido.
2. **Eliminación de artefactos JPEG:** ligero *median/bilateral filter* y descarte de píxeles con alfa `< 0.5`.
3. **Clustering K-Means++ en CIELAB** ponderado por:
   $$w_i = \text{área}_i \cdot (1 + \alpha \cdot C_i)$$
   donde $C_i$ es el croma del píxel (evita que un 80% de gris/blanco opaque el color real de acento de la marca).
4. **Fusión por distancia perceptual $\Delta E_{2000}$:** clusters con $\Delta E_{2000} < 10$ se fusionan para evitar colores duplicados.
5. **Clasificación semántica:** asigna `primary` (mayor área × saturación), `accent` (mayor contraste angular en tono respecto al primario) y `neutrals`.

### 3.2 Generación de Escalas Tonales y Gamut Mapping
* Genera rampas `50..950` variando luminosidad $L \in [0.12, 0.98]$ con una curva de croma en campana (menor croma en extremos muy claros/oscuros para no saturar de forma artificial).
* Aplica **gamut mapping por bisección de croma** manteniendo $L$ y $h$ constantes hasta que el color entre dentro del *gamut* sRGB (evita desplazamientos de tono típicos al recortar canales RGB).

### 3.3 Validación y Auto-Corrección de Contraste (WCAG 2.1 + APCA)
* Evalúa **ambos** estándares:
  * **WCAG 2.1:** ratio $\ge 4.5:1$ para texto normal, $\ge 3.0:1$ para texto grande/display.
  * **APCA ($L_c$):** perceptual y direccional (distingue texto claro sobre oscuro vs. oscuro sobre claro). Umbrales: $|L_c| \ge 75$ para precios/datos críticos, $\ge 60$ para cuerpo, $\ge 45$ para titulares grandes.
* **Algoritmo de auto-corrección:** si un par `(bg, fg)` falla, realiza una búsqueda binaria sobre $L_{fg}$ (y opcionalmente reduce o aumenta $L_{bg}$) en OKLCH preservando el tono $h$ hasta cumplir el umbral.
* **Selector automático de logo:** calcula la luminancia media local bajo el *bounding box* del logo y elige entre `full_color`, `mono_light`, `mono_dark` o inserción de un *badge* de respaldo con *padding* calculado.

---

## 4. Motor de Tipografía Algorítmica y Jerarquía

### 4.1 Escala Modular Matemática
El tamaño de cada nivel jerárquico se calcula con una escala modular seleccionada según el rubro y la densidad del arte:
$$s_n = s_{\text{base}} \cdot r^n$$
* **Menús y listas densas:** $r = 1.200$ (*Minor Third*) o $1.250$ (*Major Third*).
* **Posts e historias promocionales:** $r = 1.333$ (*Perfect Fourth*).
* **Flyers hero / editoriales:** $r = 1.414$ (*Augmented Fourth*) o $1.500$ (*Perfect Fifth*).

### 4.2 Matriz de Emparejamiento Tipográfico (Font Pairing Matrix)
Cada familia de la librería interna tiene un vector de rasgos:
$$\vec{f} = (\text{serif\_class}, \text{x\_height}, \text{stroke\_contrast}, \text{width}, \text{weight\_range}, \text{warmth}, \text{rubro\_tags})$$
* Empareja `display` + `body` garantizando **contraste estructural** (ej. Display geométrica bold + Body grotesca neutra, o Display Serif editorial + Body Sans legible) y **compatibilidad de `x_height`** para que los tamaños percibidos armonicen.
* Verifica cobertura de glifos obligatorios antes de aprobar una fuente: `$`, `Bs.`, `€`, `%`, `×`, `→`, acentos españoles y `tabular-nums`.

### 4.3 Motor de Auto-Fit y Micro-Tipografía
* **Búsqueda binaria de `font-size`** dentro de `[min_size, max_size]` usando medición real de caja tipográfica (*line boxes* + `line-height` efectivo) para encajar el texto sin desbordes ni saltos feos.
* **Balanceo de líneas:** divide titulares en $k$ líneas minimizando la varianza de longitud de línea (estilo *Knuth–Plass* simplificado / `text-wrap: balance`).
* **Anti-viudas y anti-huérfanas:** une preposiciones/artículos cortos (`de`, `en`, `a`, `y`, `con`, `x`) con espacio no separable (`\u00A0`) cuando caen al final de una línea.
* **Tracking y leading adaptativos:**
  * `letter-spacing` ligeramente negativo (`-0.02em` a `-0.04em`) en titulares grandes; positivo (`+0.08em` a `+0.16em`) en etiquetas `UPPERCASE`.
  * `line-height` inversamente proporcional al tamaño (`1.02–1.15` para display, `1.35–1.55` para cuerpo) y ajustado al ancho de línea en caracteres (`cpl`).

### 4.4 Motor Especializado de Precios Duales (`$` / `Bs. BCV`)
* Aplica **`tabular-nums`** para que las columnas de precios alineen perfectamente.
* Calcula el equivalente en bolívares con **reglas de redondeo comercial deterministas** (configurable: exacto 2 decimales, entero o múltiplo de `5`/`10`).
* Mantiene una relación de jerarquía estricta entre precio USD (primario) y precio Bs. (secundario) e inyecta el sello discreto `Tasa BCV: XX,XX · Fecha`.
* Al actualizarse la tasa BCV, un **re-render batch** regenera solo las capas vinculadas a `{{bcv.rate}}` sin volver a invocar a la IA.

---

## 5. Motor de Composición, Grillas y Layout Solver

### 5.1 Grillas Paramétricas y Zonas Seguras
* Soporta: **grilla de 12 columnas**, **grilla modular**, **división áurea (1:1.618)**, **regla de tercios**, **diagonal dinámica** y **suiza asimétrica**.
* **Perfiles de Safe Zone por destino:**
  * `IG Story / Reels / WhatsApp Status (1080×1920)`: reserva superior (~`220px`) e inferior (~`260px`) para evitar que UI/stickers tapen información crítica.
  * `IG Feed Portrait (1080×1350)` y `Square (1080×1080)`: márgenes ópticos proporcionales (`6%–8%`).
  * `Impresión (Carta / A4 / Volante)`: define `trim_box`, `bleed` (`3mm`) y `safe_box` (`5–8mm` internos).

### 5.2 Gramática de Slots y Reglas de Cardinalidad
Los 15–20 layouts base no son plantillas rígidas sino **gramáticas paramétricas** con condiciones de admisión:
* Ej. `menu_grid`: `1–4 items` → cards con foto grande; `5–9 items` → lista 1 columna con énfasis tipográfico; `10–18 items` → 2 columnas compactas; `19+ items` → paginación automática o aviso de condensación.
* Si el contenido supera el umbral del layout elegido, el solver escala automáticamente al siguiente arquetipo de mayor capacidad.

### 5.3 Constraint Solver y Detección de Colisiones
* Modela cada elemento como un nodo con restricciones suaves y duras (*soft/hard constraints* inspiradas en Cassowary/Flex-Grid):
  * **Duras:** pertenecer a `safe_box`, no solapar otros nodos de texto/logo (`AABB intersection == 0`), mantener `min_font_size`, respetar `aspect_ratio` de logo e imágenes.
  * **Suaves:** alineación a líneas de grilla, distribución uniforme de espaciado (*rhythm*), proximidad entre elementos relacionados (Ley de Gestalt).
* **Resolución de colisiones:** ante una intersección `AABB`, calcula el vector de desplazamiento mínimo respetando la prioridad del nodo (`logo > price > headline > body > cta > decoration`).

### 5.4 Balance Visual y Centro de Masa Óptico
Calcula el peso visual $W_i$ de cada elemento:
$$W_i = A_i \cdot (1 + \beta \cdot C_i^{\text{contrast}}) \cdot \rho_i \cdot \tau_i$$
donde $A_i$ es área normalizada, $C_i^{\text{contrast}}$ su contraste respecto al fondo, $\rho_i$ su densidad óptica (alta en texto denso/foto detallada, baja en vector plano) y $\tau_i$ un multiplicador semántico (rostros y productos focales pesan más).
* Calcula el **centro de masa visual**:
  $$(\bar{x}, \bar{y}) = \frac{\sum W_i (x_i, y_i)}{\sum W_i}$$
* Compara contra el eje objetivo (centro para composiciones simétricas o intersección de tercios para asimétricas). Si la desviación supera el umbral, el motor ajusta peso o posiciona un **contrapeso geométrico** (badge, acento, línea editorial).

---

## 6. Motor de Imagen, Visión por Computador y Asset Pipeline

### 6.1 Análisis de Saliencia y *Smart Crop*
* Antes de encuadrar una foto real dentro de un slot (`1:1`, `4:5`, `16:9`, círculo, arco), estima el **punto focal (`focal_x`, `focal_y`)** mediante:
  * Detección de rostros / sujetos principales.
  * Mapa de saliencia espectral / entropía de bordes para platos y productos.
* Calcula el rectángulo de recorte que maximiza la cobertura de saliencia sin deformar el *aspect ratio*.

### 6.2 Recorte de Fondo y Composición Integrada
* **Background removal** para fotos de producto/plato + *alpha matting* para suavizar bordes y **defringing** (elimina el halo del fondo original alrededor de botellas, cabello o bordes claros).
* **Sombras sintéticas físicamente coherentes:**
  * *Ambient occlusion* suave justo bajo el objeto.
  * Sombra proyectada direccional acorde al vector de luz definido en la escena.
* **Color harmonization sutil:** ligera corrección de temperatura/tinte y curva de contraste para que un producto fotografiado con luz fría no se vea "pegado" sobre un fondo cálido.
* **Scrims y máscaras de legibilidad adaptativas:** si un texto cae sobre una fotografía, mide la luminancia media $\mu_L$ y la varianza local $\sigma_L^2$ en el *bounding box* del texto. Si el fondo es muy ruidoso o contrasta poco, genera automáticamente un gradiente direccional (*scrim*), un *blur* local (`backdrop-filter`) o una cápsula translúcida.

### 6.3 Optimización y Almacenamiento en 2 Niveles (Supabase Storage)
* **Nivel 1 — Master de exportación:** fotos en **AVIF (`q75–82`)** o **WebP (`q82–88`)** máx. `2048px`; logos y recortes con canal alfa en **WebP lossless/q90**.
* **Nivel 2 — Thumbnail UI:** **WebP `400px`** (~15–30 KB) para carga instantánea en el editor.
* **Deduplicación por `SHA-256`** y adaptador S3-compatible listo para escalar a **Cloudflare R2** (egress `$0`).

### 6.4 Fondos Limpios con IA (Solo cuando aplica)
* Un **Prompt Compiler determinista** traduce `brand.json` + rubro + formato + dirección de luz en un prompt estructurado.
* Inyecta *negative prompts* estrictos (`no text, no letters, no logos, no watermark, no faces` según el caso) y reserva áreas de baja frecuencia visual (*breathing zones*) donde se superpondrá el texto.
* **Verificación OCR post-generación:** si detecta texto fantasma en el fondo generado, aplica *descarte/reintento* automático.

---

## 7. Motor de Vectores, Geometría y Primitivas Generativas

Para lograr estética de agencia hecha en Illustrator sin depender de assets fijos:
* **Gradientes interpolados en OKLCH:** lineales, radiales, cónicos y *mesh gradients* multi-nodo (evitan la banda gris fangosa al mezclar tonos opuestos en sRGB).
* **Generadores procedurales parametrizados por `seed`:**
  * Curvas y ondas orgánicas con **Bézier cúbicas** tangentes.
  * *Blobs* suaves mediante ruido **Perlin/Simplex** en coordenadas polares.
  * Patrones vectoriales ligeros: retículas de puntos (*halftone*), líneas editoriales, *grids* técnicos sutiles, marcos de esquina y sellos circulares promocionales (*ribbons/starbursts*).
  * Formas de enmascarado (*clip-paths*): **squircles**, arcos mediterráneos, cápsulas, cortes diagonales y *notches* de etiqueta.
* **Sistema de capas de textura sutil:** grano fotográfico vectorial/procedural de baja opacidad (`2%–5%`) para evitar que los degradados sufran *banding* y dar acabado editorial.

---

## 8. Crítico Automático (Visual QA Engine & Auto-Repair Loop)

Antes de mostrar el resultado al usuario, cada `scene.json` renderizado pasa por un **auditor determinista** que emite una puntuación `0–100` y un reporte de defectos tipados:

| Categoría | Regla / Invariante verificada | Acción de auto-reparación |
| :--- | :--- | :--- |
| **Colisiones** | Intersección `AABB` entre nodos críticos = `0` | Desplazar por prioridad o reducir padding/escala |
| **Safe Zone** | Ningún texto/precio/logo fuera de `safe_box` | Re-encuadrar dentro de márgenes seguros |
| **Contraste** | APCA $|L_c| \ge$ umbral y WCAG $\ge$ umbral en todo texto | Ajustar $L$ en OKLCH, invertir texto o añadir *scrim* |
| **Ruido bajo texto** | Varianza local $\sigma_L^2$ sobre foto bajo el texto | Insertar gradiente direccional o *pill* translúcido |
| **Jerarquía** | `display > subhead > body > caption` monotónico | Recalibrar exponente de escala modular |
| **Espacio negativo** | *Whitespace ratio* mínimo `25%–40%` | Compactar copy o cambiar a layout con más aire |
| **Integridad de marca** | Máx. 2 familias tipográficas, logo sin distorsión | Restaurar tokens de `brand.json` y `aspect_ratio` |
| **Completitud de datos** | `0` placeholders vacíos, `$` y `Bs.` consistentes | Recalcular conversión BCV y formateo |

### Bucle de Auto-Reparación
1. Ejecuta **reparaciones rápidas** en `color/type` (máx. 3 iteraciones).
2. Si persiste un defecto geométrico, escala a **re-layout** (cambia de arquetipo o columna, máx. 2 iteraciones).
3. **Generación de variantes por diversidad:** al producir 3–4 opciones para el cliente, el motor selecciona candidatos que maximizan la **distancia estructural** entre sus `scene.json` (distinto arquetipo, distinta polaridad fondo claro/oscuro, distinto tratamiento fotográfico).

---

## 9. Registro Completo de Herramientas (Tool Registry para la IA Orquestadora)

La IA **solo** puede modificar el diseño invocando estas herramientas tipadas:

| Dominio | Herramienta | Tipo | Función principal |
| :--- | :--- | :--- | :--- |
| **Brand DNA** | `extract_brand_dna(logo, name, industry)` | Determinista + CV | Crea `brand.json` (OKLCH, fuentes, variantes de logo, contraste). |
| **Brand DNA** | `get_brand_tokens(brand_id)` | Determinista | Recupera paleta, tipografías, tonos y contacto en memoria. |
| **Brand DNA** | `select_logo_variant(bg_luminance, slot)` | Determinista | Elige logo color/blanco/negro o con *badge* de contraste. |
| **Copy & Datos** | `craft_copy(intent, tone, slot_limits)` | IA textual | Redacta titular, subtítulo y CTA respetando límites de caracteres. |
| **Copy & Datos** | `format_price_bcv(items, rate, rounding)` | Determinista | Calcula `$` + `Bs.` a tasa BCV con formato tabular y sello de fecha. |
| **Layout** | `list_compatible_layouts(format, item_count, has_photo)` | Determinista | Filtra arquetipos cuya gramática de slots admite el contenido. |
| **Layout** | `build_scene_graph(layout_id, slots, brand, seed)` | Determinista | Construye el `scene.json` base aplicando grillas y `safe_zones`. |
| **Layout** | `solve_layout_constraints(scene_json)` | Determinista | Resuelve colisiones AABB, alineación y ritmo espacial. |
| **Color & Tipo** | `derive_color_harmony(brand, polarity, mood)` | Determinista | Genera combinación de fondo/superficie/acento validada en OKLCH. |
| **Color & Tipo** | `enforce_contrast(scene_json, min_apca)` | Determinista | Corrige automáticamente pares con contraste insuficiente. |
| **Color & Tipo** | `fit_typography(scene_json)` | Determinista | Ejecuta búsqueda binaria de tamaños, balanceo y anti-viudas. |
| **Imagen & Vector** | `analyze_image_saliency(asset_id)` | CV | Detecta punto focal y zonas de baja frecuencia para texto. |
| **Imagen & Vector** | `cutout_and_harmonize(asset_id, scene_light)` | CV / ML | Quita fondo, limpia halos y genera sombra sintética coherente. |
| **Imagen & Vector** | `generate_clean_background(brand, mood, safe_areas)` | IA Img + OCR | Genera fondo sin texto y verifica ausencia de letras con OCR. |
| **Imagen & Vector** | `synthesize_decorations(motif, palette, seed)` | Determinista | Agrega ondas, *blobs*, *halftones* o *mesh gradients* en OKLCH. |
| **QA & Crítico** | `audit_scene_qa(scene_json)` | Determinista | Evalúa los 8 invariantes y devuelve puntaje `0–100` + defectos. |
| **QA & Crítico** | `auto_repair_scene(scene_json, qa_report)` | Determinista | Aplica correcciones iterativas de contraste, *scrim* o *re-layout*. |
| **QA & Crítico** | `rank_diverse_variants(scenes[])` | Determinista | Selecciona las 3–4 variantes más distintas y mejor puntuadas. |
| **Render & Export** | `render_preview_dom(scene_json)` | Determinista | Devuelve el payload optimizado para vista previa web a 60 fps. |
| **Render & Export** | `export_raster_pdf(scene_json, targets[])` | Determinista | Renderiza PNG 2x/3x y PDF vectorial vía Playwright/Chromium. |
| **Render & Export** | `export_typst_or_svg(scene_json, mode)` | Roadmap V2 | Compila PDF de imprenta multipágina (Typst) o SVG editable. |

---

## 10. Compilación, Caché y Exportación Multi-Backend

* **Pool de renderizado (MVP):** workers con **Headless Chromium (Playwright)** pre-calentados y fuentes precargadas en memoria local (elimina latencia de red al exportar).
  * **PNG 2x / 3x:** mediante `deviceScaleFactor` sobre viewport lógico exacto.
  * **PDF vectorial:** vía `page.pdf()` con `printBackground: true`, texto real seleccionable, curvas SVG intactas y fuentes embebidas.
* **Adaptadores V2:**
  * **Typst (Rust):** compilación en milisegundos para menús extensos y catálogos multipágina con paginación automática y marcas de corte.
  * **Serializador SVG limpio:** traduce nodos de `scene.json` a un `.svg` estructurado con capas nombradas para agencias que quieran retocar en Illustrator.
* **Caché determinista por *content hash*:**
  $$\text{cache\_key} = \text{SHA256}(\text{brand\_ver} \| \text{scene\_json} \| \text{bcv\_rate} \| \text{asset\_hashes})$$
  Si un cliente vuelve a descargar o no cambió ningún parámetro, la entrega es instantánea y cuesta `$0`.
* **Telemetría de calidad:** registra tiempo por etapa, puntaje QA inicial vs. final y qué reparaciones se dispararon con más frecuencia para refinar las plantillas base con evidencia real.

---

## 11. Orden Recomendado de Implementación (sin sobre-ingeniería al inicio)

1. **Núcleo MVP (prioridad máxima):** `brand.json`, `scene.json`, ciencia de color OKLCH/WCAG/APCA, escala tipográfica + `fit_typography`, precios duales BCV, 15–20 layouts paramétricos con `safe_zones`, `audit_scene_qa` básico y exportador **Playwright (PNG 2x/3x + PDF vectorial)**.
2. **Fase 2 (Fotos reales + Crítico avanzado):** `saliency/smart crop`, *background removal* + sombras sintéticas, *scrims* adaptativos por varianza local, `auto_repair_scene` completo y balance visual por centro de masa.
3. **Fase 3 (Calidad imprenta y agencias):** adaptador **Typst** para menús/catálogos multipágina, **Exportador SVG limpio** editable en Illustrator y generación de variantes por diversidad estructural avanzada.

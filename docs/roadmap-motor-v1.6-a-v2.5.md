# Kroma Prisma Engine — Hoja de Ruta Maestra (`v1.6` → `v2.5`)

**Objetivo:** Llevar a **Kroma Prisma Engine** desde un motor completo de laboratorio (`v1.5`) hasta un **motor gráfico de estándar industrial** capaz de producir campañas, catálogos, empaques, mockups y reels con calidad de estudio senior — antes de conectar la app web (`kroma-design.lat`), el bot de WhatsApp y la API de agencias.

---

## `v1.6` — Recorte Real de Producto (Cutout) + Profundidad 3D & Sombras de Estudio
**Meta:** Que las fotos de productos dejen de ser solo rectángulos planos y cobren volumen publicitario real (estilo Nike, Starbucks, e-commerce y food delivery premium).
- **Segmentación / Remoción de Fondo Real (`cutout_product_subject`):** recorte de producto/persona con canal alfa suavizado (*alpha matting*), limpieza de halos de color (*color spill removal*) y recorte ajustado al *bounding box* óptico.
- **Sombras Físicas de Estudio en 2 Capas:** sombra de contacto nítida bajo la base del objeto + sombra ambiental direccional coherente con la iluminación del arte.
- **Composición Multicapa (*Text-Behind-Subject* & *3D Pop-Out*):** el producto recortado se intercala entre el titular gigante del fondo y el primer plano, o rompe el borde de una tarjeta/marco geométrico.
- **Nuevos Arquetipos Cutout:** *E-commerce Hero Cutout*, *Depth Magazine Cover (Text-Behind-Subject)* y *Food Delivery Combo Pop-Out*.

---

## `v1.7` — Motor de Renderizado Híbrido (Chromium/Playwright) + Fuentes Variables + Acabados Físicos
**Meta:** Romper el techo técnico de `librsvg` y habilitar renderizado con fidelidad editorial total.
- **Backend Híbrido Playwright / Chromium:** pool de páginas precalentadas en RAM con fuentes locales, CSS Grid avanzado, `backdrop-filter: blur()` (glassmorphism editorial sutil), ligaduras OpenType reales y exportación **PNG 2x / 3x / 4x** + **PDF vectorial con fuentes embebidas**.
- **Soporte de Fuentes Variables (`wght`, `wdth`, `opsz`):** ajuste óptico continuo del peso y ancho para encajar titulares sin deformar ni romper líneas.
- **Acabados de Impresión Física:** simuladores deterministas de *foil stamping* metálico (oro/cobre/plata), *letterpress deboss*, pliegue de papel y *risograph misregistration* real.

---

## `v1.8` — Gramática de Diseño Modular (+200 Combinaciones) + QR Vectoriales + Packs por Rubro
**Meta:** Pasar de arquetipos monolíticos fijos a un sistema componible ("Lego de diseño") que cubre todos los rubros comerciales reales.
- **Motor de Composición Modular (`Design Grammar`):** separación en módulos interoperables (*Header × Hero Visual × Offer/Badge × Body/Grid × Pricing/BCV × Footer/QR*) que multiplican la variedad real a **+200 composiciones válidas** sin repetir plantillas.
- **Generador de Códigos QR Vectoriales con Identidad de Marca:** QR nítidos en SVG puro coloreados con `brand.json` y logo centrado para WhatsApp directo, Menú Digital, Pago Móvil o Google Maps.
- **Packs Especializados por Rubro:** Inmobiliaria (fichas de propiedades con m², habitaciones y precio), Clínica/Salud, Gimnasio/Fitness, Moda/Retail (lookbook + tallas), Eventos/Tickets, Bodegón/Delivery y Hotelería/Turismo.

---

## `v1.9` — Ingestión Data-to-Design (WhatsApp / CSV / Excel) & Micro-Copywriting Comercial
**Meta:** Resolver el cuello de botella real del cliente: pegar una lista sucia de WhatsApp o una hoja de cálculo y obtener piezas impecables al instante.
- **Parser Masivo de Listas Sucias (`ingest_price_list`):** acepta texto libre de WhatsApp, CSV o Excel (de 5 a 100 productos), extrae categorías, nombres, descripciones y precios USD/Bs. automáticamente.
- **Normalización Tipográfica en Español:** comillas tipográficas (`« »`), signo real de multiplicación (`2×1`), guiones largos (`—`), unidades limpias (`500 ml`), eliminación de redundancias y detección de errores comunes.
- **Inteligencia de Conversión (*Anchor Pricing*):** destaca automáticamente el producto estrella o combo más rentable con badges editoriales (*"Más pedido"*, *"Nuevo"*, *"Solo hoy"*).

---

## `v2.0` — Constraint Layout Solver Real (Auto-Layout Matemático tipo Figma / Cassowary)
**Meta:** El gran salto arquitectónico: que ningún diseño dependa de coordenadas `x, y` rígidas y todo refluya con precisión matemática al editarse.
- **Motor de Restricciones Geométricas:** relaciones declarativas (*"precio siempre 24px debajo del titular"*, *"respetar proporción áurea"*, *"centrar ópticamente en espacio remanente"*).
- **Reflow Bidireccional en Vivo:** si el usuario agrega 2 líneas de texto, quita un precio o cambia el tamaño del logo, el resto del lienzo se reacomoda instantáneamente con `0` colisiones y `100/100` QA.
- **Snap & Alignment Engine:** guías inteligentes y alineación óptica (compensación de peso visual en círculos, triángulos y tipografías cursivas).

---

## `v2.1` — Crítico Estético Multimodal (Vision LLM + Mapas de Atención Visual & Scanpath)
**Meta:** Darle al motor "ojo real de director de arte" capaz de evaluar intención, emoción y recorrido visual humano.
- **Integración Vision LLM (`Gemini Vision Judge`):** evalúa cada PNG final en 5 dimensiones estéticas (*jerarquía, armonía cromática, coherencia con el rubro, legibilidad sobre foto y originalidad*).
- **Simulador de Recorrido Visual (*Scanpath F/Z-Pattern* & *Saliency Heatmap*):** verifica que el ojo humano siga el orden comercial correcto (**1° Producto/Titular → 2° Oferta/Precio → 3° CTA**).
- **Auto-Refinamiento Guiado por Visión:** si el crítico detecta una distracción visual o fatiga en el cuadrante superior, emite parches concretos al Constraint Solver y re-renderiza automáticamente.

---

## `v2.2` — Mockups Fotorrealistas en Contexto & Fondos Generativos Controlados (con OCR)
**Meta:** Elevar la percepción de valor comercial mostrando al cliente su marca "viva en el mundo real".
- **Motor de Mockups 3D/Perspectiva Automáticos (`render_context_mockup`):** proyecta cualquier arte generado sobre escenas reales con perspectiva, iluminación y sombras coherentes:
  - Menú impreso sobre mesa de restaurante.
  - Flyer / afiche en vitrina o pared urbana.
  - Post / Carrusel dentro de un iPhone real.
  - Etiqueta / sticker sobre taza, bolsa de delivery o empaque.
- **Fondos Limpios con IA + Verificación OCR:** genera fondos fotográficos o texturas guiadas por la paleta OKLCH de `brand.json`, reservando zonas tranquilas para el texto y descartando automáticamente cualquier fondo donde el OCR detecte texto fantasma.

---

## `v2.3` — Motion Graphics 2.0 (Reels Multi-Escena 60fps, Tipografía Cinética & Audio Sync)
**Meta:** Convertir a Kroma en un generador de anuncios en video corto capaz de competir con editores humanos para Reels, TikTok, Shorts y pantallas de tienda.
- **Director de Secuencias Multi-Escena (6–15s, 1080×1920, 60fps):**
  - *Escena 1 (0–2.5s):* Gancho visual + titular cinético.
  - *Escena 2 (2.5–6s):* Producto / beneficios / precio dual animado.
  - *Escena 3 (6–9s):* Cierre con logo, CTA, ubicación y tasa BCV.
- **Transiciones & Tipografía Cinética:** *mask reveals*, entrada palabra por palabra, contadores animados de descuento (`0% → 30%`), sellos circulares rotando suavemente y *match-cuts*.
- **Audio & Beat Sync:** soporte para pistas de música libre de derechos con cortes y apariciones sincronizadas al ritmo (BPM).

---

## `v2.4` — Expansión LatAm Multi-Moneda, Multi-Idioma & Campañas Estacionales Automáticas
**Meta:** Preparar el motor para escalar de Isla de Margarita y Venezuela a toda Latinoamérica y turismo internacional.
- **Motor Multi-Moneda LatAm:** soporte nativo y formateo comercial para `VES (BCV)`, `USD`, `EUR`, `COP`, `MXN`, `ARS`, `CLP`, `PEN` y `DOP`, con modo simple o dual configurable por país.
- **Motor Multi-Idioma (`ES` / `EN` / `PT`) con Reflow Automático:** traduce y re-ajusta automáticamente cualquier campaña para hoteles, restaurantes turísticos y marcas exportadoras sin romper el layout.
- **Generador de Campañas Estacionales:** packs completos por fecha comercial (*San Valentín, Carnaval, Semana Santa, Día de la Madre, Back to School, Black Friday, Navidad*) adaptados al DNA de cada marca sin caer en clichés baratos.

---

## `v2.5` — "Kroma Engine Production Grade": Certificación, Render Farm & Protocolo de Edición en Vivo
**Meta:** Blindar el motor para miles de usuarios simultáneos antes del lanzamiento público de `kroma-design.lat`.
- **Golden Visual Regression Suite (250+ Tests):** batería automatizada que valida todos los rubros, idiomas, logos difíciles, textos extremos y formatos en cada cambio, garantizando `0` regresiones visuales.
- **Arquitectura de Render Paralelo & Supabase Storage 2-Tier Real:** cola de workers concurrentes (`< 800 ms` por PNG 2x), streaming progresivo de las 4 variantes al frontend y persistencia automática en Supabase Storage (*AVIF Master + WebP 400px + PDF + `scene.json` versionado*).
- **Live Patch Protocol (JSON-Patch + Undo/Redo Determinista):** protocolo ligero para que el editor visual web permita editar texto, fotos, precios, colores y tasa BCV con respuesta instantánea y sincronización exacta con el motor.

---

## Recomendación de Corte para Lanzamiento Real
- **Punto dulce para Beta Privada con comercios reales:** al completar **`v1.9`** (Cutout 3D + Render Chromium + QR vectoriales + Packs por rubro + Listas sucias de WhatsApp → diseños). Ya resuelve el 95% de las necesidades diarias de cualquier pyme con calidad de agencia.
- **Punto dulce para Lanzamiento Público Masivo (`kroma-design.lat`):** **`v2.2` – `v2.5`** (Constraint Auto-Layout + Mockups realistas + Reels multi-escena + Multi-moneda LatAm + Suite de regresión).

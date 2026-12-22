/**
 * Kroma Render Core (KRC) — Declarative Scene Graph Contract (scene.json)
 * Representación intermedia (IR) independiente del backend de renderizado.
 */

export type CanvasFormatId =
  | "ig_post_square"     // 1080 x 1080
  | "ig_post_portrait"   // 1080 x 1350
  | "ig_story"           // 1080 x 1920
  | "wa_status"          // 1080 x 1920
  | "landscape_banner"   // 1920 x 1080 (16:9 Billboard / Web Hero / TV)
  | "flyer_a5"           // 1050 x 1485 (A5 Imprimible)
  | "menu_letter"        // 816 x 1056 pt (Carta)
  | "menu_a4";           // 794 x 1123 px (A4 @ 96dpi)

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SafeZone {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface GridSpec {
  kind: "12col" | "modular" | "golden" | "thirds" | "swiss_asymmetric";
  columns: number;
  rows: number;
  gutter: number;
  margin: SafeZone;
}

export type NodeRole =
  | "background"
  | "decoration"
  | "product_photo"
  | "scrim"
  | "badge"
  | "kicker"
  | "headline"
  | "subheadline"
  | "body"
  | "price_primary"
  | "price_secondary"
  | "menu_item"
  | "cta"
  | "logo"
  | "footer"
  | "bcv_stamp";

export type NodePriority = 1 | 2 | 3 | 4 | 5; // 5 = máxima prioridad (logo, precio, headline)

export interface BaseNode {
  id: string;
  role: NodeRole;
  priority: NodePriority;
  zIndex: number;
  rect: Rect;
  locked?: boolean;
  opacity?: number;
  rotationDeg?: number;
  mixBlendMode?: "normal" | "multiply" | "screen" | "overlay";
  dataBinding?: string;
}

export interface TextStyle {
  fontFamily: string;
  fontSize: number;
  minFontSize: number;
  maxFontSize: number;
  fontWeight: number;
  fontStyle?: "normal" | "italic";
  lineHeight: number;
  letterSpacingEm: number;
  color: string; // #RRGGBB
  align: "left" | "center" | "right";
  uppercase?: boolean;
  tabularNums?: boolean;
  maxLines?: number;
}

export interface TextNode extends BaseNode {
  type: "text";
  text: string;
  style: TextStyle;
  /** Líneas balanceadas calculadas por fit_typography() */
  wrappedLines?: string[];
  /** Fondo de referencia efectivo para auditoría de contraste */
  effectiveBgColor?: string;
  /** Path SVG para texto curvo o sellos circulares (<textPath>) */
  textPathData?: string;
  /** Desplazamiento inicial sobre el path (ej. "50%") */
  textPathStartOffset?: string;
  /** Posicionamiento trigonométrico exacto por carácter en arco/círculo (universal en rsvg/PDF/Illustrator) */
  curvedArc?: {
    cx: number;
    cy: number;
    r: number;
    /** Ángulo central del texto en grados (-90 = arriba) */
    centerAngleDeg: number;
    /** Separación angular entre caracteres en grados (si se omite, se calcula automáticamente) */
    stepDeg?: number;
  };
  /** Imagen local usada como relleno fotográfico dentro de letras monumentales (Knockout Text) */
  knockoutImageSrc?: string;
  /** Acabado físico de imprenta renderizado por Chromium (v1.7) */
  physicalFinish?: "foil_gold" | "foil_silver" | "foil_copper" | "letterpress";
  /** Ejes de fuentes variables OpenType (ej. '"wght" 640, "opsz" 72') */
  fontVariationSettings?: string;
}

export interface ShapeNode extends BaseNode {
  type: "shape";
  shape: "rect" | "pill" | "circle" | "line" | "path" | "gradient_mesh";
  fill?: string;
  gradient?: {
    kind: "linear" | "radial";
    angleDeg?: number;
    stops: Array<{ offset: number; color: string; opacity?: number }>;
  };
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  radius?: number;
  /** Sombra dura de imprenta / neo-brutalismo (cero blur SaaS) */
  hardShadow?: { dx: number; dy: number; color: string };
  /** Atributo d para shape === "path" */
  pathData?: string;
  /** Desenfoque óptico de fondo real (Glassmorphism editorial en Chromium v1.7) */
  backdropBlurPx?: number;
  /** Acabado físico metálico en bordes/formas (v1.7) */
  physicalFinish?: "foil_gold" | "foil_silver" | "foil_copper" | "letterpress";
}

export interface ImageNode extends BaseNode {
  type: "image";
  assetId: string;
  src: string;
  fit: "cover" | "contain";
  focalPoint: { x: number; y: number }; // 0..1
  radius?: number;
  /** Path SVG para recortar la imagen (arco, círculo, corte diagonal, etc.) */
  clipPathData?: string;
  /** Filtro fotográfico Duotone real (Reid Miles / Blue Note / Spotify) */
  duotone?: { dark: string; light: string };
  cutoutApplied?: boolean;
  shadow?: {
    ambientOpacity: number;
    directionalOffsetX: number;
    directionalOffsetY: number;
    blur: number;
  };
  localLuminance?: number;
  localVariance?: number;
}

export interface LogoNode extends BaseNode {
  type: "logo";
  variant: "full_color" | "mono_light" | "mono_dark" | "badge";
  src: string;
  svgInline?: string;
  aspectRatio: number;
  containerBg?: string;
}

export type SceneNode = TextNode | ShapeNode | ImageNode | LogoNode;

export interface QADefect {
  code:
    | "COLLISION_AABB"
    | "SAFE_ZONE_VIOLATION"
    | "CONTRAST_APCA"
    | "CONTRAST_WCAG"
    | "IMAGE_NOISE_UNDER_TEXT"
    | "TYPOGRAPHY_OVERFLOW"
    | "HIERARCHY_NON_MONOTONIC"
    | "WHITESPACE_LOW"
    | "FONT_LIMIT_EXCEEDED"
    | "MISSING_DATA"
    | "LOGO_DISTORTION";
  severity: "critical" | "warning" | "info";
  nodeIds: string[];
  message: string;
  repairable: boolean;
  suggestedAction?: string;
}

export interface QAReport {
  score: number; // 0..100
  passed: boolean;
  metrics: {
    collisionCount: number;
    safeZoneViolations: number;
    minApcaLc: number;
    minWcagRatio: number;
    whitespaceRatio: number;
    visualCenter: { x: number; y: number };
    balanceDeviation: number;
  };
  defects: QADefect[];
}

export interface MenuItemData {
  name: string;
  description?: string;
  priceUsd: number;
  priceBs?: number;
  tag?: string;
}

export interface SceneGraph {
  schemaVersion: "1.1";
  sceneId: string;
  brandId: string;
  brandVersion: number;
  layoutId: string;
  format: CanvasFormatId;
  polarity: "dark" | "light";
  seed: number;
  artboard: {
    width: number;
    height: number;
    bleedPx: number;
    safeZone: SafeZone;
    backgroundColor: string;
    /** Grano táctil de papel/imprenta (0..0.08) */
    paperGrain?: number;
  };
  grid: GridSpec;
  nodes: SceneNode[];
  metadata: {
    bcvRate?: number;
    bcvDate?: string;
    contentHash?: string;
    qaReport?: QAReport;
    appliedRepairs: string[];
    engineVersion: string;
    createdAt: string;
  };
}

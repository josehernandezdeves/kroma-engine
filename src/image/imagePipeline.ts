/**
 * Kroma Render Core (KRC) — Image & Asset Pipeline
 * Contrato de almacenamiento en 2 niveles (Supabase Storage -> R2 ready),
 * interfaz pluggable para background removal de alta calidad (rembg/ONNX/API),
 * saliency smart-crop y cálculo de scrims adaptativos para legibilidad.
 */

import type { Rect, ShapeNode } from "../contracts/scene.ts";

export interface StoredAssetRecord {
  assetId: string;
  sha256: string;
  provider: "supabase" | "r2" | "local";
  master: {
    codec: "avif" | "webp";
    quality: number;
    maxDimension: number;
    url: string;
    hasAlpha: boolean;
  };
  thumbnail: {
    codec: "webp";
    width: 400;
    url: string;
  };
}

export interface BackgroundRemovalResult {
  assetId: string;
  cutoutUrl: string;
  alphaMattingApplied: boolean;
  defringeApplied: boolean;
  provider: "onnx_local" | "api_external" | "passthrough";
}

export interface ImageAnalysis {
  focalPoint: { x: number; y: number };
  meanLuminance: number; // 0..1
  luminanceVariance: number; // 0..1
}

/**
 * Genera el descriptor recomendado para guardar una imagen en Supabase Storage
 * en 2 niveles (sin ZIP innecesario).
 */
export function buildStoragePlan(params: {
  assetId: string;
  sha256: string;
  hasAlpha: boolean;
  baseUrl: string;
}): StoredAssetRecord {
  const { assetId, sha256, hasAlpha, baseUrl } = params;
  const masterCodec = hasAlpha ? "webp" : "avif";
  return {
    assetId,
    sha256,
    provider: "supabase",
    master: {
      codec: masterCodec,
      quality: hasAlpha ? 90 : 80,
      maxDimension: 2048,
      url: `${baseUrl}/masters/${sha256}.${masterCodec}`,
      hasAlpha,
    },
    thumbnail: {
      codec: "webp",
      width: 400,
      url: `${baseUrl}/thumbs/${sha256}_400.webp`,
    },
  };
}

/**
 * Crea un scrim (gradiente direccional de protección) si el texto reposa
 * sobre una zona de foto ruidosa o con contraste insuficiente.
 */
export function createAdaptiveScrim(params: {
  id: string;
  rect: Rect;
  polarity: "dark" | "light";
  intensity: number; // 0.25 .. 0.85
  zIndex: number;
}): ShapeNode {
  const baseColor = params.polarity === "dark" ? "#06080c" : "#f8fafc";
  const clamped = Math.max(0.2, Math.min(0.88, params.intensity));
  return {
    id: params.id,
    type: "shape",
    role: "scrim",
    priority: 2,
    zIndex: params.zIndex,
    rect: params.rect,
    gradient: {
      kind: "linear",
      angleDeg: 180,
      stops: [
        { offset: 0, color: baseColor, opacity: 0 },
        { offset: 0.45, color: baseColor, opacity: clamped * 0.72 },
        { offset: 1, color: baseColor, opacity: clamped },
      ],
    },
  };
}

/**
 * Interfaz pluggable de recorte de fondo de alta calidad.
 * En Fase 2 / backend con GPU/ONNX se conecta a BiRefNet / ISNet / API externa.
 */
export interface BackgroundRemoverAdapter {
  removeBackground(input: {
    assetId: string;
    sourceUrl: string;
    edgeMatting: boolean;
    defringe: boolean;
  }): Promise<BackgroundRemovalResult>;
}

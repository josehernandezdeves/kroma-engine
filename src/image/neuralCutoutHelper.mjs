/**
 * Kroma Prisma Engine (v1.6) — Neural ONNX Subject Cutout Helper
 * Ejecuta @imgly/background-removal-node (ISNet/U2-Net) sobre cualquier foto real
 * y guarda un PNG RGBA limpio con canal alfa de precisión fotográfica.
 */

import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { removeBackground } from "@imgly/background-removal-node";

const [inputPath, outputPngPath] = process.argv.slice(2);
if (!inputPath || !outputPngPath) {
  console.error("Usage: node neuralCutoutHelper.mjs <inputPath> <outputPngPath>");
  process.exit(1);
}

const blob = await removeBackground(pathToFileURL(inputPath).href, {
  model: "medium",
  output: { format: "image/png", quality: 1 },
});
const buf = Buffer.from(await blob.arrayBuffer());
writeFileSync(outputPngPath, buf);

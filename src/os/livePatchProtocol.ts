/**
 * Kroma Prisma Engine (v2.5) — Live Editor JSON-Patch Protocol (Deterministic Undo/Redo)
 * Protocolo ultrarrápido diseñado para conectar el editor visual web (`kroma-design.lat`)
 * directamente al motor con mutaciones atómicas en < 2ms, historial Undo/Redo exacto,
 * re-fit tipográfico, auditoría QA instantánea y SHA-256 content hash.
 */

import { computeSceneContentHash } from "../compiler/exporter.ts";
import type { QAReport, SceneGraph } from "../contracts/scene.ts";
import { patchSceneText, updateSceneBcvRate } from "../pricing/bcvReRender.ts";
import { auditSceneQA, autoRepairScene } from "../qa/visualQaCritic.ts";

export type LivePatchOp =
  | { op: "set_text"; nodeId: string; text: string }
  | { op: "set_color"; nodeId: string; color: string }
  | { op: "set_bg"; backgroundColor: string }
  | { op: "move_node"; nodeId: string; dx: number; dy: number }
  | { op: "update_bcv"; rate: number; date: string };

export interface LiveSessionSnapshot {
  version: number;
  contentHash: string;
  qaReport: QAReport;
  canUndo: boolean;
  canRedo: boolean;
  elapsedMs: number;
  scene: SceneGraph;
}

export class KromaLiveEditorSession {
  private undoStack: SceneGraph[] = [];
  private redoStack: SceneGraph[] = [];
  private current: SceneGraph;
  private version = 1;

  constructor(initialScene: SceneGraph) {
    this.current = structuredClone(initialScene);
  }

  getSnapshot(elapsedMs = 0): LiveSessionSnapshot {
    return {
      version: this.version,
      contentHash: computeSceneContentHash(this.current),
      qaReport: auditSceneQA(this.current),
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0,
      elapsedMs,
      scene: structuredClone(this.current),
    };
  }

  apply(patch: LivePatchOp): LiveSessionSnapshot {
    const t0 = performance.now();
    this.undoStack.push(structuredClone(this.current));
    if (this.undoStack.length > 50) this.undoStack.shift();
    this.redoStack = [];

    let next = structuredClone(this.current);

    if (patch.op === "set_text") {
      next = patchSceneText(next, patch.nodeId, patch.text);
    } else if (patch.op === "update_bcv") {
      next = updateSceneBcvRate({
        scene: next,
        newBcvRate: patch.rate,
        newBcvDate: patch.date,
      }).scene;
    } else if (patch.op === "set_bg") {
      next.artboard.backgroundColor = patch.backgroundColor;
      next = autoRepairScene(next, 2).scene;
    } else if (patch.op === "set_color") {
      for (const n of next.nodes) {
        if (n.id === patch.nodeId) {
          if (n.type === "text") n.style.color = patch.color;
          else if (n.type === "shape") n.fill = patch.color;
        }
      }
      next = autoRepairScene(next, 2).scene;
    } else if (patch.op === "move_node") {
      for (const n of next.nodes) {
        if (n.id === patch.nodeId) {
          n.rect.x += patch.dx;
          n.rect.y += patch.dy;
        }
      }
      next = autoRepairScene(next, 2).scene;
    }

    this.current = next;
    this.version++;
    return this.getSnapshot(Math.round((performance.now() - t0) * 1000) / 1000);
  }

  undo(): LiveSessionSnapshot {
    const t0 = performance.now();
    const prev = this.undoStack.pop();
    if (prev) {
      this.redoStack.push(structuredClone(this.current));
      this.current = prev;
      this.version++;
    }
    return this.getSnapshot(Math.round((performance.now() - t0) * 1000) / 1000);
  }

  redo(): LiveSessionSnapshot {
    const t0 = performance.now();
    const next = this.redoStack.pop();
    if (next) {
      this.undoStack.push(structuredClone(this.current));
      this.current = next;
      this.version++;
    }
    return this.getSnapshot(Math.round((performance.now() - t0) * 1000) / 1000);
  }
}

/**
 * Kroma Prisma Engine (v2.2) — Photorealistic 3D Context Mockup Engine
 * Proyecta cualquier arte PNG generado por Kroma dentro de escenas reales de presentación:
 *  1. `iphone_instagram` — iPhone Pro en titanio mostrando el post en Instagram con reflejo de cristal
 *  2. `table_menu_3d`    — Menú impreso en cartulina gruesa en perspectiva 3D sobre mesa de restaurante
 *  3. `gallery_frame`    — Afiche enmarcado con paspartú, cristal y foco de galería sobre pared arquitectónica
 */

import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, extname } from "node:path";
import { chromium } from "playwright";

export type MockupSceneKind = "iphone_instagram" | "table_menu_3d" | "gallery_frame";

export interface ContextMockupInput {
  artworkPngPath: string;
  outMockupPngPath: string;
  kind: MockupSceneKind;
  brandHandle?: string;
  brandLocation?: string;
  accentHex?: string;
}

function toDataUri(filePath: string): string {
  if (!existsSync(filePath)) return filePath;
  const ext = extname(filePath).toLowerCase();
  const mime = ext === ".png" ? "image/png" : "image/jpeg";
  return `data:${mime};base64,${readFileSync(filePath).toString("base64")}`;
}

function buildMockupHtml(input: ContextMockupInput): { html: string; width: number; height: number } {
  const artUri = toDataUri(input.artworkPngPath);
  const handle = input.brandHandle ?? "@fuegoysal.mgta";
  const location = input.brandLocation ?? "Pampatar, Isla de Margarita";
  const accent = input.accentHex ?? "#b84125";

  if (input.kind === "iphone_instagram") {
    return {
      width: 1200,
      height: 1200,
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
        * { box-sizing:border-box; margin:0; padding:0; font-family:'Noto Sans', sans-serif; -webkit-font-smoothing:antialiased; }
        body {
          width:1200px; height:1200px; display:flex; align-items:center; justify-content:center;
          background: radial-gradient(circle at 30% 25%, #f5efe6 0%, #dfd6c7 65%, #c9beac 100%);
          overflow:hidden;
        }
        .phone-wrap {
          position:relative; transform: perspective(1600px) rotateY(-8deg) rotateX(4deg);
          filter: drop-shadow(36px 48px 54px rgba(24,18,12,0.34));
        }
        .phone {
          width: 470px; height: 960px; border-radius: 62px; padding: 15px;
          background: linear-gradient(145deg, #3c3a37 0%, #171615 45%, #2f2d2a 100%);
          box-shadow: inset 0 0 0 2px rgba(255,255,255,0.22), inset 0 0 0 5px #0b0a0a;
          position:relative;
        }
        .screen {
          width:100%; height:100%; border-radius: 48px; background:#ffffff; overflow:hidden;
          display:flex; flex-direction:column; position:relative;
        }
        .island {
          width:126px; height:32px; border-radius:20px; background:#090909;
          position:absolute; top:12px; left:50%; transform:translateX(-50%); z-index:20;
        }
        .status {
          height:54px; padding:16px 28px 0; display:flex; justify-content:space-between;
          font-size:14px; font-weight:700; color:#111;
        }
        .ig-head {
          padding:12px 18px; display:flex; align-items:center; gap:12px;
          border-bottom:1px solid #efefef;
        }
        .avatar {
          width:38px; height:38px; border-radius:50%; background:${accent};
          display:flex; align-items:center; justify-content:center;
          color:#fff; font-weight:800; font-size:14px; box-shadow:0 0 0 2px #fff, 0 0 0 4px ${accent};
        }
        .ig-meta { display:flex; flex-direction:column; }
        .ig-handle { font-size:14px; font-weight:700; color:#111; }
        .ig-loc { font-size:11px; color:#666; }
        .art-box { width:100%; aspect-ratio:4/5; background:#111; overflow:hidden; display:flex; align-items:center; justify-content:center; }
        .art-box img { width:100%; height:100%; object-fit:contain; display:block; }
        .ig-actions {
          padding:14px 18px 26px; display:flex; flex-direction:column; gap:8px; background:#fff;
        }
        .icons { display:flex; justify-content:space-between; font-size:20px; color:#141414; font-weight:700; letter-spacing:10px; }
        .likes { font-size:13px; font-weight:700; color:#111; }
        .caption { font-size:13px; color:#333; line-height:1.35; }
        .glare {
          position:absolute; inset:0; border-radius:48px; pointer-events:none; z-index:30;
          background: linear-gradient(122deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.03) 34%, rgba(255,255,255,0) 42%);
        }
      </style></head><body>
        <div class="phone-wrap">
          <div class="phone">
            <div class="screen">
              <div class="island"></div>
              <div class="status"><span>9:41</span><span>5G  100%</span></div>
              <div class="ig-head">
                <div class="avatar">${handle.replace("@", "").slice(0, 2).toUpperCase()}</div>
                <div class="ig-meta">
                  <span class="ig-handle">${handle.replace("@", "")}</span>
                  <span class="ig-loc">${location}</span>
                </div>
              </div>
              <div class="art-box"><img src="${artUri}" /></div>
              <div class="ig-actions">
                <div class="icons"><span>♡  💬  ➤</span><span>🔖</span></div>
                <div class="likes">1.284 Me gusta</div>
                <div class="caption"><b>${handle.replace("@", "")}</b> Diseñado con Kroma Prisma Engine · ${location}</div>
              </div>
              <div class="glare"></div>
            </div>
          </div>
        </div>
      </body></html>`,
    };
  }

  if (input.kind === "table_menu_3d") {
    return {
      width: 1200,
      height: 1200,
      html: `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
        * { box-sizing:border-box; margin:0; padding:0; }
        body {
          width:1200px; height:1200px; display:flex; align-items:center; justify-content:center;
          background:
            radial-gradient(circle at 22% 18%, rgba(255,235,205,0.28) 0%, transparent 55%),
            repeating-linear-gradient(90deg, #3c2a1e 0px, #422f22 38px, #37251a 76px, #473325 120px);
          position:relative; overflow:hidden;
        }
        .table-vignette {
          position:absolute; inset:0;
          background: radial-gradient(circle at 45% 45%, transparent 35%, rgba(12,7,4,0.68) 100%);
        }
        .card-3d {
          position:relative; z-index:5;
          width: 610px; height: 860px;
          transform: perspective(1500px) rotateX(20deg) rotateY(-12deg) rotateZ(7deg);
          box-shadow:
            -4px 6px 0 #d8cfc0,
            -8px 11px 0 #bdb3a3,
            -26px 42px 44px rgba(0,0,0,0.52),
            -60px 90px 110px rgba(0,0,0,0.42);
          border-radius: 4px;
          overflow:hidden;
          background:#f5efe6;
        }
        .card-3d img { width:100%; height:100%; object-fit:cover; display:block; }
        .paper-light {
          position:absolute; inset:0; pointer-events:none;
          background: linear-gradient(130deg, rgba(255,248,235,0.16) 0%, transparent 48%, rgba(0,0,0,0.14) 100%);
        }
      </style></head><body>
        <div class="table-vignette"></div>
        <div class="card-3d">
          <img src="${artUri}" />
          <div class="paper-light"></div>
        </div>
      </body></html>`,
    };
  }

  // gallery_frame
  return {
    width: 1200,
    height: 1200,
    html: `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>
      * { box-sizing:border-box; margin:0; padding:0; }
      body {
        width:1200px; height:1200px; display:flex; align-items:center; justify-content:center;
        background: radial-gradient(ellipse at 50% 10%, #f4f1ea 0%, #ded8cd 62%, #c5bdb0 100%);
        position:relative; overflow:hidden;
      }
      .spotlight {
        position:absolute; top:-120px; left:50%; transform:translateX(-50%);
        width:900px; height:760px;
        background: radial-gradient(ellipse at center, rgba(255,250,238,0.62) 0%, transparent 72%);
        pointer-events:none;
      }
      .frame {
        position:relative; z-index:5;
        padding: 26px; background: linear-gradient(145deg, #242220, #11100f);
        box-shadow:
          0 36px 65px rgba(20,16,12,0.34),
          0 12px 24px rgba(20,16,12,0.22),
          inset 0 1px 0 rgba(255,255,255,0.18);
      }
      .mat {
        padding: 46px; background: #faf8f4;
        box-shadow: inset 0 2px 10px rgba(0,0,0,0.14);
        position:relative;
      }
      .art-inner {
        width: 580px; height: 725px; overflow:hidden; position:relative;
        box-shadow: 0 0 0 1px rgba(0,0,0,0.08);
      }
      .art-inner img { width:100%; height:100%; object-fit:cover; display:block; }
      .glass {
        position:absolute; inset:26px; pointer-events:none;
        background: linear-gradient(125deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.02) 38%, transparent 45%);
      }
    </style></head><body>
      <div class="spotlight"></div>
      <div class="frame">
        <div class="mat">
          <div class="art-inner"><img src="${artUri}" /></div>
        </div>
        <div class="glass"></div>
      </div>
    </body></html>`,
  };
}

/** Renderiza uno o varios mockups fotorrealistas en contexto 3D usando Chromium headless */
export async function renderContextMockups(inputs: ContextMockupInput[]): Promise<string[]> {
  const browser = await chromium.launch({ headless: true });
  const results: string[] = [];
  try {
    for (const inp of inputs) {
      const { html, width, height } = buildMockupHtml(inp);
      mkdirSync(dirname(inp.outMockupPngPath), { recursive: true });
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5 });
      const page = await ctx.newPage();
      await page.setContent(html, { waitUntil: "networkidle" });
      await page.screenshot({ path: inp.outMockupPngPath, type: "png" });
      await ctx.close();
      results.push(inp.outMockupPngPath);
    }
  } finally {
    await browser.close();
  }
  return results;
}

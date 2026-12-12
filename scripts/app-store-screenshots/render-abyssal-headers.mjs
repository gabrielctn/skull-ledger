#!/usr/bin/env node
/**
 * Renders the 4 App Store "En-tête et résultats de recherche" graphics (EN & FR):
 *  - En-tête (Product Page Header): 5244 × 2950 px (5 fanned iPhones, no headline)
 *  - Résultats de recherche (Search Results): 3840 × 2560 px (headline + 3 fanned iPhones)
 *
 * All in-device app captures remain 100% untouched.
 */
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, "../..");

async function loadPlaywright() {
  try {
    return await import("playwright");
  } catch {
    const candidates = [
      join(execSync("npm root -g").toString().trim(), "playwright", "index.mjs"),
      "/opt/node22/lib/node_modules/playwright/index.mjs",
    ];
    const npxRoot = join(homedir(), ".npm", "_npx");
    if (existsSync(npxRoot)) {
      for (const dir of readdirSync(npxRoot)) {
        candidates.push(join(npxRoot, dir, "node_modules", "playwright", "index.mjs"));
      }
    }
    for (const candidate of candidates) {
      if (existsSync(candidate)) {
        return await import(pathToFileURL(candidate).href);
      }
    }
    throw new Error("Playwright not found.");
  }
}

function startAssetServer(rootDir) {
  const mime = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg" };
  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    const filePath = resolve(rootDir, "." + urlPath);
    if (!filePath.startsWith(rootDir) || !existsSync(filePath)) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, {
      "Content-Type": mime[extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(readFileSync(filePath));
  });
  return new Promise((resolvePromise) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolvePromise({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function wideChartSvg(W, H, cx, cy) {
  const base = Math.min(W, H);
  const r1 = Math.round(base * 0.34);
  const r2 = Math.round(base * 0.49);
  const r3 = Math.round(base * 0.66);
  const r4 = Math.round(base * 0.84);

  let ticks = "";
  for (let deg = 0; deg < 360; deg += 10) {
    const rad = (deg * Math.PI) / 180;
    const major = deg % 30 === 0;
    const inner = major ? r2 - 34 : r2 - 16;
    const outer = major ? r2 + 34 : r2 + 16;
    const x1 = (cx + Math.cos(rad) * inner).toFixed(1);
    const y1 = (cy + Math.sin(rad) * inner).toFixed(1);
    const x2 = (cx + Math.cos(rad) * outer).toFixed(1);
    const y2 = (cy + Math.sin(rad) * outer).toFixed(1);
    ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#E8B84B" stroke-opacity="${major ? 0.24 : 0.11}" stroke-width="2.4"/>`;
  }

  // Subtle compass star roses in left & right background wings
  function wingRose(rx, ry, rr) {
    let pts = "";
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      const l = i % 4 === 0 ? rr : i % 2 === 0 ? rr * 0.6 : rr * 0.24;
      pts += `${(rx + Math.cos(a) * l).toFixed(1)},${(ry + Math.sin(a) * l).toFixed(1)} `;
    }
    return `
      <g opacity="0.16">
        <circle cx="${rx}" cy="${ry}" r="${rr}" fill="none" stroke="#E8B84B" stroke-width="2" stroke-dasharray="10 14"/>
        <circle cx="${rx}" cy="${ry}" r="${Math.round(rr * 0.66)}" fill="none" stroke="#E8B84B" stroke-width="1.6"/>
        <polygon points="${pts.trim()}" fill="none" stroke="#E8B84B" stroke-width="2" stroke-linejoin="round"/>
      </g>
    `;
  }

  return `
    <svg style="position:absolute; inset:0; pointer-events:none; z-index:2;" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" stitchTiles="stitch"/>
          <feColorMatrix type="matrix" values="0 0 0 0 0.9  0 0 0 0 0.85  0 0 0 0 0.7  0 0 0 0.022 0"/>
        </filter>
      </defs>
      <circle cx="${cx}" cy="${cy}" r="${r1}" fill="none" stroke="#E8B84B" stroke-opacity="0.16" stroke-width="2.2"/>
      <circle cx="${cx}" cy="${cy}" r="${r2}" fill="none" stroke="#E8B84B" stroke-opacity="0.19" stroke-width="2.4" stroke-dasharray="16 16"/>
      <circle cx="${cx}" cy="${cy}" r="${r3}" fill="none" stroke="#5CD6A0" stroke-opacity="0.09" stroke-width="2.2"/>
      <circle cx="${cx}" cy="${cy}" r="${r4}" fill="none" stroke="#E8B84B" stroke-opacity="0.12" stroke-width="2" stroke-dasharray="6 20"/>
      <line x1="0" y1="${cy}" x2="${W}" y2="${cy}" stroke="#E8B84B" stroke-opacity="0.10" stroke-width="1.8"/>
      <line x1="${cx}" y1="0" x2="${cx}" y2="${H}" stroke="#E8B84B" stroke-opacity="0.08" stroke-width="1.8"/>
      ${ticks}
      ${wingRose(Math.round(W * 0.11), Math.round(H * 0.28), Math.round(base * 0.13))}
      ${wingRose(Math.round(W * 0.89), Math.round(H * 0.28), Math.round(base * 0.13))}
      <path d="M 80 80 L 150 80 M 80 80 L 80 150" stroke="#E8B84B" stroke-opacity="0.24" stroke-width="3" fill="none"/>
      <path d="M ${W - 80} 80 L ${W - 150} 80 M ${W - 80} 80 L ${W - 80} 150" stroke="#E8B84B" stroke-opacity="0.24" stroke-width="3" fill="none"/>
      <rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.9"/>
    </svg>
  `;
}

function phoneCard({ screenUrl, screenW, cx, cy, rotateDeg, zIndex, dimOpacity = 0 }) {
  const screenH = Math.round(screenW * (2868 / 1320));
  const bezelPad = Math.round(screenW * 0.023);
  const outerW = screenW + bezelPad * 2;
  const outerH = screenH + bezelPad * 2;
  const outerR = Math.round(screenW * 0.108);
  const innerR = Math.round(screenW * 0.088);

  const diW = Math.round(screenW * 0.285);
  const diH = Math.round(screenH * 0.0383);
  const diTop = Math.round(screenH * 0.0148);
  const diLeft = Math.round((screenW - diW) / 2);

  const left = Math.round(cx - outerW / 2);
  const top = Math.round(cy - outerH / 2);

  return `
    <div style="
      position:absolute;
      left:${left}px;
      top:${top}px;
      width:${outerW}px;
      height:${outerH}px;
      border-radius:${outerR}px;
      padding:${bezelPad}px;
      background: linear-gradient(155deg, #527082 0%, #1d2e3b 28%, #0d161e 65%, #3d5666 100%);
      box-shadow: 0 54px 130px rgba(0, 0, 0, 0.86), 0 -10px 72px rgba(232, 184, 75, 0.16), 0 0 100px rgba(20, 82, 102, 0.30);
      transform: rotate(${rotateDeg}deg);
      transform-origin: center center;
      z-index:${zIndex};
    ">
      <div style="
        width:100%;
        height:100%;
        border-radius:${outerR - 4}px;
        background:#04070b;
        padding:${Math.max(6, Math.round(bezelPad * 0.72))}px;
        box-shadow: inset 0 0 0 2px rgba(255,255,255,0.09);
      ">
        <div style="
          width:100%;
          height:100%;
          border-radius:${innerR}px;
          overflow:hidden;
          position:relative;
          background:#0b1722;
          box-shadow: inset 0 0 0 1.5px rgba(255,255,255,0.06);
        ">
          <img src="${screenUrl}" style="width:100%; height:100%; object-fit:cover; display:block;" />
          <div style="
            position:absolute;
            top:${diTop}px;
            left:${diLeft}px;
            width:${diW}px;
            height:${diH}px;
            border-radius:999px;
            background:#000000;
            box-shadow: inset 0 0 0 1.5px rgba(255,255,255,0.06);
          "></div>
          ${
            dimOpacity > 0
              ? `<div style="position:absolute; inset:0; background:rgba(4,10,16,${dimOpacity}); pointer-events:none;"></div>`
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

function buildHeader5244Html({ locale, baseUrl }) {
  const W = 5244;
  const H = 2950;
  const locDir = locale === "en" ? "en-US" : "fr-FR";
  const raw = (f) => `${baseUrl}/marketing/app-store/screenshots/${locDir}/iphone-6.9/${f}`;

  const cx = Math.round(W / 2); // 2622
  const phones = [
    // Far-left & far-right
    phoneCard({ screenUrl: raw("03-every-round-every-score.png"), screenW: 830, cx: cx - 1470, cy: 1620, rotateDeg: -10.5, zIndex: 10, dimOpacity: 0.12 }),
    phoneCard({ screenUrl: raw("05-crew-hall-of-fame.png"),       screenW: 830, cx: cx + 1470, cy: 1620, rotateDeg:  10.5, zIndex: 10, dimOpacity: 0.12 }),
    // Mid-left & mid-right
    phoneCard({ screenUrl: raw("01-score-every-round.png"),       screenW: 910, cx: cx - 760,  cy: 1510, rotateDeg: -5.2,  zIndex: 20, dimOpacity: 0.04 }),
    phoneCard({ screenUrl: raw("04-crew-leaderboard.png"),        screenW: 910, cx: cx + 760,  cy: 1510, rotateDeg:  5.2,  zIndex: 20, dimOpacity: 0.04 }),
    // Center Hero (Winner & Podium)
    phoneCard({ screenUrl: raw("02-celebrate-the-winner.png"),    screenW: 990, cx: cx,        cy: 1425, rotateDeg:  0,    zIndex: 30, dimOpacity: 0 }),
  ].join("");

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width:${W}px; height:${H}px; overflow:hidden; background:#040B11; }
    .canvas {
      position:relative; width:${W}px; height:${H}px; overflow:hidden;
      background: linear-gradient(180deg, #040A10 0%, #071622 36%, #0A2030 62%, #040B11 100%);
    }
    .aura {
      position:absolute; inset:0; pointer-events:none;
      background:
        radial-gradient(2200px 1350px at ${cx}px 1460px, rgba(22, 86, 108, 0.72) 0%, rgba(12, 43, 58, 0.38) 52%, rgba(4, 11, 17, 0) 100%),
        radial-gradient(1500px 850px at ${cx}px 1040px, rgba(232, 184, 75, 0.22) 0%, rgba(232, 184, 75, 0.06) 56%, rgba(4, 11, 17, 0) 100%);
    }
  </style>
</head>
<body>
  <div class="canvas">
    <div class="aura"></div>
    ${wideChartSvg(W, H, cx, 1460)}
    ${phones}
  </div>
</body>
</html>`;
}

function buildSearch3840Html({ locale, baseUrl }) {
  const W = 3840;
  const H = 2560;
  const locDir = locale === "en" ? "en-US" : "fr-FR";
  const raw = (f) => `${baseUrl}/marketing/app-store/screenshots/${locDir}/iphone-6.9/${f}`;

  const line1 = locale === "en" ? "Score every round." : "Notez vos manches.";
  const line2 = locale === "en" ? "Crown the winner." : "Sacrez le vainqueur.";

  const cx = Math.round(W / 2); // 1920
  const phones = [
    phoneCard({ screenUrl: raw("01-score-every-round.png"),    screenW: 870, cx: cx - 820, cy: 1960, rotateDeg: -7.5, zIndex: 15, dimOpacity: 0.05 }),
    phoneCard({ screenUrl: raw("04-crew-leaderboard.png"),     screenW: 870, cx: cx + 820, cy: 1960, rotateDeg:  7.5, zIndex: 15, dimOpacity: 0.05 }),
    phoneCard({ screenUrl: raw("02-celebrate-the-winner.png"), screenW: 960, cx: cx,       cy: 1835, rotateDeg:  0,   zIndex: 25, dimOpacity: 0 }),
  ].join("");

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width:${W}px; height:${H}px; overflow:hidden; background:#040B11;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .canvas {
      position:relative; width:${W}px; height:${H}px; overflow:hidden;
      background: linear-gradient(180deg, #040A10 0%, #071521 30%, #0A2030 66%, #050E15 100%);
    }
    .aura {
      position:absolute; inset:0; pointer-events:none;
      background:
        radial-gradient(1750px 1200px at ${cx}px 1680px, rgba(22, 86, 108, 0.72) 0%, rgba(12, 43, 58, 0.36) 54%, rgba(4, 11, 17, 0) 100%),
        radial-gradient(1250px 720px at ${cx}px 1020px, rgba(232, 184, 75, 0.21) 0%, rgba(232, 184, 75, 0.05) 58%, rgba(4, 11, 17, 0) 100%);
    }
    .eyebrow-pill {
      display:inline-flex; align-items:center; gap:16px;
      padding:14px 36px; border-radius:999px;
      background:rgba(232, 184, 75, 0.11);
      border:2px solid rgba(232, 184, 75, 0.38);
      color:#E8B84B; font-size:34px; font-weight:700;
      letter-spacing:0.16em; text-transform:uppercase;
      box-shadow: 0 10px 30px rgba(0,0,0,0.34);
      margin-bottom:34px;
    }
  </style>
</head>
<body>
  <div class="canvas">
    <div class="aura"></div>
    ${wideChartSvg(W, H, cx, 1620)}
    <div style="position:absolute; top:142px; left:120px; right:120px; text-align:center; z-index:40;">
      <div class="eyebrow-pill"><span>✦</span><span>SKULL LEDGER</span></div>
      <div style="
        font-size:146px; font-weight:800; line-height:1.08; letter-spacing:-0.028em;
        filter: drop-shadow(0 12px 38px rgba(0,0,0,0.55));
      ">
        <div style="color:#F7F3EB;">${line1}</div>
        <div style="background: linear-gradient(92deg, #F6DDA0 0%, #E8B84B 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">${line2}</div>
      </div>
    </div>
    ${phones}
  </div>
</body>
</html>`;
}

async function main() {
  const { chromium } = await loadPlaywright();
  const { server, baseUrl } = await startAssetServer(PROJECT_ROOT);

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  } catch {
    browser = await chromium.launch({ headless: true, channel: "chrome" });
  }

  try {
    const specs = [
      { kind: "header", W: 5244, H: 2950, builder: buildHeader5244Html, stem: "en-tete-5244x2950" },
      { kind: "search", W: 3840, H: 2560, builder: buildSearch3840Html, stem: "resultats-recherche-3840x2560" },
    ];

    for (const spec of specs) {
      const context = await browser.newContext({
        viewport: { width: spec.W, height: spec.H },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();

      for (const locale of ["en", "fr"]) {
        const outDir = join(PROJECT_ROOT, "Skull Ledger App Store Header & Search", locale);
        mkdirSync(outDir, { recursive: true });
        const html = spec.builder({ locale, baseUrl });
        await page.setContent(html, { waitUntil: "networkidle" });
        await page.evaluate(() =>
          Promise.all(
            Array.from(document.images).map((img) =>
              img.complete
                ? Promise.resolve()
                : new Promise((res, rej) => {
                    img.onload = res;
                    img.onerror = rej;
                  })
            )
          )
        );
        const outFile = join(outDir, `${spec.stem}.png`);
        await page.screenshot({
          path: outFile,
          type: "png",
          fullPage: false,
        });
        console.log(`Rendered ${spec.kind} [${locale}] -> ${outFile} (${spec.W}x${spec.H})`);
      }
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

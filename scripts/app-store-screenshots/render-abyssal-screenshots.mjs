#!/usr/bin/env node
/**
 * Renders the 32 App Store screenshots (8 shots × {en, fr} × {iPhone 6.9", iPad 13"})
 * in the "Abyssal Brass" visual direction, keeping all in-device app captures untouched.
 *
 * Usage:
 *   node scripts/app-store-screenshots/render-abyssal-screenshots.mjs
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
    throw new Error(
      "Playwright not found. Install playwright globally or locally to render screenshots."
    );
  }
}

/** Lightweight localhost static file server so Chromium loads full-res raw PNGs fast. */
function startAssetServer(rootDir) {
  const mime = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
  };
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

const COPY = {
  en: {
    localeDir: "en-US",
    shots: [
      {
        index: 1,
        kind: "pano-left",
        eyebrow: "SKULL LEDGER",
        titleLines: ["Your crew.", "Your scores.", "Your legend."],
        highlightLastLine: true,
        subtitle: null,
        screen: "06-offline-ad-free.png",
      },
      {
        index: 2,
        kind: "pano-right",
        eyebrow: "OFFLINE · AD-FREE",
        titleLines: ["From first bid", "to final crown"],
        subtitle: "Every game saved, offline and ad-free.",
        badges: ["Offline scoring", "Zero ads"],
        screen: "06-offline-ad-free.png",
      },
      {
        index: 3,
        kind: "upright",
        eyebrow: "ROUND SCORING",
        titleLines: ["Score every round"],
        subtitle: "We do the math.",
        screen: "01-score-every-round.png",
      },
      {
        index: 4,
        kind: "upright",
        eyebrow: "POST-GAME RECAP",
        titleLines: ["Crown the winner"],
        subtitle: "Podium, awards and bragging rights.",
        screen: "02-celebrate-the-winner.png",
      },
      {
        index: 5,
        kind: "upright",
        eyebrow: "SCORE EVOLUTION",
        titleLines: ["Every round,", "every score"],
        subtitle: "Share the full recap.",
        screen: "03-every-round-every-score.png",
      },
      {
        index: 6,
        kind: "upright",
        eyebrow: "CREW STANDINGS",
        titleLines: ["See who leads", "your crew"],
        subtitle: "Rankings and win rates.",
        screen: "04-crew-leaderboard.png",
      },
      {
        index: 7,
        kind: "upright",
        eyebrow: "HALL OF FAME",
        titleLines: ["Build your", "crew’s legend"],
        subtitle: "Best scores and streaks.",
        screen: "05-crew-hall-of-fame.png",
      },
      {
        index: 8,
        kind: "live",
        eyebrow: "LIVE TABLE",
        titleLines: ["Everyone", "follows live"],
        subtitle: "One link is all it takes.",
        livePhoneScreen: "live-qr-en.png",
        hostPadScreen: "01-score-every-round.png",
      },
    ],
  },
  fr: {
    localeDir: "fr-FR",
    shots: [
      {
        index: 1,
        kind: "pano-left",
        eyebrow: "SKULL LEDGER",
        titleLines: ["Votre équipage.", "Vos scores.", "Votre légende."],
        highlightLastLine: true,
        subtitle: null,
        screen: "06-offline-ad-free.png",
      },
      {
        index: 2,
        kind: "pano-right",
        eyebrow: "HORS LIGNE · SANS PUB",
        titleLines: ["De la première mise", "à la victoire"],
        subtitle: "Chaque partie sauvegardée, hors ligne et sans pub.",
        badges: ["100 % hors ligne", "Sans publicité"],
        screen: "06-offline-ad-free.png",
      },
      {
        index: 3,
        kind: "upright",
        eyebrow: "SCORE PAR MANCHE",
        titleLines: ["Notez vos manches"],
        subtitle: "On fait les calculs.",
        screen: "01-score-every-round.png",
      },
      {
        index: 4,
        kind: "upright",
        eyebrow: "FIN DE PARTIE",
        titleLines: ["Sacrez le vainqueur"],
        subtitle: "Podium, distinctions et de quoi chambrer.",
        screen: "02-celebrate-the-winner.png",
      },
      {
        index: 5,
        kind: "upright",
        eyebrow: "DÉTAIL DES MANCHES",
        titleLines: ["Chaque manche,", "chaque score"],
        subtitle: "Partagez le récapitulatif.",
        screen: "03-every-round-every-score.png",
      },
      {
        index: 6,
        kind: "upright",
        eyebrow: "CLASSEMENT",
        titleLines: ["Voyez qui mène", "votre équipage"],
        subtitle: "Victoires et classement.",
        screen: "04-crew-leaderboard.png",
      },
      {
        index: 7,
        kind: "upright",
        eyebrow: "PANTHÉON",
        titleLines: ["Bâtissez la légende", "de votre équipage"],
        subtitle: "Records et séries.",
        screen: "05-crew-hall-of-fame.png",
      },
      {
        index: 8,
        kind: "live",
        eyebrow: "SUIVI EN DIRECT",
        titleLines: ["Tout le monde suit", "en direct"],
        subtitle: "Un simple lien suffit.",
        livePhoneScreen: "live-qr-fr.png",
        hostPadScreen: "01-score-every-round.png",
      },
    ],
  },
};

function engravedChartSvg({ width, height, cx, cy, scale = 1, showRose = false, roseX = 0, roseY = 0 }) {
  const r1 = Math.round(520 * scale);
  const r2 = Math.round(740 * scale);
  const r3 = Math.round(980 * scale);
  const r4 = Math.round(1240 * scale);

  let ticks = "";
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const inner = deg % 45 === 0 ? r2 - 22 : r2 - 11;
    const outer = r2 + (deg % 45 === 0 ? 22 : 11);
    const x1 = (cx + Math.cos(rad) * inner).toFixed(1);
    const y1 = (cy + Math.sin(rad) * inner).toFixed(1);
    const x2 = (cx + Math.cos(rad) * outer).toFixed(1);
    const y2 = (cy + Math.sin(rad) * outer).toFixed(1);
    const op = deg % 45 === 0 ? 0.22 : 0.11;
    ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#E8B84B" stroke-opacity="${op}" stroke-width="1.6"/>`;
  }

  let roseMarkup = "";
  if (showRose) {
    const rr = Math.round(290 * scale);
    let points = "";
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const len = i % 4 === 0 ? rr : i % 2 === 0 ? rr * 0.62 : rr * 0.26;
      points += `${(roseX + Math.cos(angle) * len).toFixed(1)},${(roseY + Math.sin(angle) * len).toFixed(1)} `;
    }
    roseMarkup = `
      <g opacity="0.22">
        <circle cx="${roseX}" cy="${roseY}" r="${rr}" fill="none" stroke="#E8B84B" stroke-width="1.5" stroke-dasharray="6 8"/>
        <circle cx="${roseX}" cy="${roseY}" r="${Math.round(rr * 0.68)}" fill="none" stroke="#E8B84B" stroke-width="1.2"/>
        <circle cx="${roseX}" cy="${roseY}" r="${Math.round(rr * 0.16)}" fill="none" stroke="#E8B84B" stroke-width="1.6"/>
        <polygon points="${points.trim()}" fill="none" stroke="#E8B84B" stroke-width="1.4" stroke-linejoin="round"/>
        <line x1="${roseX - rr * 1.28}" y1="${roseY}" x2="${roseX + rr * 1.28}" y2="${roseY}" stroke="#E8B84B" stroke-width="1" stroke-opacity="0.5"/>
        <line x1="${roseX}" y1="${roseY - rr * 1.28}" x2="${roseX}" y2="${roseY + rr * 1.28}" stroke="#E8B84B" stroke-width="1" stroke-opacity="0.5"/>
      </g>
    `;
  }

  return `
    <svg class="chart-svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" stitchTiles="stitch"/>
          <feColorMatrix type="matrix" values="0 0 0 0 0.9  0 0 0 0 0.85  0 0 0 0 0.7  0 0 0 0.024 0"/>
        </filter>
      </defs>
      <!-- Concentric astrolabe chart rings -->
      <circle cx="${cx}" cy="${cy}" r="${r1}" fill="none" stroke="#E8B84B" stroke-opacity="0.14" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${cy}" r="${r2}" fill="none" stroke="#E8B84B" stroke-opacity="0.17" stroke-width="1.5" stroke-dasharray="10 10"/>
      <circle cx="${cx}" cy="${cy}" r="${r3}" fill="none" stroke="#5CD6A0" stroke-opacity="0.08" stroke-width="1.5"/>
      <circle cx="${cx}" cy="${cy}" r="${r4}" fill="none" stroke="#E8B84B" stroke-opacity="0.10" stroke-width="1.4" stroke-dasharray="4 14"/>
      <!-- Latitude / meridian hairlines -->
      <line x1="0" y1="${cy}" x2="${width}" y2="${cy}" stroke="#E8B84B" stroke-opacity="0.09" stroke-width="1.2"/>
      <line x1="${cx}" y1="0" x2="${cx}" y2="${height}" stroke="#E8B84B" stroke-opacity="0.08" stroke-width="1.2"/>
      ${ticks}
      ${roseMarkup}
      <!-- Corner editorial brass registration ticks -->
      <path d="M 44 44 L 82 44 M 44 44 L 44 82" stroke="#E8B84B" stroke-opacity="0.24" stroke-width="2" fill="none"/>
      <path d="M ${width - 44} 44 L ${width - 82} 44 M ${width - 44} 44 L ${width - 44} 82" stroke="#E8B84B" stroke-opacity="0.24" stroke-width="2" fill="none"/>
      <rect width="${width}" height="${height}" filter="url(#grain)" opacity="0.9"/>
    </svg>
  `;
}

function phoneDeviceMarkup({ screenUrl, screenW, screenH, showDynamicIsland = true, extraStyle = "", extruded3d = false }) {
  const bezelPad = Math.round(screenW * 0.023);
  const outerW = screenW + bezelPad * 2;
  const outerH = screenH + bezelPad * 2;
  const outerR = Math.round(screenW * 0.108);
  const innerR = Math.round(screenW * 0.088);

  const diW = Math.round(screenW * 0.285);
  const diH = Math.round(screenH * 0.0383);
  const diTop = Math.round(screenH * 0.0148);
  const diLeft = Math.round((screenW - diW) / 2);

  const shadow3d = extruded3d
    ? `-16px 20px 0 #04080d, -18px 22px 0 rgba(232,184,75,0.20), 0 44px 105px rgba(0, 0, 0, 0.82), 0 -8px 64px rgba(232, 184, 75, 0.16)`
    : `0 42px 96px rgba(0, 0, 0, 0.80), 0 -10px 58px rgba(232, 184, 75, 0.15), 0 0 90px rgba(20, 82, 102, 0.34)`;

  return `
    <div class="device-shell" style="
      width:${outerW}px;
      height:${outerH}px;
      border-radius:${outerR}px;
      padding:${bezelPad}px;
      background: linear-gradient(155deg, #4b6778 0%, #1d2e3b 28%, #0d161e 65%, #3c5463 100%);
      box-shadow: ${shadow3d};
      ${extraStyle}
    ">
      <div style="
        width:100%;
        height:100%;
        border-radius:${outerR - 3}px;
        background:#04070b;
        padding:${Math.max(4, Math.round(bezelPad * 0.72))}px;
        box-sizing:border-box;
        box-shadow: inset 0 0 0 1.5px rgba(255,255,255,0.08);
        position:relative;
      ">
        <div style="
          width:100%;
          height:100%;
          border-radius:${innerR}px;
          overflow:hidden;
          position:relative;
          background:#0b1722;
          box-shadow: inset 0 0 0 1px rgba(255,255,255,0.06);
        ">
          <img src="${screenUrl}" style="width:100%; height:100%; object-fit:cover; display:block;" />
          ${
            showDynamicIsland
              ? `<div style="
                  position:absolute;
                  top:${diTop}px;
                  left:${diLeft}px;
                  width:${diW}px;
                  height:${diH}px;
                  border-radius:999px;
                  background:#000000;
                  box-shadow: inset 0 0 0 1px rgba(255,255,255,0.06);
                "></div>`
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

function ipadDeviceMarkup({ screenUrl, screenW, screenH, extraStyle = "", extruded3d = false }) {
  const bezelPad = Math.round(screenW * 0.019);
  const outerW = screenW + bezelPad * 2;
  const outerH = screenH + bezelPad * 2;
  const outerR = Math.round(screenW * 0.036);
  const innerR = Math.round(screenW * 0.022);

  const shadow3d = extruded3d
    ? `-16px 20px 0 #04080d, -18px 22px 0 rgba(232,184,75,0.20), 0 46px 110px rgba(0, 0, 0, 0.82), 0 -8px 68px rgba(232, 184, 75, 0.16)`
    : `0 44px 100px rgba(0, 0, 0, 0.80), 0 -10px 64px rgba(232, 184, 75, 0.15), 0 0 96px rgba(20, 82, 102, 0.34)`;

  return `
    <div class="device-shell" style="
      width:${outerW}px;
      height:${outerH}px;
      border-radius:${outerR}px;
      padding:${bezelPad}px;
      background: linear-gradient(155deg, #4b6778 0%, #1c2c39 30%, #0d161e 66%, #3c5463 100%);
      box-shadow: ${shadow3d};
      ${extraStyle}
    ">
      <div style="
        width:100%;
        height:100%;
        border-radius:${outerR - 3}px;
        background:#05080d;
        padding:${Math.max(6, Math.round(bezelPad * 0.74))}px;
        box-sizing:border-box;
        box-shadow: inset 0 0 0 1.5px rgba(255,255,255,0.08);
      ">
        <div style="
          width:100%;
          height:100%;
          border-radius:${innerR}px;
          overflow:hidden;
          position:relative;
          background:#0b1722;
          box-shadow: inset 0 0 0 1px rgba(255,255,255,0.06);
        ">
          <img src="${screenUrl}" style="width:100%; height:100%; object-fit:cover; display:block;" />
        </div>
      </div>
    </div>
  `;
}

function buildHtml({ device, locale, shot, baseUrl }) {
  const isIphone = device === "iphone";
  const W = isIphone ? 1320 : 2064;
  const H = isIphone ? 2868 : 2752;
  const locDir = COPY[locale].localeDir;
  const deviceDir = isIphone ? "iphone-6.9" : "ipad-13";

  const rawUrl = (file) => `${baseUrl}/marketing/app-store/screenshots/${locDir}/${deviceDir}/${file}`;
  const extractedUrl = (file) => `${baseUrl}/marketing/app-store/extracted/${file}`;

  const isPanoLeft = shot.kind === "pano-left";
  const isPanoRight = shot.kind === "pano-right";
  const isPano = isPanoLeft || isPanoRight;

  // Seamless panoramic coordinates across Frame 1 (offset 0) & Frame 2 (offset -W)
  const panoOffsetX = isPanoRight ? -W : 0;
  const glowCenterX = isPano
    ? (isIphone ? 1240 : 1960) + panoOffsetX
    : Math.round(W * 0.5);
  const glowCenterY = isPano
    ? Math.round(H * 0.63)
    : Math.round(H * (isIphone ? 0.56 : 0.57));

  const chartCx = isPano
    ? (isIphone ? 1320 : 2064) + panoOffsetX
    : Math.round(W * 0.5 + (shot.index - 5) * 90);
  const chartCy = isPano ? Math.round(H * 0.58) : Math.round(H * 0.56);

  const chartMarkup = engravedChartSvg({
    width: W,
    height: H,
    cx: chartCx,
    cy: chartCy,
    scale: isIphone ? 1 : 1.24,
    showRose: isPanoRight,
    roseX: isIphone ? 955 : 1520,
    roseY: isIphone ? 1480 : 1490,
  });

  // Header Typography
  let headerHtml = "";
  if (isPanoLeft) {
    const titleSize = isIphone ? 106 : 114;
    const padX = isIphone ? 102 : 144;
    const padTop = isIphone ? 128 : 132;
    const linesHtml = shot.titleLines
      .map((line, idx) => {
        const isLast = shot.highlightLastLine && idx === shot.titleLines.length - 1;
        const colorStyle = isLast
          ? "background: linear-gradient(92deg, #F6DDA0 0%, #E8B84B 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;"
          : "color: #F7F3EB;";
        return `<div style="${colorStyle}">${line}</div>`;
      })
      .join("");

    headerHtml = `
      <div style="position:absolute; top:${padTop}px; left:${padX}px; right:${padX}px; z-index:20; text-align:left;">
        <div class="eyebrow-pill" style="margin-bottom:26px;">
          <span class="diamond">✦</span>
          <span>${shot.eyebrow}</span>
        </div>
        <div style="
          font-size:${titleSize}px;
          font-weight:800;
          line-height:1.06;
          letter-spacing:-0.028em;
          filter: drop-shadow(0 8px 28px rgba(0,0,0,0.48));
        ">
          ${linesHtml}
        </div>
      </div>
    `;
  } else {
    const lineCount = shot.titleLines.length;
    const maxChars = Math.max(...shot.titleLines.map((l) => l.length));
    let titleSize = isIphone
      ? lineCount === 1
        ? 88
        : 82
      : lineCount === 1
        ? 92
        : 84;
    if (isIphone && maxChars >= 19) titleSize = 74;
    if (isIphone && maxChars >= 22) titleSize = 68;

    const subSize = isIphone ? 43 : 45;
    const topPos = isPanoRight
      ? isIphone ? 140 : 132
      : isIphone
        ? lineCount === 1 ? 156 : 124
        : lineCount === 1 ? 120 : 96;

    const badgesHtml = shot.badges
      ? `<div style="display:flex; align-items:center; justify-content:center; gap:18px; margin-top:32px;">
           ${shot.badges
             .map(
               (b) => `<div style="
                 padding:12px 26px;
                 border-radius:999px;
                 background:rgba(19, 45, 62, 0.62);
                 border:1.5px solid rgba(232, 184, 75, 0.36);
                 color:#F3EAD8;
                 font-size:${isIphone ? 30 : 32}px;
                 font-weight:600;
                 letter-spacing:-0.005em;
                 box-shadow: 0 10px 28px rgba(0,0,0,0.35);
               "><span style="color:#E8B84B; margin-right:10px;">✦</span>${b}</div>`
             )
             .join("")}
         </div>`
      : "";

    headerHtml = `
      <div style="position:absolute; top:${topPos}px; left:72px; right:72px; z-index:20; text-align:center;">
        <div class="eyebrow-pill" style="margin:0 auto 22px auto;">
          <span class="diamond">✦</span>
          <span>${shot.eyebrow}</span>
        </div>
        <div style="
          color:#F7F3EB;
          font-size:${titleSize}px;
          font-weight:800;
          line-height:1.08;
          letter-spacing:-0.026em;
          text-shadow: 0 8px 30px rgba(0,0,0,0.50);
        ">
          ${shot.titleLines.map((l) => `<div>${l}</div>`).join("")}
        </div>
        ${
          shot.subtitle
            ? `<div style="
                margin-top:${lineCount === 1 ? 22 : 18}px;
                color:#9AB8C8;
                font-size:${subSize}px;
                font-weight:500;
                line-height:1.24;
                letter-spacing:-0.01em;
              ">${shot.subtitle}</div>`
            : ""
        }
        ${badgesHtml}
      </div>
    `;
  }

  // Device placement
  let deviceHtml = "";
  if (isPano) {
    if (isIphone) {
      const screenW = 1180;
      const screenH = Math.round(screenW * (2868 / 1320)); // 2564
      const bezelPad = Math.round(screenW * 0.023);
      const outerW = screenW + bezelPad * 2;
      const outerH = screenH + bezelPad * 2;
      // Unified center across 2640x2868 dual frame
      const panoCx = 1095;
      const panoCy = 1915;
      const left = Math.round(panoCx - outerW / 2 + panoOffsetX);
      const top = Math.round(panoCy - outerH / 2);

      deviceHtml = phoneDeviceMarkup({
        screenUrl: rawUrl(shot.screen),
        screenW,
        screenH,
        showDynamicIsland: true,
        extruded3d: true,
        extraStyle: `position:absolute; left:${left}px; top:${top}px; transform: rotate(-16deg); transform-origin: center center; z-index:10;`,
      });
    } else {
      const screenW = 1940;
      const screenH = Math.round(screenW * (2752 / 2064)); // 2587
      const bezelPad = Math.round(screenW * 0.019);
      const outerW = screenW + bezelPad * 2;
      const outerH = screenH + bezelPad * 2;
      // Unified center across 4128x2752 dual frame
      const panoCx = 1900;
      const panoCy = 1910;
      const left = Math.round(panoCx - outerW / 2 + panoOffsetX);
      const top = Math.round(panoCy - outerH / 2);

      deviceHtml = ipadDeviceMarkup({
        screenUrl: rawUrl(shot.screen),
        screenW,
        screenH,
        extruded3d: true,
        extraStyle: `position:absolute; left:${left}px; top:${top}px; transform: rotate(-12.5deg); transform-origin: center center; z-index:10;`,
      });
    }
  } else if (shot.kind === "upright") {
    if (isIphone) {
      const screenW = 994;
      const screenH = Math.round(screenW * (2868 / 1320)); // 2160
      const bezelPad = Math.round(screenW * 0.023);
      const outerW = screenW + bezelPad * 2;
      const left = Math.round((W - outerW) / 2);
      const top = 602;
      deviceHtml = phoneDeviceMarkup({
        screenUrl: rawUrl(shot.screen),
        screenW,
        screenH,
        showDynamicIsland: true,
        extraStyle: `position:absolute; left:${left}px; top:${top}px; z-index:10;`,
      });
    } else {
      const screenW = 1608;
      const screenH = Math.round(screenW * (2752 / 2064)); // 2144
      const bezelPad = Math.round(screenW * 0.019);
      const outerW = screenW + bezelPad * 2;
      const left = Math.round((W - outerW) / 2);
      const top = 496;
      deviceHtml = ipadDeviceMarkup({
        screenUrl: rawUrl(shot.screen),
        screenW,
        screenH,
        extraStyle: `position:absolute; left:${left}px; top:${top}px; z-index:10;`,
      });
    }
  } else if (shot.kind === "live") {
    if (isIphone) {
      const screenW = 994;
      const screenH = 2154;
      const bezelPad = Math.round(screenW * 0.023);
      const outerW = screenW + bezelPad * 2;
      const left = Math.round((W - outerW) / 2);
      const top = 602;
      deviceHtml = phoneDeviceMarkup({
        screenUrl: extractedUrl(shot.livePhoneScreen),
        screenW,
        screenH,
        showDynamicIsland: true,
        extraStyle: `position:absolute; left:${left}px; top:${top}px; z-index:10;`,
      });
    } else {
      // iPad Shot 8: Host iPad Pro on the left-back + companion player iPhone with QR sheet in foreground-right
      const padW = 1350;
      const padH = Math.round(padW * (2752 / 2064)); // 1800
      const phoneW = 790;
      const phoneH = Math.round(phoneW * (2154 / 994)); // 1712

      const padMarkup = ipadDeviceMarkup({
        screenUrl: rawUrl(shot.hostPadScreen),
        screenW: padW,
        screenH: padH,
        extraStyle: `position:absolute; left:116px; top:590px; z-index:9; opacity:0.94;`,
      });
      const phoneMarkup = phoneDeviceMarkup({
        screenUrl: extractedUrl(shot.livePhoneScreen),
        screenW: phoneW,
        screenH: phoneH,
        showDynamicIsland: true,
        extraStyle: `position:absolute; right:124px; top:790px; z-index:14; box-shadow: -24px 28px 90px rgba(0,0,0,0.88), 0 36px 90px rgba(0,0,0,0.82), 0 -6px 48px rgba(232,184,75,0.18);`,
      });
      deviceHtml = padMarkup + phoneMarkup;
    }
  }

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${W}px;
      height: ${H}px;
      overflow: hidden;
      background: #050E15;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .canvas {
      position: relative;
      width: ${W}px;
      height: ${H}px;
      overflow: hidden;
      background: linear-gradient(180deg, #040B11 0%, #07141F 26%, #091D2B 64%, #050E15 100%);
    }
    .petrol-aura {
      position: absolute;
      inset: 0;
      background:
        radial-gradient(960px 880px at ${glowCenterX}px ${glowCenterY}px, rgba(22, 82, 102, 0.66) 0%, rgba(13, 45, 61, 0.34) 54%, rgba(5, 14, 21, 0) 100%),
        radial-gradient(720px 440px at ${glowCenterX}px ${Math.round(glowCenterY - H * 0.22)}px, rgba(232, 184, 75, 0.19) 0%, rgba(232, 184, 75, 0.05) 56%, rgba(5, 14, 21, 0) 100%);
      pointer-events: none;
    }
    .chart-svg {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 2;
    }
    .top-vignette {
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 560px;
      background: linear-gradient(180deg, rgba(3, 9, 14, 0.72) 0%, rgba(3, 9, 14, 0) 100%);
      pointer-events: none;
      z-index: 3;
    }
    .eyebrow-pill {
      display: inline-flex;
      align-items: center;
      gap: 11px;
      padding: 10px 24px;
      border-radius: 999px;
      background: rgba(232, 184, 75, 0.11);
      border: 1.5px solid rgba(232, 184, 75, 0.36);
      color: #E8B84B;
      font-size: ${isIphone ? 23 : 25}px;
      font-weight: 700;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
    }
    .eyebrow-pill .diamond {
      font-size: ${isIphone ? 19 : 21}px;
      line-height: 1;
      opacity: 0.9;
    }
  </style>
</head>
<body>
  <div class="canvas">
    <div class="petrol-aura"></div>
    ${chartMarkup}
    <div class="top-vignette"></div>
    ${headerHtml}
    ${deviceHtml}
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
    for (const device of ["iphone", "ipad"]) {
      const W = device === "iphone" ? 1320 : 2064;
      const H = device === "iphone" ? 2868 : 2752;
      const folderBase =
        device === "iphone"
          ? "Skull Ledger App Store Screenshots iPhone"
          : "Skull Ledger App Store Screenshots iPad";

      const context = await browser.newContext({
        viewport: { width: W, height: H },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();

      for (const locale of ["en", "fr"]) {
        const outDir = join(PROJECT_ROOT, folderBase, locale, "App Store (iOS)");
        mkdirSync(outDir, { recursive: true });

        for (const shot of COPY[locale].shots) {
          const html = buildHtml({ device, locale, shot, baseUrl });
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
          const outFile = join(outDir, `ios_1_${shot.index}.jpg`);
          await page.screenshot({
            path: outFile,
            type: "jpeg",
            quality: 95,
            fullPage: false,
          });
          console.log(`Rendered ${device} [${locale}] -> ios_1_${shot.index}.jpg (${W}x${H})`);
        }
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

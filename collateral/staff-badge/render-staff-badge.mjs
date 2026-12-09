// Event Staff badge — co-branded College Flag Showcase Series + International
// Superflag Invitational (Dallas weekend, Dec 11–13, 2026). ONE design for
// every staff member (no names, no write-in line); the shop prints as many
// as needed. Base colors black + Superflag red (#E50914), not series pink
// (founder, Dec 9 2026); the series logo itself stays as-is.
//
// Fold-over format, same as the coach credentials: 4 x 12 in trim, folds to
// 4 x 6. Front panel (bottom) + back panel (top, upside down so it reads
// right after folding). Back carries two QR codes (founder, Dec 9 2026):
//   Field Map  → 5v5sports.com field map PDF  (qr-field-map.svg)
//   Schedule   → zortssports.com tournament   (qr-schedule.svg)
// QR SVGs are generated + decode-verified separately (see README note in
// the commit); regenerate them if a link changes.
//
// Output (collateral/staff-badge/):
//   staff-badge-print-ready.pdf  one page: trim + 0.125in bleed + 0.25in slug
//                                with crop marks and fold marks (TrimBox /
//                                BleedBox set by set-boxes.py)
//   staff-badge-preview.png      full fold-over preview
// Usage (repo root): node collateral/staff-badge/render-staff-badge.mjs

import { writeFileSync, unlinkSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const { chromium } = await import("playwright").catch(() =>
  import("/opt/node22/lib/node_modules/playwright/index.mjs"),
);
const f = (p) => pathToFileURL(join(root, p)).href;

const css = `
@font-face{font-family:"BSD";src:url(${f("collateral/fonts/big-shoulders.woff2")}) format("woff2");font-weight:100 900}
@font-face{font-family:"Archivo";src:url(${f("collateral/fonts/archivo.woff2")}) format("woff2");font-weight:100 900}
@font-face{font-family:"JBM";src:url(${f("collateral/fonts/jetbrains-mono.woff2")}) format("woff2");font-weight:100 900}
@page{size:4.75in 12.75in;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:#FFFFFF}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:"Archivo",sans-serif;color:#0A0A0B}
.sheet{position:relative;width:4.75in;height:12.75in;overflow:hidden;background:#FFFFFF}
.badge{position:absolute;left:.25in;top:.25in;width:4.25in;height:12.25in;overflow:hidden;background:#FFFFFF}
.panel{position:absolute;left:0;width:4.25in;height:6.125in;overflow:hidden;background:#FFFFFF}
.panel.top{top:0;transform:rotate(180deg)}
.panel.bottom{top:6.125in}
/* panel coords: y=0 is the fold; trim at 6in; bleed to 6.125in */
.panel > *{position:absolute}
.yards{inset:0;background:repeating-linear-gradient(to bottom,transparent 0,transparent .52in,rgba(10,10,11,.05) .52in,rgba(10,10,11,.05) .535in)}
.hdr{left:0;right:0;top:0;height:2.3in;background:#0A0A0B}
.logos{left:0;right:0;display:flex;align-items:center;justify-content:center;gap:.26in}
.logos .cfs{width:1in;height:1in}
.logos .sf{width:1.62in;height:auto}
.logos .div{width:2px;height:.8in;background:#D9D4D8}
.ev{left:.375in;right:.375in;text-align:center;font-family:"JBM",monospace;font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-size:9.2pt;line-height:1.7;color:#0A0A0B}
.ev .p{color:#0A0A0B}
.ev .r{color:#E50914}
.write{left:.575in;right:.575in}
.write .ln{border-bottom:2px solid rgba(10,10,11,.5);height:.45in;position:relative}
.write .ln span{position:absolute;left:0;bottom:-.2in;font-family:"JBM",monospace;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:#77727A}
.band{left:0;right:0;top:3.2in;height:2.925in;background:#E50914;display:flex;align-items:flex-start;justify-content:center;padding-top:.42in;text-align:center}
.band span{font-family:"BSD",sans-serif;font-weight:800;text-transform:uppercase;font-size:74pt;line-height:.86;letter-spacing:.04em;color:#FFFFFF}
.big{left:0;right:0;text-align:center;font-family:"BSD",sans-serif;font-weight:800;text-transform:uppercase;line-height:.9}
/* back */
.title{left:0;right:0;text-align:center;font-family:"BSD",sans-serif;font-weight:800;text-transform:uppercase;font-size:27pt;line-height:.95}
.title em{font-style:normal;color:#E50914}
.sub{left:0;right:0;text-align:center;font-family:"JBM",monospace;font-weight:700;font-size:7.5pt;letter-spacing:.14em;text-transform:uppercase;color:#77727A}
.qrs{left:.375in;right:.375in;display:flex;justify-content:space-between}
.q{width:1.66in;display:flex;flex-direction:column;align-items:center;text-align:center}
.q h3{font-family:"BSD",sans-serif;font-weight:800;text-transform:uppercase;font-size:19pt;line-height:1;margin-bottom:.08in}
.q .box{width:1.66in;height:1.66in;padding:.09in;background:#FFFFFF;border:3px solid #0A0A0B}
.q .box img{width:100%;height:100%;display:block}
.q p{margin-top:.07in;font-family:"JBM",monospace;font-weight:700;font-size:6.5pt;letter-spacing:.1em;text-transform:uppercase;color:#5C5A5E;line-height:1.4}
.ftr{left:0;right:0;top:4.75in;height:1.375in;background:#0A0A0B}
/* print marks (in the slug) */
.mk{position:absolute;background:#000}
.fold{position:absolute;left:.25in;width:4.25in;top:6.375in;border-top:1px dotted rgba(10,10,11,.35);z-index:5}
`;

// light-background logos: series logo-light-bg.png; Superflag logo with its
// white parts turned brand black (superflag-on-light.png, made from
// public/superflag.png; red kept), since the badge has no dark block.
const CFS = f("public/logo-light-bg.png");
const SF = pathToFileURL(join(here, "superflag-on-light.png")).href;
const QR_MAP = pathToFileURL(join(here, "qr-field-map.svg")).href;
const QR_SCHED = pathToFileURL(join(here, "qr-schedule.svg")).href;

const logos = (top, cfs = 0.95, sf = 1.24) => // superflag.png is 374px wide: 1.24in keeps it at 300 ppi
  `<div class="logos" style="top:${top}in"><img class="cfs" style="width:${cfs}in;height:${cfs}in" src="${CFS}" alt="" /><span class="div"></span><img class="sf" style="width:${sf}in" src="${SF}" alt="" /></div>`;

const front = `<div class="panel bottom">
  <div class="yards"></div>
  ${logos(0.72, 1.1, 1.24)}
  <p class="ev" style="top:2.12in"><span class="p">College Flag Showcase &ndash; Dallas</span><br><span class="r">International Superflag Invitational</span><br>Dec 11&ndash;13, 2026 &middot; McKinney, TX</p>
  <div class="band"><span>Event<br>Staff</span></div>
</div>`;

const back = `<div class="panel top">
  <div class="yards"></div>
  <p class="title" style="top:.62in">Staff <em>Quick Links</em></p>
  <p class="sub" style="top:1.06in">Scan with your phone camera</p>
  <div class="qrs" style="top:1.42in">
    <div class="q"><h3>Field Map</h3><div class="box"><img src="${QR_MAP}" alt="" /></div><p>Venue field map<br>(PDF)</p></div>
    <div class="q"><h3>Schedule</h3><div class="box"><img src="${QR_SCHED}" alt="" /></div><p>Game schedule<br>on Zorts</p></div>
  </div>
  ${logos(5.02, 0.78, 1.2)}
</div>`;

// crop marks at the trim (badge trim = 0.375in inset from the sheet on
// left/right/top/bottom), fold marks at the middle; all inside the 0.25in slug
const L = 0.2, G = 0.03; // mark length / gap from the bleed edge (in)
const W = 4.75, H = 12.75, tx0 = 0.375, tx1 = W - 0.375, ty0 = 0.375, ty1 = H - 0.375, fy = H / 2;
const v = (x, y) => `<i class="mk" style="left:${x - 0.0035}in;top:${y}in;width:.007in;height:${L}in"></i>`;
const h = (x, y) => `<i class="mk" style="left:${x}in;top:${y - 0.0035}in;width:${L}in;height:.007in"></i>`;
const marks = [
  v(tx0, 0.25 - G - L), v(tx1, 0.25 - G - L), v(tx0, H - 0.25 + G), v(tx1, H - 0.25 + G),
  h(0.25 - G - L, ty0), h(0.25 - G - L, ty1), h(W - 0.25 + G, ty0), h(W - 0.25 + G, ty1),
  `<i class="mk" style="left:${0.25 - G - L}in;top:${fy}in;width:${L}in;height:0;background:none;border-top:.007in dashed #000"></i>`,
  `<i class="mk" style="left:${W - 0.25 + G}in;top:${fy}in;width:${L}in;height:0;background:none;border-top:.007in dashed #000"></i>`,
].join("");

const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body>
<div class="sheet"><div class="badge">${back}${front}</div><div class="fold"></div>${marks}</div></body></html>`;

const tmp = join(here, ".tmp-staff.html");
writeFileSync(tmp, html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 456, height: 1224 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(tmp).href, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
await page.pdf({ path: join(here, "staff-badge-print-ready.pdf"), width: "4.75in", height: "12.75in", printBackground: true });
await (await page.$(".sheet")).screenshot({ path: join(here, "staff-badge-preview.png") });
await browser.close();
unlinkSync(tmp);
console.log("rendered staff-badge-print-ready.pdf + staff-badge-preview.png");

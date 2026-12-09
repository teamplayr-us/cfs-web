// College coach credentials — 4x6 in vertical PVC cards, lanyard clips
// through a punched slot at the top center (keep that zone clear).
//
// Print spec: 4" x 6" trim + 0.125" bleed on every side (4.25" x 6.25"
// pages). Fronts are one page per coach (plus blank write-in cards);
// the back is a single shared page.
//
// Usage (from the repo root):
//   node collateral/coach-credentials/render-coach-credentials.mjs coaches.json
// coaches.json: [{ "first","last","title","program","division","role","logo" }]
//   (logo is ignored: founder prefers the program name large, Dec 2 2026)
// Back carries the weekend agenda (times from lib/coachRsvp.ts RSVP_EVENTS;
// The back carries a QR code (qr-dallas-weekend.svg) to /colleges/dallas
// (field map + weekend agenda). qr-coaches.svg is kept but no longer printed,
// the coach hub; email sign-in) — regenerate the SVG if that URL changes.
// Outputs (collateral/coach-credentials/):
//   coach-credentials-fronts.pdf, coach-credentials-back.pdf,
//   preview-*.png (first few fronts + back, for review)
// Facts: event/date/venue/times from data/events.ts + agents/SUPPORT.md.

import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const { chromium } = await import("playwright").catch(() =>
  import("/opt/node22/lib/node_modules/playwright/index.mjs"),
);

const coaches = JSON.parse(readFileSync(resolve(process.argv[2]), "utf8"));
const BLANKS = Number(process.env.BLANKS ?? 0); // write-in cards replaced by "Coach" cards (Dec 9)
const esc = (s) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const css = `
@font-face{font-family:"BSD";src:url(${pathToFileURL(join(root, "collateral/fonts/big-shoulders.woff2"))}) format("woff2");font-weight:100 900}
@font-face{font-family:"Archivo";src:url(${pathToFileURL(join(root, "collateral/fonts/archivo.woff2"))}) format("woff2");font-weight:100 900}
@font-face{font-family:"JBM";src:url(${pathToFileURL(join(root, "collateral/fonts/jetbrains-mono.woff2"))}) format("woff2");font-weight:100 900}
@page{size:4.25in 6.25in;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:#FFFFFF}
body{-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:"Archivo",sans-serif;color:#0A0A0B}
.card{width:4.25in;height:6.25in;position:relative;overflow:hidden;background:#FFFFFF;page-break-after:always;break-after:page}
.card:last-child{page-break-after:auto;break-after:auto}
.yards{position:absolute;inset:0;background:repeating-linear-gradient(to bottom,transparent 0,transparent .52in,rgba(10,10,11,.05) .52in,rgba(10,10,11,.05) .535in)}
.glow{position:absolute;left:50%;top:2.6in;width:5in;height:3.2in;transform:translate(-50%,-50%);background:radial-gradient(ellipse at center,rgba(255,45,142,.08) 0%,rgba(255,45,142,.025) 45%,transparent 72%)}
/* trim box = 0.125in inset; content stays 0.25in inside trim (0.375in from page edge) */
.safe{position:absolute;left:.375in;right:.375in;top:.375in;bottom:.375in;display:flex;flex-direction:column;align-items:center;text-align:center}
/* lanyard slot keep-out: standard 1/2 x 1/8in slot sits ~1/4in below trim,
   so content starts 0.5in below trim (0.25 safe + 0.25 zone) */
.slotzone{height:.25in;flex-shrink:0}
/* fronts: content stops clear of the 1.02in pink band */
.safe.f{bottom:1.14in}
.head{display:flex;flex-direction:column;align-items:center;gap:.08in;flex-shrink:0}
.head img{width:1in;height:1in}
.head .ev{text-align:center;padding-left:.12em;font-family:"JBM",monospace;font-weight:700;text-transform:uppercase;letter-spacing:.12em;font-size:8.5pt;line-height:1.35;color:#0A0A0B}
.head .ev span{color:#FF2D8E}
.mid{flex:1;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-top:.18in}
.prog{font-family:"BSD",sans-serif;font-weight:800;text-transform:uppercase;font-size:38pt;line-height:.92;letter-spacing:.01em;color:#FF2D8E;max-width:3.4in;text-wrap:balance}
.rule{width:.9in;height:3px;background:rgba(10,10,11,.25);margin:.2in 0 .18in}
.first{font-family:"BSD",sans-serif;font-weight:800;text-transform:uppercase;font-size:46pt;line-height:.9;letter-spacing:.005em;white-space:nowrap}
.last{font-family:"BSD",sans-serif;font-weight:800;text-transform:uppercase;font-size:31pt;line-height:.95;color:#0A0A0B;white-space:nowrap}
.title{margin-top:.12in;font-family:"Archivo",sans-serif;font-weight:700;font-size:11pt;color:#5C5A5E}
.band{position:absolute;left:0;right:0;bottom:0;height:1.02in;background:#FF2D8E;display:flex;align-items:center;justify-content:center;gap:.16in}
.band .role{font-family:"BSD",sans-serif;font-weight:800;text-transform:uppercase;font-size:27pt;letter-spacing:.06em;color:#0A0A0B;padding-bottom:.125in}
.band .div{font-family:"JBM",monospace;font-weight:700;font-size:9pt;letter-spacing:.12em;text-transform:uppercase;color:#FF2D8E;background:#0A0A0B;padding:.05in .09in;margin-bottom:.125in}
.write{margin-top:.25in;width:3.1in;display:flex;flex-direction:column;gap:.22in}
.write .ln{border-bottom:2px solid rgba(10,10,11,.5);height:.42in;position:relative}
.write .ln span{position:absolute;left:0;bottom:-.2in;font-family:"JBM",monospace;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:#77727A}
/* fold-over: agenda panel (upside down) above the name panel, fold at the top */
.fold{width:4.25in;height:12.25in;position:relative;overflow:hidden;background:#FFFFFF;page-break-after:always;break-after:page}
.fold .card{page-break-after:auto;break-after:auto}
.fold .panel{position:absolute;left:0;width:4.25in;height:6.125in;overflow:hidden}
.fold .panel.top{top:0;transform:rotate(180deg)}
.fold .panel.bottom{top:6.125in}
.fold .inner{position:absolute;left:0;top:-.125in}
/* printed fold line, right on the crease */
.fold::after{content:"";position:absolute;left:0;right:0;top:6.125in;border-top:1px dotted rgba(10,10,11,.35);z-index:5}
/* back */
.back .safe{justify-content:flex-start}
.back h2{margin-top:.1in;font-family:"BSD",sans-serif;font-weight:800;text-transform:uppercase;font-size:26pt;line-height:.95}
.back h2 em{font-style:normal;color:#FF2D8E}
.back .sub{margin-top:.08in;font-family:"JBM",monospace;font-weight:700;font-size:8pt;letter-spacing:.14em;text-transform:uppercase;color:#77727A}
.sched{margin-top:.16in;width:100%;text-align:left;border-top:2px solid rgba(10,10,11,.14)}
.sched .row{padding:.08in 0;border-bottom:2px solid rgba(10,10,11,.14)}
.sched .d{font-family:"JBM",monospace;font-weight:700;font-size:8pt;letter-spacing:.12em;text-transform:uppercase;color:#FF2D8E}
.sched .e{margin-top:.03in;font-family:"Archivo",sans-serif;font-weight:700;font-size:11pt;color:#0A0A0B}
.sched .w{font-family:"Archivo",sans-serif;font-size:9pt;color:#5C5A5E}
.back .note{margin-top:.09in;font-family:"Archivo",sans-serif;font-size:9pt;line-height:1.45;color:#5C5A5E}
.back .note b{color:#0A0A0B}
.back .sched .row{padding:.065in 0}
.scan{margin-top:.2in;display:flex;justify-content:center}
.scan .qr{width:2.15in;height:2.15in;padding:.12in;background:#FFFFFF;border:3px solid #0A0A0B}
.scan .qr img{width:100%;height:100%;display:block}
.scan-k{margin-top:.14in;font-family:"JBM",monospace;font-weight:700;font-size:8.5pt;letter-spacing:.12em;text-transform:uppercase;color:#FF2D8E}
.scan-u{margin-top:.04in;font-family:"Archivo",sans-serif;font-weight:700;font-size:9.5pt;color:#0A0A0B}
.app{margin:auto 0;width:100%;display:flex;justify-content:center}
.app .qr{flex-shrink:0;width:2.1in;height:2.1in;background:#F7F5F6;padding:.14in;border-radius:.1in}
.app .qr img{width:100%;height:100%;display:block}
.app .k{font-family:"JBM",monospace;font-weight:700;font-size:8pt;letter-spacing:.12em;text-transform:uppercase;color:#FF2D8E}
.app .e{margin-top:.03in;font-family:"Archivo",sans-serif;font-weight:700;font-size:11pt;line-height:1.2;color:#F7F5F6}
.app .w{margin-top:.04in;font-family:"Archivo",sans-serif;font-size:8.5pt;line-height:1.35;color:#B9B3BB}
.back .foot{margin-top:auto;padding-top:.12in;font-family:"JBM",monospace;font-weight:700;font-size:8pt;letter-spacing:.16em;text-transform:uppercase;color:#F7F5F6}
`;

const head = `<div class="head"><img src="${pathToFileURL(join(root, "public/logo-light-bg.png"))}" alt="" /><p class="ev">College Flag Showcase<br><span>Dallas</span> &middot; Dec 11&ndash;13, 2026</p></div>`;

function front(c) {
  // Optional per-card fields: program "" hides the program line + rule;
  // last "" leaves just the first line (e.g. "Coach"); role overrides the
  // band label (default "College Coach"), e.g. "Event Staff", "Coaching Staff".
  const p = (c.program ?? "").length;
  const progSize = p > 30 ? ' style="font-size:30pt"' : p > 22 ? ' style="font-size:34pt"' : "";
  const lastSize = (c.last ?? "").length > 12 ? ' style="font-size:25pt"' : "";
  const firstSize = c.first.length > 9 ? ' style="font-size:38pt"' : "";
  const prog = p ? `<p class="prog"${progSize}>${esc(c.program)}</p><span class="rule"></span>` : "";
  return `<section class="card"><div class="yards"></div><div class="glow"></div><div class="safe f">
  <div class="slotzone"></div>${head}
  <div class="mid">${prog}
  <p class="first"${firstSize}>${esc(c.first)}</p>${c.last ? `<p class="last"${lastSize}>${esc(c.last)}</p>` : ""}
  ${c.title ? `<p class="title">${esc(c.title)}</p>` : ""}</div>
  </div><div class="band"><span class="role">${esc(c.role || "College Coach")}</span>${c.division ? `<span class="div">${esc(c.division)}</span>` : ""}</div></section>`;
}

function blank() {
  return `<section class="card"><div class="yards"></div><div class="glow"></div><div class="safe f">
  <div class="slotzone"></div>${head}
  <div class="write" style="margin-top:.55in"><div class="ln"><span>Name</span></div><div class="ln"><span>Title</span></div><div class="ln"><span>Program</span></div></div>
  </div><div class="band"><span class="role">College Coach</span></div></section>`;
}

const QR = pathToFileURL(join(here, "qr-dallas-weekend.svg"));
const back = `<section class="card back"><div class="yards"></div><div class="glow"></div><div class="safe">
  <div class="slotzone"></div>${head}
  <h2 style="margin-top:.16in">Field Map <em>&amp;</em> Agenda</h2>
  <div class="scan"><div class="qr"><img src="${QR}" alt="" /></div></div>
  <p class="scan-k">Scan for the field map and weekend agenda</p>
  <p class="scan-u">collegeflagshowcase.com/colleges/dallas</p>
  <p class="note">This credential gives you <b>sideline access all weekend</b>. Questions on site? Email <b>info@collegeflagshowcase.com</b>.</p>
  </div></section>`;

const doc = (body) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 408, height: 600 }, deviceScaleFactor: 2 });
async function render(html, name, previews) {
  const tmp = join(here, `.tmp-${name}.html`);
  writeFileSync(tmp, html);
  await page.goto(pathToFileURL(tmp).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.pdf({ path: join(here, `${name}.pdf`), width: "4.25in", height: "6.25in", printBackground: true, pageRanges: "" });
  const cards = await page.$$("section.card");
  for (let i = 0; i < Math.min(previews, cards.length); i++)
    await cards[i].screenshot({ path: join(process.env.PREVIEW_DIR || here, `preview-${name}-${i + 1}.png`) });
  unlinkSync(tmp);
  return cards.length;
}
const n = await render(doc(coaches.map(front).join("") + Array(BLANKS).fill(0).map(blank).join("")), "coach-credentials-fronts", 99);
await render(doc(back), "coach-credentials-back", 1);
// Fold-over: one page per badge, 4.25 x 12.25 in (4 x 12 trim + bleed on the
// three outer edges). Single-sided; fold on the line between the panels.
const fold = (cardHtml) =>
  `<section class="fold"><div class="panel top"><div class="inner">${back}</div></div><div class="panel bottom"><div class="inner">${cardHtml}</div></div></section>`;
{
  const html = doc(coaches.map((c) => fold(front(c))).join("") + Array(BLANKS).fill(0).map(() => fold(blank())).join(""))
    .replace("@page{size:4.25in 6.25in;margin:0}", "@page{size:4.25in 12.25in;margin:0}");
  const tmp = join(here, ".tmp-fold.html");
  writeFileSync(tmp, html);
  await page.goto(pathToFileURL(tmp).href, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.pdf({ path: join(here, "credentials-foldover.pdf"), width: "4.25in", height: "12.25in", printBackground: true });
  await (await page.$("section.fold")).screenshot({ path: join(process.env.PREVIEW_DIR || here, "preview-foldover-1.png") });
  unlinkSync(tmp);
}
await browser.close();
console.log(`fronts: ${n} pages (${coaches.length} coaches + ${BLANKS} blank), back: 1 page`);

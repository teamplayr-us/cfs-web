// Scrape the Zorts tournament "Players" list and sync it into the College
// Coach Hub via /api/zorts-sync (see that route for the matching rules).
//
//   ZORTS_USERNAME=… ZORTS_PASSWORD=… CFS_SEND_KEY=<INVITE_SEND_KEY> \
//     node scripts/zorts-roster-sync.cjs [--dry]
//
// Needs Playwright with Chromium. Prints the sync summary as JSON. Roster
// rows contain minors' details: nothing is written to disk.

const { chromium } = require("playwright");

const SITE = process.env.CFS_SITE || "https://www.collegeflagshowcase.com";
const TOURNAMENT = /INT'L SUPERFLAG INVITATIONAL December/;

function field(r, k) {
  const i = r.indexOf(k);
  return i >= 0 ? r[i + 1] || "" : "";
}

function toRow(r) {
  let jersey = field(r, "Jersey #:");
  if (jersey === "Position:") jersey = "";
  let position = field(r, "Position:");
  if (["Athlete:", "Parents:", "Re-invite"].includes(position)) position = "";
  let grade = field(r, "Grade:");
  if (!/^\d+$/.test(grade)) grade = "";
  let guardianName = "";
  let guardianEmail = "";
  const pi = r.indexOf("Parents:");
  if (pi >= 0) {
    guardianName = r[pi + 1] || "";
    const e = r.slice(pi + 1, pi + 5).find((x) => x.includes("@"));
    if (e) guardianEmail = e.replace(/\*$/, "").trim();
  }
  return { name: r[2], team: r[5], grade, dob: field(r, "DOB:"), jersey, position, guardianName, guardianEmail };
}

/** Zorts team names put the team suffix last ("Jr. Stockmen Girl's 18U 5v5
 * Red"); the roster list puts it before the gender ("Jr. Stockmen Red Girl's
 * 18U 5v5"). Return the roster form, which /api/zorts-sync knows. */
function rosterForm(full) {
  const m = full.replace(/\s+/g, " ").trim().match(/^(.*?) ((?:Girl|Boy)'s \d+U) (\S+)(?: (.+))?$/);
  if (!m) return full.replace(/\s+/g, " ").trim();
  return `${m[1]}${m[4] ? ` ${m[4]}` : ""} ${m[2]} ${m[3]}`;
}

/** Every game on the tournament calendar (the session is already inside the
 * tournament after the roster scrape). */
async function scrapeGames(p) {
  await p.goto("https://www.zortssports.com/calendar/index?all=true", { waitUntil: "networkidle", timeout: 60000 });
  // Wait until the game list stops growing (Zorts renders it in pieces).
  let last = -1;
  for (let i = 0; i < 10; i++) {
    await p.waitForTimeout(1500);
    const n = await p.$$eval('span[id^="score_"]', (els) => els.length);
    if (n > 0 && n === last) break;
    last = n;
  }
  const { teams, rows } = await p.evaluate(() => {
    const teams = {};
    for (const s of document.querySelectorAll("select")) {
      const opts = [...s.options];
      if (opts.some((o) => /teamId|^\d{5,}$/.test(o.value) && /Girl's|Boy's/.test(o.text)))
        opts.forEach((o) => /^\d+$/.test(o.value) && (teams[o.value] = o.text.trim()));
    }
    const rows = [];
    let date = "";
    for (const tr of document.querySelectorAll("table tbody tr")) {
      // Date rows: id "newer" for upcoming days, "older" once a day has started.
      if (tr.id === "newer" || tr.id === "older" || (!tr.querySelector('span[id^="score_"]') && /^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day, [A-Z][a-z]+ \d{1,2}$/.test(tr.innerText.replace(/\s+/g, " ").trim()))) {
        date = tr.innerText.replace(/\s+/g, " ").trim();
        continue;
      }
      const td = tr.querySelectorAll("td");
      const score = tr.querySelector('span[id^="score_"]:not([id^="score_spinner"])');
      if (td.length < 5 || !score) continue;
      const links = [...td[0].querySelectorAll('a[href*="teamId="]')].map((a) => ({
        id: (a.getAttribute("href").match(/teamId=(\d+)/) || [])[1] || "",
        name: a.innerText.replace(/\s+/g, " ").trim(),
      }));
      const text = td[0].innerText.replace(/\s+/g, " ").trim();
      rows.push({
        id: score.id.replace("score_", ""),
        date,
        time: (score.innerText.match(/\d{1,2}:\d{2}\s*[AP]M/i) || [""])[0],
        division: td[2].innerText.replace(/\s+/g, " ").trim(),
        field: td[4].innerText.replace(/\s+/g, " ").trim(),
        links,
        text,
      });
    }
    return { teams, rows };
  });
  const MONTHS = { december: 12, january: 1, november: 11 };
  return rows
    .map((r) => {
      const d = r.date.match(/([A-Za-z]+) (\d{1,2})/g) || [];
      const md = (d[d.length - 1] || "").match(/([A-Za-z]+) (\d{1,2})/);
      const t = r.time.match(/(\d{1,2}):(\d{2})\s*([AP]M)/i);
      if (!md || !MONTHS[md[1].toLowerCase()]) return null;
      const pad = (n) => String(n).padStart(2, "0");
      let start = null; // a scored game shows its score instead of its time
      if (t) {
        let h = parseInt(t[1], 10) % 12;
        if (t[3].toUpperCase() === "PM") h += 12;
        const month = MONTHS[md[1].toLowerCase()];
        // Craig Ranch is on Central time (UTC−6 in December).
        start = new Date(`2026-${pad(month)}-${pad(md[2])}T${pad(h)}:${t[2]}:00-06:00`).toISOString();
      }
      const [away, home] = r.links.length === 2 ? r.links : [null, null];
      const slots = r.text.replace(/^\d+\.\s*/, "").replace(/\s*\*\s*$/, "").split(" @ ");
      return {
        id: r.id,
        start,
        field: r.field,
        division: r.division.replace(/\s*-\s*$/, "").trim(),
        gameNo: (r.text.match(/^(\d+)\./) || [])[1] || "",
        away: away ? away.name : (slots[0] || "").trim(),
        home: home ? home.name : (slots[1] || "").trim(),
        awayTeam: away && teams[away.id] ? rosterForm(teams[away.id]) : "",
        homeTeam: home && teams[home.id] ? rosterForm(teams[home.id]) : "",
      };
    })
    .filter(Boolean);
}

module.exports = { scrapeGames, rosterForm };
if (require.main === module) (async () => {
  const dry = process.argv.includes("--dry");
  const key = process.env.CFS_SEND_KEY;
  if (!key || !process.env.ZORTS_USERNAME || !process.env.ZORTS_PASSWORD) throw new Error("missing ZORTS_USERNAME, ZORTS_PASSWORD or CFS_SEND_KEY");

  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1800, height: 2400 } })).newPage();
  try {
    await p.goto("https://www.zortssports.com/home?showAuth=true", { waitUntil: "networkidle", timeout: 60000 });
    await p.fill("#nav-username", process.env.ZORTS_USERNAME);
    await p.fill("#nav-password", process.env.ZORTS_PASSWORD);
    await p.keyboard.press("Enter");
    await p.waitForLoadState("networkidle");
    await p.waitForTimeout(3000);
    await p.goto("https://www.zortssports.com/season?myId=9127300", { waitUntil: "networkidle", timeout: 60000 });
    await p.waitForTimeout(2000);
    await p.getByRole("link", { name: TOURNAMENT }).first().click();
    await p.waitForLoadState("networkidle");
    await p.waitForTimeout(2000);
    await p.getByRole("link", { name: "Roster", exact: true }).first().click();
    await p.waitForLoadState("networkidle");
    await p.waitForTimeout(1500);
    // The Roster tab opens on the athlete list; older layouts had a Players link.
    const players = p.getByRole("link", { name: /^Players$/ }).first();
    if (await players.count()) {
      await players.click();
      await p.waitForLoadState("networkidle");
      await p.waitForTimeout(2000);
    }

    const base = p.url().split("?")[0];
    const raw = [];
    for (let off = 0; off < 5000; off += 100) {
      await p.goto(`${base}?offset=${off}&max=100`, { waitUntil: "networkidle", timeout: 60000 });
      await p.waitForTimeout(1500);
      const rows = await p.$$eval("table tbody tr", (trs) =>
        trs.map((tr) => [...tr.querySelectorAll("td")].map((td) => td.innerText.trim().replace(/\s+/g, " "))),
      );
      const full = rows.filter((r) => r.length > 10 && r[0] === "");
      raw.push(...full);
      if (full.length < 100) break;
    }
    if (!raw.length) throw new Error("no roster rows scraped");

    // Game schedule (all days). A failure here never blocks the roster sync.
    let games = null;
    try {
      games = await scrapeGames(p);
    } catch (e) {
      console.error("schedule scrape failed:", e.message);
    }

    const res = await fetch(`${SITE}/api/zorts-sync?key=${encodeURIComponent(key)}${dry ? "&dry=1" : ""}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (cfs-zorts-sync)" },
      body: JSON.stringify({ rows: raw.map(toRow), ...(games ? { games } : {}) }),
    });
    const text = await res.text();
    let out;
    try {
      out = JSON.parse(text);
    } catch {
      out = { error: `HTTP ${res.status}: ${text.slice(0, 200)}` };
    }
    console.log(JSON.stringify({ at: new Date().toISOString(), scraped: raw.length, ...out }, null, 1));
    if (!res.ok) process.exitCode = 1;
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.log(JSON.stringify({ at: new Date().toISOString(), error: e.message }));
  process.exitCode = 1;
});

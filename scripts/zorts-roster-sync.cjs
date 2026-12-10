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

(async () => {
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

    const res = await fetch(`${SITE}/api/zorts-sync?key=${encodeURIComponent(key)}${dry ? "&dry=1" : ""}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (cfs-zorts-sync)" },
      body: JSON.stringify({ rows: raw.map(toRow) }),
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

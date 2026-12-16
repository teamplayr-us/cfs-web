# College Flag Showcase — Operations Manual

Every workflow, automation, and integration behind collegeflagshowcase.com,
and the runbook for operating them. Companion docs: `BRAND.md` (design/voice),
`README.md` (developer setup).

---

## 1. System map

```
Visitor
  │
  ├─ Athlete registration   /events/[slug]/register
  │     form → /api/checkout → Stripe Checkout (payment)
  │     Stripe webhook → /api/stripe/webhook → Airtable "Athlete Registrations"
  │
  ├─ Team invite request    /events/[slug]/invite
  │     form → /api/team-invite → Airtable "Team Invite Requests"
  │     → YOU review → email private Zorts link → update Status
  │
  ├─ Sponsor interest       /sponsors/interest
  │     form → /api/sponsor-interest → Airtable "Sponsor Interest"
  │     → YOU review → reply with package + next steps → update Status
  │
  ├─ Coach registration     /colleges/register
  │     form → /api/coach-register → Airtable "Coach Registrations"
  │     → YOU confirm credentials by email → update Status
  └─ Interest list          homepage #interest → email to info@…
```

- **Website**: Next.js on Vercel. Deploys automatically on every push to
  `main` (github.com/teamplayr-us/cfs-web). Live in ~1–2 minutes.
- **Payments**: Stripe — the system of record for all money. **LIVE mode**
  since Sep 29, 2026 (live webhook: "college flag showcase - athlete
  registration" → /api/stripe/webhook).
- **Ops database**: Airtable base **College Flag Showcase**
  (`app0mk0cTZLDeVahe`), two tables (§3).
- **Athlete profiles**: Flag Football Finder (separate product). The reg and
  guest-pool forms no longer ask for an FFF profile link (founder, Oct 16
  2026 — typed URLs were error-prone); the field stays in Airtable, blank.

## 2. Automated flows

### 2a. Athlete registration (fully automated)

1. Parent fills the 3-step form (athlete → guardian + waiver → review).
2. `/api/checkout` re-validates, checks capacity (if set), creates a Stripe
   Checkout session. Registration data rides in the session metadata.
3. Parent pays on Stripe's hosted page ($175; $50 off with the tournament-team
   discount code — see §7). Stripe emails the receipt.
4. Stripe fires `checkout.session.completed` → `/api/stripe/webhook`
   verifies the signature and writes the row to **Athlete Registrations**
   with Status **Paid**. Duplicate deliveries are detected by Stripe session
   ID — never two rows for one payment. If the Airtable write fails, the
   webhook errors so Stripe retries; a paid registration cannot be silently
   lost.
5. Parent lands on the "You're In" confirmation page.

**Nobody does anything manually here.** Check the table before each event
for the roster; use Airtable views to filter by Event Slug.

### 2b. Team invite request (automated intake, manual decision)

1. Coach fills the form (team, coach name, contact, location, age groups,
   background, link, events they want to play). Spam is filtered by a
   honeypot field.
2. `/api/team-invite` validates and writes to **Team Invite Requests**
   with Status **New**.
3. **Manual (you):** review the program → email the private Zorts
   registration link (the `zortsUrl` per event in `data/events.ts`) to
   invited teams → set Status **Invited** or **Declined**. The site never
   shows Zorts links publicly.
4. **When a team accepts** (registers via Zorts): add the program to
   `ORGS_BY_EVENT` in `data/organizations.ts` under the event's slug
   (name required; logo optional in `public/programs/`) and push — the
   event page's "Competing Programs" board updates on deploy.

### 2c. Sponsor interest (automated intake, manual close)

1. Sponsor fills the form at `/sponsors/interest` (company, contact,
   package interest, markets, message). Every sponsor CTA on `/sponsors`
   links here; tier-card buttons pre-select the package
   (`?package=presenting|season|single`). Spam is filtered by a honeypot.
2. `/api/sponsor-interest` validates and writes to **Sponsor Interest**
   with Status **New**.
3. **Manual (you):** reply from info@ with the one-pager
   (`collateral/cfs-sponsorship-one-pager.pdf`) and pricing → move Status
   through **Contacted → Won / Passed**. When a deal closes, add the logo
   to `data/sponsors.ts`.

### 2d. Coach registration (automated intake, manual credentialing)

1. Coach fills the form at `/colleges/register` (program, name, role,
   level, school email, events they plan to attend, recruiting notes).
   Free — no payment. Spam is filtered by a honeypot.
2. `/api/coach-register` validates and writes to **Coach Registrations**
   with Status **New**.
3. **Manual (you):** verify the program is real (school site/roster) →
   reply from info@ confirming credentials → set Status **Credentialed**
   (or **Declined**). Before each event, send credentialed coaches the
   expected participant counts and combine-data access details.
4. When a program confirms attendance for an event, add it to
   `COLLEGES_BY_EVENT` in `data/colleges.ts` (logo in
   `public/colleges/`, -mono variant for the dark board) so it shows on
   the Committed Colleges board.

**Habit:** check all intake tables for Status = New a few times a week (or
add an Airtable notification automation on record creation).

## 3. Airtable base (College Flag Showcase · app0mk0cTZLDeVahe)

| Table | ID | Written by | Purpose |
| --- | --- | --- | --- |
| Athlete Registrations | `tblmp5EHSrHHaxjpD` | Stripe webhook | Paid combine/camp registrations |
| Team Invite Requests | `tblqtHoZgqgkNTgle` | Invite form API | Tournament invite pipeline |
| Sponsor Interest | `tblW8wpENPt3yQDB0` | Sponsor form API | Sponsorship sales pipeline |
| Coach Registrations | `tblCZuBfVMjkEo5c5` | Coach form API | College coach credentialing |

Rules:
- The site writes by **field ID**, so you can rename fields freely — with
  two exceptions marked ⚠️ DO NOT RENAME in their field descriptions:
  **"Stripe Session"** and **"Event Slug"** (queried by name for duplicate
  checks and capacity counts).
- Don't delete rows in Athlete Registrations to "undo" a registration —
  refund in Stripe first (§5), then set Status **Refunded**.
- Adding columns is always safe; the site ignores them.

## 4. Manual (email-based) workflows

All arrive at **info@collegeflagshowcase.com** with a subject that
identifies the flow:

| Subject contains | From | Your action |
| --- | --- | --- |
| "Coach Registration" | /colleges CTAs | Reply with credential details; add the program to `data/colleges.ts` under its event (logo → `public/colleges/`, knockout version for dark boards) |
| "Sponsorship" | /sponsors CTAs + one-pager | Send `collateral/cfs-sponsorship-one-pager.pdf`, negotiate; add signed sponsors to `data/sponsors.ts` |
| "Interest" | homepage interest section | Add to your interest list (consider a table later) |

**Team athlete one-pager (per team code):** for a Showcase Tournament team
with its own discount code, render a co-branded athlete one-pager to attach
to the code email:
`node collateral/render-team-athlete-one-pager.mjs "Kansas City Heat" public/programs/kansas-city-heat.png KCHEAT 115`
→ `collateral/team-one-pagers/<team>-athlete-one-pager.pdf/.png`
(`LOGO_H` env sizes the team logo; the college strip reads `data/colleges.ts`).

⚠️ **Prerequisite:** the info@collegeflagshowcase.com mailbox must exist /
forward somewhere monitored. Everything in this section depends on it.

Also note: two **Make.com scenarios** are subscribed to the same Stripe
account's events (hook.us1.make.com/...). They receive CFS checkout events
too — make sure they ignore events that aren't theirs.

## 5. Stripe runbooks

- **Refund:** Stripe Dashboard → Payments → find the payment → Refund.
  Then set the row's Status to **Refunded** in Airtable. (Auto-sync on
  `charge.refunded` is a possible future automation — not wired.)
- **Webhook failing:** Stripe → Developers → Webhooks → endpoint → look at
  delivery attempts. 400 = signing secret mismatch; 500 = Airtable write
  failed (check Vercel Logs for the `Airtable write failed` line and
  https://www.collegeflagshowcase.com/api/health?key=<INVITE_SEND_KEY> for config state). After
  fixing, click **Resend** on the failed event — no data is lost.
- **Never** use Stripe's "Send test event" button — synthetic events lack
  registration metadata.

## 6. Going live on Stripe (still pending)

1. Toggle Stripe to Live mode; get the live secret key (`sk_live_…`).
2. Create a **new** webhook endpoint in live mode (same URL
   `https://www.collegeflagshowcase.com/api/stripe/webhook`, same single
   event `checkout.session.completed`); copy its live `whsec_…`.
3. In Vercel → Settings → Environment Variables: replace
   `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` with live values →
   Redeploy.
4. Real cards now work; test cards stop working.

## 7. Content updates (edit → commit to main → auto-deploy)

| To change… | Edit… |
| --- | --- |
| Event dates, venues, prices, tags, combine day/times, Zorts links, tournament dates | `data/events.ts` (adding an event auto-creates its page, nav entries, sitemap, forms) |
| Which event the homepage features | `NEXT_STOP_SLUG` in `data/events.ts` |
| Committed colleges per event | `data/colleges.ts` (+ logo in `public/colleges/`) |
| Competing programs per event (accepted tournament teams) | `data/organizations.ts` (+ logo in `public/programs/`) |
| Sponsors board | `data/sponsors.ts` |
| Contact email, registration links | `data/links.ts` (no public phone number) |
| Athlete price | `athleteReg.priceCents` in `data/events.ts` — $175 standard |
| Discount codes | **Airtable → Discount Codes** table, one row per code: Active, Amount Off ($) or Percent Off, optional Max Uses / Expires / Event Slug, Notes. Checked live at checkout (and by the Review step's Apply button); Uses counts linked registrations. Applied as a single-use Stripe coupon, so the code shows on the Stripe page and receipt; 100% off completes at $0. `TOURNAMENT_DISCOUNT_CODE` env var = $50 fallback only if Airtable can't be reached. Don't rename the {Code} field. |
| Waiver text | `lib/waiver.ts` — full waiver, published at `/waiver` and shown in the form; bump `WAIVER_VERSION` on any edit (stored per registration). Attorney review recommended |
| Refund policy copy | `lib/policy.ts` (form, success page, confirmation email) |
| Age eligibility | `AGE_CUTOFF` / `MAX_AGE` in `lib/registration.ts` (18 or younger on Aug 1, 2026) |
| Coach hub rosters + game schedule | Nothing to edit by hand: `scripts/zorts-roster-sync.cjs` scrapes the Zorts roster and calendar (all weeks) and posts to `/api/zorts-sync`, which updates **Event Athletes** and **Tournament Games** (girls 12U–18U). Each hub card shows her team's games and next game; bracket games appear once Zorts fills in the teams. Run it after any Zorts schedule change |

## 8. Environment variables (Vercel → Settings → Environment Variables)

| Var | Value | Purpose |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | `sk_test_…` (→ `sk_live_…` at launch) | Create checkout sessions |
| `STRIPE_WEBHOOK_SECRET` | `whsec_…` (per mode) | Verify webhook signatures |
| `AIRTABLE_API_KEY` | `pat…` (scopes: records read+write on the base) | All Airtable writes |
| `AIRTABLE_BASE_ID` | `app0mk0cTZLDeVahe` | The base |
| `AIRTABLE_TABLE` | `tblmp5EHSrHHaxjpD` | Athlete Registrations table |
| `AIRTABLE_TEAM_TABLE` | (optional; defaults in code to `tblqtHoZgqgkNTgle`) | Team Invite Requests table |
| `TOURNAMENT_DISCOUNT_CODE` | the code shared with invited tournament teams (case-insensitive) | $50 off athlete registration; until set, every entered code is rejected |
| `INVITE_SEND_KEY` | must match the key baked into the Opportunities "Send Invitation Link" formula | Authorizes /api/send-invite; until set, the send flow returns Not Configured |
| `MAILERSEND_API_TOKEN` | MailerSend API token (domain verified for the from address) | All transactional email, including invitation sends |

Changes take effect only after a **Redeploy**.

### 8b. Sending a team invitation (Airtable → /api/send-invite)

One email per ORGANIZATION, driven from the **Opportunities** table:

1. Stage the org's teams in **Team Invitations** with Status **Approved**
   (via Teams to Invite / Create Invitations as usual).
2. Attach the org-level flyer (`collateral/render-org-invite.mjs`) to the
   Opportunity's **Invite Flyer** field. The flyer's center logo is the
   ORGANIZATION's mark — pull it from the Opportunity's **Org - Logo
   (from Organization)** lookup (FFF sync), not the CFS logo.
3. Make sure the linked Event's **Registration URL** holds the private
   Zorts/ISI link and the Opportunity has a contact email
   (**Email Override**, else the synced FFF org email). To copy extra
   recipients (a second coach, a director), put comma-separated
   addresses in **Invite CC** — the confirmation page shows them.
4. Check **Send Invitation** on the Opportunity — the **Send Invitation
   Link** formula field lights up. Tap it, review the confirmation page
   (recipient, team list, flyer), hit **SEND**.
5. The endpoint sends the branded invitation via MailerSend (template
   fetched from `/email-templates/team-invite.html`, flyer attached, BCC
   to info@), then stamps each included Team Invitation **Invited** +
   Invitation Sent At, stamps the Opportunity's **Invitations Sent At**,
   and clears the checkbox. It refuses to double-send; clear Invitations
   Sent At to deliberately re-send.
6. **Manual follow-up:** the $50 athlete discount code goes out in a
   separate email (the invitation says so).

**Mixed orgs (ISI + Showcase).** A Team Invitation's **Track** field
says which invitation it rides under: **Showcase** (girls 12U–18U;
empty counts as Showcase) or **ISI Only** (boys divisions and girls
under 12U — leave Division empty on these rows). If an Opportunity has
any ISI Only team, the send automatically switches to the mixed
template (`/email-templates/team-invite-mixed.html`): the International
Superflag Invitational leads with the org's full team list, the
College Flag Showcase section lists the Showcase-track teams, and the
email sends **from allen@5v5sports.com ("5v5 Sports")** with BOTH FAQs
attached (team-faq.pdf + isi-team-faq.pdf) and every file in Invite
Flyer (attach the showcase card AND the ISI card for mixed orgs).
⚠️ Prerequisite: **5v5sports.com must be a verified sending domain in
MailerSend** (SPF/DKIM records) or mixed sends will be rejected.
Showcase-only orgs are completely unchanged.

**ISI-only orgs.** If EVERY team on the Opportunity is ISI Only, the
send uses `/email-templates/team-invite-isi.html` instead: ISI header
(`/email-headers/invite-isi.png`), no College Flag Showcase section, no
combine, ISI FAQ only, subject "Official Invitation — International
Superflag Invitational — Dallas, TX", from allen@5v5sports.com. Attach
the ISI card only. Same MailerSend prerequisite as mixed sends.

**Manual sends while 5v5sports.com isn't verified.** Build a
ready-to-send Outlook draft with `collateral/build-invite-eml.py` (same
templates, header embedded inline so Outlook renders it). `--cfs-teams`
omitted = showcase-only, a subset = mixed, `""` = ISI-only. Don't check
Send Invitation on those Opportunities (it would double-send later);
stamp the teams Invited by hand after sending.

## Guest player pool (self-serve)

- **Airtable "Guest Players" table** is the pool. Rows come from:
  - the free sign-up at **collegeflagshowcase.com/guest-players**
    (Source = Guest Pool Form; guardian consent + typed signature,
    Consent Version stored), and
  - camp registrants who tick "Join the guest player pool" (Source = Camp
    Registration, Camp Registered ✓; written by the Stripe webhook after
    payment).
- Coaches browse at **/guest-pool**: enter email → emailed sign-in link
  (24 h) → 30-day session. An email qualifies if it's the Email Override,
  synced FFF email, or an Invite CC address on an Opportunity with
  **Stage = Registered** or **Guest Pool Access** checked. Re-checked on
  every page view (unchecking revokes access).
- Coaches see **Status = Active** rows for their Opportunity's Event
  (Airtable Events record ↔ `airtableEventId` in `data/events.ts`),
  including guardian name/email/phone and a "Contact Family" email.
- Every sign-up and every coach sign-in request emails info@ (monitoring).
- To remove someone: set their Guest Players row to Status = Removed.
- ⚠️ Formulas reference these field NAMES — don't rename: Opportunities
  {Stage}, {Guest Pool Access}; Guest Players {Event Slug}, {Status}.

## 9. Diagnostics

- **https://www.collegeflagshowcase.com/api/health?key=<INVITE_SEND_KEY>** (404 without the key) — shows which env vars
  are set (never their values) and live-probes Airtable read access.
- **`/api/health?key=…&write=1`** — additionally replays the webhook's exact
  Airtable sequence with a throwaway record (created, then deleted).
- **Vercel → Logs** — runtime errors from all `/api/*` routes.
- **Stripe → Webhooks → endpoint** — delivery history with per-attempt
  status and response bodies.

## 10. Possible future automations (not built — ideas parking lot)

- Auto-set Status **Refunded** from Stripe `charge.refunded` events
- Email notification (or Airtable automation) on new team invite requests
- Confirmation email with event details from our own domain (currently
  Stripe's receipt is the only automated email)
- Interest list as an Airtable table + form instead of mailto
- Combine results pipeline: Athlete Registrations → verified metrics →
  Flag Football Finder profiles

## College coach hotel email (Dallas)

`/api/send-coach-hotel?key=<INVITE_SEND_KEY>` sends the college-coach hotel
+ weekend email (`public/email-templates/coach-hotel-dallas.html`) via
MailerSend from info@collegeflagshowcase.com — one email per coach, To:
the coach. GET is a confirmation page listing every Dallas coach
registration not yet sent (deduped by email, Declined skipped); SEND
stamps **Dallas Hotel Email Sent At** on the Coach Registrations rows.
Re-open the link any time to catch up new registrants; clear the field to
re-send to someone.

**Post-event thank-you + photos (Dallas college coaches):**
`/api/send-coach-photos?key=<INVITE_SEND_KEY>` (template
`public/email-templates/coach-photos-dallas.html`, stamps **Photos Email Sent
At**). Links the Friday photo album, USR combine results, and a personal
College Coach Hub sign-in link valid through Jan 15, 2027.

**WhatsApp group invite (Dallas college coaches):** same mechanism at
`/api/send-coach-whatsapp?key=<INVITE_SEND_KEY>` (template
`public/email-templates/coach-whatsapp-dallas.html`, stamps **WhatsApp
Invite Sent At**). Campaigns live in `lib/coachCampaigns.ts` — add a new
coach email by adding a template + Sent At field + entry there.

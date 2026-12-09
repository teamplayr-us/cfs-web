// Transactional email via MailerSend. Every send is best-effort: if the
// API token is missing or the request fails, we log and move on — a lost
// email must never fail a form submission or a Stripe webhook.

import { CONTACT_EMAIL } from "@/data/links";

const FROM_EMAIL = process.env.EMAIL_FROM ?? "no-reply@collegeflagshowcase.com";
const FROM_NAME = "College Flag Showcase Series";

/** Internal notifications go to the shared inbox... */
export const NOTIFY_EMAIL = CONTACT_EMAIL;
/** ...with the wider founding team cc'd. */
export const NOTIFY_CC = ["monty.holloway@5v5sports.com"];
/** Submitter-facing sends are bcc'd here as a delivery trail. */
export const TRAIL_BCC = [CONTACT_EMAIL];

interface SendArgs {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  cc?: string[];
  bcc?: string[];
}

/** Sends one email; resolves (never rejects) regardless of outcome. */
export async function sendEmail({
  to,
  subject,
  html,
  replyTo,
  cc,
  bcc,
}: SendArgs): Promise<void> {
  const token = process.env.MAILERSEND_API_TOKEN;
  if (!token) return; // email not configured yet — forms still work

  try {
    const res = await fetch("https://api.mailersend.com/v1/email", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: { email: FROM_EMAIL, name: FROM_NAME },
        to: [{ email: to }],
        ...(cc && cc.length > 0
          ? { cc: cc.map((email) => ({ email })) }
          : {}),
        ...(bcc && bcc.length > 0
          ? { bcc: bcc.map((email) => ({ email })) }
          : {}),
        subject,
        html,
        reply_to: { email: replyTo ?? CONTACT_EMAIL },
      }),
    });
    if (!res.ok) {
      console.error("MailerSend send failed", res.status, await res.text());
    }
  } catch (err) {
    console.error("MailerSend request error", err);
  }
}

/** Branded shell for every email: dark header, pink rule, chalk body.
 * Table-based with bgcolor attributes so Outlook and other clients that
 * drop CSS backgrounds still show the dark header (Dec 9, 2026 fix). */
export function emailLayout(heading: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#F7F5F6;font-family:Arial,Helvetica,sans-serif;color:#0A0A0B;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F7F5F6" style="background:#F7F5F6;">
  <tr><td align="center" style="padding:24px 16px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
      <tr><td bgcolor="#0A0A0B" style="background:#0A0A0B;padding:22px 26px;border-bottom:4px solid #FF2D8E;font-family:Arial,Helvetica,sans-serif;">
        <div style="font-size:11px;font-weight:bold;letter-spacing:2px;color:#FF2D8E;text-transform:uppercase;">College Flag Showcase Series</div>
        <div style="font-size:24px;font-weight:bold;color:#F7F5F6;text-transform:uppercase;margin-top:6px;">${heading}</div>
      </td></tr>
      <tr><td bgcolor="#FFFFFF" style="background:#FFFFFF;padding:24px 26px;border:1px solid #E6E2E5;border-top:0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#0A0A0B;">
      ${bodyHtml}
      </td></tr>
      <tr><td align="center" style="padding:16px 8px;font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#5C5A5E;">
        collegeflagshowcase.com &nbsp;·&nbsp; ${CONTACT_EMAIL}
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`;
}

/** Pink call-to-action button that survives clients that strip CSS
 * backgrounds (bgcolor cell + matching border). `href` must already be
 * escaped/encoded by the caller; the label is escaped here. */
export function emailButton(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;"><tr>
  <td bgcolor="#FF2D8E" style="background:#FF2D8E;border:2px solid #FF2D8E;">
    <a href="${href}" target="_blank" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;color:#FFFFFF;text-decoration:none;text-transform:uppercase;letter-spacing:1px;">${escapeHtml(label)}</a>
  </td></tr></table>`;
}

/** Mono-label detail rows for internal notification emails. */
export function detailRows(rows: Array<[string, string | undefined]>): string {
  const cells = rows
    .filter(([, value]) => value && value.trim())
    .map(
      ([label, value]) =>
        `<tr>
          <td style="padding:6px 14px 6px 0;font-size:11px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#5C5A5E;white-space:nowrap;vertical-align:top;">${label}</td>
          <td style="padding:6px 0;font-size:14px;color:#0A0A0B;">${escapeHtml(value as string)}</td>
        </tr>`,
    )
    .join("");
  return `<table style="border-collapse:collapse;width:100%;">${cells}</table>`;
}

export function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

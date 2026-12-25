// One place that sends email. Used by auth (codes) and notifications.
// If SMTP is not set up (SMTP_HOST empty) nothing is sent; callers print what they need for testing.
import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let transporter;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
  }
  return transporter;
}

export function emailEnabled() {
  return Boolean(env.SMTP_HOST);
}

// Never throws: an email failing must not fail the action that caused it.
// Returns true if the email was handed to the mail server.
export async function sendMail({ to, subject, text, html }) {
  if (!emailEnabled()) return false;
  try {
    await getTransporter().sendMail({
      from: `"Aawas" <${env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.warn(`Could not send email "${subject}":`, err.message);
    return false;
  }
}

// HTML-escape text that came from users (names, listing titles, messages).
export function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

// The shared email look. Plain inline styles only: email apps ignore <style> blocks and most CSS.
// innerHtml must already be escaped.
export function emailLayout(innerHtml) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
  </head>
  <body style="margin:0;padding:24px;background:#f1f4f3;font-family:Arial,Helvetica,sans-serif;color:#08110f">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #dce3e0;border-radius:20px">
      <tr>
        <td style="padding:28px 28px 8px">
          <p style="margin:0;font-size:20px;font-weight:bold;color:#08110f">Aawas</p>
        </td>
      </tr>
      <tr>
        <td style="padding:8px 28px 28px">
${innerHtml}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

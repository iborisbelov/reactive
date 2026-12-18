// Sign-in emails. SMTP (Namecheap mailbox) when SMTP_HOST is set, else Resend when RESEND_API_KEY is set,
// else (local development) the link is only logged and returned to the page.
import nodemailer from 'nodemailer';

export const mailConfigured = () => !!(process.env.SMTP_HOST || process.env.RESEND_API_KEY);
const FROM = () => process.env.MAIL_FROM || 'Reactive <no-reply@reactive.to>';

let transport;
const smtp = () => (transport ||= nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: Number(process.env.SMTP_PORT || 465) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
}));

function render(link) {
  const text = `Sign in to Reactive:\n\n${link}\n\nThe link works once and expires in 15 minutes. If you didn't ask for it, ignore this email.\n\n— Reactive · reactive.to`;
  const html = `<!doctype html><html><body style="margin:0;background:#f8f8f5;font-family:Arial,Helvetica,sans-serif;color:#171818">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #dadbd8">
<tr><td style="padding:32px 32px 8px;font-size:20px;letter-spacing:4px">&#9632; REACTIVE</td></tr>
<tr><td style="padding:16px 32px 8px;font-size:24px">Sign in to Reactive</td></tr>
<tr><td style="padding:0 32px 24px;font-size:15px;color:#6c7075">Click the button to sign in. The link works once and expires in 15 minutes.</td></tr>
<tr><td style="padding:0 32px 32px"><a href="${link}" style="display:inline-block;background:#171818;color:#ffffff;text-decoration:none;padding:14px 28px;font-size:16px">Sign in</a></td></tr>
<tr><td style="padding:0 32px 32px;font-size:12px;color:#9ca0a4">If you didn't ask for this email, ignore it.<br>Reactive · reactive.to</td></tr>
</table></td></tr></table></body></html>`;
  return { text, html };
}

export async function sendLoginEmail(email, link) {
  const { text, html } = render(link);
  if (process.env.SMTP_HOST) {
    await smtp().sendMail({ from: FROM(), to: email, subject: 'Your Reactive sign-in link', text, html });
    return;
  }
  if (process.env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM(), to: email, subject: 'Your Reactive sign-in link', text, html }),
    });
    if (!res.ok) throw new Error(`Email provider error ${res.status}`);
    return;
  }
  console.log(`[auth] sign-in link for ${email}: ${link}`);
}

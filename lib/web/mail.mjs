// Sends the sign-in email through Resend (https://resend.com) when RESEND_API_KEY is set.
// Without it (local development) the link is only logged; the API also returns it outside production.
export const mailConfigured = () => !!process.env.RESEND_API_KEY;

export async function sendLoginEmail(email, link) {
  if (!mailConfigured()) {
    console.log(`[auth] sign-in link for ${email}: ${link}`);
    return;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || 'reactive.to <login@reactive.to>',
      to: email,
      subject: 'Your reactive.to sign-in link',
      text: `Sign in to reactive.to:\n\n${link}\n\nThe link works once and expires in 15 minutes. If you didn't ask for it, ignore this email.`,
      html: `<p>Sign in to reactive.to:</p><p><a href="${link}">Sign in</a></p><p style="color:#6c7075">The link works once and expires in 15 minutes. If you didn't ask for it, ignore this email.</p>`,
    }),
  });
  if (!res.ok) throw new Error(`Email provider error ${res.status}`);
}

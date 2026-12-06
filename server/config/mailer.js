// Sends mail through Brevo's HTTPS API (port 443) instead of SMTP.
// Render's free tier blocks outbound SMTP ports 25/465/587, so Nodemailer cannot work there.
// Needs Node 18+ (built-in fetch). No extra package is required.

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

async function sendMail({ to, subject, text, html }) {
  const apiKey = process.env.BREVO_API_KEY;
  const fromEmail = process.env.MAIL_FROM_EMAIL; // must be a sender verified in Brevo
  if (!apiKey || !fromEmail) {
    const err = new Error('Email service is not configured (BREVO_API_KEY / MAIL_FROM_EMAIL)');
    err.status = 500;
    throw err;
  }

  let res;
  try {
    res = await fetch(BREVO_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: { name: process.env.MAIL_FROM_NAME || 'Campus Lost & Found', email: fromEmail },
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(10000), // fail fast instead of hanging for 2 minutes
    });
  } catch (cause) {
    const err = new Error(`Email service unreachable: ${cause.message}`);
    err.status = 502;
    throw err;
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(`Email service error ${res.status}: ${body.slice(0, 300)}`);
    err.status = 502;
    throw err;
  }
}

async function sendPasswordResetEmail(to, code) {
  await sendMail({
    to,
    subject: 'Campus Lost & Found — Password Reset Code',
    text: `Your password reset code is: ${code}\n\nThis code expires in 15 minutes. If you did not request this, ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px">
  <h2>Password reset</h2>
  <p>Your password reset code is:</p>
  <p style="font-size:32px;letter-spacing:6px;font-weight:bold">${code}</p>
  <p>This code expires in 15 minutes. If you did not request this, you can ignore this email.</p>
</div>`,
  });
}

module.exports = { sendPasswordResetEmail };
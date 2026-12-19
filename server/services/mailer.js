import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;
if (env.smtp.host) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  });
}

// Never throws: email failure must not break the request that triggered it.
export async function sendMail({ to, subject, html, text }) {
  try {
    if (!transporter) {
      console.log(`[mail:dev] To: ${to}\nSubject: ${subject}\n${text || html}\n`);
      return { dev: true };
    }
    return await transporter.sendMail({ from: env.smtp.from, to, subject, html, text });
  } catch (err) {
    console.error('Mail send failed:', err.message);
    return { error: err.message };
  }
}

const wrap = (title, body, cta) => `
<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#202A30">
  <h2 style="color:#142B3B;margin:0 0 12px">${title}</h2>
  <p style="line-height:1.6">${body}</p>
  ${cta ? `<p><a href="${cta.url}" style="display:inline-block;background:#16A37B;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">${cta.label}</a></p>` : ''}
  <p style="color:#7C898D;font-size:12px">HireFlow</p>
</div>`;

export const verifyEmailMail = (user, url) => sendMail({
  to: user.email, subject: 'Verify your HireFlow email',
  text: `Verify your email: ${url}`,
  html: wrap('Verify your email', `Hi ${user.name}, confirm your email address to activate your account.`, { url, label: 'Verify email' }),
});

export const resetPasswordMail = (user, url) => sendMail({
  to: user.email, subject: 'Reset your HireFlow password',
  text: `Reset your password (valid 1 hour): ${url}`,
  html: wrap('Reset your password', 'Use the button below to choose a new password. This link is valid for 1 hour.', { url, label: 'Reset password' }),
});

export const notifyMail = (user, title, message) => sendMail({
  to: user.email, subject: title, text: message, html: wrap(title, message),
});

import nodemailer from 'nodemailer';

let transporter = null;

export function configureMailer({ host, port, user, pass }) {
  transporter = nodemailer.createTransport({
    host,
    port: Number(port),
    secure: Number(port) === 465,
    auth: { user, pass },
  });
}

export async function sendResetEmail(to, resetUrl, appName = 'App') {
  if (!transporter) {
    console.warn('Mailer not configured — logging reset URL to console');
    console.log(`\n  Password reset link for ${to}:\n  ${resetUrl}\n`);
    return;
  }

  await transporter.sendMail({
    from: transporter.options.auth.user,
    to,
    subject: `Password Reset — ${appName}`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2>Reset your password</h2>
        <p>You requested a password reset. Click the link below to choose a new password. This link expires in 1 hour.</p>
        <p><a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #dc2626; color: #fff; text-decoration: none; border-radius: 8px;">Reset Password</a></p>
        <p style="color: #737373; font-size: 13px;">If you didn't request this, ignore this email.</p>
      </div>
    `,
  });
}

import { baseEmailLayout } from './baseEmailLayout';

export function buildPasswordResetEmail({
  recipientName,
  otp,
  resetLink,
  otpExpiryMinutes,
  linkExpiryHours,
}: {
  recipientName: string;
  otp: string;
  resetLink: string;
  otpExpiryMinutes: number;
  linkExpiryHours: number;
}) {
  const subject = 'Reset your password — PDF RAG System';
  const text = [
    `Hi ${recipientName},`,
    '',
    `Your password reset code is: ${otp}`,
    `Or open this link to reset your password: ${resetLink}`,
    '',
    `The code expires in ${otpExpiryMinutes} minutes.`,
    `The reset link expires in ${linkExpiryHours} hour(s).`,
    '',
    'If you did not request a password reset, ignore this email.',
  ].join('\n');

  const bodyHtml = `
    <h1 style="margin:0 0 12px;font-size:22px;color:#111827;">Reset your password</h1>
    <p style="margin:0 0 16px;line-height:1.5;">Hi ${recipientName}, use the verification code below or click the button to choose a new password.</p>
    <p style="margin:0 0 20px;font-size:28px;letter-spacing:6px;font-weight:bold;color:#111827;">${otp}</p>
    <p style="margin:0 0 20px;text-align:center;">
      <a href="${resetLink}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:bold;">Reset password</a>
    </p>
    <p style="margin:0 0 8px;line-height:1.5;color:#4b5563;">Code expires in <strong>${otpExpiryMinutes} minutes</strong>.</p>
    <p style="margin:0;line-height:1.5;color:#4b5563;">Link expires in <strong>${linkExpiryHours} hour(s)</strong>.</p>
    <p style="margin:16px 0 0;font-size:12px;color:#6b7280;word-break:break-all;">${resetLink}</p>
  `;

  const html = baseEmailLayout({
    title: subject,
    bodyHtml,
    footerNote: 'You received this email because a password reset was requested for your account.',
  });

  return { subject, text, html };
}

export function buildPasswordResetOtpEmail({
  recipientName,
  otp,
  expiryMinutes,
}: {
  recipientName: string;
  otp: string;
  expiryMinutes: number;
}) {
  const subject = 'Your password reset code — PDF RAG System';
  const text = [
    `Hi ${recipientName},`,
    '',
    `Your password reset code is: ${otp}`,
    `This code expires in ${expiryMinutes} minutes.`,
    '',
    'If you did not request a password reset, ignore this email.',
  ].join('\n');

  const bodyHtml = `
    <h1 style="margin:0 0 12px;font-size:22px;color:#111827;">Password reset code</h1>
    <p style="margin:0 0 16px;line-height:1.5;">Hi ${recipientName}, enter this code to continue resetting your password:</p>
    <p style="margin:0 0 16px;font-size:28px;letter-spacing:6px;font-weight:bold;color:#111827;">${otp}</p>
    <p style="margin:0;line-height:1.5;color:#4b5563;">This code expires in <strong>${expiryMinutes} minutes</strong>.</p>
  `;

  const html = baseEmailLayout({
    title: subject,
    bodyHtml,
    footerNote: 'You received this email because a password reset was requested for your account.',
  });

  return { subject, text, html };
}
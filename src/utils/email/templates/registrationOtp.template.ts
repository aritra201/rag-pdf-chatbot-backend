import { baseEmailLayout } from './baseEmailLayout';

export function buildRegistrationOtpEmail({
  recipientName,
  otp,
  expiryMinutes,
}: {
  recipientName: string;
  otp: string;
  expiryMinutes: number;
}) {
  const subject = 'Verify your email — PDF RAG System';
  const text = [
    `Hi ${recipientName},`,
    '',
    `Your email verification code is: ${otp}`,
    `This code expires in ${expiryMinutes} minutes.`,
    '',
    'If you did not create an account, ignore this email.',
  ].join('\n');

  const bodyHtml = `
    <h1 style="margin:0 0 12px;font-size:22px;color:#111827;">Verify your email</h1>
    <p style="margin:0 0 16px;line-height:1.5;">Hi ${recipientName}, use the code below to complete registration:</p>
    <p style="margin:0 0 16px;font-size:28px;letter-spacing:6px;font-weight:bold;color:#111827;">${otp}</p>
    <p style="margin:0;line-height:1.5;color:#4b5563;">This code expires in <strong>${expiryMinutes} minutes</strong>.</p>
  `;

  const html = baseEmailLayout({
    title: subject,
    bodyHtml,
    footerNote: 'You received this email because a registration was started with your address.',
  });

  return { subject, text, html };
}
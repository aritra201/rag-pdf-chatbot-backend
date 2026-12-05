import * as constants from '../../common/constant';
import { buildRegistrationOtpEmail } from './templates/registrationOtp.template';
import {
  buildPasswordResetEmail,
  buildPasswordResetOtpEmail,
} from './templates/passwordReset.template';
import {
  getMailFromAddress,
  getTransporter,
  isMailConfigured,
} from '../../config/nodemailer.config';
import { createHttpError } from '../../types/errors';

function formatRecipientName(firstName?: string, lastName?: string): string {
  const name = `${firstName || ''} ${lastName || ''}`.trim();
  return name || 'there';
}

async function sendEmailMessage({
  to,
  subject,
  text,
  html,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  if (!isMailConfigured()) {
    throw createHttpError('Email service is not configured on the server.', 503);
  }

  const transport = getTransporter();
  if (!transport) {
    throw createHttpError('Email transport is unavailable.', 503);
  }

  try {
    await transport.sendMail({
      from: getMailFromAddress(),
      to,
      subject,
      text,
      html,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Email send failed:', message);
    throw createHttpError('Could not send email. Please try again later.', 503);
  }
}

export async function sendRegistrationOtpEmail({
  to,
  firstName,
  lastName,
  otp,
}: {
  to: string;
  firstName?: string;
  lastName?: string;
  otp: string;
}) {
  const { subject, text, html } = buildRegistrationOtpEmail({
    recipientName: formatRecipientName(firstName, lastName),
    otp,
    expiryMinutes: constants.REGISTRATION_OTP_EXPIRY_MINUTES,
  });

  await sendEmailMessage({ to, subject, text, html });
}

export async function sendPasswordResetRequestEmail({
  to,
  firstName,
  lastName,
  otp,
  resetLink,
}: {
  to: string;
  firstName?: string;
  lastName?: string;
  otp: string;
  resetLink: string;
}) {
  const { subject, text, html } = buildPasswordResetEmail({
    recipientName: formatRecipientName(firstName, lastName),
    otp,
    resetLink,
    otpExpiryMinutes: constants.REGISTRATION_OTP_EXPIRY_MINUTES,
    linkExpiryHours: constants.PASSWORD_RESET_TOKEN_EXPIRY_HOURS,
  });

  await sendEmailMessage({ to, subject, text, html });
}

export async function sendPasswordResetOtpEmail({
  to,
  firstName,
  lastName,
  otp,
}: {
  to: string;
  firstName?: string;
  lastName?: string;
  otp: string;
}) {
  const { subject, text, html } = buildPasswordResetOtpEmail({
    recipientName: formatRecipientName(firstName, lastName),
    otp,
    expiryMinutes: constants.REGISTRATION_OTP_EXPIRY_MINUTES,
  });

  await sendEmailMessage({ to, subject, text, html });
}

export { isMailConfigured };
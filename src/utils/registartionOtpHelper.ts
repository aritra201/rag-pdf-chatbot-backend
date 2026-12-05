import crypto from 'crypto';
import { authConfig } from '../config/config';
import { OTP_PURPOSE } from '../common/constant';

export function hashOtp(plainOtp: string, purpose: string): string {
  return crypto
    .createHmac('sha256', authConfig.JWT_SECRET ?? '')
    .update(`${purpose}:${String(plainOtp)}`)
    .digest('hex');
}

export function hashRegistrationOtp(plainOtp: string): string {
  return hashOtp(plainOtp, OTP_PURPOSE.REGISTRATION);
}

export function hashPasswordResetOtp(plainOtp: string): string {
  return hashOtp(plainOtp, OTP_PURPOSE.PASSWORD_RESET);
}

export function generateRegistrationOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}
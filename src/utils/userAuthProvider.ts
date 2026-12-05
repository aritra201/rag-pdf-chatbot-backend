import type { Model } from 'sequelize';
import { AUTH_PROVIDER } from '../common/constant';

export type UserAuthRow = {
  password_hash?: string | null;
  auth_provider?: string | null;
  attributes?: Record<string, unknown> | null;
};

export function toUserAuthRow(user: Model): UserAuthRow {
  return user.toJSON() as UserAuthRow;
}

export function hasPasswordSet(row: UserAuthRow): boolean {
  return Boolean(row.password_hash && String(row.password_hash).trim());
}

export function hasGoogleLink(row: UserAuthRow): boolean {
  const attrs = row.attributes && typeof row.attributes === 'object' ? row.attributes : {};
  return Boolean(attrs.google_id);
}

/** Google sign-up with no password yet — must use Forgot password to set one. */
export function isGoogleOnlyUser(user: Model | null | undefined): boolean {
  if (!user) return false;
  const row = toUserAuthRow(user);
  if (hasPasswordSet(row)) return false;

  if (row.auth_provider === AUTH_PROVIDER.GOOGLE) return true;
  return hasGoogleLink(row);
}

export function resolveAuthProviderAfterPasswordSet(row: UserAuthRow): string {
  if (hasGoogleLink(row) || row.auth_provider === AUTH_PROVIDER.GOOGLE) {
    return AUTH_PROVIDER.BOTH;
  }
  return AUTH_PROVIDER.LOCAL;
}

export const GOOGLE_CANNOT_CHANGE_PASSWORD_MESSAGE =
  'This account uses Google sign-in and has no password set yet. Use Forgot password to create a password for email sign-in.';
export interface JwtAccessPayload {
  userId: string | number;
  email: string;
  role?: string | number | null;
  iat?: number;
  exp?: number;
}

export interface JwtRefreshPayload extends JwtAccessPayload {
  tokenType: 'refresh';
  jti?: string;
}

export interface PasswordResetJwtPayload {
  userId: string | number;
  email: string;
  purpose: string;
}
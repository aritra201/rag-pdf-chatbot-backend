import { Op } from 'sequelize';
import type { Request } from 'express';
import type { Model } from 'sequelize';
import * as refreshTokenService from './refreshToken.service';
import * as googleTokenVerifier from '../utils/googleTokenVerifier';
import * as authHelper from '../utils/authHelper';
import * as passwordHelper from '../utils/password';
import { frontendUrl, node_env } from '../config/config';
import { users, registration_otps } from '../model/init-models';
import * as constants from '../common/constant';
import * as registartionOtpHelper from '../utils/registartionOtpHelper';
import * as emailService from '../utils/email/email.service';
import { createHttpError, isHttpError } from '../types/errors';
import { resolveAuthProviderAfterPasswordSet } from '../utils/userAuthProvider';

function isSequelizeDbError(error: unknown): boolean {
  return error instanceof Error && error.name === 'SequelizeDatabaseError';
}

function rethrowIfHttp(error: unknown): void {
  if (isHttpError(error)) {
    throw error;
  }
}

function userRow(user: Model) {
  return user.toJSON() as Record<string, unknown> & {
    id: string | number;
    email: string;
    status?: string;
    password_hash?: string | null;
    first_name?: string;
    last_name?: string;
    role_id?: number;
    attributes?: Record<string, unknown> | null;
    auth_provider?: string;
  };
}

export async function login(email: string, password: string, req: Request | null = null) {
  try {
    const normalizedEmail = email.toLowerCase().trim();

    const userByEmail = await users.findOne({
      where: { email: normalizedEmail },
    });

    if (!userByEmail) {
      throw createHttpError('Invalid email or password.', 401);
    }

    const row = userRow(userByEmail);

    if (row.status === constants.USER_STATUS.NOT_VERIFIED) {
      throw createHttpError(
        'Please verify your email using the code we sent you before logging in.',
        403
      );
    }

    if (row.status == constants.USER_STATUS.INACTIVE) {
      throw createHttpError(
        'Your account is inactive. Please contact support or check your email for activation instructions.',
        403
      );
    }

    if (googleTokenVerifier.isGoogleOnlyUser(userByEmail)) {
      throw googleTokenVerifier.googleOnlyAccountError();
    }

    const isPasswordValid = await passwordHelper.comparePassword(password, row.password_hash);
    if (!isPasswordValid) {
      throw createHttpError('Invalid email or password.', 401);
    }

    return authHelper.buildAuthenticatedSession(userByEmail, req, 'User Login successful');
  } catch (error: unknown) {
    if (isSequelizeDbError(error)) {
      throw createHttpError('Database error during login', 500);
    }
    throw error;
  }
}

export async function googleAuth(
  { id_token: idToken }: { id_token: string },
  req: Request | null = null
) {
  try {
    const profile = await googleTokenVerifier.verifyGoogleIdToken(idToken);
    const normalizedEmail = profile.email;

    let user = await users.findOne({
      where: { email: normalizedEmail },
    });

    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      user = await users.create({
        first_name: profile.firstName || null,
        last_name: profile.lastName || null,
        email: normalizedEmail,
        password_hash: null,
        status: constants.USER_STATUS.ACTIVE,
        auth_provider: constants.AUTH_PROVIDER.GOOGLE,
        attributes: { google_id: profile.sub },
      });
    } else {
      const row = userRow(user);

      if (row.status === constants.USER_STATUS.INACTIVE) {
        throw createHttpError(
          'Your account is inactive. Please contact support or check your email for activation instructions.',
          403
        );
      }

      const attrs =
        row.attributes && typeof row.attributes === 'object' ? { ...row.attributes } : {};

      const existingGoogleId = attrs.google_id ? String(attrs.google_id) : null;

      if (existingGoogleId && existingGoogleId !== profile.sub) {
        throw createHttpError(
          'This email is already linked to a different Google account. Sign in with email and password, or use the original Google account.',
          409
        );
      }

      const updates: Record<string, unknown> = {};

      if (row.status === constants.USER_STATUS.NOT_VERIFIED) {
        updates.status = constants.USER_STATUS.ACTIVE;
        await registration_otps.update(
          { consumed_at: new Date() },
          {
            where: {
              user_id: row.id,
              purpose: constants.OTP_PURPOSE.REGISTRATION,
              consumed_at: null,
            },
          }
        );
      }

      if (!existingGoogleId) {
        updates.attributes = { ...attrs, google_id: profile.sub };
        updates.auth_provider = row.password_hash
          ? constants.AUTH_PROVIDER.BOTH
          : constants.AUTH_PROVIDER.GOOGLE;
      }

      if (!row.first_name && profile.firstName) {
        updates.first_name = profile.firstName;
      }
      if (!row.last_name && profile.lastName) {
        updates.last_name = profile.lastName;
      }

      if (Object.keys(updates).length > 0) {
        await user.update(updates);
        await user.reload();
      }
    }

    const session = await authHelper.buildAuthenticatedSession(
      user,
      req,
      isNewUser ? 'Account created successfully.' : 'User Login successful'
    );
    (session.data as Record<string, unknown>).isNewUser = isNewUser;
    return session;
  } catch (error: unknown) {
    if (isSequelizeDbError(error)) {
      throw createHttpError('Database error during Google sign-in', 500);
    }
    throw error;
  }
}

export async function register(user: { email: string; password: string }) {
  try {
    const { email, password } = user;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await users.findOne({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      if (googleTokenVerifier.isGoogleOnlyUser(existingUser)) {
        throw googleTokenVerifier.googleOnlyAccountError();
      }
      throw createHttpError('User email already exists', 409);
    }

    const transaction = await users.sequelize!.transaction();

    try {
      const newUser = await users.create(
        {
          email: normalizedEmail,
          password_hash: await passwordHelper.hashPassword(password),
          status: constants.USER_STATUS.NOT_VERIFIED,
          auth_provider: constants.AUTH_PROVIDER.LOCAL,
        },
        { transaction }
      );

      const plainOtp = registartionOtpHelper.generateRegistrationOtp();
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + constants.REGISTRATION_OTP_EXPIRY_MINUTES);

      const newUserRow = userRow(newUser);

      await registration_otps.create(
        {
          user_id: newUserRow.id,
          email: normalizedEmail,
          otp_hash: registartionOtpHelper.hashRegistrationOtp(plainOtp),
          purpose: constants.OTP_PURPOSE.REGISTRATION,
          expires_at: expiresAt,
          attempts: 0,
        },
        { transaction }
      );

      await transaction.commit();

      await emailService.sendRegistrationOtpEmail({
        to: normalizedEmail,
        otp: plainOtp,
      });

      const responseData: Record<string, unknown> = {
        userId: newUserRow.id,
        email: normalizedEmail,
      };

      if (node_env !== 'production') {
        responseData.otp = plainOtp;
      }

      return {
        success: true,
        message:
          'Registration successful. Please check your email for a verification code to activate your account.',
        data: responseData,
      };
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error: unknown) {
    rethrowIfHttp(error);
    if (isSequelizeDbError(error)) {
      throw createHttpError('Database error during registration', 500);
    }
    throw error;
  }
}

export async function verifyRegistrationOtp(
  { email, otp }: { email: string; otp: string },
  req: Request | null = null
) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await users.findOne({
    where: { email: normalizedEmail },
  });

  if (!user || userRow(user).status !== constants.USER_STATUS.NOT_VERIFIED) {
    throw createHttpError('Invalid email or verification code.', 400);
  }

  const row = userRow(user);

  const otpRecord = await registration_otps.findOne({
    where: {
      user_id: row.id,
      purpose: constants.OTP_PURPOSE.REGISTRATION,
      consumed_at: null,
      expires_at: { [Op.gt]: new Date() },
    },
    order: [['created_at', 'DESC']],
  });

  if (!otpRecord) {
    throw createHttpError('Verification code expired or invalid. Request a new code.', 400);
  }

  const otpData = otpRecord.toJSON() as { attempts: number; otp_hash: string };

  if (otpData.attempts >= constants.REGISTRATION_OTP_MAX_ATTEMPTS) {
    throw createHttpError('Too many attempts. Request a new verification code.', 400);
  }

  if (registartionOtpHelper.hashRegistrationOtp(String(otp).trim()) !== otpData.otp_hash) {
    await otpRecord.increment('attempts');
    throw createHttpError('Invalid verification code.', 400);
  }

  const verifyTx = await users.sequelize!.transaction();
  try {
    await otpRecord.update({ consumed_at: new Date() }, { transaction: verifyTx });
    await user.update({ status: constants.USER_STATUS.ACTIVE }, { transaction: verifyTx });
    await verifyTx.commit();
  } catch (e) {
    await verifyTx.rollback();
    throw e;
  }

  const session = await authHelper.buildAuthenticatedSession(user, req, 'Email verified successfully.');
  const data = session.data as {
    publicUserData: Record<string, unknown>;
    email: string;
  };
  data.publicUserData.email = normalizedEmail;
  data.email = normalizedEmail;
  return session;
}

export async function resendRegistrationOtp({ email }: { email: string }) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await users.findOne({
    where: { email: normalizedEmail },
  });

  if (!user || userRow(user).status !== constants.USER_STATUS.NOT_VERIFIED) {
    throw createHttpError(
      'No pending verification for this email, or the account is already active.',
      400
    );
  }

  const row = userRow(user);

  await registration_otps.update(
    { consumed_at: new Date() },
    {
      where: {
        user_id: row.id,
        purpose: constants.OTP_PURPOSE.REGISTRATION,
        consumed_at: null,
      },
    }
  );

  const plainOtp = registartionOtpHelper.generateRegistrationOtp();
  const hashedOtp = registartionOtpHelper.hashRegistrationOtp(plainOtp);
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + constants.REGISTRATION_OTP_EXPIRY_MINUTES);

  await registration_otps.create({
    user_id: row.id,
    email: normalizedEmail,
    otp_hash: hashedOtp,
    purpose: constants.OTP_PURPOSE.REGISTRATION,
    expires_at: expiresAt,
    attempts: 0,
  });

  await emailService.sendRegistrationOtpEmail({
    to: normalizedEmail,
    firstName: row.first_name,
    lastName: row.last_name,
    otp: plainOtp,
  });

  const responseData: Record<string, unknown> = { email: normalizedEmail };
  if (node_env !== 'production') {
    responseData.otp = plainOtp;
  }

  return {
    success: true,
    message: 'A new verification code has been sent to your email.',
    data: responseData,
  };
}

export const changePassword = async (req: Request) => {
  try {
    const { current_password, new_password } = req.body;
    const { userId } = req.user!;

    const user = await users.findOne({ where: { id: userId } });
    if (!user) {
      throw createHttpError('User not found', 404);
    }

    const row = userRow(user);

    if (googleTokenVerifier.isGoogleOnlyUser(user)) {
      throw googleTokenVerifier.googleCannotChangePasswordError();
    }

    const isPasswordValid = await passwordHelper.comparePassword(
      current_password,
      row.password_hash
    );
    if (!isPasswordValid) {
      throw createHttpError('Current password is incorrect', 400);
    }

    const isSamePassword = await passwordHelper.comparePassword(new_password, row.password_hash);
    if (isSamePassword) {
      throw createHttpError('New password must be different from current password', 400);
    }

    await user.update({ password_hash: await passwordHelper.hashPassword(new_password) });

    return {
      success: true,
      message: 'Password changed successfully',
    };
  } catch (error: unknown) {
    rethrowIfHttp(error);
    if (isSequelizeDbError(error)) {
      const message = error instanceof Error ? error.message : '';
      throw createHttpError(`Database error during password change: ${message}`, 500);
    }
    throw error;
  }
};

export const forgotPassword = async (req: Request) => {
  try {
    const { email } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const userEmail = await users.findOne({
      where: {
        email: normalizedEmail,
      },
    });

    if (!userEmail) {
      throw createHttpError('Email not found in our system. Please check and try again.', 404);
    }

    const row = userRow(userEmail);

    if (row.status === constants.USER_STATUS.INACTIVE) {
      throw createHttpError(
        'Your account is inactive. Please contact support or check your email for activation instructions.',
        400
      );
    }

    if (row.status === constants.USER_STATUS.NOT_VERIFIED) {
      throw createHttpError(
        'Your account is not verified. Please check your email for verification instructions.',
        400
      );
    }

    await registration_otps.update(
      { consumed_at: new Date() },
      {
        where: {
          user_id: row.id,
          purpose: constants.OTP_PURPOSE.PASSWORD_RESET,
          consumed_at: null,
        },
      }
    );

    const plainOtp = registartionOtpHelper.generateRegistrationOtp();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + constants.REGISTRATION_OTP_EXPIRY_MINUTES);

    await registration_otps.create({
      user_id: row.id,
      email: normalizedEmail,
      otp_hash: registartionOtpHelper.hashPasswordResetOtp(plainOtp),
      purpose: constants.OTP_PURPOSE.PASSWORD_RESET,
      expires_at: expiresAt,
      attempts: 0,
    });

    const resetToken = authHelper.generatePasswordResetToken(row.id, normalizedEmail);
    const resetURL = `${frontendUrl}/reset-password?token=${encodeURIComponent(resetToken)}&email=${encodeURIComponent(normalizedEmail)}`;

    await emailService.sendPasswordResetRequestEmail({
      to: normalizedEmail,
      firstName: row.first_name,
      lastName: row.last_name,
      otp: plainOtp,
      resetLink: resetURL,
    });

    const responseObj: Record<string, unknown> = {
      message: 'Check your email for a link or verification code to reset your password.',
      email: normalizedEmail,
    };

    if (node_env !== 'production') {
      responseObj.reset_link = resetURL;
      responseObj.token = resetToken;
      responseObj.otp = plainOtp;
    }

    return {
      success: true,
      message: responseObj.message as string,
      data: responseObj,
    };
  } catch (error: unknown) {
    rethrowIfHttp(error);
    if (isSequelizeDbError(error)) {
      const message = error instanceof Error ? error.message : '';
      throw createHttpError(`Database error during forgot password: ${message}`, 500);
    }
    throw error;
  }
};

export async function verifyForgotPasswordOtp({ email, otp }: { email: string; otp: string }) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await users.findOne({
    where: { email: normalizedEmail },
  });

  if (!user || userRow(user).status !== constants.USER_STATUS.ACTIVE) {
    throw createHttpError('Invalid email or verification code.', 400);
  }

  const row = userRow(user);

  const otpRecord = await registration_otps.findOne({
    where: {
      user_id: row.id,
      purpose: constants.OTP_PURPOSE.PASSWORD_RESET,
      consumed_at: null,
      expires_at: { [Op.gt]: new Date() },
    },
    order: [['created_at', 'DESC']],
  });

  if (!otpRecord) {
    throw createHttpError('Verification code expired or invalid. Request a new code.', 400);
  }

  const otpData = otpRecord.toJSON() as { attempts: number; otp_hash: string };

  if (otpData.attempts >= constants.REGISTRATION_OTP_MAX_ATTEMPTS) {
    throw createHttpError('Too many attempts. Request a new verification code.', 400);
  }

  if (registartionOtpHelper.hashPasswordResetOtp(String(otp).trim()) !== otpData.otp_hash) {
    await otpRecord.increment('attempts');
    throw createHttpError('Invalid verification code.', 400);
  }

  const tx = await users.sequelize!.transaction();
  try {
    await otpRecord.update({ consumed_at: new Date() }, { transaction: tx });
    await tx.commit();
  } catch (e) {
    await tx.rollback();
    throw e;
  }

  const resetToken = authHelper.generatePasswordResetToken(row.id, normalizedEmail);

  return {
    success: true,
    message: 'Code verified. You can set a new password.',
    data: {
      token: resetToken,
      email: normalizedEmail,
    },
  };
}

export async function resendForgotPasswordOtp({ email }: { email: string }) {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await users.findOne({
    where: { email: normalizedEmail },
  });

  if (!user || userRow(user).status !== constants.USER_STATUS.ACTIVE) {
    throw createHttpError('No active account found for this email, or reset is not available.', 400);
  }

  const row = userRow(user);

  await registration_otps.update(
    { consumed_at: new Date() },
    {
      where: {
        user_id: row.id,
        purpose: constants.OTP_PURPOSE.PASSWORD_RESET,
        consumed_at: null,
      },
    }
  );

  const plainOtp = registartionOtpHelper.generateRegistrationOtp();
  const hashedOtp = registartionOtpHelper.hashPasswordResetOtp(plainOtp);
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + constants.REGISTRATION_OTP_EXPIRY_MINUTES);

  await registration_otps.create({
    user_id: row.id,
    email: normalizedEmail,
    otp_hash: hashedOtp,
    purpose: constants.OTP_PURPOSE.PASSWORD_RESET,
    expires_at: expiresAt,
    attempts: 0,
  });

  await emailService.sendPasswordResetOtpEmail({
    to: normalizedEmail,
    firstName: row.first_name,
    lastName: row.last_name,
    otp: plainOtp,
  });

  const responseData: Record<string, unknown> = { email: normalizedEmail };
  if (node_env !== 'production') {
    responseData.otp = plainOtp;
  }

  return {
    success: true,
    message: 'A new verification code has been sent to your email.',
    data: responseData,
  };
}

export const resetPassword = async (req: Request) => {
  try {
    const { token, new_password } = req.body;

    const decoded = authHelper.verifyPasswordResetToken(token);

    const user = await users.findOne({
      where: {
        id: decoded.userId,
        email: decoded.email,
        status: constants.USER_STATUS.ACTIVE,
      },
    });

    if (!user) {
      throw createHttpError('User not found', 404);
    }

    const row = userRow(user);

    if (row.password_hash) {
      const isSamePassword = await passwordHelper.comparePassword(new_password, row.password_hash);
      if (isSamePassword) {
        throw createHttpError('New password must be different from your current password', 400);
      }
    }

    await user.update({
      password_hash: await passwordHelper.hashPassword(new_password),
      auth_provider: resolveAuthProviderAfterPasswordSet(row),
    });

    await refreshTokenService.revokeAllUserSessions(row.id);

    return {
      success: true,
      message: 'Password reset successfully',
    };
  } catch (error: unknown) {
    rethrowIfHttp(error);
    if (isSequelizeDbError(error)) {
      const message = error instanceof Error ? error.message : '';
      throw createHttpError(`Database error during password reset: ${message}`, 500);
    }
    throw error;
  }
};

export const refreshToken = async (req: Request) => {
  try {
    const { refreshToken: refreshTokenFromBody } = req.body;
    const result = await refreshTokenService.refreshAccessToken(refreshTokenFromBody);

    return {
      success: true,
      message: result.message,
      data: {
        user: result.user,
        accessToken: result.tokens.accessToken,
        refreshToken: result.tokens.refreshToken,
      },
    };
  } catch (error: unknown) {
    rethrowIfHttp(error);
    if (isSequelizeDbError(error)) {
      const message = error instanceof Error ? error.message : '';
      throw createHttpError(`Database error during refresh token: ${message}`, 500);
    }
    throw error;
  }
};

export const logout = async (req: Request) => {
  try {
    const { refreshToken: refreshTokenFromBody, accessToken } = req.body;
    return await refreshTokenService.logoutSession(refreshTokenFromBody, accessToken);
  } catch (error: unknown) {
    rethrowIfHttp(error);
    if (isSequelizeDbError(error)) {
      const message = error instanceof Error ? error.message : '';
      throw createHttpError(`Database error during logout: ${message}`, 500);
    }
    throw error;
  }
};
import type { Request } from 'express';
import { users } from '../model/init-models';
import { createHttpError, isHttpError } from '../types/errors';

export const getUserProfile = async (req: Request) => {
  try {
    const userId = req?.user?.userId || (req?.user as { id?: string | number })?.id;

    if (!userId) {
      throw createHttpError('User ID not found in token', 404);
    }

    const user = await users.findByPk(userId);

    if (!user) {
      throw createHttpError('User not found in database', 404);
    }

    const userData = user.toJSON() as Record<string, unknown>;

    const userProfile = {
      id: userData.id,
      first_name: userData.first_name,
      last_name: userData.last_name,
      email: userData.email,
      phone: userData.phone,
      status: userData.status,
      auth_provider: userData.auth_provider,
      updated_at: userData.updatedAt ?? userData.updated_at,
    };

    return {
      success: true,
      message: 'User profile retrieved successfully',
      data: userProfile,
    };
  } catch (err: unknown) {
    if (isHttpError(err)) {
      throw err;
    }
    if (err instanceof Error && err.name === 'SequelizeDatabaseError') {
      throw createHttpError(`Database error during get user profile: ${err.message}`, 500);
    }
    throw err;
  }
};
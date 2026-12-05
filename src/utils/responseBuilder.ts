import type { Response } from 'express';

export const StatusCodes = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

interface BuildResponseOptions {
  statusCode: number;
  success: boolean;
  message: string;
  data?: unknown;
  meta?: unknown;
  errors?: unknown;
}

const buildResponse = (res: Response, { statusCode, success, message, data = null, meta = null, errors = null }: BuildResponseOptions) => {
  const response: Record<string, unknown> = {
    success,
    message,
  };

  if (data !== null) response.data = data;
  if (meta !== null) response.meta = meta;
  if (errors !== null) response.errors = errors;

  return res.status(statusCode).json(response);
};

export const success = {
  ok: (res: Response, message = 'Success', data: unknown = null, meta: unknown = null) =>
    buildResponse(res, {
      statusCode: StatusCodes.OK,
      success: true,
      message,
      data,
      meta,
    }),

  created: (res: Response, message = 'Resource created successfully', data: unknown = null) =>
    buildResponse(res, {
      statusCode: StatusCodes.CREATED,
      success: true,
      message,
      data,
    }),

  noContent: (res: Response, message = 'No content') =>
    buildResponse(res, {
      statusCode: StatusCodes.NO_CONTENT,
      success: true,
      message,
    }),

  paginated: (res: Response, data: unknown, pagination: unknown, message = 'Data retrieved successfully') =>
    buildResponse(res, {
      statusCode: StatusCodes.OK,
      success: true,
      message,
      data,
      meta: { pagination },
    }),
};

export const error = {
  badRequest: (res: Response, message = 'Bad request', errors: unknown = null) =>
    buildResponse(res, {
      statusCode: StatusCodes.BAD_REQUEST,
      success: false,
      message,
      errors,
    }),

  unauthorized: (res: Response, message = 'Unauthorized access') =>
    buildResponse(res, {
      statusCode: StatusCodes.UNAUTHORIZED,
      success: false,
      message,
    }),

  forbidden: (res: Response, message = 'Access forbidden') =>
    buildResponse(res, {
      statusCode: StatusCodes.FORBIDDEN,
      success: false,
      message,
    }),

  notFound: (res: Response, message = 'Resource not found') =>
    buildResponse(res, {
      statusCode: StatusCodes.NOT_FOUND,
      success: false,
      message,
    }),

  conflict: (res: Response, message = 'Resource conflict', errors: unknown = null) =>
    buildResponse(res, {
      statusCode: StatusCodes.CONFLICT,
      success: false,
      message,
      errors,
    }),

  validation: (res: Response, message = 'Validation failed', errors: unknown = null) =>
    buildResponse(res, {
      statusCode: StatusCodes.UNPROCESSABLE_ENTITY,
      success: false,
      message,
      errors,
    }),

  internal: (res: Response, message = 'Internal server error', err: unknown = null) =>
    buildResponse(res, {
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      success: false,
      message,
      errors:
        err instanceof Error
          ? [{ message: err.message, stack: process.env.NODE_ENV === 'development' ? err.stack : undefined }]
          : null,
    }),

  serviceUnavailable: (res: Response, message = 'Service temporarily unavailable') =>
    buildResponse(res, {
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      success: false,
      message,
    }),
};

export const custom = (res: Response, statusCode: number, responseData: Record<string, unknown>) => {
  const response = {
    success: statusCode < 400,
    timestamp: Date.now(),
    ...responseData,
  };

  return res.status(statusCode).json(response);
};
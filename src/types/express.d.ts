import type { JwtAccessPayload } from './jwt';

declare global {
  namespace Express {
    interface User extends JwtAccessPayload {
      isBypass?: boolean;
    }
  }
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: Express.User;
  }
}

export {};
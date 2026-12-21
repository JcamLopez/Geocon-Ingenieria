import type { Role } from '@geocon/shared';

declare global {
  namespace Express {
    interface Request {
      /** Lo adjunta requireAuth. */
      user?: { id: number; role: Role };
    }
  }
}

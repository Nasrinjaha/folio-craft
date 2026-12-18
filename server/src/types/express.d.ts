// Request fields set by our middleware.
import 'express';

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAdmin: the logged-in owner and their AdminSession (docs/auth.md#auth-middleware). */
      owner?: { id: number; sessionId: number };
    }
  }
}

export {};

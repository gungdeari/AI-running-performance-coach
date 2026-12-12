
import type { Request } from 'express';

export interface AuthenticatedUser {
  id: string;
  name: string | null;
}

export interface AuthenticatedSession {
  id: string;
  user: AuthenticatedUser;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
  session?: AuthenticatedSession;
}
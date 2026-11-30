import { Request } from 'express';

export interface AuthenticatedUser {
  id: string;
  name: string | null;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
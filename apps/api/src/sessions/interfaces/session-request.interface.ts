import type { Request } from 'express';

export interface ISessionRequest extends Request {
  sessionUsername?: string;
}

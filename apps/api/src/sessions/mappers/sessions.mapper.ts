import type { ISessionResponse } from '@fleet/contracts';
import { z } from 'zod';
import type { SessionRecord } from '../types/sessions.types.js';

const SessionRecordSchema = z.object({
  username: z.string(),
  expiresAt: z.string(),
}) satisfies z.ZodType<SessionRecord>;

export class SessionsMapper {
  static toRecord(stored: string | null): SessionRecord | null {
    return stored === null ? null : SessionRecordSchema.parse(JSON.parse(stored));
  }

  static toResponse(session: SessionRecord | null): ISessionResponse {
    return { username: session?.username ?? null, expiresAt: session?.expiresAt ?? null };
  }
}

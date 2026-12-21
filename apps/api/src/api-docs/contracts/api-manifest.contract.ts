import { z } from 'zod';

export const ApiManifestSchema = z.object({ name: z.string(), version: z.string().min(1) });

import { z } from 'zod';

const doors = z.array(z.number().int().min(1).max(24)).max(24);
export const adventProgress = z.object({ opened: doors, dismissed: doors });
export type AdventProgress = z.infer<typeof adventProgress>;

export const adventPosterName = z.object({ name: z.string().regex(/^jour_(0[1-9]|1\d|2[0-4])\.png$/) });
export const adventPosterSaved = z.object({ door: z.number().int().min(1).max(24) });
export type AdventPosterSaved = z.infer<typeof adventPosterSaved>;

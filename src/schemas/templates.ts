import { z } from 'zod';
import { sessionTypeSchema } from './attendance';

export const createSessionTemplateSchema = z.object({
  communityId: z.string().min(1),
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  sessionType: sessionTypeSchema,
  defaultCapacity: z.number().int().positive().optional(),
  defaultDuration: z.number().int().positive().optional(),
  recurrence: z.record(z.any()).optional(),
  defaultMetadata: z.record(z.any()).optional(),
});

export const updateSessionTemplateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  sessionType: sessionTypeSchema.optional(),
  defaultCapacity: z.number().int().positive().optional(),
  defaultDuration: z.number().int().positive().optional(),
  recurrence: z.record(z.any()).optional(),
  defaultMetadata: z.record(z.any()).optional(),
  isActive: z.boolean().optional(),
});

export const instantiateSessionSchema = z.object({
  scheduledAt: z.string().datetime(),
  facilitatorId: z.string().optional(),
  capacity: z.number().int().positive().optional(),
  metaJson: z.record(z.any()).optional(),
});

export type CreateSessionTemplateInput = z.infer<typeof createSessionTemplateSchema>;
export type UpdateSessionTemplateInput = z.infer<typeof updateSessionTemplateSchema>;
export type InstantiateSessionInput = z.infer<typeof instantiateSessionSchema>;

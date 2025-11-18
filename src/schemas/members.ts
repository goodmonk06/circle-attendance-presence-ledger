import { z } from 'zod';

export const memberStatusSchema = z.enum(['active', 'inactive', 'suspended', 'archived']);

export const createMemberProfileSchema = z.object({
  communityId: z.string().min(1),
  externalRef: z.string().optional(),
  displayName: z.string().min(1).max(100),
  email: z.string().email().optional(),
  timezone: z.string().default('UTC'),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional(),
  preferences: z.record(z.any()).optional(),
});

export const updateMemberProfileSchema = z.object({
  displayName: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  timezone: z.string().optional(),
  status: memberStatusSchema.optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional(),
  preferences: z.record(z.any()).optional(),
});

export type CreateMemberProfileInput = z.infer<typeof createMemberProfileSchema>;
export type UpdateMemberProfileInput = z.infer<typeof updateMemberProfileSchema>;

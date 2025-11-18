import { z } from 'zod';

export const sessionTypeSchema = z.enum(['circle', 'class', 'ritual', 'other']);
export const attendanceStatusSchema = z.enum(['present', 'absent', 'late']);

export const createSessionSchema = z.object({
  communityId: z.string().min(1),
  externalRef: z.string().optional(),
  sessionType: sessionTypeSchema,
  scheduledAt: z.string().datetime(),
  metaJson: z.record(z.any()).optional(),
});

export const createAttendanceRecordSchema = z.object({
  sessionRefId: z.string().min(1),
  memberId: z.string().min(1),
  status: attendanceStatusSchema,
  checkInAt: z.string().datetime().optional(),
  checkOutAt: z.string().datetime().optional(),
});

export const bulkCreateAttendanceSchema = z.object({
  sessionRefId: z.string().min(1),
  records: z.array(
    z.object({
      memberId: z.string().min(1),
      status: attendanceStatusSchema,
      checkInAt: z.string().datetime().optional(),
      checkOutAt: z.string().datetime().optional(),
    })
  ),
});

export const updateAttendanceRecordSchema = z.object({
  status: attendanceStatusSchema.optional(),
  checkInAt: z.string().datetime().optional(),
  checkOutAt: z.string().datetime().optional(),
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type CreateAttendanceRecordInput = z.infer<typeof createAttendanceRecordSchema>;
export type BulkCreateAttendanceInput = z.infer<typeof bulkCreateAttendanceSchema>;
export type UpdateAttendanceRecordInput = z.infer<typeof updateAttendanceRecordSchema>;

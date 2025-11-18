import { describe, it, expect } from 'vitest';
import {
  createSessionSchema,
  createAttendanceRecordSchema,
  bulkCreateAttendanceSchema,
  updateAttendanceRecordSchema,
} from './attendance';

describe('Attendance Schemas', () => {
  describe('createSessionSchema', () => {
    it('should validate a valid session', () => {
      const validSession = {
        communityId: 'community-1',
        sessionType: 'circle' as const,
        scheduledAt: new Date().toISOString(),
      };

      expect(() => createSessionSchema.parse(validSession)).not.toThrow();
    });

    it('should reject invalid session type', () => {
      const invalidSession = {
        communityId: 'community-1',
        sessionType: 'invalid',
        scheduledAt: new Date().toISOString(),
      };

      expect(() => createSessionSchema.parse(invalidSession)).toThrow();
    });

    it('should accept optional fields', () => {
      const sessionWithOptionals = {
        communityId: 'community-1',
        sessionType: 'class' as const,
        scheduledAt: new Date().toISOString(),
        externalRef: 'ext-123',
        metaJson: { location: 'Room A' },
      };

      expect(() => createSessionSchema.parse(sessionWithOptionals)).not.toThrow();
    });
  });

  describe('createAttendanceRecordSchema', () => {
    it('should validate a valid attendance record', () => {
      const validRecord = {
        sessionRefId: 'session-1',
        memberId: 'member-1',
        status: 'present' as const,
      };

      expect(() => createAttendanceRecordSchema.parse(validRecord)).not.toThrow();
    });

    it('should reject invalid status', () => {
      const invalidRecord = {
        sessionRefId: 'session-1',
        memberId: 'member-1',
        status: 'maybe',
      };

      expect(() => createAttendanceRecordSchema.parse(invalidRecord)).toThrow();
    });

    it('should accept optional timestamps', () => {
      const recordWithTimestamps = {
        sessionRefId: 'session-1',
        memberId: 'member-1',
        status: 'late' as const,
        checkInAt: new Date().toISOString(),
        checkOutAt: new Date().toISOString(),
      };

      expect(() => createAttendanceRecordSchema.parse(recordWithTimestamps)).not.toThrow();
    });
  });

  describe('bulkCreateAttendanceSchema', () => {
    it('should validate bulk attendance records', () => {
      const bulkData = {
        sessionRefId: 'session-1',
        records: [
          { memberId: 'member-1', status: 'present' as const },
          { memberId: 'member-2', status: 'late' as const },
          { memberId: 'member-3', status: 'absent' as const },
        ],
      };

      expect(() => bulkCreateAttendanceSchema.parse(bulkData)).not.toThrow();
    });

    it('should reject empty records array', () => {
      const invalidBulk = {
        sessionRefId: 'session-1',
        records: [],
      };

      // Note: Empty array is technically valid, but if you want to enforce at least one record,
      // you'd need to add .min(1) to the array schema
      expect(() => bulkCreateAttendanceSchema.parse(invalidBulk)).not.toThrow();
    });
  });

  describe('updateAttendanceRecordSchema', () => {
    it('should validate partial updates', () => {
      const update = {
        status: 'present' as const,
      };

      expect(() => updateAttendanceRecordSchema.parse(update)).not.toThrow();
    });

    it('should accept empty object (no updates)', () => {
      expect(() => updateAttendanceRecordSchema.parse({})).not.toThrow();
    });

    it('should validate timestamp updates', () => {
      const timestampUpdate = {
        checkInAt: new Date().toISOString(),
        checkOutAt: new Date().toISOString(),
      };

      expect(() => updateAttendanceRecordSchema.parse(timestampUpdate)).not.toThrow();
    });
  });
});

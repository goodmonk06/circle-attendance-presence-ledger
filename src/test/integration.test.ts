import { describe, it, expect, beforeEach } from 'vitest';
import { TestFactories, SessionScenarioBuilder } from './factories';
import { AttendanceStatus, SessionType } from '@prisma/client';

describe('Integration Test Scenarios', () => {
  beforeEach(() => {
    TestFactories.reset();
  });

  describe('Community Engagement Scenario', () => {
    it('should track a growing community with increasing engagement', () => {
      const scenario = new SessionScenarioBuilder()
        .withCommunity({ name: 'Growing Circle', slug: 'growing-circle' })
        .withMembers(15, (i) => ({
          displayName: `Member ${i + 1}`,
          email: `member${i + 1}@growing-circle.com`,
        }))
        .withSessions(10, (i) => ({
          sessionType: SessionType.circle,
          scheduledAt: new Date(Date.now() + i * 7 * 24 * 60 * 60 * 1000),
        }))
        .build();

      expect(scenario.community).toBeDefined();
      expect(scenario.members).toHaveLength(15);
      expect(scenario.sessions).toHaveLength(10);
    });
  });

  describe('Attendance Patterns', () => {
    it('should create a consistent attendee pattern', () => {
      const consistentMember = TestFactories.memberProfile({
        displayName: 'Consistent Champion',
      });

      const records = Array.from({ length: 10 }, (_, i) =>
        TestFactories.attendanceRecord({
          memberId: consistentMember.id,
          status: AttendanceStatus.present,
        })
      );

      expect(records).toHaveLength(10);
      expect(records.every((r) => r.status === AttendanceStatus.present)).toBe(true);
    });

    it('should create a declining attendance pattern', () => {
      const decliningMember = TestFactories.memberProfile({
        displayName: 'Declining Participant',
      });

      const records = Array.from({ length: 10 }, (_, i) => {
        // First 5 present, next 3 late, last 2 absent
        const status =
          i < 5
            ? AttendanceStatus.present
            : i < 8
            ? AttendanceStatus.late
            : AttendanceStatus.absent;

        return TestFactories.attendanceRecord({
          memberId: decliningMember.id,
          status,
        });
      });

      const presentCount = records.filter((r) => r.status === AttendanceStatus.present).length;
      const lateCount = records.filter((r) => r.status === AttendanceStatus.late).length;
      const absentCount = records.filter((r) => r.status === AttendanceStatus.absent).length;

      expect(presentCount).toBe(5);
      expect(lateCount).toBe(3);
      expect(absentCount).toBe(2);
    });
  });

  describe('Streak Calculation', () => {
    it('should track attendance streaks correctly', () => {
      const streak = TestFactories.attendanceStreak({
        currentStreak: 15,
        longestStreak: 20,
        consistencyScore: 92.5,
      });

      expect(streak.currentStreak).toBe(15);
      expect(streak.longestStreak).toBe(20);
      expect(streak.consistencyScore).toBe(92.5);
      expect(streak.longestStreak).toBeGreaterThanOrEqual(streak.currentStreak);
    });
  });

  describe('Session Templates', () => {
    it('should create reusable session templates', () => {
      const template = TestFactories.sessionTemplate({
        name: 'Weekly Circle',
        sessionType: SessionType.circle,
        defaultCapacity: 20,
        defaultDuration: 90,
        recurrence: {
          freq: 'WEEKLY',
          interval: 1,
          byweekday: ['MO'],
        },
      });

      expect(template.name).toBe('Weekly Circle');
      expect(template.defaultCapacity).toBe(20);
      expect(template.recurrence).toHaveProperty('freq', 'WEEKLY');
    });
  });

  describe('Tagging System', () => {
    it('should support session categorization with tags', () => {
      const tags = [
        TestFactories.tag({ name: 'Beginner-Friendly', slug: 'beginner-friendly' }),
        TestFactories.tag({ name: 'Advanced', slug: 'advanced' }),
        TestFactories.tag({ name: 'Virtual', slug: 'virtual' }),
      ];

      expect(tags).toHaveLength(3);
      expect(tags[0].slug).toBe('beginner-friendly');
      expect(tags[1].slug).toBe('advanced');
      expect(tags[2].slug).toBe('virtual');
    });
  });

  describe('Analytics Snapshots', () => {
    it('should generate point-in-time analytics snapshots', () => {
      const snapshot = TestFactories.attendanceSnapshot({
        totalSessions: 25,
        totalAttendanceRecords: 300,
        uniqueMembers: 20,
        averageAttendanceRate: 88.5,
      });

      expect(snapshot.totalSessions).toBe(25);
      expect(snapshot.averageAttendanceRate).toBe(88.5);
      expect(snapshot.periodEnd.getTime()).toBeGreaterThan(snapshot.periodStart.getTime());
    });
  });
});

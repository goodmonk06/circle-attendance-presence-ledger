/**
 * Test data factories
 * Use these to create test data consistently across tests
 */

import { AttendanceStatus, SessionType, MemberStatus, CommunityStatus } from '@prisma/client';

export class TestFactories {
  private static counter = 0;

  private static nextId(): number {
    return ++this.counter;
  }

  static community(overrides?: Partial<any>) {
    const id = this.nextId();
    return {
      name: `Test Community ${id}`,
      slug: `test-community-${id}`,
      description: `A test community for testing purposes`,
      timezone: 'UTC',
      status: CommunityStatus.active,
      settings: {},
      ...overrides,
    };
  }

  static memberProfile(overrides?: Partial<any>) {
    const id = this.nextId();
    return {
      communityId: `community-${id}`,
      displayName: `Test Member ${id}`,
      email: `member${id}@test.com`,
      timezone: 'UTC',
      status: MemberStatus.active,
      bio: `Bio for test member ${id}`,
      preferences: {},
      ...overrides,
    };
  }

  static sessionTemplate(overrides?: Partial<any>) {
    const id = this.nextId();
    return {
      communityId: `community-${id}`,
      name: `Test Template ${id}`,
      description: `A test session template`,
      sessionType: SessionType.circle,
      defaultCapacity: 20,
      defaultDuration: 60,
      isActive: true,
      defaultMetadata: {},
      ...overrides,
    };
  }

  static sessionRef(overrides?: Partial<any>) {
    const id = this.nextId();
    const now = new Date();
    return {
      communityId: `community-${id}`,
      sessionType: SessionType.circle,
      scheduledAt: new Date(now.getTime() + id * 24 * 60 * 60 * 1000),
      capacity: 20,
      isRecurring: false,
      metaJson: {},
      ...overrides,
    };
  }

  static attendanceRecord(overrides?: Partial<any>) {
    const id = this.nextId();
    return {
      sessionRefId: `session-${id}`,
      memberId: `member-${id}`,
      status: AttendanceStatus.present,
      checkInAt: new Date(),
      ...overrides,
    };
  }

  static tag(overrides?: Partial<any>) {
    const id = this.nextId();
    return {
      name: `Test Tag ${id}`,
      slug: `test-tag-${id}`,
      color: '#3B82F6',
      category: 'test',
      ...overrides,
    };
  }

  static attendanceStreak(overrides?: Partial<any>) {
    const id = this.nextId();
    return {
      memberId: `member-${id}`,
      communityId: `community-${id}`,
      currentStreak: 5,
      longestStreak: 10,
      consistencyScore: 85.0,
      lastAttendanceAt: new Date(),
      ...overrides,
    };
  }

  static attendanceSnapshot(overrides?: Partial<any>) {
    const id = this.nextId();
    const now = new Date();
    const periodStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const periodEnd = now;

    return {
      communityId: `community-${id}`,
      snapshotDate: now,
      periodStart,
      periodEnd,
      totalSessions: 10,
      totalAttendanceRecords: 100,
      uniqueMembers: 15,
      averageAttendanceRate: 85.5,
      metadata: {},
      ...overrides,
    };
  }

  /**
   * Reset the counter (useful between tests)
   */
  static reset(): void {
    this.counter = 0;
  }
}

/**
 * Builder pattern for complex test scenarios
 */
export class SessionScenarioBuilder {
  private community: any;
  private members: any[] = [];
  private sessions: any[] = [];
  private attendanceRecords: any[] = [];

  withCommunity(data?: Partial<any>) {
    this.community = TestFactories.community(data);
    return this;
  }

  withMembers(count: number, dataFn?: (index: number) => Partial<any>) {
    for (let i = 0; i < count; i++) {
      const data = dataFn ? dataFn(i) : {};
      this.members.push(
        TestFactories.memberProfile({
          communityId: this.community?.id || 'community-1',
          ...data,
        })
      );
    }
    return this;
  }

  withSessions(count: number, dataFn?: (index: number) => Partial<any>) {
    for (let i = 0; i < count; i++) {
      const data = dataFn ? dataFn(i) : {};
      this.sessions.push(
        TestFactories.sessionRef({
          communityId: this.community?.id || 'community-1',
          ...data,
        })
      );
    }
    return this;
  }

  withAttendance(
    sessionIndex: number,
    memberIndex: number,
    status: AttendanceStatus = AttendanceStatus.present
  ) {
    if (!this.sessions[sessionIndex] || !this.members[memberIndex]) {
      throw new Error('Session or member not found at specified index');
    }

    this.attendanceRecords.push(
      TestFactories.attendanceRecord({
        sessionRefId: this.sessions[sessionIndex].id,
        memberId: this.members[memberIndex].id,
        status,
      })
    );
    return this;
  }

  build() {
    return {
      community: this.community,
      members: this.members,
      sessions: this.sessions,
      attendanceRecords: this.attendanceRecords,
    };
  }
}

/**
 * Domain event types
 */

export enum EventType {
  // Session events
  SESSION_CREATED = 'session.created',
  SESSION_UPDATED = 'session.updated',
  SESSION_DELETED = 'session.deleted',

  // Attendance events
  ATTENDANCE_RECORDED = 'attendance.recorded',
  ATTENDANCE_UPDATED = 'attendance.updated',
  ATTENDANCE_DELETED = 'attendance.deleted',
  BULK_ATTENDANCE_RECORDED = 'attendance.bulk_recorded',

  // Member events
  MEMBER_CREATED = 'member.created',
  MEMBER_UPDATED = 'member.updated',
  MEMBER_STATUS_CHANGED = 'member.status_changed',

  // Streak events
  STREAK_ACHIEVED = 'streak.achieved',
  STREAK_BROKEN = 'streak.broken',
  MILESTONE_REACHED = 'streak.milestone_reached',

  // Analytics events
  SNAPSHOT_GENERATED = 'analytics.snapshot_generated',
  REPORT_GENERATED = 'analytics.report_generated',
}

export interface BaseEvent {
  id: string;
  type: EventType;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export interface SessionCreatedEvent extends BaseEvent {
  type: EventType.SESSION_CREATED;
  payload: {
    sessionId: string;
    communityId: string;
    sessionType: string;
    scheduledAt: Date;
  };
}

export interface SessionUpdatedEvent extends BaseEvent {
  type: EventType.SESSION_UPDATED;
  payload: {
    sessionId: string;
    changes: Record<string, any>;
  };
}

export interface SessionDeletedEvent extends BaseEvent {
  type: EventType.SESSION_DELETED;
  payload: {
    sessionId: string;
    communityId: string;
  };
}

export interface AttendanceRecordedEvent extends BaseEvent {
  type: EventType.ATTENDANCE_RECORDED;
  payload: {
    recordId: string;
    sessionId: string;
    memberId: string;
    status: string;
    checkInAt?: Date;
  };
}

export interface AttendanceUpdatedEvent extends BaseEvent {
  type: EventType.ATTENDANCE_UPDATED;
  payload: {
    recordId: string;
    previousStatus: string;
    newStatus: string;
    memberId: string;
  };
}

export interface BulkAttendanceRecordedEvent extends BaseEvent {
  type: EventType.BULK_ATTENDANCE_RECORDED;
  payload: {
    sessionId: string;
    recordCount: number;
    memberIds: string[];
  };
}

export interface MemberCreatedEvent extends BaseEvent {
  type: EventType.MEMBER_CREATED;
  payload: {
    memberId: string;
    communityId: string;
    displayName: string;
  };
}

export interface MemberUpdatedEvent extends BaseEvent {
  type: EventType.MEMBER_UPDATED;
  payload: {
    memberId: string;
    changes: Record<string, any>;
  };
}

export interface StreakAchievedEvent extends BaseEvent {
  type: EventType.STREAK_ACHIEVED;
  payload: {
    memberId: string;
    streakLength: number;
    isMilestone: boolean;
  };
}

export interface StreakBrokenEvent extends BaseEvent {
  type: EventType.STREAK_BROKEN;
  payload: {
    memberId: string;
    previousStreak: number;
  };
}

export interface SnapshotGeneratedEvent extends BaseEvent {
  type: EventType.SNAPSHOT_GENERATED;
  payload: {
    snapshotId: string;
    communityId: string;
    periodStart: Date;
    periodEnd: Date;
  };
}

export type DomainEvent =
  | SessionCreatedEvent
  | SessionUpdatedEvent
  | SessionDeletedEvent
  | AttendanceRecordedEvent
  | AttendanceUpdatedEvent
  | BulkAttendanceRecordedEvent
  | MemberCreatedEvent
  | MemberUpdatedEvent
  | StreakAchievedEvent
  | StreakBrokenEvent
  | SnapshotGeneratedEvent;

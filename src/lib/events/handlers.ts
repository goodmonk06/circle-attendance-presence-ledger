/**
 * Default event handlers
 * These handlers perform side effects in response to domain events
 */

import { logger } from '../logger';
import { metrics, METRICS } from '../metrics';
import { adapterRegistry } from '../adapters';
import {
  EventType,
  AttendanceRecordedEvent,
  StreakAchievedEvent,
  SessionCreatedEvent,
} from './types';
import { eventBus } from './eventBus';

/**
 * Log all events for audit trail
 */
export function setupAuditLogging(): void {
  eventBus.onAny((event) => {
    logger.info('Domain event', {
      eventType: event.type,
      eventId: event.id,
      payload: event.payload,
    });
  });
}

/**
 * Update metrics when attendance is recorded
 */
export function setupAttendanceMetrics(): void {
  eventBus.on(EventType.ATTENDANCE_RECORDED, (event: AttendanceRecordedEvent) => {
    metrics.counter(METRICS.ATTENDANCE_RECORDED, {
      status: event.payload.status,
    });
  });

  eventBus.on(EventType.BULK_ATTENDANCE_RECORDED, (event) => {
    metrics.counter(METRICS.ATTENDANCE_RECORDED, {
      count: event.payload.recordCount,
    });
  });
}

/**
 * Send notifications when streaks are achieved
 */
export function setupStreakNotifications(): void {
  eventBus.on(EventType.STREAK_ACHIEVED, async (event: StreakAchievedEvent) => {
    if (event.payload.isMilestone) {
      const adapter = adapterRegistry.getNotificationAdapter();

      await adapter.send({
        recipientId: event.payload.memberId,
        subject: 'Congratulations on Your Attendance Streak!',
        body: `You've achieved a ${event.payload.streakLength}-day attendance streak! Keep up the great work.`,
        metadata: {
          streakLength: event.payload.streakLength,
          eventType: 'streak_milestone',
        },
      });

      logger.info('Streak milestone notification sent', {
        memberId: event.payload.memberId,
        streakLength: event.payload.streakLength,
      });
    }
  });
}

/**
 * Sync sessions to external calendar
 */
export function setupCalendarSync(): void {
  eventBus.on(EventType.SESSION_CREATED, async (event: SessionCreatedEvent) => {
    const adapter = adapterRegistry.getCalendarAdapter();

    if (!adapter.isConfigured()) {
      return;
    }

    try {
      await adapter.createEvent({
        id: event.payload.sessionId,
        title: `${event.payload.sessionType} Session`,
        startTime: event.payload.scheduledAt,
        metadata: {
          communityId: event.payload.communityId,
          sessionType: event.payload.sessionType,
        },
      });

      logger.info('Session synced to calendar', {
        sessionId: event.payload.sessionId,
      });
    } catch (error) {
      logger.error('Failed to sync session to calendar', error as Error, {
        sessionId: event.payload.sessionId,
      });
    }
  });
}

/**
 * Register all default event handlers
 */
export function registerDefaultHandlers(): void {
  setupAuditLogging();
  setupAttendanceMetrics();
  setupStreakNotifications();
  setupCalendarSync();

  logger.info('Default event handlers registered');
}

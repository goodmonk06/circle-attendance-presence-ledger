# Integration Recipes

This document provides practical patterns for integrating the Presence Ledger with other services in your ecosystem.

## Table of Contents

- [Health Analytics Integration](#health-analytics-integration)
- [Reputation System Integration](#reputation-system-integration)
- [Calendar System Integration](#calendar-system-integration)
- [Notification Service Integration](#notification-service-integration)
- [Data Warehouse Integration](#data-warehouse-integration)
- [Authentication Service Integration](#authentication-service-integration)

---

## Health Analytics Integration

### Use Case
Correlate attendance patterns with health/wellness metrics to understand the relationship between community engagement and well-being.

### Integration Pattern: API Polling

```typescript
// Health Analytics Service
import axios from 'axios';

const PRESENCE_API = process.env.PRESENCE_LEDGER_URL;

async function fetchMemberAttendance(memberId: string, startDate: Date) {
  const response = await axios.get(
    `${PRESENCE_API}/api/reports/member/${memberId}`,
    {
      params: {
        from: startDate.toISOString(),
      },
    }
  );

  return response.data;
}

async function calculateEngagementScore(memberId: string) {
  const attendance = await fetchMemberAttendance(
    memberId,
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
  );

  // Engagement score based on attendance rate
  const engagementScore = attendance.attendanceRate;

  // Weight recent attendance higher
  const recentRecords = attendance.records.slice(0, 5);
  const recentRate = recentRecords.filter(r => r.status === 'present').length / recentRecords.length * 100;

  return {
    overall: engagementScore,
    recent: recentRate,
    trend: recentRate - engagementScore,
  };
}
```

### Integration Pattern: Event Subscription

```typescript
// Subscribe to attendance events via webhook or message queue
// (Requires implementing webhook endpoint in Presence Ledger)

interface AttendanceEvent {
  type: 'attendance.recorded';
  payload: {
    memberId: string;
    sessionId: string;
    status: 'present' | 'late' | 'absent';
    timestamp: string;
  };
}

async function handleAttendanceEvent(event: AttendanceEvent) {
  // Update health analytics in real-time
  if (event.payload.status === 'present') {
    await updateMemberEngagementMetrics(event.payload.memberId);
  }

  // Trigger interventions for declining attendance
  const streak = await checkAttendanceStreak(event.payload.memberId);
  if (streak.currentStreak === 0 && streak.previousStreak > 5) {
    await triggerReEngagementWorkflow(event.payload.memberId);
  }
}
```

### Example Analysis

```typescript
async function analyzeHealthAttendanceCorrelation(cohortId: string) {
  // Fetch attendance data for cohort
  const members = await fetchCohortMembers(cohortId);

  const analysis = await Promise.all(
    members.map(async (member) => {
      const attendance = await fetchMemberAttendance(member.id, sixMonthsAgo);
      const healthMetrics = await fetchHealthMetrics(member.id, sixMonthsAgo);

      return {
        memberId: member.id,
        attendanceRate: attendance.attendanceRate,
        avgWellnessScore: healthMetrics.avgScore,
        correlation: calculateCorrelation(
          attendance.records,
          healthMetrics.scores
        ),
      };
    })
  );

  return analysis;
}
```

---

## Reputation System Integration

### Use Case
Calculate member reputation scores based on attendance patterns, consistency, and engagement.

### Reputation Score Formula

```typescript
interface ReputationFactors {
  attendanceRate: number; // 0-100
  currentStreak: number;
  consistency: number; // 0-100
  longevity: number; // months active
}

async function calculateReputationScore(memberId: string): Promise<number> {
  const [attendance, streak, profile] = await Promise.all([
    fetchMemberAttendance(memberId, oneYearAgo),
    fetchAttendanceStreak(memberId),
    fetchMemberProfile(memberId),
  ]);

  const factors: ReputationFactors = {
    attendanceRate: attendance.attendanceRate,
    currentStreak: streak.currentStreak,
    consistency: streak.consistencyScore,
    longevity: calculateMonthsSince(profile.joinedAt),
  };

  // Weighted scoring formula
  const score =
    factors.attendanceRate * 0.4 +
    Math.min(factors.currentStreak * 5, 100) * 0.25 +
    factors.consistency * 0.25 +
    Math.min(factors.longevity * 2, 100) * 0.1;

  return Math.round(score);
}
```

### Badge System Integration

```typescript
interface Badge {
  id: string;
  name: string;
  description: string;
  criteria: (member: any) => boolean;
}

const attendanceBadges: Badge[] = [
  {
    id: 'perfect-month',
    name: 'Perfect Month',
    description: 'Attended all sessions in a calendar month',
    criteria: async (memberId) => {
      const monthStart = startOfMonth(new Date());
      const attendance = await fetchMemberAttendance(memberId, monthStart);
      return attendance.present === attendance.totalSessions;
    },
  },
  {
    id: 'streak-champion',
    name: 'Streak Champion',
    description: 'Achieved a 30-day attendance streak',
    criteria: async (memberId) => {
      const streak = await fetchAttendanceStreak(memberId);
      return streak.longestStreak >= 30;
    },
  },
  {
    id: 'community-pillar',
    name: 'Community Pillar',
    description: '90%+ attendance over 6 months',
    criteria: async (memberId) => {
      const sixMonthsAgo = new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000);
      const attendance = await fetchMemberAttendance(memberId, sixMonthsAgo);
      return attendance.attendanceRate >= 90;
    },
  },
];

async function checkBadgeEligibility(memberId: string): Promise<Badge[]> {
  const earned: Badge[] = [];

  for (const badge of attendanceBadges) {
    if (await badge.criteria(memberId)) {
      earned.push(badge);
    }
  }

  return earned;
}
```

---

## Calendar System Integration

### Use Case
Sync sessions to external calendar systems (Google Calendar, Outlook) for member convenience.

### Using the Calendar Adapter

```typescript
import { adapterRegistry } from './lib/adapters';

async function syncSessionToCalendar(sessionId: string) {
  const session = await prisma.sessionRef.findUnique({
    where: { id: sessionId },
    include: { community: true },
  });

  if (!session) {
    throw new Error('Session not found');
  }

  const calendarAdapter = adapterRegistry.getCalendarAdapter();

  const endTime = new Date(session.scheduledAt);
  endTime.setMinutes(endTime.getMinutes() + 60); // Default 60 min

  await calendarAdapter.createEvent({
    id: session.id,
    title: `${session.community.name} - ${session.sessionType}`,
    description: `Session type: ${session.sessionType}`,
    startTime: session.scheduledAt,
    endTime: endTime,
    location: session.metaJson?.location || 'TBD',
    metadata: {
      communityId: session.communityId,
      sessionType: session.sessionType,
    },
  });
}
```

### Bidirectional Sync

```typescript
// When external calendar event is created, create session in Presence Ledger
async function handleCalendarEventCreated(calendarEvent: any) {
  // Check if event is attendance-related
  if (!calendarEvent.metadata?.isAttendanceSession) {
    return;
  }

  await axios.post(`${PRESENCE_API}/api/attendance/sessions`, {
    communityId: calendarEvent.metadata.communityId,
    sessionType: calendarEvent.metadata.sessionType || 'other',
    scheduledAt: calendarEvent.startTime,
    externalRef: calendarEvent.id,
    metaJson: {
      calendarEventId: calendarEvent.id,
      location: calendarEvent.location,
    },
  });
}

// When session is updated, update calendar event
async function handleSessionUpdated(sessionId: string, changes: any) {
  const session = await prisma.sessionRef.findUnique({
    where: { id: sessionId },
  });

  if (session?.externalRef) {
    const calendarAdapter = adapterRegistry.getCalendarAdapter();

    await calendarAdapter.updateEvent(session.externalRef, {
      title: changes.title,
      startTime: changes.scheduledAt,
      // ... other fields
    });
  }
}
```

---

## Notification Service Integration

### Use Case
Send attendance reminders, streak notifications, and engagement alerts.

### Reminder System

```typescript
async function sendAttendanceReminders(sessionId: string) {
  const session = await prisma.sessionRef.findUnique({
    where: { id: sessionId },
    include: { community: true },
  });

  // Get community members
  const members = await prisma.memberProfile.findMany({
    where: { communityId: session.communityId, status: 'active' },
  });

  const notificationAdapter = adapterRegistry.getNotificationAdapter();

  // Send reminder 24 hours before
  const reminders = members.map((member) => ({
    recipientId: member.id,
    subject: `Reminder: ${session.community.name} Session Tomorrow`,
    body: `You have a ${session.sessionType} session scheduled for ${session.scheduledAt.toLocaleString()}.`,
    metadata: {
      sessionId: session.id,
      type: 'session_reminder',
    },
  }));

  await notificationAdapter.sendBulk(reminders);
}
```

### Streak Notifications

```typescript
// Listen to StreakAchieved events
eventBus.on(EventType.STREAK_ACHIEVED, async (event) => {
  const member = await prisma.memberProfile.findUnique({
    where: { id: event.payload.memberId },
  });

  if (!member) return;

  const adapter = adapterRegistry.getNotificationAdapter();

  // Milestone achievements
  const milestones = [5, 10, 20, 30, 50, 100];

  if (milestones.includes(event.payload.streakLength)) {
    await adapter.send({
      recipientId: member.id,
      subject: `🎉 ${event.payload.streakLength}-Day Streak Achieved!`,
      body: `Congratulations ${member.displayName}! You've maintained a ${event.payload.streakLength}-day attendance streak. Keep up the amazing commitment!`,
      metadata: {
        streakLength: event.payload.streakLength,
        type: 'streak_milestone',
      },
    });
  }
});
```

---

## Data Warehouse Integration

### Use Case
Export attendance data to a data warehouse for long-term analysis and business intelligence.

### ETL Pipeline

```typescript
// Extract
async function extractAttendanceData(startDate: Date, endDate: Date) {
  const records = await prisma.attendanceRecord.findMany({
    where: {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    },
    include: {
      sessionRef: {
        include: {
          community: true,
        },
      },
      memberProfile: true,
    },
  });

  return records;
}

// Transform
function transformForWarehouse(records: any[]) {
  return records.map((record) => ({
    attendance_record_id: record.id,
    member_id: record.memberId,
    member_name: record.memberProfile?.displayName,
    session_id: record.sessionRefId,
    session_type: record.sessionRef.sessionType,
    community_id: record.sessionRef.communityId,
    community_name: record.sessionRef.community?.name,
    status: record.status,
    check_in_timestamp: record.checkInAt,
    check_out_timestamp: record.checkOutAt,
    session_scheduled_at: record.sessionRef.scheduledAt,
    created_at: record.createdAt,
    // Derived fields
    was_present: ['present', 'late'].includes(record.status),
    was_on_time: record.status === 'present',
    check_in_delay_minutes: calculateDelay(
      record.checkInAt,
      record.sessionRef.scheduledAt
    ),
  }));
}

// Load
async function loadToWarehouse(data: any[]) {
  // Example: Load to Snowflake, BigQuery, or Redshift
  await warehouseClient.bulkInsert('fact_attendance', data);
}

// Schedule ETL daily
cron.schedule('0 2 * * *', async () => {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const today = new Date();

  const data = await extractAttendanceData(yesterday, today);
  const transformed = transformForWarehouse(data);
  await loadToWarehouse(transformed);
});
```

---

## Authentication Service Integration

### Use Case
Integrate with your existing authentication service to secure API endpoints.

### JWT Middleware

```typescript
import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';

interface JWTPayload {
  userId: string;
  email: string;
  roles: string[];
}

async function authenticateRequest(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const authHeader = request.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    reply.status(401).send({ error: 'Unauthorized' });
    return;
  }

  const token = authHeader.substring(7);

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as JWTPayload;

    // Attach user to request
    (request as any).user = payload;
  } catch (error) {
    reply.status(401).send({ error: 'Invalid token' });
  }
}

// Apply to routes
fastify.addHook('preHandler', authenticateRequest);
```

### User Context in Attendance Records

```typescript
// Automatically populate member ID from authenticated user
fastify.post('/api/attendance/check-in/:sessionId', async (request, reply) => {
  const user = (request as any).user;
  const { sessionId } = request.params as { sessionId: string };

  // Look up member profile by user ID
  const member = await prisma.memberProfile.findFirst({
    where: { externalRef: user.userId },
  });

  if (!member) {
    reply.status(404).send({ error: 'Member profile not found' });
    return;
  }

  // Create attendance record
  const record = await prisma.attendanceRecord.create({
    data: {
      sessionRefId: sessionId,
      memberId: member.id,
      status: 'present',
      checkInAt: new Date(),
    },
  });

  return record;
});
```

---

## Common Integration Patterns

### 1. Polling Pattern
- Periodically fetch data from Presence Ledger API
- Suitable for: Batch processing, analytics, reporting
- Frequency: Every 5 minutes to daily

### 2. Webhook Pattern
- Presence Ledger POSTs events to your service
- Suitable for: Real-time reactions, notifications
- Requires: Implementing webhook endpoints (future feature)

### 3. Message Queue Pattern
- Events published to RabbitMQ/Kafka/SQS
- Suitable for: Async processing, high volume
- Requires: Queue infrastructure

### 4. Direct Database Access
- Read-only access to Presence Ledger database
- Suitable for: Data warehouse ETL, custom analytics
- Requires: Database credentials, read replica

## Best Practices

1. **Error Handling**: Always handle API failures gracefully
2. **Rate Limiting**: Respect API rate limits (implement backoff)
3. **Caching**: Cache frequently accessed data (member profiles, community info)
4. **Idempotency**: Design integrations to be idempotent
5. **Monitoring**: Track integration health and data freshness
6. **Security**: Use API keys, JWT tokens, or OAuth for authentication

## Need Help?

For custom integration support, consult the main README or open an issue in the repository.

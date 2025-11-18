# 🎯 Circle Attendance Presence Ledger

各サークル・クラス・儀式への参加を「プレゼンス」として記録する出席＆関与レジャー（台帳）サービス。

A canonical attendance ledger for tracking presence across circles, classes, and rituals within communities. This service acts as the **single source of truth** for attendance data, designed to be queried by other services including health analytics and reputation systems.

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Domain Model](#domain-model)
- [Features](#features)
- [Getting Started](#getting-started)
- [API Documentation](#api-documentation)
- [Integration Points](#integration-points)
- [Development](#development)
- [Testing](#testing)
- [Deployment](#deployment)

## 🎯 Overview

The Presence Ledger is designed as a **canonical ledger system** that:

- **Tracks attendance** across different session types (circles, classes, rituals, other)
- **Provides rich analytics** on attendance patterns, retention, and engagement
- **Serves as a data source** for downstream services (health analytics, reputation systems)
- **Maintains historical records** for longitudinal analysis
- **Supports flexible metadata** through JSON fields for extensibility

### Use Cases

- **Community Managers**: Monitor attendance trends and member engagement
- **Health Analytics**: Track correlation between attendance and wellness metrics
- **Reputation Systems**: Calculate engagement scores and streaks
- **Facilitators**: View session-specific attendance reports
- **Members**: Review personal attendance history

## 🏗️ Architecture

### System Design

```
┌─────────────────────────────────────────────────────────┐
│                    Client Applications                   │
│  (Web UI, Mobile Apps, Health Analytics, Reputation)    │
└────────────────────┬────────────────────────────────────┘
                     │
                     │ REST API
                     ▼
┌─────────────────────────────────────────────────────────┐
│              Presence Ledger Service                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │  Ingestion   │  │   Reports    │  │   Health     │ │
│  │  Endpoints   │  │  Analytics   │  │   Check      │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└────────────────────┬────────────────────────────────────┘
                     │
                     │ Prisma ORM
                     ▼
┌─────────────────────────────────────────────────────────┐
│                  PostgreSQL Database                     │
│  ┌──────────────────┐      ┌────────────────────────┐  │
│  │   SessionRef     │──┐   │  AttendanceRecord     │  │
│  │  (Sessions)      │  └───│  (Records)            │  │
│  └──────────────────┘      └────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Design Principles

1. **Single Source of Truth**: All attendance data flows through this service
2. **Immutable Records**: Attendance records are append-only (updates create audit trails)
3. **Flexible Metadata**: JSON fields allow custom data without schema changes
4. **Query-Optimized**: Indexed fields for fast lookups and aggregations
5. **API-First**: RESTful API design for easy integration

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js 20+
- **Framework**: Fastify (high-performance HTTP server)
- **Language**: TypeScript (strict mode)
- **Database**: PostgreSQL 16
- **ORM**: Prisma (type-safe database access)
- **Validation**: Zod (runtime type validation)

### Frontend
- **UI**: Vanilla JavaScript with modern CSS
- **Charts**: Native HTML/CSS visualizations
- **API Communication**: Fetch API

### DevOps
- **Containerization**: Docker + Docker Compose
- **Testing**: Vitest
- **Linting**: ESLint + Prettier
- **CI/CD Ready**: GitHub Actions compatible

## 📊 Domain Model

### SessionRef (Session Reference)

Represents a scheduled event/gathering.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Unique identifier |
| `communityId` | String | Community/group identifier |
| `externalRef` | String? | Optional reference to external system |
| `sessionType` | Enum | Type: 'circle' \| 'class' \| 'ritual' \| 'other' |
| `scheduledAt` | DateTime | When the session is scheduled |
| `metaJson` | JSON? | Flexible metadata (location, facilitator, etc.) |
| `createdAt` | DateTime | Record creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

### AttendanceRecord

Records individual member attendance at sessions.

| Field | Type | Description |
|-------|------|-------------|
| `id` | String (CUID) | Unique identifier |
| `sessionRefId` | String | FK to SessionRef |
| `memberId` | String | Member identifier |
| `status` | Enum | 'present' \| 'absent' \| 'late' |
| `checkInAt` | DateTime? | Actual check-in time |
| `checkOutAt` | DateTime? | Actual check-out time |
| `createdAt` | DateTime | Record creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

### Relationships

- One SessionRef → Many AttendanceRecords (one-to-many)
- Cascade delete: Deleting a session removes all attendance records

## ✨ Features

### 1. Attendance Ingestion

- **Create Sessions**: Define new sessions with type, schedule, and metadata
- **Record Attendance**: Single or bulk attendance recording
- **Update Records**: Modify attendance status or check-in/out times
- **Delete Records**: Remove incorrect entries

### 2. Rich Reporting

#### Member Reports
- Personal attendance history
- Attendance rate calculation
- Status breakdown (present/late/absent)
- Session type filtering

#### Session Reports
- Per-session attendance statistics
- Attendance rate and headcount
- Individual member records

#### Community Reports
- Community-wide statistics
- Session type breakdowns
- Unique member tracking
- Time-based filtering

#### Retention Analysis
- Member retention buckets (high/medium/low/very low)
- Attendance frequency distribution
- Engagement patterns

### 3. Web Dashboard

- **Overview**: System-wide statistics and trends
- **Member Lookup**: Search and view member attendance
- **Community Analytics**: Drill down by community
- **Session Browser**: List and filter sessions
- **Real-time Health**: API status monitoring

### 4. Developer Experience

- **Type Safety**: End-to-end TypeScript
- **Auto-generated Types**: Prisma generates database types
- **Validation**: Zod schemas for runtime safety
- **Testing**: Vitest for unit/integration tests
- **Linting**: ESLint + Prettier for code quality
- **Hot Reload**: `tsx watch` for development

## 🚀 Getting Started

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- Git

### Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd circle-attendance-presence-ledger
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start PostgreSQL**
   ```bash
   docker-compose up -d postgres
   ```

4. **Setup database**
   ```bash
   # Generate Prisma client
   npm run prisma:generate

   # Run migrations
   npm run prisma:migrate

   # Seed with sample data
   npm run prisma:seed
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

6. **Access the application**
   - API: http://localhost:3000
   - Web UI: http://localhost:3000
   - Health Check: http://localhost:3000/health

### Using Docker Compose

Run the entire stack:

```bash
docker-compose up --build
```

This starts:
- PostgreSQL database on port 5432
- API server on port 3000
- Web UI served at root

## 📚 API Documentation

Base URL: `http://localhost:3000`

### Health Check

#### GET /health

Check API and database health.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2025-11-18T10:30:00.000Z",
  "database": "connected"
}
```

### Session Management

#### POST /api/attendance/sessions

Create a new session.

**Request Body:**
```json
{
  "communityId": "community-alpha",
  "sessionType": "circle",
  "scheduledAt": "2025-11-18T18:00:00Z",
  "externalRef": "ext-123",
  "metaJson": {
    "location": "Main Hall",
    "facilitator": "John Doe"
  }
}
```

**Response:** `201 Created`
```json
{
  "id": "clxxx...",
  "communityId": "community-alpha",
  "sessionType": "circle",
  "scheduledAt": "2025-11-18T18:00:00.000Z",
  ...
}
```

#### GET /api/attendance/sessions

List sessions with optional filters.

**Query Parameters:**
- `communityId`: Filter by community
- `sessionType`: Filter by type (circle, class, ritual, other)
- `from`: Start date (ISO 8601)
- `to`: End date (ISO 8601)
- `limit`: Results per page (default: 50)
- `offset`: Pagination offset (default: 0)

**Response:**
```json
{
  "sessions": [...],
  "pagination": {
    "total": 100,
    "limit": 50,
    "offset": 0
  }
}
```

#### GET /api/attendance/sessions/:id

Get a specific session with attendance records.

**Response:**
```json
{
  "id": "clxxx...",
  "communityId": "community-alpha",
  "sessionType": "circle",
  "attendanceRecords": [...]
}
```

### Attendance Recording

#### POST /api/attendance/records

Create a single attendance record.

**Request Body:**
```json
{
  "sessionRefId": "clxxx...",
  "memberId": "member-001",
  "status": "present",
  "checkInAt": "2025-11-18T18:05:00Z"
}
```

**Response:** `201 Created`

#### POST /api/attendance/records/bulk

Create multiple attendance records at once.

**Request Body:**
```json
{
  "sessionRefId": "clxxx...",
  "records": [
    {
      "memberId": "member-001",
      "status": "present",
      "checkInAt": "2025-11-18T18:05:00Z"
    },
    {
      "memberId": "member-002",
      "status": "late",
      "checkInAt": "2025-11-18T18:15:00Z"
    }
  ]
}
```

**Response:** `201 Created`
```json
{
  "count": 2
}
```

#### PATCH /api/attendance/records/:id

Update an attendance record.

**Request Body:**
```json
{
  "status": "late",
  "checkInAt": "2025-11-18T18:10:00Z"
}
```

#### DELETE /api/attendance/records/:id

Delete an attendance record.

**Response:** `204 No Content`

### Reporting & Analytics

#### GET /api/reports/member/:memberId

Get attendance report for a specific member.

**Query Parameters:**
- `from`: Start date
- `to`: End date
- `communityId`: Filter by community
- `sessionType`: Filter by session type

**Response:**
```json
{
  "memberId": "member-001",
  "totalSessions": 25,
  "present": 20,
  "late": 3,
  "absent": 2,
  "attendanceRate": 92.0,
  "records": [...]
}
```

#### GET /api/reports/session/:sessionId

Get attendance report for a specific session.

**Response:**
```json
{
  "session": {...},
  "stats": {
    "total": 15,
    "present": 12,
    "late": 2,
    "absent": 1,
    "attendanceRate": 93.33
  },
  "records": [...]
}
```

#### GET /api/reports/community/:communityId

Get community-wide attendance statistics.

**Query Parameters:**
- `from`: Start date
- `to`: End date
- `sessionType`: Filter by type

**Response:**
```json
{
  "communityId": "community-alpha",
  "totalSessions": 30,
  "totalMembers": 15,
  "totalAttendanceRecords": 400,
  "stats": {
    "present": 350,
    "late": 30,
    "absent": 20,
    "attendanceRate": 95.0
  }
}
```

#### GET /api/reports/retention/:communityId

Analyze member retention patterns.

**Response:**
```json
{
  "communityId": "community-alpha",
  "totalSessions": 30,
  "totalMembers": 15,
  "retentionBuckets": {
    "high": 8,
    "medium": 4,
    "low": 2,
    "veryLow": 1
  },
  "retentionRates": {
    "high": 53.33,
    "medium": 26.67,
    "low": 13.33,
    "veryLow": 6.67
  }
}
```

#### GET /api/reports/breakdown/:communityId

Get session type breakdown for a community.

**Response:**
```json
{
  "communityId": "community-alpha",
  "breakdown": [
    { "sessionType": "circle", "count": 15 },
    { "sessionType": "class", "count": 10 },
    { "sessionType": "ritual", "count": 5 }
  ]
}
```

## 🔗 Integration Points

### Health Analytics System

The Presence Ledger provides foundational data for health analytics:

**Use Cases:**
- **Correlation Analysis**: Link attendance patterns with wellness metrics
- **Engagement Scoring**: Calculate health engagement based on participation
- **Intervention Triggers**: Detect declining attendance for outreach
- **Longitudinal Studies**: Track attendance trends over time

**Integration Pattern:**
```javascript
// Health analytics service queries presence ledger
const memberAttendance = await fetch(
  `${PRESENCE_API}/api/reports/member/${memberId}?from=${startDate}`
);

const attendanceRate = memberAttendance.attendanceRate;
// Correlate with health metrics...
```

### Reputation System

Attendance data feeds into reputation calculations:

**Use Cases:**
- **Engagement Score**: Weight attendance in reputation algorithm
- **Streak Tracking**: Calculate consecutive attendance streaks
- **Contribution Points**: Award points for consistent presence
- **Role Eligibility**: Require minimum attendance for roles

**Integration Pattern:**
```javascript
// Reputation service calculates engagement score
const memberReport = await fetch(
  `${PRESENCE_API}/api/reports/member/${memberId}`
);

const engagementScore = calculateEngagement({
  attendanceRate: memberReport.attendanceRate,
  totalSessions: memberReport.totalSessions,
  recentPresence: memberReport.records.slice(0, 10)
});
```

### Calendar & Scheduling Systems

Bidirectional integration for session management:

**Use Cases:**
- **Auto-create Sessions**: Scheduled events auto-create SessionRef entries
- **Attendance Reminders**: Query upcoming sessions for notifications
- **Capacity Planning**: Use historical attendance for room allocation

**Integration Pattern:**
```javascript
// Scheduler creates session in presence ledger
await fetch(`${PRESENCE_API}/api/attendance/sessions`, {
  method: 'POST',
  body: JSON.stringify({
    communityId: event.communityId,
    sessionType: event.type,
    scheduledAt: event.startTime,
    externalRef: event.id,
    metaJson: {
      calendarEventId: event.id,
      location: event.location
    }
  })
});
```

### Data Warehouse / Analytics Pipeline

Export attendance data for deep analytics:

**Use Cases:**
- **ETL Pipelines**: Batch export for data warehouse
- **Machine Learning**: Training data for predictive models
- **Business Intelligence**: Feed BI tools (Tableau, Metabase)
- **Historical Analysis**: Long-term trend analysis

**Integration Pattern:**
```sql
-- Direct database access for ETL
SELECT
  ar.member_id,
  sr.community_id,
  sr.session_type,
  ar.status,
  ar.check_in_at,
  sr.scheduled_at
FROM attendance_records ar
JOIN session_refs sr ON ar.session_ref_id = sr.id
WHERE sr.scheduled_at >= '2025-01-01'
```

## 💻 Development

### Project Structure

```
circle-attendance-presence-ledger/
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── seed.ts             # Seed data script
├── src/
│   ├── index.ts            # Application entry point
│   ├── config.ts           # Configuration
│   ├── lib/
│   │   └── prisma.ts       # Prisma client instance
│   ├── routes/
│   │   ├── attendance.ts   # Attendance endpoints
│   │   ├── reports.ts      # Report endpoints
│   │   └── health.ts       # Health check
│   └── schemas/
│       └── attendance.ts   # Zod validation schemas
├── web/
│   ├── index.html          # Dashboard UI
│   ├── styles.css          # Styling
│   └── app.js              # Frontend logic
├── docker-compose.yml      # Docker services
├── Dockerfile              # App container
├── package.json            # Dependencies & scripts
└── tsconfig.json           # TypeScript config
```

### Available Scripts

```bash
# Development
npm run dev              # Start dev server with hot reload
npm run build            # Build TypeScript to JavaScript
npm start                # Run production build

# Database
npm run prisma:generate  # Generate Prisma client
npm run prisma:migrate   # Run database migrations
npm run prisma:studio    # Open Prisma Studio (GUI)
npm run prisma:seed      # Seed database with sample data
npm run db:reset         # Reset database (⚠️ destructive)

# Testing & Quality
npm test                 # Run tests
npm run test:coverage    # Run tests with coverage
npm run lint             # Lint TypeScript files
npm run format           # Format code with Prettier
```

### Database Migrations

Create a new migration:

```bash
npx prisma migrate dev --name add_new_field
```

Apply migrations in production:

```bash
npx prisma migrate deploy
```

### Adding New Endpoints

1. **Define Schema** (`src/schemas/*.ts`)
   ```typescript
   export const myNewSchema = z.object({
     field: z.string(),
   });
   ```

2. **Create Route** (`src/routes/*.ts`)
   ```typescript
   fastify.post('/endpoint', async (request, reply) => {
     const body = myNewSchema.parse(request.body);
     // Handle request...
   });
   ```

3. **Register Route** (`src/index.ts`)
   ```typescript
   await fastify.register(myRoutes, { prefix: '/api/my' });
   ```

### Environment Variables

Create a `.env` file:

```env
DATABASE_URL="postgresql://user:pass@localhost:5432/db?schema=public"
PORT=3000
HOST=0.0.0.0
NODE_ENV=development
```

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm test -- --watch

# Coverage report
npm run test:coverage
```

### Test Structure

```typescript
import { describe, it, expect } from 'vitest';

describe('Feature', () => {
  it('should work correctly', () => {
    expect(true).toBe(true);
  });
});
```

### Integration Testing

For API integration tests, consider using Supertest:

```typescript
import { test } from 'vitest';
import { build } from '../app';

test('GET /health returns 200', async () => {
  const app = await build();
  const response = await app.inject({
    method: 'GET',
    url: '/health'
  });

  expect(response.statusCode).toBe(200);
});
```

## 🚢 Deployment

### Docker Deployment

Build and run with Docker Compose:

```bash
docker-compose up --build -d
```

This starts:
- PostgreSQL on port 5432
- API server on port 3000

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use strong PostgreSQL credentials
- [ ] Run `prisma migrate deploy`
- [ ] Configure proper CORS origins
- [ ] Set up monitoring (health checks)
- [ ] Configure log aggregation
- [ ] Enable SSL/TLS for database
- [ ] Set up automated backups
- [ ] Configure rate limiting
- [ ] Set up error tracking (Sentry, etc.)

### Environment Variables (Production)

```env
DATABASE_URL="postgresql://user:pass@prod-host:5432/db?sslmode=require"
PORT=3000
HOST=0.0.0.0
NODE_ENV=production
```

### Health Checks

Kubernetes liveness/readiness probe:

```yaml
livenessProbe:
  httpGet:
    path: /health
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 30
```

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing`)
5. Open a Pull Request

## 📞 Support

For questions or issues, please open a GitHub issue.

---

**Built with ❤️ for community engagement tracking**

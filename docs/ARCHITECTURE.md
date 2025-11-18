# Architecture

## System Overview

The Circle Attendance Presence Ledger is built as a layered, event-driven system designed for scalability, extensibility, and maintainability.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      Client Layer                            │
│  ┌──────────┐  ┌──────────┐  ┌─────────┐  ┌──────────┐    │
│  │ Web UI   │  │ Mobile   │  │  CLI    │  │ External │    │
│  │Dashboard │  │   App    │  │  Tool   │  │ Services │    │
│  └────┬─────┘  └────┬─────┘  └────┬────┘  └────┬─────┘    │
└───────┼─────────────┼─────────────┼────────────┼───────────┘
        │             │             │            │
        └─────────────┴─────────────┴────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                    API Layer (Fastify)                       │
│  ┌─────────────┐ ┌─────────────┐ ┌──────────────┐          │
│  │  Attendance │ │   Reports   │ │   Members    │          │
│  │   Routes    │ │   Routes    │ │   Routes     │          │
│  └─────────────┘ └─────────────┘ └──────────────┘          │
│  ┌─────────────┐ ┌─────────────┐ ┌──────────────┐          │
│  │  Templates  │ │    Tags     │ │    Health    │          │
│  │   Routes    │ │   Routes    │ │    Check     │          │
│  └─────────────┘ └─────────────┘ └──────────────┘          │
│                                                              │
│  Input Validation (Zod) │ Error Handler │ Logger Middleware │
└───────────────────────┬──────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                   Service Layer                              │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Domain Logic & Services                  │  │
│  │  • Session Management    • Member Profiles            │  │
│  │  • Attendance Recording  • Template Instantiation     │  │
│  │  • Streak Calculation    • Analytics Generation       │  │
│  └──────────────────────────────────────────────────────┘  │
│                          │                                   │
│                          ▼                                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                   Event Bus                           │  │
│  │  • SessionCreated      • AttendanceRecorded           │  │
│  │  • StreakAchieved      • MemberUpdated                │  │
│  └──────────────────────────────────────────────────────┘  │
└───────────────────────┬──────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                 Infrastructure Layer                         │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Logging    │  │   Metrics    │  │   Adapters   │     │
│  │  (Structured)│  │  Collection  │  │  (External)  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │         Persistence Layer (Prisma ORM)                │  │
│  └──────────────────────────────────────────────────────┘  │
└───────────────────────┬──────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                  Database (PostgreSQL)                       │
│                                                              │
│  • Communities  • Members     • Sessions    • Templates     │
│  • Attendance   • Streaks     • Snapshots   • Tags          │
└─────────────────────────────────────────────────────────────┘
```

## Design Principles

### 1. Separation of Concerns
- **Routes**: Handle HTTP concerns (request/response, status codes)
- **Services**: Implement business logic and domain rules
- **Prisma**: Data access and persistence
- **Events**: Async side effects and cross-cutting concerns

### 2. Event-Driven Architecture
The system uses domain events to decouple components:
- Core operations emit events (e.g., `SessionCreated`, `AttendanceRecorded`)
- Event handlers perform side effects (notifications, metrics, calendar sync)
- Easy to add new handlers without modifying core logic

### 3. Adapter Pattern for External Integrations
All external integrations go through adapter interfaces:
- **INotificationAdapter**: Email, SMS, push notifications
- **IExportAdapter**: CSV, Excel, PDF exports
- **ICalendarAdapter**: Calendar system integration

This allows swapping implementations without changing business logic.

### 4. Type Safety End-to-End
- Prisma generates TypeScript types from database schema
- Zod validates runtime data against schemas
- API contracts are type-safe
- Event types are strongly typed

### 5. Observability First
- Structured logging with context (request ID, user ID, etc.)
- Metrics collection for counters, histograms, and gauges
- Event audit trail for debugging and compliance

## Key Components

### API Layer

**Technology**: Fastify (high-performance Node.js framework)

**Responsibilities**:
- HTTP request handling
- Input validation with Zod schemas
- Route organization by domain
- Error handling and response formatting

**Routes**:
- `/api/attendance/*` - Session and attendance management
- `/api/reports/*` - Analytics and reporting
- `/api/members/*` - Member profile management
- `/api/templates/*` - Session template management
- `/api/tags/*` - Tagging and categorization
- `/health` - Health check endpoint

### Service Layer

**Domain Services** (future enhancement):
- Session orchestration
- Attendance validation
- Streak calculation
- Report generation
- Snapshot creation

Currently, business logic is colocated with routes for simplicity. As complexity grows, services can be extracted.

### Event System

**Event Bus**: In-memory pub/sub pattern

**Event Types**:
- Session lifecycle (created, updated, deleted)
- Attendance (recorded, updated, deleted, bulk)
- Member (created, updated, status changed)
- Streaks (achieved, broken, milestone)
- Analytics (snapshot generated, report generated)

**Event Handlers**:
- Audit logging (all events)
- Metrics recording (attendance, sessions)
- Notifications (streaks, reminders)
- Calendar sync (sessions)

### Persistence Layer

**Technology**: Prisma ORM + PostgreSQL

**Advantages**:
- Type-safe database access
- Migration management
- Query optimization
- Relationship handling

**Entities**: See [DOMAIN_MODEL.md](./DOMAIN_MODEL.md) for details.

### Infrastructure Components

#### Logging
- Structured JSON logging (production)
- Pretty-printed logs (development)
- Contextual data (request ID, user ID, session ID)
- Log levels: DEBUG, INFO, WARN, ERROR

#### Metrics
- Counters: Total events, errors, requests
- Histograms: Request duration, query performance
- Gauges: Active sessions, member count

Metrics are currently stored in-memory. For production, integrate with Prometheus, DataDog, or similar.

#### Adapters
Pluggable implementations for external services:
- **Notification**: Console (dev), Email (prod), SMS (prod)
- **Export**: JSON, CSV (future: Excel, PDF)
- **Calendar**: Stub (dev), Google Calendar (prod), Outlook (prod)

## Data Flow Examples

### Creating Attendance Record

```
1. POST /api/attendance/records
   ↓
2. Route validates input with Zod schema
   ↓
3. Prisma creates AttendanceRecord
   ↓
4. Event bus emits AttendanceRecordedEvent
   ↓
5. Event handlers:
   - Log audit trail
   - Record metrics
   - Update streak (if applicable)
   - Send notification (if milestone)
   ↓
6. Return 201 Created with record data
```

### Generating Community Report

```
1. GET /api/reports/community/:id
   ↓
2. Route validates parameters
   ↓
3. Prisma queries:
   - Sessions count
   - Attendance records (grouped by status)
   - Unique members count
   ↓
4. Calculate metrics:
   - Attendance rate
   - Engagement trends
   ↓
5. Return 200 OK with report data
```

## Scalability Considerations

### Current Architecture
- Single Node.js process
- Direct PostgreSQL connection
- In-memory event bus
- Suitable for: 1-10k sessions/month, 100-1000 members

### Horizontal Scaling
To scale beyond current limits:
1. **Load Balancer**: Distribute HTTP requests across multiple instances
2. **Connection Pooling**: Use PgBouncer or similar
3. **Event Bus**: Replace in-memory with Redis Pub/Sub or RabbitMQ
4. **Caching**: Add Redis for frequently accessed data
5. **Read Replicas**: Route read queries to PostgreSQL replicas

### Vertical Scaling
- Increase Node.js memory limit
- Optimize database indexes
- Use prepared statements
- Implement query result caching

## Security Considerations

### Current State
- Input validation with Zod (prevents injection)
- CORS enabled (configurable origins)
- Error messages sanitized in production

### Future Enhancements
- **Authentication**: JWT tokens, OAuth2
- **Authorization**: Role-based access control (RBAC)
- **Rate Limiting**: Prevent abuse
- **Encryption**: At-rest (database), in-transit (TLS)
- **Audit Logging**: Track all data access

## Testing Strategy

### Unit Tests
- Schema validation (Zod)
- Domain logic (services)
- Utility functions

### Integration Tests
- API endpoints (Fastify test utilities)
- Database operations (test database)
- Event handlers

### Scenario Tests
- Complete workflows (e.g., "member joins, attends 10 sessions, achieves streak")
- Data factories for test setup
- Assertions on side effects

## Deployment Architecture

### Development
```
Developer Machine
├── Node.js (tsx watch)
├── PostgreSQL (Docker)
└── Web UI (served by Fastify)
```

### Production
```
Cloud Environment (AWS/GCP/Azure)
├── Load Balancer
├── App Instances (Docker containers)
│   ├── Node.js
│   └── Fastify server
├── PostgreSQL (managed service)
├── Redis (for caching/events)
└── Monitoring (CloudWatch/Stackdriver)
```

## Future Architectural Enhancements

1. **Microservices**: Split into attendance-service, analytics-service, notification-service
2. **GraphQL**: Add GraphQL layer for flexible querying
3. **WebSockets**: Real-time attendance updates
4. **Message Queue**: For async processing (emails, reports)
5. **CQRS**: Separate read/write models for complex analytics
6. **Event Sourcing**: Store events as source of truth

# Changelog

All notable changes to the Circle Attendance Presence Ledger project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2025-11-18 (Phase 3: Deep Expansion)

### Added

#### Domain Model Expansion
- **MemberProfile** entity with rich metadata, preferences, and status tracking
- **CommunityProfile** entity for community-level configuration and metadata
- **SessionTemplate** entity for reusable session configurations with recurrence support
- **Tag** and **SessionTag** entities for flexible session categorization
- **AttendanceStreak** entity for tracking member engagement metrics
- **AttendanceSnapshot** entity for point-in-time analytics
- Enhanced SessionRef with template support, facilitator tracking, and capacity limits
- Enhanced AttendanceRecord with notes field and member profile relationships

#### Infrastructure & Observability
- Structured logging system with contextual information (request ID, user ID, session ID)
- Metrics collection infrastructure with counters, histograms, and gauges
- Comprehensive event system with typed domain events
- Event bus with pub/sub pattern for decoupled side effects
- Default event handlers for audit logging, metrics, notifications, and calendar sync

#### Extension Points & Adapters
- **INotificationAdapter** interface with in-memory and console implementations
- **IExportAdapter** interface with JSON and CSV support
- **ICalendarAdapter** interface with stub implementation
- Adapter registry for centralized adapter management
- Pluggable architecture for external service integrations

#### API Endpoints (New Vertical Slices)
- `/api/members` - Full CRUD for member profiles with engagement stats
- `/api/templates` - Session template management and instantiation
- `/api/tags` - Tag management and session tagging
- Member stats endpoint: `GET /api/members/:id/stats`
- Template instantiation: `POST /api/templates/:id/instantiate`
- Tag-based session filtering: `GET /api/tags/:slug/sessions`

#### Developer Experience
- CLI tool (`npm run cli`) with 5 commands:
  - `db:stats` - Database statistics
  - `member:search <email>` - Member lookup
  - `session:upcoming [days]` - Upcoming sessions
  - `analytics:summary [communityId]` - Quick analytics
  - `help` - Command reference
- Test factories for all entities with builder pattern support
- Comprehensive integration tests with scenario-based testing
- Enhanced seed data with 3 rich scenarios:
  - **Tech Startup Circle**: High engagement, strong streaks
  - **Mindful Living Circle**: Mature community, consistent attendance
  - **Book Club Collective**: Declining engagement pattern
- `seed:enhanced` script for realistic demo data

#### Scripts
- `npm run seed:enhanced` - Load rich scenario data
- `npm run cli` - Run CLI tool
- `npm run typecheck` - TypeScript type checking
- `npm run test:watch` - Watch mode for tests
- `npm run db:push` - Push schema changes without migration

#### Documentation
- **PHASE3_OVERVIEW.md**: Comprehensive Phase 3 plan and success criteria
- **ARCHITECTURE.md**: System architecture, design principles, and scalability guide
- **INTEGRATION_RECIPES.md**: Practical integration patterns for:
  - Health analytics systems
  - Reputation systems
  - Calendar systems
  - Notification services
  - Data warehouses
  - Authentication services

### Enhanced

#### Core Features
- Attendance routes now emit domain events for all CRUD operations
- Report routes integrated with logging and metrics
- Global error handler with environment-aware error messages
- Event-driven side effects (notifications, calendar sync, metrics)
- Type-safe end-to-end with Prisma-generated types and Zod validation

#### Code Quality
- Structured project organization with clear separation of concerns
- Comprehensive TypeScript types for all domain entities
- Zod schemas for runtime validation of all API inputs
- Consistent error handling across all routes
- Child logger instances with contextual data per request

### Changed

#### Breaking Changes
- Database schema significantly expanded (requires migration)
- SessionRef now requires `isRecurring` field (defaults to false)
- AttendanceRecord `memberId` references MemberProfile instead of being a plain string

#### Improvements
- Main server now initializes event handlers on startup
- Error responses sanitized in production for security
- Logging replaces some console.log statements with structured logger
- Test scripts now use `vitest run` by default

## [1.0.0] - 2025-11-18 (Initial Release)

### Added
- Core domain model: SessionRef and AttendanceRecord
- REST API with Fastify
- PostgreSQL database with Prisma ORM
- Health check endpoint
- Session management (CRUD operations)
- Attendance recording (single and bulk)
- Comprehensive reporting:
  - Member attendance reports
  - Session-specific reports
  - Community-wide analytics
  - Retention analysis
  - Session type breakdown
- Web dashboard UI with:
  - Overview statistics
  - Member lookup
  - Community reports
  - Session browser
- Docker Compose setup for local development
- Basic seed data with 3 communities and 15 members
- Test infrastructure with Vitest
- ESLint and Prettier configuration
- Comprehensive README with:
  - Architecture overview
  - API documentation
  - Getting started guide
  - Integration points

---

## Future Roadmap

### Phase 4+ Ideas
- Real-time updates with WebSocket support
- Advanced scheduling with conflict detection
- Gamification system (badges, achievements, leaderboards)
- Machine learning models for attendance prediction
- Mobile app API optimizations
- GraphQL API layer
- Multi-tenant support
- Webhook system for external integrations
- QR code check-in system
- Geofencing for location-based attendance
- Payment integration for paid events
- Advanced cohort analysis and funnel tracking

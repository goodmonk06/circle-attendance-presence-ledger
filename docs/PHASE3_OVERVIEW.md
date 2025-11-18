# Phase 3 Overview - Circle Attendance Presence Ledger

## Purpose Statement

The Circle Attendance Presence Ledger is a **canonical attendance tracking system** designed to be the single source of truth for presence data across community circles, classes, rituals, and other gatherings. It serves as a foundational data service within a larger AI-driven community and civilization OS ecosystem.

This system solves the problem of fragmented attendance tracking by providing a centralized, type-safe, and highly queryable ledger that can be integrated with health analytics, reputation systems, scheduling services, and data warehouses. It maintains immutable historical records while providing rich analytics on engagement patterns, retention metrics, and member participation trends.

## Current Features & Capabilities

**Core Domain:**
- SessionRef entities tracking scheduled gatherings with flexible metadata
- AttendanceRecord entities capturing member presence with check-in/out timestamps
- Support for multiple session types (circle, class, ritual, other)
- Attendance statuses (present, absent, late)

**API Surface:**
- Complete CRUD operations for sessions and attendance records
- Bulk attendance recording for efficiency
- Rich reporting endpoints (member, session, community, retention)
- Health check and monitoring endpoints

**Analytics & Reporting:**
- Per-member attendance rates and history
- Per-session statistics and breakdowns
- Community-wide engagement metrics
- Retention analysis with engagement bucketing
- Session type distribution analysis

**Infrastructure:**
- PostgreSQL database with Prisma ORM
- Fastify-based REST API with TypeScript
- Docker Compose for local development
- Web dashboard UI for visualization
- Database seeding with realistic sample data
- Basic test coverage with Vitest

## Current Limitations

1. **Domain Richness**: Limited to core session/attendance entities; lacks supporting constructs like templates, profiles, tags, and snapshots
2. **Extension Points**: No formal adapter pattern for external integrations (notifications, exports, metrics)
3. **Event System**: No domain event infrastructure for real-time updates or async processing
4. **Validation Depth**: Basic input validation but lacks comprehensive business rule enforcement
5. **Logging & Observability**: Minimal structured logging; no metrics collection infrastructure
6. **Test Coverage**: Basic schema tests but lacks comprehensive integration and domain logic tests
7. **CLI Tools**: No administrative CLI for common operations
8. **Demo Scenarios**: Seed data is generic; lacks rich, realistic scenarios with narratives
9. **Documentation Gaps**: Missing integration recipes, architecture diagrams, and domain deep-dives

## Phase 3 Implementation Plan

### 1. Domain Model Expansion

**New Entities:**
- `MemberProfile`: Rich member metadata (preferences, timezone, bio, status)
- `CommunityProfile`: Community configuration and metadata
- `SessionTemplate`: Reusable session configurations for recurring events
- `AttendanceStreak`: Calculated engagement metrics (streaks, consistency scores)
- `Tag`: Tagging system for sessions and members
- `AttendanceSnapshot`: Point-in-time analytics for historical comparison

**Enhanced Relationships:**
- Many-to-many: Sessions ↔ Tags
- One-to-many: Communities → MemberProfiles
- One-to-many: SessionTemplates → SessionRefs

### 2. Additional Vertical Slices

**Slice 1: Template Management**
- Create/update/delete session templates
- Instantiate sessions from templates
- Template analytics (usage, effectiveness)

**Slice 2: Member Profiles**
- Profile CRUD operations
- Preference management
- Member engagement dashboard

**Slice 3: Tagging & Discovery**
- Tag creation and management
- Session tagging and filtering
- Tag-based analytics

**Slice 4: Analytics Snapshots**
- Scheduled snapshot generation
- Historical trend comparison
- Export to CSV/JSON

### 3. Extension Infrastructure

**Adapters:**
- `INotificationAdapter`: Send attendance reminders, streak alerts
- `IMetricsAdapter`: Export metrics to monitoring systems
- `IExportAdapter`: Export data in various formats (CSV, Excel, PDF)
- `ICalendarAdapter`: Sync with external calendar systems

**Event System:**
- Domain events (SessionCreated, AttendanceRecorded, StreakAchieved)
- Event bus with pub/sub pattern
- Async event handlers for side-effects

### 4. Developer Experience Enhancement

**CLI Tool:**
- `ledger admin` commands for maintenance
- `ledger seed` with scenario options
- `ledger migrate` convenience wrapper
- `ledger export` for data extraction

**Improved Scripts:**
- `db:reset` with confirmation
- `db:backup` and `db:restore`
- `test:integration` vs `test:unit`
- `seed:scenario <name>` for specific scenarios

### 5. Observability & Quality

**Logging:**
- Structured logging with context (request ID, user ID, session ID)
- Log levels with environment-based configuration
- Request/response logging middleware

**Metrics:**
- Counter: API requests, attendance records created
- Histogram: Request duration, query performance
- Gauge: Active sessions, member count

**Validation:**
- Business rule validation layer (separate from input validation)
- Custom error types for domain violations
- Validation result objects with detailed error messages

### 6. Testing Infrastructure

**Test Factories:**
- Factory functions for all entities
- Builder pattern for complex test scenarios
- Shared fixtures for integration tests

**Test Coverage:**
- Unit tests for all domain services
- Integration tests for vertical slices
- API endpoint tests with supertest-style calls
- Scenario-based tests (e.g., "weekly circle with 10 members over 3 months")

### 7. Rich Seed Data & Scenarios

**Scenarios:**
- "Startup Community": Fast-growing community with high engagement
- "Mature Circle": Long-running circle with stable attendance
- "Struggling Group": Declining attendance requiring intervention
- "Multi-type Community": Mix of circles, classes, and rituals

**Personas:**
- "Engaged Champion": 95%+ attendance, long streaks
- "Occasional Participant": 50-60% attendance, sporadic
- "Dropout Risk": Declining trend, intervention needed
- "New Member": Recent joiner, still establishing patterns

### 8. Documentation Expansion

**New Docs:**
- `docs/ARCHITECTURE.md`: System architecture and design decisions
- `docs/DOMAIN_MODEL.md`: Deep dive into entities and relationships
- `docs/INTEGRATION_RECIPES.md`: How to integrate with other systems
- `docs/API_GUIDE.md`: Comprehensive API documentation with examples
- `docs/DEPLOYMENT.md`: Production deployment guide
- `docs/CONTRIBUTING.md`: Development workflow and guidelines

**Enhanced README:**
- Clear "Quick Start in 3 Commands" section
- Architecture diagram (ASCII art)
- Use case examples with code snippets
- Troubleshooting guide

## Success Criteria

Phase 3 will be considered complete when:

1. ✅ Domain model includes at least 6 primary entities with rich relationships
2. ✅ At least 4 complete vertical slices are implemented and tested
3. ✅ Extension point adapters are defined with stub implementations
4. ✅ Event system is operational with at least 5 domain events
5. ✅ CLI tool provides at least 8 useful commands
6. ✅ Test coverage includes 30+ meaningful tests across unit/integration/scenario levels
7. ✅ Seed data includes 4+ realistic scenarios with narrative descriptions
8. ✅ Documentation totals 5000+ words across multiple focused files
9. ✅ Logging and metrics infrastructure is integrated throughout the codebase
10. ✅ Codebase size has grown 5-10x while maintaining consistency and quality

## Future Extensions (Phase 4+)

- Real-time attendance tracking with WebSocket support
- Mobile app API optimizations and push notifications
- Machine learning models for attendance prediction
- Gamification system (badges, achievements, leaderboards)
- Advanced scheduling with conflict detection
- Waitlist and capacity management
- Integration with payment systems for paid events
- Multi-tenant support with data isolation
- GraphQL API layer for flexible querying
- Webhook system for external integrations
- Attendance verification with QR codes or geofencing
- Advanced analytics with cohort analysis and funnel tracking

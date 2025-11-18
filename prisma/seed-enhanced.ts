import {
  PrismaClient,
  SessionType,
  AttendanceStatus,
  MemberStatus,
  CommunityStatus,
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting enhanced seed with rich scenarios...\n');

  // Clear existing data
  console.log('🗑️  Clearing existing data...');
  await prisma.sessionTag.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.attendanceSnapshot.deleteMany();
  await prisma.attendanceStreak.deleteMany();
  await prisma.attendanceRecord.deleteMany();
  await prisma.sessionRef.deleteMany();
  await prisma.sessionTemplate.deleteMany();
  await prisma.memberProfile.deleteMany();
  await prisma.communityProfile.deleteMany();
  console.log('✅ Cleared\n');

  // ================ SCENARIO 1: THRIVING STARTUP COMMUNITY ================
  console.log('📈 Creating Scenario 1: Thriving Startup Community...');

  const startup = await prisma.communityProfile.create({
    data: {
      name: 'Tech Startup Circle',
      slug: 'tech-startup',
      description: 'Fast-growing tech startup community with high engagement',
      timezone: 'America/Los_Angeles',
      status: CommunityStatus.active,
      settings: {
        defaultSessionDuration: 90,
        reminderHours: 24,
      },
    },
  });

  const startupMembers = await Promise.all([
    prisma.memberProfile.create({
      data: {
        communityId: startup.id,
        externalRef: 'ext-sarah-001',
        displayName: 'Sarah Chen',
        email: 'sarah@startup.com',
        timezone: 'America/Los_Angeles',
        status: MemberStatus.active,
        bio: 'Founding member and community champion. Never misses a session!',
      },
    }),
    prisma.memberProfile.create({
      data: {
        communityId: startup.id,
        externalRef: 'ext-marcus-002',
        displayName: 'Marcus Rodriguez',
        email: 'marcus@startup.com',
        timezone: 'America/New_York',
        status: MemberStatus.active,
        bio: 'Product lead, highly engaged in weekly circles.',
      },
    }),
    prisma.memberProfile.create({
      data: {
        communityId: startup.id,
        externalRef: 'ext-priya-003',
        displayName: 'Priya Patel',
        email: 'priya@startup.com',
        timezone: 'Asia/Kolkata',
        status: MemberStatus.active,
        bio: 'Engineering lead, attends most sessions despite timezone differences.',
      },
    }),
  ]);

  // Create templates for startup community
  const weeklyCircle = await prisma.sessionTemplate.create({
    data: {
      communityId: startup.id,
      name: 'Weekly Team Circle',
      description: 'Our flagship weekly gathering for alignment and connection',
      sessionType: SessionType.circle,
      defaultCapacity: 25,
      defaultDuration: 90,
      isActive: true,
      recurrence: { freq: 'WEEKLY', interval: 1, byweekday: ['TU'] },
    },
  });

  // Create tags
  const tags = await Promise.all([
    prisma.tag.create({
      data: {
        name: 'Strategic',
        slug: 'strategic',
        color: '#3B82F6',
        category: 'focus',
      },
    }),
    prisma.tag.create({
      data: {
        name: 'Social',
        slug: 'social',
        color: '#10B981',
        category: 'focus',
      },
    }),
    prisma.tag.create({
      data: {
        name: 'Virtual',
        slug: 'virtual',
        color: '#8B5CF6',
        category: 'format',
      },
    }),
  ]);

  // Create sessions for past 12 weeks
  const now = new Date();
  const startupSessions = [];

  for (let week = 0; week < 12; week++) {
    const sessionDate = new Date(now);
    sessionDate.setDate(now.getDate() - (12 - week) * 7);
    sessionDate.setHours(14, 0, 0, 0);

    const session = await prisma.sessionRef.create({
      data: {
        communityId: startup.id,
        sessionType: SessionType.circle,
        scheduledAt: sessionDate,
        templateId: weeklyCircle.id,
        capacity: 25,
        isRecurring: true,
        metaJson: {
          facilitator: week % 3 === 0 ? 'Sarah Chen' : 'Marcus Rodriguez',
          location: 'Zoom',
        },
      },
    });

    startupSessions.push(session);

    // Sarah attends ALL sessions
    await prisma.attendanceRecord.create({
      data: {
        sessionRefId: session.id,
        memberId: startupMembers[0].id,
        status: AttendanceStatus.present,
        checkInAt: new Date(sessionDate.getTime() - 2 * 60 * 1000),
      },
    });

    // Marcus attends 11 out of 12 (92%)
    if (week !== 6) {
      await prisma.attendanceRecord.create({
        data: {
          sessionRefId: session.id,
          memberId: startupMembers[1].id,
          status: week % 4 === 0 ? AttendanceStatus.late : AttendanceStatus.present,
          checkInAt: new Date(sessionDate.getTime() + (week % 4 === 0 ? 15 : -5) * 60 * 1000),
        },
      });
    }

    // Priya's attendance varies by timezone (75%)
    if (week % 4 !== 0) {
      await prisma.attendanceRecord.create({
        data: {
          sessionRefId: session.id,
          memberId: startupMembers[2].id,
          status: AttendanceStatus.present,
          checkInAt: new Date(sessionDate.getTime()),
        },
      });
    }
  }

  // Create streaks for startup members
  await Promise.all([
    prisma.attendanceStreak.create({
      data: {
        memberId: startupMembers[0].id,
        communityId: startup.id,
        currentStreak: 12,
        longestStreak: 20,
        consistencyScore: 100.0,
        lastAttendanceAt: new Date(),
      },
    }),
    prisma.attendanceStreak.create({
      data: {
        memberId: startupMembers[1].id,
        communityId: startup.id,
        currentStreak: 5,
        longestStreak: 11,
        consistencyScore: 92.0,
        lastAttendanceAt: new Date(),
      },
    }),
    prisma.attendanceStreak.create({
      data: {
        memberId: startupMembers[2].id,
        communityId: startup.id,
        currentStreak: 3,
        longestStreak: 7,
        consistencyScore: 75.0,
        lastAttendanceAt: new Date(),
      },
    }),
  ]);

  console.log(`✅ Created ${startupMembers.length} members, ${startupSessions.length} sessions\n`);

  // ================ SCENARIO 2: MATURE SPIRITUAL CIRCLE ================
  console.log('🧘 Creating Scenario 2: Mature Spiritual Circle...');

  const spiritual = await prisma.communityProfile.create({
    data: {
      name: 'Mindful Living Circle',
      slug: 'mindful-living',
      description: 'Long-running mindfulness and meditation community',
      timezone: 'America/Denver',
      status: CommunityStatus.active,
      settings: {
        defaultSessionDuration: 60,
        reminderHours: 48,
      },
    },
  });

  const spiritualMembers = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      prisma.memberProfile.create({
        data: {
          communityId: spiritual.id,
          displayName: `Mindful Member ${i + 1}`,
          email: `member${i + 1}@mindful.com`,
          timezone: 'America/Denver',
          status: MemberStatus.active,
          bio: `Long-time practitioner, joined ${2 + i} years ago`,
        },
      })
    )
  );

  const meditationTemplate = await prisma.sessionTemplate.create({
    data: {
      communityId: spiritual.id,
      name: 'Weekly Meditation',
      description: 'Guided meditation and mindfulness practice',
      sessionType: SessionType.ritual,
      defaultCapacity: 15,
      defaultDuration: 60,
      isActive: true,
    },
  });

  // Create 20 sessions over 5 months
  for (let i = 0; i < 20; i++) {
    const sessionDate = new Date(now);
    sessionDate.setDate(now.getDate() - (20 - i) * 7);
    sessionDate.setHours(18, 0, 0, 0);

    const session = await prisma.sessionRef.create({
      data: {
        communityId: spiritual.id,
        sessionType: SessionType.ritual,
        scheduledAt: sessionDate,
        templateId: meditationTemplate.id,
        capacity: 15,
        metaJson: {
          theme: ['Breath', 'Compassion', 'Presence', 'Gratitude'][i % 4],
        },
      },
    });

    // High attendance rate (85-95%)
    for (const member of spiritualMembers) {
      if (Math.random() > 0.1) {
        await prisma.attendanceRecord.create({
          data: {
            sessionRefId: session.id,
            memberId: member.id,
            status: AttendanceStatus.present,
            checkInAt: new Date(sessionDate.getTime() - Math.random() * 10 * 60 * 1000),
          },
        });
      }
    }
  }

  console.log(`✅ Created ${spiritualMembers.length} members with high engagement\n`);

  // ================ SCENARIO 3: STRUGGLING COMMUNITY ================
  console.log('📉 Creating Scenario 3: Declining Engagement Community...');

  const struggling = await prisma.communityProfile.create({
    data: {
      name: 'Book Club Collective',
      slug: 'book-club',
      description: 'Book club experiencing declining attendance',
      timezone: 'Europe/London',
      status: CommunityStatus.active,
    },
  });

  const strugglingMembers = await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      prisma.memberProfile.create({
        data: {
          communityId: struggling.id,
          displayName: `Reader ${i + 1}`,
          email: `reader${i + 1}@bookclub.com`,
          timezone: 'Europe/London',
          status: i > 8 ? MemberStatus.inactive : MemberStatus.active,
        },
      })
    )
  );

  // Show declining attendance over time
  for (let month = 0; month < 6; month++) {
    const sessionDate = new Date(now);
    sessionDate.setMonth(now.getMonth() - (6 - month));
    sessionDate.setHours(19, 0, 0, 0);

    const session = await prisma.sessionRef.create({
      data: {
        communityId: struggling.id,
        sessionType: SessionType.class,
        scheduledAt: sessionDate,
        metaJson: {
          book: `Book of the Month ${month + 1}`,
        },
      },
    });

    // Declining attendance: starts at 10, ends at 4
    const attendeeCount = Math.max(4, 10 - month);

    for (let j = 0; j < attendeeCount; j++) {
      await prisma.attendanceRecord.create({
        data: {
          sessionRefId: session.id,
          memberId: strugglingMembers[j].id,
          status: AttendanceStatus.present,
          checkInAt: sessionDate,
        },
      });
    }
  }

  console.log(`✅ Created declining attendance scenario\n`);

  // ================ CREATE ANALYTICS SNAPSHOTS ================
  console.log('📸 Creating analytics snapshots...');

  const oneWeekAgo = new Date(now);
  oneWeekAgo.setDate(now.getDate() - 7);

  await prisma.attendanceSnapshot.create({
    data: {
      communityId: startup.id,
      snapshotDate: now,
      periodStart: oneWeekAgo,
      periodEnd: now,
      totalSessions: 12,
      totalAttendanceRecords: 34,
      uniqueMembers: 3,
      averageAttendanceRate: 94.4,
      metadata: {
        topAttendee: 'Sarah Chen',
        growthRate: 15.2,
      },
    },
  });

  console.log('✅ Created snapshots\n');

  // ================ FINAL STATISTICS ================
  const [totalCommunities, totalMembers, totalSessions, totalRecords] = await Promise.all([
    prisma.communityProfile.count(),
    prisma.memberProfile.count(),
    prisma.sessionRef.count(),
    prisma.attendanceRecord.count(),
  ]);

  console.log('📊 Enhanced Seed Summary:');
  console.log(`   Communities: ${totalCommunities}`);
  console.log(`   Members: ${totalMembers}`);
  console.log(`   Sessions: ${totalSessions}`);
  console.log(`   Attendance Records: ${totalRecords}`);
  console.log(`   Templates: 2`);
  console.log(`   Tags: ${tags.length}`);
  console.log('\n🎉 Enhanced seed completed successfully!\n');

  console.log('📖 Scenarios Created:');
  console.log('   1. Tech Startup Circle - High engagement, strong streaks');
  console.log('   2. Mindful Living Circle - Mature community, consistent attendance');
  console.log('   3. Book Club Collective - Declining engagement, intervention needed\n');

  console.log('💡 Try these commands:');
  console.log('   tsx src/cli/index.ts member:search "sarah"');
  console.log('   tsx src/cli/index.ts analytics:summary');
  console.log('   tsx src/cli/index.ts session:upcoming 30\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

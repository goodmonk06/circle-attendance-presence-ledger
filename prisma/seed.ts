import { PrismaClient, SessionType, AttendanceStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Clear existing data
  await prisma.attendanceRecord.deleteMany();
  await prisma.sessionRef.deleteMany();

  console.log('✅ Cleared existing data');

  // Create communities
  const communities = ['community-alpha', 'community-beta', 'community-gamma'];

  // Create members
  const members = [
    'member-001', 'member-002', 'member-003', 'member-004', 'member-005',
    'member-006', 'member-007', 'member-008', 'member-009', 'member-010',
    'member-011', 'member-012', 'member-013', 'member-014', 'member-015',
  ];

  const sessionTypes: SessionType[] = ['circle', 'class', 'ritual', 'other'];

  // Generate sessions for the past 3 months
  const sessions = [];
  const now = new Date();
  const threeMonthsAgo = new Date(now);
  threeMonthsAgo.setMonth(now.getMonth() - 3);

  for (const community of communities) {
    // Create sessions spread across 3 months
    for (let i = 0; i < 30; i++) {
      const sessionDate = new Date(threeMonthsAgo);
      sessionDate.setDate(threeMonthsAgo.getDate() + i * 3); // Every 3 days

      const sessionType = sessionTypes[Math.floor(Math.random() * sessionTypes.length)];

      sessions.push({
        communityId: community,
        externalRef: `ext-${community}-${i}`,
        sessionType,
        scheduledAt: sessionDate,
        metaJson: {
          location: `Location ${i % 5 + 1}`,
          facilitator: `Facilitator ${i % 3 + 1}`,
          duration: 60 + Math.floor(Math.random() * 60), // 60-120 minutes
        },
      });
    }
  }

  console.log(`📅 Creating ${sessions.length} sessions...`);

  const createdSessions = await prisma.sessionRef.createMany({
    data: sessions,
  });

  console.log(`✅ Created ${createdSessions.count} sessions`);

  // Fetch all created sessions
  const allSessions = await prisma.sessionRef.findMany();

  console.log('👥 Creating attendance records...');

  // Generate attendance records
  const attendanceRecords = [];

  for (const session of allSessions) {
    // Randomly select 60-90% of members to have attended
    const attendanceRate = 0.6 + Math.random() * 0.3;
    const attendingMembers = members
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.floor(members.length * attendanceRate));

    for (const memberId of attendingMembers) {
      // Determine status (most present, some late, rare absent)
      const rand = Math.random();
      let status: AttendanceStatus;
      if (rand < 0.8) {
        status = 'present';
      } else if (rand < 0.95) {
        status = 'late';
      } else {
        status = 'absent';
      }

      const checkInTime = new Date(session.scheduledAt);
      if (status === 'late') {
        checkInTime.setMinutes(checkInTime.getMinutes() + 10 + Math.floor(Math.random() * 20));
      } else if (status === 'present') {
        checkInTime.setMinutes(checkInTime.getMinutes() - 5 + Math.floor(Math.random() * 10));
      }

      const checkOutTime = status !== 'absent' ? new Date(checkInTime) : null;
      if (checkOutTime) {
        checkOutTime.setMinutes(checkOutTime.getMinutes() + 45 + Math.floor(Math.random() * 30));
      }

      attendanceRecords.push({
        sessionRefId: session.id,
        memberId,
        status,
        checkInAt: status !== 'absent' ? checkInTime : null,
        checkOutAt: checkOutTime,
      });
    }

    // Some members marked as absent explicitly
    const absentMembers = members
      .filter((m) => !attendingMembers.includes(m))
      .slice(0, Math.floor(Math.random() * 3)); // 0-2 explicit absents

    for (const memberId of absentMembers) {
      attendanceRecords.push({
        sessionRefId: session.id,
        memberId,
        status: 'absent' as AttendanceStatus,
        checkInAt: null,
        checkOutAt: null,
      });
    }
  }

  const createdRecords = await prisma.attendanceRecord.createMany({
    data: attendanceRecords,
  });

  console.log(`✅ Created ${createdRecords.count} attendance records`);

  // Print summary statistics
  console.log('\n📊 Seed Summary:');
  console.log(`   Communities: ${communities.length}`);
  console.log(`   Members: ${members.length}`);
  console.log(`   Sessions: ${allSessions.length}`);
  console.log(`   Attendance Records: ${createdRecords.count}`);

  const statsByType = await prisma.sessionRef.groupBy({
    by: ['sessionType'],
    _count: { id: true },
  });

  console.log('\n📈 Sessions by Type:');
  statsByType.forEach((stat) => {
    console.log(`   ${stat.sessionType}: ${stat._count.id}`);
  });

  const statsByStatus = await prisma.attendanceRecord.groupBy({
    by: ['status'],
    _count: { status: true },
  });

  console.log('\n✓ Attendance by Status:');
  statsByStatus.forEach((stat) => {
    console.log(`   ${stat.status}: ${stat._count.status}`);
  });

  console.log('\n🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

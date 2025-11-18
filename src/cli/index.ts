#!/usr/bin/env node

/**
 * CLI tool for administrative tasks
 * Usage: tsx src/cli/index.ts <command> [options]
 */

import { prisma } from '../lib/prisma';
import { logger } from '../lib/logger';

const commands = {
  async 'db:stats'() {
    logger.info('Fetching database statistics...');

    const [communities, members, sessions, attendance, templates, tags] = await Promise.all([
      prisma.communityProfile.count(),
      prisma.memberProfile.count(),
      prisma.sessionRef.count(),
      prisma.attendanceRecord.count(),
      prisma.sessionTemplate.count(),
      prisma.tag.count(),
    ]);

    console.log('\n📊 Database Statistics:');
    console.log(`  Communities: ${communities}`);
    console.log(`  Members: ${members}`);
    console.log(`  Sessions: ${sessions}`);
    console.log(`  Attendance Records: ${attendance}`);
    console.log(`  Templates: ${templates}`);
    console.log(`  Tags: ${tags}\n`);
  },

  async 'member:search'(email?: string) {
    if (!email) {
      console.error('Error: email parameter required');
      console.log('Usage: tsx src/cli/index.ts member:search <email>');
      process.exit(1);
    }

    const members = await prisma.memberProfile.findMany({
      where: {
        email: {
          contains: email,
          mode: 'insensitive',
        },
      },
      include: {
        community: true,
        _count: {
          select: { attendanceRecords: true },
        },
      },
    });

    if (members.length === 0) {
      console.log(`No members found with email containing "${email}"`);
      return;
    }

    console.log(`\n🔍 Found ${members.length} member(s):\n`);
    members.forEach((m) => {
      console.log(`  ID: ${m.id}`);
      console.log(`  Name: ${m.displayName}`);
      console.log(`  Email: ${m.email}`);
      console.log(`  Community: ${m.community?.name || 'Unknown'}`);
      console.log(`  Attendance Records: ${m._count.attendanceRecords}`);
      console.log('');
    });
  },

  async 'session:upcoming'(days: string = '7') {
    const daysAhead = parseInt(days, 10);
    const now = new Date();
    const future = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);

    const sessions = await prisma.sessionRef.findMany({
      where: {
        scheduledAt: {
          gte: now,
          lte: future,
        },
      },
      include: {
        community: true,
        _count: {
          select: { attendanceRecords: true },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    console.log(`\n📅 Upcoming sessions (next ${daysAhead} days):\n`);
    sessions.forEach((s) => {
      console.log(`  ${s.scheduledAt.toISOString().split('T')[0]} - ${s.sessionType}`);
      console.log(`    Community: ${s.community?.name || s.communityId}`);
      console.log(`    Capacity: ${s.capacity || 'unlimited'}`);
      console.log(`    Registered: ${s._count.attendanceRecords}`);
      console.log('');
    });

    console.log(`Total: ${sessions.length} session(s)\n`);
  },

  async 'analytics:summary'(communityId?: string) {
    const where = communityId ? { communityId } : {};

    const [totalSessions, totalAttendance, avgRate] = await Promise.all([
      prisma.sessionRef.count({ where }),
      prisma.attendanceRecord.count({
        where: {
          sessionRef: where,
        },
      }),
      prisma.attendanceRecord.groupBy({
        by: ['status'],
        where: {
          sessionRef: where,
        },
        _count: { status: true },
      }),
    ]);

    const present = avgRate.find((s) => s.status === 'present')?._count.status || 0;
    const late = avgRate.find((s) => s.status === 'late')?._count.status || 0;
    const rate = totalAttendance > 0 ? ((present + late) / totalAttendance) * 100 : 0;

    console.log('\n📈 Analytics Summary:');
    if (communityId) {
      console.log(`  Community: ${communityId}`);
    }
    console.log(`  Total Sessions: ${totalSessions}`);
    console.log(`  Total Attendance Records: ${totalAttendance}`);
    console.log(`  Average Attendance Rate: ${rate.toFixed(2)}%\n`);
  },

  async help() {
    console.log(`
🎯 Circle Attendance Presence Ledger - CLI Tool

Available Commands:

  db:stats
    Display database statistics

  member:search <email>
    Search for members by email

  session:upcoming [days]
    List upcoming sessions (default: 7 days)

  analytics:summary [communityId]
    Display analytics summary (optionally for a specific community)

  help
    Display this help message

Usage:
  tsx src/cli/index.ts <command> [options]

Examples:
  tsx src/cli/index.ts db:stats
  tsx src/cli/index.ts member:search "john"
  tsx src/cli/index.ts session:upcoming 14
  tsx src/cli/index.ts analytics:summary community-alpha
`);
  },
};

async function main() {
  const [command, ...args] = process.argv.slice(2);

  if (!command || command === 'help') {
    await commands.help();
    process.exit(0);
  }

  const handler = commands[command as keyof typeof commands];

  if (!handler) {
    console.error(`Unknown command: ${command}`);
    console.log('Run "tsx src/cli/index.ts help" for available commands');
    process.exit(1);
  }

  try {
    await handler(...args);
  } catch (error) {
    logger.error('CLI command failed', error as Error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();

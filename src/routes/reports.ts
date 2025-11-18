import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export const reportsRoutes: FastifyPluginAsync = async (fastify) => {
  // Member attendance report
  fastify.get('/member/:memberId', async (request, reply) => {
    const { memberId } = request.params as { memberId: string };
    const query = request.query as {
      from?: string;
      to?: string;
      communityId?: string;
      sessionType?: string;
    };

    const where: Prisma.AttendanceRecordWhereInput = {
      memberId,
    };

    // Add session filters
    if (query.from || query.to || query.communityId || query.sessionType) {
      where.sessionRef = {};

      if (query.communityId) {
        where.sessionRef.communityId = query.communityId;
      }

      if (query.sessionType) {
        where.sessionRef.sessionType = query.sessionType as any;
      }

      if (query.from || query.to) {
        where.sessionRef.scheduledAt = {};
        if (query.from) {
          where.sessionRef.scheduledAt.gte = new Date(query.from);
        }
        if (query.to) {
          where.sessionRef.scheduledAt.lte = new Date(query.to);
        }
      }
    }

    const [records, stats] = await Promise.all([
      prisma.attendanceRecord.findMany({
        where,
        include: {
          sessionRef: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      prisma.attendanceRecord.groupBy({
        by: ['status'],
        where,
        _count: {
          status: true,
        },
      }),
    ]);

    const totalRecords = records.length;
    const presentCount = stats.find((s) => s.status === 'present')?._count.status || 0;
    const absentCount = stats.find((s) => s.status === 'absent')?._count.status || 0;
    const lateCount = stats.find((s) => s.status === 'late')?._count.status || 0;

    const attendanceRate = totalRecords > 0 ? (presentCount + lateCount) / totalRecords : 0;

    return {
      memberId,
      totalSessions: totalRecords,
      present: presentCount,
      absent: absentCount,
      late: lateCount,
      attendanceRate: Math.round(attendanceRate * 10000) / 100, // Percentage with 2 decimals
      records,
    };
  });

  // Session attendance report
  fastify.get('/session/:sessionId', async (request, reply) => {
    const { sessionId } = request.params as { sessionId: string };

    const session = await prisma.sessionRef.findUnique({
      where: { id: sessionId },
      include: {
        attendanceRecords: true,
      },
    });

    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    const stats = session.attendanceRecords.reduce(
      (acc, record) => {
        acc[record.status]++;
        acc.total++;
        return acc;
      },
      { present: 0, absent: 0, late: 0, total: 0 }
    );

    const attendanceRate =
      stats.total > 0 ? (stats.present + stats.late) / stats.total : 0;

    return {
      session: {
        id: session.id,
        communityId: session.communityId,
        sessionType: session.sessionType,
        scheduledAt: session.scheduledAt,
        externalRef: session.externalRef,
      },
      stats: {
        total: stats.total,
        present: stats.present,
        absent: stats.absent,
        late: stats.late,
        attendanceRate: Math.round(attendanceRate * 10000) / 100,
      },
      records: session.attendanceRecords,
    };
  });

  // Community attendance report
  fastify.get('/community/:communityId', async (request, reply) => {
    const { communityId } = request.params as { communityId: string };
    const query = request.query as {
      from?: string;
      to?: string;
      sessionType?: string;
    };

    const sessionWhere: Prisma.SessionRefWhereInput = {
      communityId,
    };

    if (query.sessionType) {
      sessionWhere.sessionType = query.sessionType as any;
    }

    if (query.from || query.to) {
      sessionWhere.scheduledAt = {};
      if (query.from) {
        sessionWhere.scheduledAt.gte = new Date(query.from);
      }
      if (query.to) {
        sessionWhere.scheduledAt.lte = new Date(query.to);
      }
    }

    const [sessions, totalAttendanceRecords, attendanceStats] = await Promise.all([
      prisma.sessionRef.count({ where: sessionWhere }),
      prisma.attendanceRecord.count({
        where: {
          sessionRef: sessionWhere,
        },
      }),
      prisma.attendanceRecord.groupBy({
        by: ['status'],
        where: {
          sessionRef: sessionWhere,
        },
        _count: {
          status: true,
        },
      }),
    ]);

    const presentCount = attendanceStats.find((s) => s.status === 'present')?._count.status || 0;
    const absentCount = attendanceStats.find((s) => s.status === 'absent')?._count.status || 0;
    const lateCount = attendanceStats.find((s) => s.status === 'late')?._count.status || 0;

    const attendanceRate =
      totalAttendanceRecords > 0
        ? (presentCount + lateCount) / totalAttendanceRecords
        : 0;

    // Get unique members
    const uniqueMembers = await prisma.attendanceRecord.findMany({
      where: {
        sessionRef: sessionWhere,
      },
      select: {
        memberId: true,
      },
      distinct: ['memberId'],
    });

    return {
      communityId,
      totalSessions: sessions,
      totalMembers: uniqueMembers.length,
      totalAttendanceRecords,
      stats: {
        present: presentCount,
        absent: absentCount,
        late: lateCount,
        attendanceRate: Math.round(attendanceRate * 10000) / 100,
      },
    };
  });

  // Retention analysis for a community
  fastify.get('/retention/:communityId', async (request, reply) => {
    const { communityId } = request.params as { communityId: string };
    const query = request.query as {
      from?: string;
      to?: string;
    };

    const sessionWhere: Prisma.SessionRefWhereInput = {
      communityId,
    };

    if (query.from || query.to) {
      sessionWhere.scheduledAt = {};
      if (query.from) {
        sessionWhere.scheduledAt.gte = new Date(query.from);
      }
      if (query.to) {
        sessionWhere.scheduledAt.lte = new Date(query.to);
      }
    }

    // Get all members and their attendance records
    const attendanceData = await prisma.attendanceRecord.findMany({
      where: {
        sessionRef: sessionWhere,
        status: {
          in: ['present', 'late'],
        },
      },
      select: {
        memberId: true,
        sessionRefId: true,
      },
    });

    // Calculate attendance frequency per member
    const memberAttendance = attendanceData.reduce((acc, record) => {
      if (!acc[record.memberId]) {
        acc[record.memberId] = new Set();
      }
      acc[record.memberId].add(record.sessionRefId);
      return acc;
    }, {} as Record<string, Set<string>>);

    const totalSessions = await prisma.sessionRef.count({ where: sessionWhere });

    // Calculate retention buckets
    const retentionBuckets = {
      high: 0, // > 75% attendance
      medium: 0, // 50-75% attendance
      low: 0, // 25-50% attendance
      veryLow: 0, // < 25% attendance
    };

    Object.values(memberAttendance).forEach((sessions) => {
      const rate = sessions.size / totalSessions;
      if (rate > 0.75) retentionBuckets.high++;
      else if (rate > 0.5) retentionBuckets.medium++;
      else if (rate > 0.25) retentionBuckets.low++;
      else retentionBuckets.veryLow++;
    });

    const totalMembers = Object.keys(memberAttendance).length;

    return {
      communityId,
      totalSessions,
      totalMembers,
      retentionBuckets,
      retentionRates: {
        high: totalMembers > 0 ? Math.round((retentionBuckets.high / totalMembers) * 10000) / 100 : 0,
        medium: totalMembers > 0 ? Math.round((retentionBuckets.medium / totalMembers) * 10000) / 100 : 0,
        low: totalMembers > 0 ? Math.round((retentionBuckets.low / totalMembers) * 10000) / 100 : 0,
        veryLow: totalMembers > 0 ? Math.round((retentionBuckets.veryLow / totalMembers) * 10000) / 100 : 0,
      },
    };
  });

  // Session type breakdown
  fastify.get('/breakdown/:communityId', async (request, reply) => {
    const { communityId } = request.params as { communityId: string };
    const query = request.query as {
      from?: string;
      to?: string;
    };

    const where: Prisma.SessionRefWhereInput = {
      communityId,
    };

    if (query.from || query.to) {
      where.scheduledAt = {};
      if (query.from) {
        where.scheduledAt.gte = new Date(query.from);
      }
      if (query.to) {
        where.scheduledAt.lte = new Date(query.to);
      }
    }

    const breakdown = await prisma.sessionRef.groupBy({
      by: ['sessionType'],
      where,
      _count: {
        id: true,
      },
    });

    return {
      communityId,
      breakdown: breakdown.map((item) => ({
        sessionType: item.sessionType,
        count: item._count.id,
      })),
    };
  });
};

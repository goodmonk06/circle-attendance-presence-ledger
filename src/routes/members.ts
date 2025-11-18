import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../lib/prisma';
import { logger } from '../lib/logger';
import { metrics, METRICS } from '../lib/metrics';
import { eventBus, createEvent, EventType } from '../lib/events';
import {
  createMemberProfileSchema,
  updateMemberProfileSchema,
} from '../schemas/members';

export const memberRoutes: FastifyPluginAsync = async (fastify) => {
  // Create a member profile
  fastify.post('/', async (request, reply) => {
    const body = createMemberProfileSchema.parse(request.body);
    const requestLogger = logger.child({ endpoint: 'POST /members' });

    try {
      const member = await prisma.memberProfile.create({
        data: {
          communityId: body.communityId,
          externalRef: body.externalRef,
          displayName: body.displayName,
          email: body.email,
          timezone: body.timezone,
          bio: body.bio,
          avatarUrl: body.avatarUrl,
          preferences: body.preferences,
        },
      });

      // Emit event
      await eventBus.emit(
        createEvent(EventType.MEMBER_CREATED, {
          memberId: member.id,
          communityId: member.communityId,
          displayName: member.displayName,
        })
      );

      metrics.counter('member_created_total', { communityId: body.communityId });
      requestLogger.info('Member profile created', { memberId: member.id });

      reply.status(201);
      return member;
    } catch (error) {
      requestLogger.error('Failed to create member profile', error as Error);
      throw error;
    }
  });

  // List member profiles
  fastify.get('/', async (request, reply) => {
    const query = request.query as {
      communityId?: string;
      status?: string;
      limit?: string;
      offset?: string;
      search?: string;
    };

    const where: any = {};

    if (query.communityId) {
      where.communityId = query.communityId;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.search) {
      where.OR = [
        { displayName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const limit = query.limit ? parseInt(query.limit, 10) : 50;
    const offset = query.offset ? parseInt(query.offset, 10) : 0;

    const [members, total] = await Promise.all([
      prisma.memberProfile.findMany({
        where,
        include: {
          _count: {
            select: { attendanceRecords: true },
          },
          streaks: true,
        },
        take: limit,
        skip: offset,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.memberProfile.count({ where }),
    ]);

    return {
      members,
      pagination: {
        total,
        limit,
        offset,
      },
    };
  });

  // Get member by ID
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const member = await prisma.memberProfile.findUnique({
      where: { id },
      include: {
        attendanceRecords: {
          include: {
            sessionRef: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        streaks: true,
        community: true,
      },
    });

    if (!member) {
      reply.status(404);
      return { error: 'Member not found' };
    }

    return member;
  });

  // Update member profile
  fastify.patch('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateMemberProfileSchema.parse(request.body);
    const requestLogger = logger.child({ endpoint: 'PATCH /members/:id', memberId: id });

    try {
      const member = await prisma.memberProfile.update({
        where: { id },
        data: body,
      });

      await eventBus.emit(
        createEvent(EventType.MEMBER_UPDATED, {
          memberId: id,
          changes: body,
        })
      );

      requestLogger.info('Member profile updated');
      return member;
    } catch (error) {
      requestLogger.error('Failed to update member profile', error as Error);
      reply.status(404);
      return { error: 'Member not found' };
    }
  });

  // Delete member profile
  fastify.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      await prisma.memberProfile.delete({
        where: { id },
      });

      reply.status(204);
      return;
    } catch (error) {
      reply.status(404);
      return { error: 'Member not found' };
    }
  });

  // Get member engagement stats
  fastify.get('/:id/stats', async (request, reply) => {
    const { id } = request.params as { id: string };

    const member = await prisma.memberProfile.findUnique({
      where: { id },
      include: {
        attendanceRecords: {
          include: {
            sessionRef: true,
          },
        },
        streaks: true,
      },
    });

    if (!member) {
      reply.status(404);
      return { error: 'Member not found' };
    }

    const stats = member.attendanceRecords.reduce(
      (acc, record) => {
        acc[record.status]++;
        acc.total++;
        return acc;
      },
      { present: 0, late: 0, absent: 0, total: 0 }
    );

    const attendanceRate = stats.total > 0 ? ((stats.present + stats.late) / stats.total) * 100 : 0;

    return {
      memberId: id,
      displayName: member.displayName,
      stats: {
        totalSessions: stats.total,
        present: stats.present,
        late: stats.late,
        absent: stats.absent,
        attendanceRate: Math.round(attendanceRate * 100) / 100,
      },
      streaks: member.streaks,
      joinedAt: member.joinedAt,
      lastActiveAt: member.lastActiveAt,
    };
  });
};

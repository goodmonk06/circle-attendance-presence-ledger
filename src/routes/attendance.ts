import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../lib/prisma';
import {
  createSessionSchema,
  createAttendanceRecordSchema,
  bulkCreateAttendanceSchema,
  updateAttendanceRecordSchema,
} from '../schemas/attendance';

export const attendanceRoutes: FastifyPluginAsync = async (fastify) => {
  // Create a session
  fastify.post('/sessions', async (request, reply) => {
    const body = createSessionSchema.parse(request.body);

    const session = await prisma.sessionRef.create({
      data: {
        communityId: body.communityId,
        externalRef: body.externalRef,
        sessionType: body.sessionType,
        scheduledAt: new Date(body.scheduledAt),
        metaJson: body.metaJson,
      },
    });

    reply.status(201);
    return session;
  });

  // Get a session by ID
  fastify.get('/sessions/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const session = await prisma.sessionRef.findUnique({
      where: { id },
      include: {
        attendanceRecords: true,
      },
    });

    if (!session) {
      reply.status(404);
      return { error: 'Session not found' };
    }

    return session;
  });

  // List sessions with filters
  fastify.get('/sessions', async (request, reply) => {
    const query = request.query as {
      communityId?: string;
      sessionType?: string;
      from?: string;
      to?: string;
      limit?: string;
      offset?: string;
    };

    const where: any = {};

    if (query.communityId) {
      where.communityId = query.communityId;
    }

    if (query.sessionType) {
      where.sessionType = query.sessionType;
    }

    if (query.from || query.to) {
      where.scheduledAt = {};
      if (query.from) {
        where.scheduledAt.gte = new Date(query.from);
      }
      if (query.to) {
        where.scheduledAt.lte = new Date(query.to);
      }
    }

    const limit = query.limit ? parseInt(query.limit, 10) : 50;
    const offset = query.offset ? parseInt(query.offset, 10) : 0;

    const [sessions, total] = await Promise.all([
      prisma.sessionRef.findMany({
        where,
        include: {
          _count: {
            select: { attendanceRecords: true },
          },
        },
        take: limit,
        skip: offset,
        orderBy: { scheduledAt: 'desc' },
      }),
      prisma.sessionRef.count({ where }),
    ]);

    return {
      sessions,
      pagination: {
        total,
        limit,
        offset,
      },
    };
  });

  // Create a single attendance record
  fastify.post('/records', async (request, reply) => {
    const body = createAttendanceRecordSchema.parse(request.body);

    const record = await prisma.attendanceRecord.create({
      data: {
        sessionRefId: body.sessionRefId,
        memberId: body.memberId,
        status: body.status,
        checkInAt: body.checkInAt ? new Date(body.checkInAt) : null,
        checkOutAt: body.checkOutAt ? new Date(body.checkOutAt) : null,
      },
    });

    reply.status(201);
    return record;
  });

  // Bulk create attendance records
  fastify.post('/records/bulk', async (request, reply) => {
    const body = bulkCreateAttendanceSchema.parse(request.body);

    const records = await prisma.attendanceRecord.createMany({
      data: body.records.map((record) => ({
        sessionRefId: body.sessionRefId,
        memberId: record.memberId,
        status: record.status,
        checkInAt: record.checkInAt ? new Date(record.checkInAt) : null,
        checkOutAt: record.checkOutAt ? new Date(record.checkOutAt) : null,
      })),
    });

    reply.status(201);
    return { count: records.count };
  });

  // Get an attendance record by ID
  fastify.get('/records/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const record = await prisma.attendanceRecord.findUnique({
      where: { id },
      include: {
        sessionRef: true,
      },
    });

    if (!record) {
      reply.status(404);
      return { error: 'Attendance record not found' };
    }

    return record;
  });

  // Update an attendance record
  fastify.patch('/records/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateAttendanceRecordSchema.parse(request.body);

    const data: any = {};
    if (body.status) data.status = body.status;
    if (body.checkInAt) data.checkInAt = new Date(body.checkInAt);
    if (body.checkOutAt) data.checkOutAt = new Date(body.checkOutAt);

    try {
      const record = await prisma.attendanceRecord.update({
        where: { id },
        data,
      });

      return record;
    } catch (error) {
      reply.status(404);
      return { error: 'Attendance record not found' };
    }
  });

  // Delete an attendance record
  fastify.delete('/records/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      await prisma.attendanceRecord.delete({
        where: { id },
      });

      reply.status(204);
      return;
    } catch (error) {
      reply.status(404);
      return { error: 'Attendance record not found' };
    }
  });
};

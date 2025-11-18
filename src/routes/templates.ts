import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../lib/prisma';
import { logger } from '../lib/logger';
import { eventBus, createEvent, EventType } from '../lib/events';
import {
  createSessionTemplateSchema,
  updateSessionTemplateSchema,
  instantiateSessionSchema,
} from '../schemas/templates';

export const templateRoutes: FastifyPluginAsync = async (fastify) => {
  // Create a session template
  fastify.post('/', async (request, reply) => {
    const body = createSessionTemplateSchema.parse(request.body);

    const template = await prisma.sessionTemplate.create({
      data: body,
    });

    logger.info('Session template created', { templateId: template.id });

    reply.status(201);
    return template;
  });

  // List templates
  fastify.get('/', async (request, reply) => {
    const query = request.query as {
      communityId?: string;
      isActive?: string;
      sessionType?: string;
    };

    const where: any = {};

    if (query.communityId) {
      where.communityId = query.communityId;
    }

    if (query.isActive !== undefined) {
      where.isActive = query.isActive === 'true';
    }

    if (query.sessionType) {
      where.sessionType = query.sessionType;
    }

    const templates = await prisma.sessionTemplate.findMany({
      where,
      include: {
        _count: {
          select: { sessions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return { templates };
  });

  // Get template by ID
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const template = await prisma.sessionTemplate.findUnique({
      where: { id },
      include: {
        sessions: {
          take: 10,
          orderBy: { scheduledAt: 'desc' },
        },
        community: true,
      },
    });

    if (!template) {
      reply.status(404);
      return { error: 'Template not found' };
    }

    return template;
  });

  // Update template
  fastify.patch('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateSessionTemplateSchema.parse(request.body);

    try {
      const template = await prisma.sessionTemplate.update({
        where: { id },
        data: body,
      });

      logger.info('Session template updated', { templateId: id });
      return template;
    } catch (error) {
      reply.status(404);
      return { error: 'Template not found' };
    }
  });

  // Delete template
  fastify.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      await prisma.sessionTemplate.delete({
        where: { id },
      });

      reply.status(204);
      return;
    } catch (error) {
      reply.status(404);
      return { error: 'Template not found' };
    }
  });

  // Instantiate a session from template
  fastify.post('/:id/instantiate', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = instantiateSessionSchema.parse(request.body);

    const template = await prisma.sessionTemplate.findUnique({
      where: { id },
    });

    if (!template) {
      reply.status(404);
      return { error: 'Template not found' };
    }

    if (!template.isActive) {
      reply.status(400);
      return { error: 'Template is not active' };
    }

    const session = await prisma.sessionRef.create({
      data: {
        communityId: template.communityId,
        sessionType: template.sessionType,
        scheduledAt: new Date(body.scheduledAt),
        templateId: template.id,
        facilitatorId: body.facilitatorId,
        capacity: body.capacity || template.defaultCapacity,
        metaJson: { ...template.defaultMetadata, ...body.metaJson },
      },
    });

    await eventBus.emit(
      createEvent(EventType.SESSION_CREATED, {
        sessionId: session.id,
        communityId: session.communityId,
        sessionType: session.sessionType,
        scheduledAt: session.scheduledAt,
      })
    );

    logger.info('Session instantiated from template', {
      templateId: id,
      sessionId: session.id,
    });

    reply.status(201);
    return session;
  });
};

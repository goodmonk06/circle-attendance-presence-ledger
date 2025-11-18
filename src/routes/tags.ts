import { FastifyPluginAsync } from 'fastify';
import { prisma } from '../lib/prisma';
import { logger } from '../lib/logger';
import {
  createTagSchema,
  updateTagSchema,
  addSessionTagsSchema,
} from '../schemas/tags';

export const tagRoutes: FastifyPluginAsync = async (fastify) => {
  // Create a tag
  fastify.post('/', async (request, reply) => {
    const body = createTagSchema.parse(request.body);

    const tag = await prisma.tag.create({
      data: body,
    });

    logger.info('Tag created', { tagId: tag.id, slug: tag.slug });

    reply.status(201);
    return tag;
  });

  // List tags
  fastify.get('/', async (request, reply) => {
    const query = request.query as {
      category?: string;
    };

    const where: any = {};

    if (query.category) {
      where.category = query.category;
    }

    const tags = await prisma.tag.findMany({
      where,
      include: {
        _count: {
          select: { sessions: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return { tags };
  });

  // Get tag by ID or slug
  fastify.get('/:idOrSlug', async (request, reply) => {
    const { idOrSlug } = request.params as { idOrSlug: string };

    const tag = await prisma.tag.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: {
        sessions: {
          include: {
            session: true,
          },
          take: 20,
        },
      },
    });

    if (!tag) {
      reply.status(404);
      return { error: 'Tag not found' };
    }

    return tag;
  });

  // Update tag
  fastify.patch('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateTagSchema.parse(request.body);

    try {
      const tag = await prisma.tag.update({
        where: { id },
        data: body,
      });

      return tag;
    } catch (error) {
      reply.status(404);
      return { error: 'Tag not found' };
    }
  });

  // Delete tag
  fastify.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      await prisma.tag.delete({
        where: { id },
      });

      reply.status(204);
      return;
    } catch (error) {
      reply.status(404);
      return { error: 'Tag not found' };
    }
  });

  // Add tags to a session
  fastify.post('/sessions', async (request, reply) => {
    const body = addSessionTagsSchema.parse(request.body);

    const sessionTags = await Promise.all(
      body.tagIds.map((tagId) =>
        prisma.sessionTag.create({
          data: {
            sessionRefId: body.sessionRefId,
            tagId,
          },
        })
      )
    );

    logger.info('Tags added to session', {
      sessionRefId: body.sessionRefId,
      tagCount: body.tagIds.length,
    });

    reply.status(201);
    return { sessionTags };
  });

  // Remove tag from session
  fastify.delete('/sessions/:sessionRefId/:tagId', async (request, reply) => {
    const { sessionRefId, tagId } = request.params as {
      sessionRefId: string;
      tagId: string;
    };

    try {
      await prisma.sessionTag.deleteMany({
        where: {
          sessionRefId,
          tagId,
        },
      });

      reply.status(204);
      return;
    } catch (error) {
      reply.status(404);
      return { error: 'Session tag not found' };
    }
  });

  // Get sessions by tag
  fastify.get('/:idOrSlug/sessions', async (request, reply) => {
    const { idOrSlug } = request.params as { idOrSlug: string };

    const tag = await prisma.tag.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
    });

    if (!tag) {
      reply.status(404);
      return { error: 'Tag not found' };
    }

    const sessions = await prisma.sessionRef.findMany({
      where: {
        tags: {
          some: {
            tagId: tag.id,
          },
        },
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
        _count: {
          select: { attendanceRecords: true },
        },
      },
      orderBy: { scheduledAt: 'desc' },
    });

    return { tag, sessions };
  });
};

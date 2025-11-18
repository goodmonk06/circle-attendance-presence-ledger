import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import path from 'path';
import { config } from './config';
import { attendanceRoutes } from './routes/attendance';
import { reportsRoutes } from './routes/reports';
import { healthRoutes } from './routes/health';
import { memberRoutes } from './routes/members';
import { templateRoutes } from './routes/templates';
import { tagRoutes } from './routes/tags';
import { prisma } from './lib/prisma';
import { logger } from './lib/logger';
import { registerDefaultHandlers } from './lib/events';

const fastify = Fastify({
  logger: {
    level: config.nodeEnv === 'production' ? 'info' : 'debug',
  },
});

async function start() {
  try {
    // Register default event handlers
    registerDefaultHandlers();
    logger.info('Event handlers initialized');

    // Register plugins
    await fastify.register(cors, {
      origin: true,
    });

    // Serve static files (web UI)
    await fastify.register(fastifyStatic, {
      root: path.join(__dirname, '../web'),
      prefix: '/',
    });

    // Register routes
    await fastify.register(healthRoutes, { prefix: '/health' });
    await fastify.register(attendanceRoutes, { prefix: '/api/attendance' });
    await fastify.register(reportsRoutes, { prefix: '/api/reports' });
    await fastify.register(memberRoutes, { prefix: '/api/members' });
    await fastify.register(templateRoutes, { prefix: '/api/templates' });
    await fastify.register(tagRoutes, { prefix: '/api/tags' });

    // Global error handler
    fastify.setErrorHandler((error, request, reply) => {
      logger.error('Request failed', error as Error, {
        url: request.url,
        method: request.method,
      });

      reply.status(500).send({
        error: 'Internal Server Error',
        message: config.nodeEnv === 'production' ? 'An error occurred' : error.message,
      });
    });

    // Start server
    await fastify.listen({
      port: config.port,
      host: config.host,
    });

    logger.info(`🚀 Server running on http://${config.host}:${config.port}`, {
      env: config.nodeEnv,
      port: config.port,
    });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

// Graceful shutdown
const gracefulShutdown = async () => {
  fastify.log.info('Shutting down gracefully...');
  await prisma.$disconnect();
  await fastify.close();
  process.exit(0);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

start();

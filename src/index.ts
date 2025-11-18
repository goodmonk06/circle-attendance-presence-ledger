import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import path from 'path';
import { config } from './config';
import { attendanceRoutes } from './routes/attendance';
import { reportsRoutes } from './routes/reports';
import { healthRoutes } from './routes/health';
import { prisma } from './lib/prisma';

const fastify = Fastify({
  logger: {
    level: config.nodeEnv === 'production' ? 'info' : 'debug',
  },
});

async function start() {
  try {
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

    // Global error handler
    fastify.setErrorHandler((error, request, reply) => {
      fastify.log.error(error);
      reply.status(500).send({
        error: 'Internal Server Error',
        message: error.message,
      });
    });

    // Start server
    await fastify.listen({
      port: config.port,
      host: config.host,
    });

    fastify.log.info(`🚀 Server running on http://${config.host}:${config.port}`);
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

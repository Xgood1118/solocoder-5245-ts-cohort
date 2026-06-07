import fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import * as path from 'path';
import apiRoutes from './routes/api';
import { generateSampleData } from './scripts/generateSampleData';

const server = fastify({
  logger: {
    level: 'info',
  },
});

async function start() {
  try {
    await server.register(cors, {
      origin: true,
    });

    generateSampleData();

    await server.register(apiRoutes);

    const distPath = path.join(__dirname, '..', '..', 'frontend', 'dist');
    try {
      await server.register(fastifyStatic, {
        root: distPath,
        prefix: '/',
      });
      server.log.info(`静态文件服务已启用: ${distPath}`);
    } catch (err) {
      server.log.info('前端静态文件目录不存在，跳过静态文件服务');
    }

    const port = parseInt(process.env.PORT || '3000', 10);
    await server.listen({ port, host: '0.0.0.0' });
    server.log.info(`服务器运行在 http://localhost:${port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}

start();

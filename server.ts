import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { initDatabase } from './server/db.ts';
import analyticsRouter from './server/routes/analytics.ts';
import authRouter from './server/routes/auth.ts';
import certificatesRouter from './server/routes/certificates.ts';
import exportsRouter from './server/routes/exports.ts';
import platformsRouter from './server/routes/platforms.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer(): Promise<void> {
  initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'CertiTrack AI' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/certificates', certificatesRouter);
  app.use('/api/platforms', platformsRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/exports', exportsRouter);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CertiTrack AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CertiTrack AI server:', err);
  process.exit(1);
});

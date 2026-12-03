import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { createRouter } from './routes.js';
import { UserFacingError } from './gemini.js';
import { LIMITS } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

/**
 * @param {object} options
 * @param {boolean} [options.serveClient=true] serve client/dist (Render/local). Vercel serves it from its CDN instead.
 * @param {Function} [options.generate] fake Gemini call for tests
 */
export function createApp({ serveClient = true, ...options } = {}) {
  const app = express();
  app.set('trust proxy', 1); // Render sits behind a proxy; needed for per-IP rate limiting
  app.disable('x-powered-by');
  app.use(cors({ origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/] }));
  // Vercel's Node runtime may already have read and parsed the body (req.body). Mark it as
  // parsed so express.json() doesn't wait for a stream that was consumed.
  app.use((req, _res, next) => {
    if (process.env.VERCEL && req.body !== undefined && !req._body) {
      if (typeof req.body === 'string') {
        try { req.body = JSON.parse(req.body); } catch { req.body = {}; }
      }
      req._body = true;
    }
    next();
  });
  app.use(express.json({ limit: '200kb' }));

  app.use(
    ['/api/chat', '/api/generate'],
    rateLimit({
      windowMs: 60_000,
      limit: LIMITS.requestsPerMinute,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { error: 'Too many requests – please wait a minute and try again.' },
    })
  );

  app.use('/api', createRouter(options));

  // Production: serve the built React app from the same service.
  if (serveClient && fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
    app.use(express.static(CLIENT_DIST, { index: false, maxAge: '1h' }));
    app.get('*', (_req, res) => {
      res.set('Cache-Control', 'no-cache');
      res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  }

  // Error handler: friendly message for known errors, generic otherwise.
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request.' });
    if (err instanceof UserFacingError) return res.status(err.status).json({ error: err.message });
    console.error('[server error]', err);
    res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
  });

  return app;
}

import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

import { checkDatabaseHealth, STORAGE_BUCKET } from './supabase.js';
import authRoutes from './routes/auth.js';
import companyRoutes from './routes/company.js';
import founderRoutes from './routes/founder.js';
import servicesRoutes from './routes/services.js';
import skillsRoutes from './routes/skills.js';
import projectsRoutes from './routes/projects.js';
import achievementsRoutes from './routes/achievements.js';
import reviewsRoutes from './routes/reviews.js';
import enquiriesRoutes from './routes/enquiries.js';
import settingsRoutes from './routes/settings.js';
import uploadRoutes from './routes/uploads.js';
import seoRoutes from './routes/seo.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Primary Database: Supabase PostgreSQL + Supabase Storage
console.log(`[Database] Using Supabase PostgreSQL & Storage bucket: ${STORAGE_BUCKET}`);

const app = express();
const PORT = process.env.PORT || 5000;
app.set('trust proxy', 1);

// Security hardening
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Dynamic CORS configuration: allow same-origin (any deployed Render/custom host),
// production Netlify frontend, approved local dev origins, and any configured CORS_ORIGIN.
const defaultAllowedOrigins = [
  'https://pivotech07.netlify.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173'
];
const corsOriginSetting = process.env.CORS_ORIGIN?.trim();
const configuredOrigins = corsOriginSetting && corsOriginSetting !== '*'
  ? corsOriginSetting.split(',').map(s => s.trim()).filter(Boolean)
  : [];
const allowedOrigins = new Set([...defaultAllowedOrigins, ...configuredOrigins]);

app.use(cors((req, callback) => {
  const origin = req.headers.origin;
  const reqHost = req.headers['x-forwarded-host'] || req.headers.host;

  let isSameOrigin = false;
  if (origin && reqHost) {
    try {
      isSameOrigin = new URL(origin).host.toLowerCase() === String(reqHost).toLowerCase();
    } catch {
      isSameOrigin = false;
    }
  }

  const isAllowed = !origin || isSameOrigin || corsOriginSetting === '*' || allowedOrigins.has(origin);
  if (isAllowed) {
    return callback(null, {
      origin: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    });
  }

  return callback(new Error(`CORS origin not allowed: ${origin}`));
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Legacy static uploads directory fallback (new uploads go directly to Supabase Storage)
const uploadsDir = process.env.UPLOADS_DIR || path.resolve(__dirname, '../uploads');
if (fs.existsSync(uploadsDir)) {
  app.use('/uploads', express.static(uploadsDir));
}

// SEO routes (sitemap.xml and robots.txt)
app.use('/', seoRoutes);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/founder', founderRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/skills', skillsRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/achievements', achievementsRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/enquiries', enquiriesRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/upload', uploadRoutes);

// Health check with active Supabase PostgreSQL readiness probe
app.get('/api/health', async (req, res) => {
  let dbStatus = 'disconnected';
  let dbError = null;
  try {
    await checkDatabaseHealth();
    dbStatus = 'connected';
  } catch (err) {
    dbStatus = 'error';
    dbError = err?.message || 'Database health check failed';
  }

  const isHealthy = dbStatus === 'connected';
  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'healthy' : 'degraded',
    service: 'H SQUARE API',
    business: 'H SQUARE',
    tagline: 'Build. Grow. Automate.',
    database: dbStatus,
    provider: 'supabase_postgres',
    storage_bucket: STORAGE_BUCKET,
    persistent_storage: isHealthy,
    storage_mode: 'supabase_postgres',
    ...(dbError ? { error: dbError } : {}),
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

// Ensure unmatched /api/* routes always return JSON 404 instead of SPA index.html
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
});

// Production client serving (for unified deployments)
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Production error handling middleware
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  const isProd = process.env.NODE_ENV === 'production';
  res.status(err.status || 500).json({
    error: isProd && !err.status ? 'Internal Server Error' : (err.message || 'Internal Server Error')
  });
});

const server = app.listen(PORT, () => {
  console.log(`===============================================`);
  console.log(`  H SQUARE Server running on port ${PORT}`);
  console.log(`  Tagline: Build. Grow. Automate.`);
  console.log(`  Location: Theni, Tamil Nadu, India.`);
  console.log(`  API Base: http://localhost:${PORT}/api`);
  console.log(`===============================================`);
});

// Graceful shutdown handling for container and server restarts (Render / Docker)
function gracefulShutdown(signal) {
  console.log(`[Server] Received ${signal}. Initiating graceful shutdown...`);
  server.close(() => {
    console.log('[Server] HTTP server closed.');
    process.exit(0);
  });

  setTimeout(() => {
    console.error('[Server] Forceful shutdown initiated after timeout.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

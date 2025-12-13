import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import routes from './routes';
import responseTime from './middleware/responseTime';
import { generalRateLimiter } from './middleware/rateLimit';

const app: Application = express();

// CORS configuration
const corsOptions = {
  origin: process.env.NODE_ENV === 'production'
    ? process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost']
    : true,
  credentials: true,
};

// ============================================
// Performance Middleware
// ============================================

// Enable gzip compression for all responses
app.use(compression({
  // Only compress responses > 1KB
  threshold: 1024,
  // Compression level (1-9, higher = more compression but slower)
  level: 6,
  // Filter: compress text-based content
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
}));

// Response time logging (before other middleware)
app.use(responseTime);

// Rate limiting
app.use(generalRateLimiter);

// ============================================
// Standard Middleware
// ============================================

app.use(cors(corsOptions));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10kb' })); // Limit body size for security
// Note: All file uploads now use Cloudinary from frontend - no local file storage
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// ============================================
// Cache Control Headers
// ============================================

// Add cache headers for GET requests to static-like endpoints
app.use('/api/items', (req: Request, res: Response, next: NextFunction) => {
  if (req.method === 'GET') {
    // Cache for 30 seconds, allow stale for 60 seconds while revalidating
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  }
  next();
});

app.use('/api/categories', (req: Request, res: Response, next: NextFunction) => {
  if (req.method === 'GET') {
    // Cache for 60 seconds
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
  }
  next();
});

// ============================================
// Routes
// ============================================

app.use('/api', routes);

// ============================================
// Health Check
// ============================================

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

// ============================================
// Error Handlers
// ============================================

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: 'Endpoint not found',
  });
});

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : err.message,
  });
});

export default app;

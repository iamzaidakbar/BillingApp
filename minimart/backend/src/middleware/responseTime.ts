import { Request, Response, NextFunction } from 'express';

// Threshold for logging slow endpoints (in milliseconds)
const SLOW_THRESHOLD_MS = 200;

/**
 * Response time middleware
 * Measures and logs request duration, with special attention to slow endpoints
 */
export function responseTime(req: Request, res: Response, next: NextFunction): void {
  const startTime = process.hrtime.bigint();
  const startMs = Date.now();

  // Store start time for potential use by other middleware
  res.locals.startTime = startMs;

  // Listen for response finish event
  res.on('finish', () => {
    const endTime = process.hrtime.bigint();
    const durationNs = endTime - startTime;
    const durationMs = Number(durationNs) / 1_000_000;

    // Set response header (note: this may not work if headers already sent)
    // We'll add it via interceptor instead
    
    // Log slow endpoints
    if (durationMs > SLOW_THRESHOLD_MS) {
      console.warn(
        `[SLOW] ${req.method} ${req.originalUrl} - ${durationMs.toFixed(2)}ms (threshold: ${SLOW_THRESHOLD_MS}ms)`
      );
    } else if (process.env.NODE_ENV !== 'production') {
      // In development, log all request times
      console.log(`[TIME] ${req.method} ${req.originalUrl} - ${durationMs.toFixed(2)}ms`);
    }
  });

  // Override writeHead to add timing header before headers are sent
  const originalWriteHead = res.writeHead.bind(res);
  let headerSent = false;

  res.writeHead = function(...args: Parameters<typeof res.writeHead>) {
    if (!headerSent) {
      const endTime = process.hrtime.bigint();
      const durationNs = endTime - startTime;
      const durationMs = Number(durationNs) / 1_000_000;
      res.setHeader('X-Response-Time', `${durationMs.toFixed(2)}ms`);
      headerSent = true;
    }
    return originalWriteHead(...args);
  } as typeof res.writeHead;

  next();
}

export default responseTime;

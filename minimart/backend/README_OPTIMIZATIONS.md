# Backend Performance Optimizations

This document describes the performance optimizations implemented in the MiniMart backend.

## Summary of Changes

### 1. Response Compression

- Added `compression` middleware for gzip compression
- Reduces payload sizes by 60-80% for JSON responses
- Threshold set to 1KB (smaller responses not compressed)

### 2. Response Time Monitoring

- Added response time middleware that logs slow endpoints (>200ms)
- Adds `X-Response-Time` header to all responses
- Helps identify bottlenecks in production

### 3. In-Memory Caching

- Implemented `node-cache` for caching GET responses
- Categories cached for 60 seconds
- Items cached for 30 seconds
- Reports cached for 5 minutes (300 seconds)
- Cache invalidated on create/update/delete operations

### 4. Optional Redis Support (Scaffolding)

- Redis caching scaffold included in `middleware/cache.ts`
- Enable by uncommenting Redis initialization code
- Requires `REDIS_URL` environment variable
- Falls back to memory cache if Redis unavailable

### 5. Rate Limiting

- General API: 100 requests/minute/IP
- Sales endpoints: 30 requests/minute/IP
- Report endpoints: 20 requests/minute/IP
- Prevents abuse and ensures fair usage

### 6. Lean Queries

- All list queries use `.lean()` for faster MongoDB responses
- Returns plain JavaScript objects instead of Mongoose documents
- 2-3x faster for read-only operations

### 7. Optimized Sale Creation

- Single query to fetch all items (instead of N queries)
- Bulk stock update using `bulkWrite()`
- Minimal field selection for validation
- Performance logging for slow sales

### 8. Cache Headers

- Added `Cache-Control` headers for GET endpoints
- Items: `max-age=30, stale-while-revalidate=60`
- Categories: `max-age=60, stale-while-revalidate=120`

## Running Index Migrations

The MongoDB index migration script creates optimized indexes for all collections.

### Prerequisites

- Node.js 18+
- MongoDB connection string in `.env` file

### Create Indexes

```bash
cd backend
node migrations/create_indexes.js
```

### Rollback Indexes (if needed)

```bash
cd backend
node migrations/drop_indexes.js
```

## Index Overview

### Items Collection

| Index Name              | Fields                      | Purpose              |
| ----------------------- | --------------------------- | -------------------- |
| `idx_items_categoryId`  | `{ categoryId: 1 }`         | Category filtering   |
| `idx_items_search`      | Text index on `name`, `sku` | Full-text search     |
| `idx_items_active_name` | `{ isActive: 1, name: 1 }`  | Active items listing |
| `idx_items_sku`         | `{ sku: 1 }` (sparse)       | SKU lookups          |

### Sales Collection

| Index Name                | Fields                                | Purpose            |
| ------------------------- | ------------------------------------- | ------------------ |
| `idx_sales_invoiceNumber` | `{ invoiceNumber: 1 }` (unique)       | Invoice lookup     |
| `idx_sales_createdAt`     | `{ createdAt: -1 }`                   | Date-based queries |
| `idx_sales_items_itemId`  | `{ 'items.itemId': 1 }`               | Item sales reports |
| `idx_sales_date_payment`  | `{ createdAt: -1, paymentMethod: 1 }` | Payment analytics  |

### Categories Collection

| Index Name                  | Fields                  | Purpose        |
| --------------------------- | ----------------------- | -------------- |
| `idx_categories_order_name` | `{ order: 1, name: 1 }` | Sorted listing |
| `idx_categories_name`       | `{ name: 1 }`           | Name lookups   |

## Verifying Optimizations

### 1. Check Response Times

```bash
# Look for X-Response-Time header
curl -I http://localhost:4000/api/items
```

### 2. Check Compression

```bash
# Request with Accept-Encoding
curl -H "Accept-Encoding: gzip" http://localhost:4000/api/items --compressed
```

### 3. Check Cache Status

```bash
# Look for X-Cache header (HIT or MISS)
curl -I http://localhost:4000/api/items
# Second request should show HIT
curl -I http://localhost:4000/api/items
```

### 4. Verify Index Usage

```javascript
// In mongosh
db.sales
  .find({ createdAt: { $gte: new Date("2024-01-01") } })
  .explain("executionStats");
// Look for: "stage": "IXSCAN" (not COLLSCAN)
```

## Environment Variables

| Variable    | Description                        | Default       |
| ----------- | ---------------------------------- | ------------- |
| `REDIS_URL` | Redis connection string (optional) | -             |
| `NODE_ENV`  | Environment mode                   | `development` |

## Enabling Redis Cache

1. Install Redis client:

```bash
npm install redis
```

2. Add `REDIS_URL` to `.env`:

```
REDIS_URL=redis://localhost:6379
```

3. Uncomment Redis initialization in `middleware/cache.ts`

4. Restart the server

## Performance Benchmarks

Expected improvements after optimizations:

| Metric               | Before | After           | Improvement |
| -------------------- | ------ | --------------- | ----------- |
| Items list response  | ~150ms | ~50ms           | 3x faster   |
| Sale creation        | ~200ms | ~80ms           | 2.5x faster |
| Daily report         | ~500ms | ~100ms (cached) | 5x faster   |
| Payload size (items) | ~50KB  | ~15KB           | 70% smaller |

## Troubleshooting

### High Memory Usage

- Reduce cache TTL in `middleware/cache.ts`
- Enable Redis for distributed caching

### Slow Queries Still Occurring

- Check if indexes were created: `db.items.getIndexes()`
- Run `explain()` on slow queries to verify index usage

### Rate Limiting Too Strict

- Adjust limits in `middleware/rateLimit.ts`
- Consider IP allowlisting for internal services

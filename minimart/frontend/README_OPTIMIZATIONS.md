# Frontend Performance Optimizations

This document describes the performance optimizations implemented in the MiniMart frontend.

## Summary of Changes

### 1. Virtualized Item Grid

- Implemented `react-window` for efficient rendering of large item lists
- Only renders visible items (+ overscan buffer)
- Handles 1000+ items without performance degradation
- Responsive column layout with dynamic grid sizing

### 2. Memoized Components

- `POSItemCard` wrapped with `React.memo()` to prevent unnecessary rerenders
- Stable callbacks using `useCallback()` in hooks
- Memoized derived values using `useMemo()`

### 3. Debounced Search

- 300ms debounce on search input using `lodash.debounce`
- AbortController for cancelling inflight requests
- Prevents excessive API calls while typing

### 4. Code Splitting & Lazy Loading

- All page components lazy-loaded with `React.lazy()`
- Suspense fallback with loading spinner
- Reduces initial bundle size significantly

### 5. Optimized Vite Build

- Modern ES2020 target for smaller bundles
- Manual chunk splitting for better caching:
  - `react-vendor`: React, ReactDOM, React Router
  - `form-vendor`: React Hook Form, Zod
  - `icons`: Lucide React icons
  - `virtualization`: react-window
- Console/debugger statements stripped in production

### 6. Client-Side Caching

- API responses cached for 30-60 seconds
- Stale-while-revalidate pattern
- Cache invalidation on mutations

### 7. Image Optimizations

- Lazy loading enabled for all images (`loading="lazy"`)
- Placeholder icons for items without images

## Installation

New dependencies added:

```bash
npm install react-window @types/react-window lodash.debounce @types/lodash.debounce
```

## Testing Virtualization

### Simulate Large Dataset

1. Use the seed script to generate 500+ items:

```bash
cd backend && npm run seed
```

2. Open POS page and verify:
   - Smooth scrolling with no jank
   - Only ~20-30 DOM nodes for items (not 500+)
   - Quick response when filtering

### Check DOM Node Count

Open DevTools → Elements tab and count item cards:

```javascript
document.querySelectorAll('[data-testid="pos-item-card"]').length;
// Should be ~20-30, not the full item count
```

## Testing Debounced Search

1. Open Network tab in DevTools
2. Type quickly in search box
3. Verify only 1 request fires after 300ms pause (not per keystroke)

## Build Analysis

### Generate Build Stats

```bash
npm run build
```

### Check Chunk Sizes

After build, review `dist/assets/js/`:

- `index-*.js` - Main app bundle (~100KB gzipped)
- `react-vendor-*.js` - React libraries (~40KB gzipped)
- `icons-*.js` - Icon library (~20KB gzipped)

### Lighthouse Audit

1. Run production build: `npm run build`
2. Serve: `npm run preview`
3. Open Chrome DevTools → Lighthouse
4. Run Performance audit

Expected scores:

- Performance: 90+
- First Contentful Paint: < 1.5s
- Time to Interactive: < 3s

## Component Architecture

```
POSPage
├── POSCategories (sidebar)
├── POSItemGrid (virtualized)
│   └── Grid (react-window)
│       └── Cell (memoized)
│           └── POSItemCard (memoized)
├── CartModal
├── PaymentModal
└── Receipt
```

## Hooks Optimization

### usePOS

- All handlers wrapped in `useCallback`
- `calculateTotals` memoized
- `itemCount` derived with `useMemo`

### useItems

- Caching via `cachedGet()`
- AbortController for cancellation
- Request deduplication

## Tailwind CSS

The build already includes Tailwind's content purge. Verify in `tailwind.config.js`:

```javascript
content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"];
```

Unused CSS is automatically removed in production.

## Browser Support

Targeting modern browsers with ES2020:

- Chrome 80+
- Firefox 75+
- Safari 14+
- Edge 80+

For older browser support, adjust `vite.config.ts`:

```typescript
build: {
  target: 'es2015', // or 'es2017'
}
```

## Troubleshooting

### Virtualized Grid Not Rendering

- Check container has explicit height
- Verify `dimensions.width > 0 && dimensions.height > 0`
- Inspect ResizeObserver callbacks

### Search Not Debouncing

- Verify `lodash.debounce` is imported correctly
- Check effect dependencies in `POSPage.tsx`

### Large Initial Bundle

- Run `npm run build` and check output
- Ensure lazy imports are used for pages
- Check for accidentally imported large libraries

## Performance Checklist

- [ ] Virtualized grid renders only visible items
- [ ] Search debounces at 300ms
- [ ] Inflight requests cancelled on new search
- [ ] Pages lazy-loaded with Suspense
- [ ] No excessive re-renders (check React DevTools)
- [ ] Build size under 500KB (main bundle)
- [ ] Lighthouse Performance > 90

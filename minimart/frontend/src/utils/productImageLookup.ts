interface ProductImageResult {
  imageUrl: string;
  productUrl: string;
}

interface ProductSearchResult {
  product_name?: string;
  brands?: string;
  image_front_url?: string;
  image_url?: string;
  code?: string;
  url?: string;
}

interface ProductSearchResponse {
  products?: ProductSearchResult[];
}

const CACHE_KEY = 'minimart-product-image-lookup-v1';
const LOOKUP_INTERVAL_MS = 6_500; // Open Food Facts allows 10 search requests per minute.
const STOP_WORDS = new Set(['the', 'and', 'with', 'for', 'pack', 'pk', 'size', 'only']);

const cache = new Map<string, ProductImageResult | null>();
const pending = new Map<string, Promise<ProductImageResult | null>>();
const queue: Array<() => Promise<void>> = [];
let lastRequestAt = 0;
let queueRunning = false;

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function cacheKeyFor(name: string, category: string): string {
  return `${normalize(category)}|${normalize(name)}`;
}

function readPersistentCache(): void {
  try {
    const saved = localStorage.getItem(CACHE_KEY);
    if (!saved) return;
    const entries = JSON.parse(saved) as Array<[string, ProductImageResult | null]>;
    entries.forEach(([key, value]) => cache.set(key, value));
  } catch {
    // A blocked or invalid local cache should never stop the catalog from rendering.
  }
}

function persistCache(): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(Array.from(cache.entries()).slice(-300)));
  } catch {
    // The lookup still works for the current session if storage is unavailable.
  }
}

readPersistentCache();

function schedule<T>(work: () => Promise<T>, priority = false): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const job = async () => {
      try {
        resolve(await work());
      } catch (error) {
        reject(error);
      }
    };
    if (priority) queue.unshift(job);
    else queue.push(job);
    runQueue();
  });
}

function runQueue(): void {
  if (queueRunning || queue.length === 0) return;
  queueRunning = true;
  const waitMs = Math.max(0, LOOKUP_INTERVAL_MS - (Date.now() - lastRequestAt));
  window.setTimeout(async () => {
    const next = queue.shift();
    if (next) {
      lastRequestAt = Date.now();
      await next();
    }
    queueRunning = false;
    runQueue();
  }, waitMs);
}

function scoreMatch(query: string, product: ProductSearchResult): number {
  const queryTokens = normalize(query).split(' ').filter((token) =>
    token && !STOP_WORDS.has(token) && !/^\d+(g|kg|ml|l|pk|pcs?)?$/.test(token)
  );
  const productTokens = new Set(normalize(`${product.brands || ''} ${product.product_name || ''}`).split(' '));
  if (!queryTokens.length) return 0;

  const matched = queryTokens.filter((token) => productTokens.has(token)).length;
  const brandedQuery = queryTokens.length > 1 ? queryTokens[0] : '';
  const brandPenalty = brandedQuery && product.brands && !normalize(product.brands).includes(brandedQuery) ? 0.15 : 0;
  return matched / queryTokens.length - brandPenalty;
}

async function searchProductImage(name: string, category: string): Promise<ProductImageResult | null> {
  const isBeauty = /toiletries|personal care|cosmetic|beauty/i.test(category);
  const domain = isBeauty ? 'world.openbeautyfacts.org' : 'world.openfoodfacts.org';
  const url = new URL(`https://${domain}/cgi/search.pl`);
  url.search = new URLSearchParams({
    search_terms: name,
    search_simple: '1',
    action: 'process',
    json: '1',
    page_size: '10',
    fields: 'product_name,brands,image_front_url,image_url,code,url',
  }).toString();

  const response = await fetch(url.toString(), { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`Product image lookup returned ${response.status}`);
  const data = await response.json() as ProductSearchResponse;
  const candidates = (data.products || [])
    .filter((product) => product.image_front_url || product.image_url)
    .map((product) => ({ product, score: scoreMatch(name, product) }))
    .sort((a, b) => b.score - a.score);
  const best = candidates[0];

  // Avoid showing an unrelated product if the public catalog's search is fuzzy.
  if (!best || best.score < 0.45) return null;
  return {
    imageUrl: best.product.image_front_url || best.product.image_url!,
    productUrl: best.product.url || `https://${domain}/product/${best.product.code || ''}`,
  };
}

export function lookupProductImage(name: string, category = ''): Promise<ProductImageResult | null> {
  const key = cacheKeyFor(name, category);
  if (cache.has(key)) return Promise.resolve(cache.get(key) || null);
  const existing = pending.get(key);
  if (existing) return existing;

  const lookup = schedule(() => searchProductImage(name, category), /maggi/i.test(name))
    .then((result) => {
      cache.set(key, result);
      persistCache();
      return result;
    })
    .catch(() => null)
    .finally(() => pending.delete(key));
  pending.set(key, lookup);
  return lookup;
}

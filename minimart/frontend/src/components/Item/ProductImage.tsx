import { useEffect, useId, useState } from 'react';
import { lookupProductImage } from '../../utils/productImageLookup';

interface ProductImageProps {
  name: string;
  category?: string;
  imageUrl?: string;
  className?: string;
}

const palettes: Record<string, { light: string; dark: string; accent: string }> = {
  beverage: { light: '#38bdf8', dark: '#0369a1', accent: '#f8fafc' },
  snack: { light: '#fb923c', dark: '#c2410c', accent: '#fde047' },
  dairy: { light: '#c4b5fd', dark: '#6d28d9', accent: '#f8fafc' },
  bakery: { light: '#fbbf24', dark: '#b45309', accent: '#fff7ed' },
  household: { light: '#2dd4bf', dark: '#0f766e', accent: '#ecfeff' },
  default: { light: '#a3e635', dark: '#4d7c0f', accent: '#f7fee7' },
};

function getPalette(category = '', name = '') {
  const value = `${category} ${name}`.toLowerCase();
  if (/drink|beverage|juice|water|tea|coffee|soda/.test(value)) return palettes.beverage;
  if (/snack|chip|cookie|chocolate|candy|biscuit/.test(value)) return palettes.snack;
  if (/dairy|milk|butter|cheese|yogurt|curd|ice cream/.test(value)) return palettes.dairy;
  if (/bakery|bread|cake|muffin|croissant|bun/.test(value)) return palettes.bakery;
  if (/household|toiletr|clean|soap|tissue|towel|sanitizer/.test(value)) return palettes.household;
  return palettes.default;
}

export function ProductImage({ name, category, imageUrl, className = '' }: ProductImageProps) {
  const [failedImageUrl, setFailedImageUrl] = useState('');
  const [matchedImage, setMatchedImage] = useState<{ imageUrl: string; productUrl: string } | null>(null);
  const id = useId().replace(/:/g, '');
  const backgroundId = `${id}-background`;
  const packId = `${id}-pack`;
  const shadowId = `${id}-shadow`;
  const palette = getPalette(category, name);
  const label = name.length > 22 ? `${name.slice(0, 20)}…` : name;

  useEffect(() => {
    let cancelled = false;
    setMatchedImage(null);
    if (!imageUrl) {
      lookupProductImage(name, category).then((result) => {
        if (!cancelled) setMatchedImage(result);
      });
    }
    return () => { cancelled = true; };
  }, [name, category, imageUrl]);

  const displayedUrl = imageUrl || matchedImage?.imageUrl;
  if (displayedUrl && displayedUrl !== failedImageUrl) {
    return (
      <span className={`relative block h-full w-full ${className}`}>
        <img
          src={displayedUrl}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setFailedImageUrl(displayedUrl)}
        />
        {!imageUrl && matchedImage && (
          <span
            title={`Photo source: Open Food Facts — ${matchedImage.productUrl}`}
            className="absolute bottom-0 right-0 bg-black/65 px-1 text-[8px] leading-3 text-white"
          >
            Open Food Facts
          </span>
        )}
      </span>
    );
  }

  return (
    <svg
      viewBox="0 0 240 160"
      role="img"
      aria-label={`${name} product illustration`}
      preserveAspectRatio="xMidYMid slice"
      className={`h-full w-full ${className}`}
    >
      <defs>
        <linearGradient id={backgroundId} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={palette.light} />
          <stop offset="1" stopColor={palette.dark} />
        </linearGradient>
        <linearGradient id={packId} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#ffffff" stopOpacity=".96" />
          <stop offset=".55" stopColor={palette.accent} />
          <stop offset="1" stopColor="#cbd5e1" />
        </linearGradient>
        <filter id={shadowId} x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#0f172a" floodOpacity=".35" />
        </filter>
      </defs>
      <rect width="240" height="160" fill={`url(#${backgroundId})`} />
      <circle cx="202" cy="28" r="46" fill="#fff" opacity=".1" />
      <circle cx="35" cy="139" r="58" fill="#0f172a" opacity=".12" />
      <path d="M0 126 Q65 105 126 130 T240 119 V160 H0Z" fill="#0f172a" opacity=".16" />
      <g filter={`url(#${shadowId})`}>
        <rect x="81" y="34" width="78" height="101" rx="13" fill={`url(#${packId})`} />
        <path d="M92 34h56v14H92z" fill={palette.dark} />
        <rect x="91" y="59" width="58" height="48" rx="8" fill={palette.light} />
        <circle cx="120" cy="80" r="13" fill={palette.accent} opacity=".88" />
        <path d="M114 82c4-11 12-10 14-2-2 7-7 11-14 12-3-4-3-7 0-10Z" fill={palette.dark} opacity=".78" />
        <rect x="99" y="113" width="42" height="4" rx="2" fill={palette.dark} opacity=".65" />
        <rect x="104" y="121" width="32" height="3" rx="1.5" fill={palette.dark} opacity=".35" />
      </g>
      <text x="120" y="151" textAnchor="middle" fill="white" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="10" opacity=".95">
        {label}
      </text>
    </svg>
  );
}

export default ProductImage;

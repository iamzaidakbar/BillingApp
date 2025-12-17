/**
 * BlurOverlay component for Suspense fallbacks
 * Blurs the entire screen instead of showing a loader
 */
export function BlurOverlay() {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md">
      {/* Optional: Subtle loading indicator in center */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <div className="w-12 h-12 border-4 border-slate-700 rounded-full" />
            <div className="w-12 h-12 border-4 border-transparent border-t-emerald-500 border-r-emerald-500 rounded-full animate-spin absolute top-0 left-0" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default BlurOverlay;

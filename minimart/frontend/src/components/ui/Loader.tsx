interface LoaderProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  fullScreen?: boolean;
}

export function Loader({ size = 'md', text, fullScreen = false }: LoaderProps) {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
  };

  const dotSizeClasses = {
    sm: 'w-1 h-1',
    md: 'w-2 h-2',
    lg: 'w-3 h-3',
  };

  const containerClasses = fullScreen
    ? 'min-h-screen bg-slate-950 flex items-center justify-center'
    : 'flex items-center justify-center';

  return (
    <div className={containerClasses}>
      <div className="flex flex-col items-center gap-4">
        {/* Animated Loader with gradient effect */}
        <div className="relative">
          {/* Outer static ring */}
          <div
            className={`${sizeClasses[size]} border-4 border-slate-700/50 rounded-full`}
          />
          {/* Spinning gradient ring */}
          <div
            className={`${sizeClasses[size]} border-4 border-transparent border-t-emerald-500 border-r-emerald-400 rounded-full animate-spin absolute top-0 left-0`}
            style={{
              animation: 'spin 0.8s cubic-bezier(0.5, 0, 0.5, 1) infinite',
            }}
          />
          {/* Inner pulsing dot with glow */}
          <div
            className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 ${dotSizeClasses[size]} bg-emerald-500 rounded-full shadow-lg shadow-emerald-500/50`}
            style={{
              animation: 'pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
            }}
          />
        </div>
        {/* Optional text with fade animation */}
        {text && (
          <p className="text-sm text-slate-400 font-medium" style={{
            animation: 'fadeInOut 2s ease-in-out infinite',
          }}>
            {text}
          </p>
        )}
      </div>
      
      {/* Add keyframe animations if not already in global CSS */}
      <style>{`
        @keyframes fadeInOut {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export default Loader;

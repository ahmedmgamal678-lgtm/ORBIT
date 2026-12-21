export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="og" x1="0" y1="0" x2="32" y2="32">
          <stop stopColor="#8b5cf6" /><stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="5" fill="url(#og)" />
      <ellipse cx="16" cy="16" rx="13" ry="6" stroke="url(#og)" strokeWidth="1.6" transform="rotate(-28 16 16)" />
      <circle cx="26.5" cy="9.5" r="2" fill="#60a5fa" />
    </svg>
  );
}

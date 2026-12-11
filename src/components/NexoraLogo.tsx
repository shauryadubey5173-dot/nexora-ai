interface NexoraLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function NexoraLogo({
  size = 28,
  showWordmark = false,
  className = '',
}: NexoraLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="9"
          className="fill-indigo-600 dark:fill-indigo-500"
        />
        <path
          d="M10.5 25.5V10.5L25.5 25.5V10.5"
          stroke="white"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="10.5" cy="10.5" r="2" fill="white" />
        <circle cx="25.5" cy="25.5" r="2" fill="white" />
      </svg>
      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
          Nexora AI
        </span>
      )}
    </div>
  );
}

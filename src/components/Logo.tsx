export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#0B1220" />
      <circle cx="32" cy="28" r="11" fill="#F59E0B" />
      <circle cx="32" cy="28" r="6.5" fill="#0B1220" />
      <g stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round">
        <path d="M32 8.5v5" />
        <path d="M32 42.5v5" />
        <path d="M12.5 28h5" />
        <path d="M46.5 28h5" />
        <path d="M18.2 14.2l3.5 3.5" />
        <path d="M42.3 38.3l3.5 3.5" />
        <path d="M45.8 14.2l-3.5 3.5" />
        <path d="M21.7 38.3l-3.5 3.5" />
      </g>
      <path d="M18 50h28" stroke="#10B981" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M24 50v5M32 50v5M40 50v5"
        stroke="#34D399"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M29.2 24.2 34.8 24.2 31.4 30.2 36.2 30.2 27.6 40.2 30.4 32.4 26.2 32.4Z"
        fill="#F8FAFC"
      />
    </svg>
  )
}

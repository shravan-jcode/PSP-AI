const Logo = ({ className = "" }) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-700 shadow-sm" aria-hidden="true">
      <svg viewBox="0 0 32 32" className="h-5 w-5">
        <path d="M7 9h5v14h13v4H7z" fill="#fff" />
        <path d="M16 8h9v4h-9z" fill="#d8f3e5" />
      </svg>
    </span>
    <span className="text-[1.02rem] font-bold tracking-tight text-foreground sm:text-lg">PracticalHub <span className="text-primary">AI</span></span>
  </span>
);

export default Logo;

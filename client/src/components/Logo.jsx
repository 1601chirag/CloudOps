export function Logo({ className = '' }) {
  return (
    <span className={`flex items-center gap-2.5 font-semibold tracking-tight ${className}`}>
      <img src="/favicon.svg" alt="" className="size-7 rounded-md ring-1 ring-white/15" />
      CloudOps
    </span>
  );
}

import { LoaderCircle } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-accent text-white hover:bg-accent-dark',
  secondary: 'border border-line bg-white text-ink hover:bg-canvas',
  danger: 'bg-red-700 text-white hover:bg-red-800',
};

export function Button({ variant = 'primary', icon: Icon, busy = false, children, ...props }) {
  const ShownIcon = busy ? LoaderCircle : Icon;
  return (
    <button
      type="button"
      {...props}
      disabled={busy || props.disabled}
      className={`inline-flex h-9 items-center justify-center gap-2 rounded-md px-3.5 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-60 ${VARIANTS[variant]} ${props.className ?? ''}`}
    >
      {ShownIcon && (
        <ShownIcon className={`size-4 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
      )}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, label, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className="inline-flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-50"
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}

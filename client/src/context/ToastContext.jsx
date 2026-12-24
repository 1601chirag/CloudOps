import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const VISIBLE_MS = 5000;
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useMemo(() => {
    const show = (type) => (message) => {
      const id = nextId.current;
      nextId.current += 1;
      setToasts((current) => [...current, { id, type, message }]);
      setTimeout(() => dismiss(id), VISIBLE_MS);
    };
    return { success: show('success'), error: show('error') };
  }, [dismiss]);

  return (
    <ToastContext value={notify}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2"
      >
        {toasts.map(({ id, type, message }) => (
          <div
            key={id}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-line bg-white p-3 text-sm shadow-lg"
          >
            {type === 'success' ? (
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-good" aria-hidden="true" />
            ) : (
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-critical" aria-hidden="true" />
            )}
            <p className="min-w-0 flex-1 break-words">{message}</p>
            <button type="button" onClick={() => dismiss(id)} aria-label="Dismiss" className="text-muted">
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}

export const useToast = () => useContext(ToastContext);

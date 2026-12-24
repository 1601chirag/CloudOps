import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, IconButton } from './Button.jsx';

export function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function handleClose(event) {
    if (event.target === ref.current && !ref.current.open) onClose();
  }

  return (
    <dialog
      ref={ref}
      onClose={handleClose}
      aria-labelledby={titleId}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl bg-white p-0 text-ink shadow-2xl backdrop:bg-slate-950/50"
    >
      <header className="flex items-center justify-between border-b border-line py-3 pr-3 pl-5">
        <h2 id={titleId} className="font-semibold">
          {title}
        </h2>
        <IconButton icon={X} label="Close" onClick={onClose} />
      </header>
      {children}
    </dialog>
  );
}

export function FormDialog({ title, form, submitLabel, onClose, children }) {
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={form.handleSubmit}>
        <div className="space-y-4 p-5">
          {form.formError && <FormError message={form.formError} />}
          {children}
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" busy={form.submitting}>
            {submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onClose }) {
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      notify.success(await onConfirm());
      onClose();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <div className="space-y-4 p-5 text-sm">
        {error && <FormError message={error} />}
        <p className="text-muted">{message}</p>
      </div>
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" busy={busy} onClick={confirm}>
          {confirmLabel}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

function DialogFooter({ children }) {
  return (
    <footer className="flex justify-end gap-2 border-t border-line bg-canvas px-5 py-3">
      {children}
    </footer>
  );
}

export function FormError({ message }) {
  return (
    <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {message}
    </p>
  );
}

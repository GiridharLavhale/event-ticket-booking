import { createContext, type ReactNode, useCallback, useContext, useState } from 'react';

type ToastKind = 'success' | 'error';
interface ToastItem { id: number; kind: ToastKind; message: string }

const ToastContext = createContext<(message: string, kind?: ToastKind) => void>(() => {});
export const useToast = () => useContext(ToastContext);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = nextId++;
    setToasts((current) => [...current, { id, kind, message }]);
    setTimeout(() => setToasts((current) => current.filter((t) => t.id !== id)), 5000);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="fixed inset-x-4 bottom-4 z-[60] flex flex-col items-end gap-2" role="status" aria-live="polite">
        {toasts.map((t) => (
          <p key={t.id} className={`max-w-md rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg ${t.kind === 'success' ? 'bg-ok' : 'bg-danger'}`}>
            {t.message}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

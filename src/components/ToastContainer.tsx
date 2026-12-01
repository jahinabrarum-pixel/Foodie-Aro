import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast, isCartOpen } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className={`fixed z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-1.5rem)] pointer-events-none ${
        isCartOpen
          ? 'top-3 left-3 sm:left-5 md:top-auto md:bottom-5'
          : 'bottom-20 md:bottom-5 left-3 sm:left-5'
      }`}
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto bg-white/95 backdrop-blur-md border border-[#EFE6DA] rounded-2xl p-3.5 shadow-foodi-elevated flex items-start gap-3 transition-all duration-150"
        >
          <div className="mt-0.5 shrink-0">
            {toast.variant === 'success' && <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />}
            {toast.variant === 'error' && <AlertCircle className="w-4 h-4 text-red-600" />}
            {toast.variant === 'info' && <Info className="w-4 h-4 text-[#FF6B1A]" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#1E1B18]">{toast.title}</p>
            {toast.description && <p className="text-xs text-[#6B6259] mt-0.5">{toast.description}</p>}
          </div>
          <button
            type="button"
            aria-label={`Dismiss notification ${toast.title}`}
            onClick={() => dismissToast(toast.id)}
            className="text-[#6B6259] hover:text-[#1E1B18] p-1 rounded-lg cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};

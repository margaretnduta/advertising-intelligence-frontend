import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const isError = toast.variant === 'error';
        const isSuccess = toast.variant === 'success';
        const Icon = isError ? AlertCircle : isSuccess ? CheckCircle2 : Info;
        const iconColor = isError
          ? 'text-[#DC5656]'
          : isSuccess
            ? 'text-[#16A36A]'
            : 'text-[#3979EF]';

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto bg-white border border-[#E5EAF2] rounded-xl shadow-[0_8px_24px_rgba(23,36,58,0.1)] p-3.5 flex items-start gap-3 transition-all"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#17243A] leading-snug">
                {toast.title}
              </p>
              {toast.description && (
                <p className="text-[12px] text-[#718096] mt-0.5 leading-relaxed">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#718096] hover:text-[#17243A] p-0.5 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

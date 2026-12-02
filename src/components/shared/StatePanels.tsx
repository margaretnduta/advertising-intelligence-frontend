import React from 'react';
import { AlertCircle, Clock, Inbox, RefreshCw } from 'lucide-react';
import { ApiError, toUserFriendlyErrorMessage } from '../../api/client';

export function TableSkeleton({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="w-full overflow-hidden">
      <div className="divide-y divide-[#E5EAF2]">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="grid gap-4 py-3.5 px-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {Array.from({ length: columns }).map((__, cIdx) => (
              <div
                key={cIdx}
                className="h-4 bg-[#EDF3FF] rounded-md animate-pulse"
                style={{ width: cIdx === 0 ? '75%' : cIdx === columns - 1 ? '55%' : '85%' }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)]"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="w-9 h-9 rounded-xl bg-[#EDF3FF] animate-pulse" />
            <div className="h-4 w-32 bg-[#EDF3FF] rounded animate-pulse" />
          </div>
          <div className="h-8 w-24 bg-[#EDF3FF] rounded animate-pulse" />
        </div>
      ))}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export function EmptyState({ title, description, action, icon }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <div className="w-12 h-12 rounded-2xl bg-[#F4F7FF] border border-[#E5EAF2] flex items-center justify-center text-[#3979EF] mb-4">
        {icon || <Inbox className="w-5 h-5" />}
      </div>
      <h3 className="font-display text-[15px] font-semibold text-[#17243A] mb-1.5">
        {title}
      </h3>
      <p className="text-[13px] text-[#718096] max-w-md leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const apiError = error instanceof ApiError ? error : null;
  const isUnavailable = apiError?.isIntegrationPending;
  const message = toUserFriendlyErrorMessage(
    error,
    'Unable to load this information at the moment.'
  );

  if (isUnavailable) {
    return (
      <div className="rounded-2xl border border-[#E5EAF2] bg-[#F4F7FF]/60 p-8 text-center">
        <div className="w-11 h-11 rounded-xl bg-white border border-[#E5EAF2] text-[#3979EF] flex items-center justify-center mx-auto mb-3.5 shadow-xs">
          <Clock className="w-5 h-5" />
        </div>
        <h3 className="font-display text-[15px] font-semibold text-[#17243A] mb-1.5">
          Information Temporarily Unavailable
        </h3>
        <p className="text-[13px] text-[#718096] max-w-lg mx-auto leading-relaxed">
          This section is currently unavailable. Please check back shortly.
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#DC5656]/25 bg-[#FEF2F2]/60 p-7 text-center">
      <div className="w-11 h-11 rounded-xl bg-white border border-[#DC5656]/20 text-[#DC5656] flex items-center justify-center mx-auto mb-3.5">
        <AlertCircle className="w-5 h-5" />
      </div>
      <h3 className="font-display text-[15px] font-semibold text-[#17243A] mb-1.5">
        Unable to Load Data
      </h3>
      <p className="text-[13px] text-[#718096] max-w-lg mx-auto leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-medium hover:bg-[#2C67D6] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
}

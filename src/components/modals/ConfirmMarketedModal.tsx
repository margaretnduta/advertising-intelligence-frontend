import React from 'react';
import { AlertCircle, CheckCircle2, Loader2, Phone, X } from 'lucide-react';
import type { AdminEmployeeQueueItem, EmployeeQueueItem } from '../../types';
import {
  buildTelHref,
  formatCallStatusLabel,
  formatNairobiDateTime,
} from '../../utils/formatters';

interface ConfirmMarketedModalProps {
  item: (EmployeeQueueItem | AdminEmployeeQueueItem) | null;
  isAdminScoped?: boolean;
  submitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmMarketedModal({
  item,
  isAdminScoped = false,
  submitting,
  error,
  onCancel,
  onConfirm,
}: ConfirmMarketedModalProps) {
  if (!item) return null;

  const adminItem = isAdminScoped ? (item as AdminEmployeeQueueItem) : null;
  const telHref = buildTelHref(item.phone);
  const callStatus = item.call_outcome || item.call_status;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17243A]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-marketed-title"
    >
      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_20px_50px_rgba(23,36,58,0.16)] max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAF2]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#16A36A] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <h2
              id="confirm-marketed-title"
              className="font-display text-[16px] font-semibold text-[#17243A]"
            >
              Confirm Marketed Record
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-[13.5px] text-[#526075] leading-relaxed">
            Confirm that outreach to this customer is complete. The record will
            be removed from the active queue and recorded in the management
            archive.
          </p>

          <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-4 space-y-3 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#718096]">Customer name</span>
              <span className="font-medium text-[#17243A] text-right">
                {item.name || '—'}
              </span>
            </div>

            {adminItem ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#718096]">Phone number</span>
                  <span className="font-mono text-[#17243A] tabular-nums">
                    {adminItem.phone || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#718096]">Transaction time</span>
                  <span className="text-[#17243A] text-right">
                    {formatNairobiDateTime(
                      adminItem.transaction_timestamp ||
                        adminItem.sent_on ||
                        adminItem.assigned_at
                    )}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#718096]">Phone number</span>
                  {telHref ? (
                    <a
                      href={telHref}
                      aria-label="Call customer"
                      title="Call customer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#3979EF]/30 bg-white text-[12px] font-mono font-medium text-[#3979EF] hover:bg-[#3979EF] hover:text-white transition-colors tabular-nums"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{item.phone}</span>
                    </a>
                  ) : (
                    <span className="text-[#718096]">Unavailable</span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#718096]">Call status</span>
                  <span className="font-medium text-[#17243A] text-right">
                    {formatCallStatusLabel(callStatus)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#718096]">Assigned</span>
                  <span className="text-[#17243A] text-right tabular-nums">
                    {formatNairobiDateTime(item.assigned_at || item.work_date)}
                  </span>
                </div>
                {item.call_notes && (
                  <div className="pt-2 border-t border-[#E5EAF2]">
                    <span className="block text-[#718096] mb-1">
                      Operational notes
                    </span>
                    <p className="text-[#17243A] text-[12.5px] leading-relaxed">
                      {item.call_notes}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#DC5656]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="px-4 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold hover:bg-[#2C67D6] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {submitting
                  ? 'Confirming...'
                  : error
                    ? 'Retry Confirm'
                    : 'Confirm Marketed'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

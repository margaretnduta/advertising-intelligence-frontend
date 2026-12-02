import React from 'react';
import { AlertCircle, Loader2, UserCheck, UserX, X } from 'lucide-react';
import type { Employee } from '../../types';

interface ConfirmStatusModalProps {
  employee: Employee | null;
  nextActive: boolean;
  submitting: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmStatusModal({
  employee,
  nextActive,
  submitting,
  error,
  onCancel,
  onConfirm,
}: ConfirmStatusModalProps) {
  if (!employee) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17243A]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-status-title"
    >
      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_20px_50px_rgba(23,36,58,0.16)] max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAF2]">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                nextActive
                  ? 'bg-[#ECFDF5] text-[#16A36A]'
                  : 'bg-[#FEF2F2] text-[#DC5656]'
              }`}
            >
              {nextActive ? (
                <UserCheck className="w-4 h-4" />
              ) : (
                <UserX className="w-4 h-4" />
              )}
            </div>
            <h2
              id="confirm-status-title"
              className="font-display text-[16px] font-semibold text-[#17243A]"
            >
              {nextActive ? 'Activate Employee' : 'Deactivate Employee'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Close confirmation dialog"
            className="p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-[13.5px] text-[#526075] leading-relaxed">
            {nextActive ? (
              <>
                Activating <span className="font-semibold text-[#17243A]">{employee.name}</span> will restore their portal access and make their account eligible for automated record distribution.
              </>
            ) : (
              <>
                Deactivating <span className="font-semibold text-[#17243A]">{employee.name}</span> will suspend their portal access and exclude them from receiving new intelligence record assignments.
              </>
            )}
          </p>

          <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5 text-[13px] space-y-1">
            <p className="font-medium text-[#17243A] truncate">{employee.name}</p>
            <p className="font-mono text-[12px] text-[#718096] truncate">
              {employee.username || employee.email || `Employee #${employee.id}`}
            </p>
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
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-[13px] font-semibold disabled:opacity-60 transition-colors cursor-pointer ${
                nextActive
                  ? 'bg-[#16A36A] hover:bg-[#138A59]'
                  : 'bg-[#DC5656] hover:bg-[#C24545]'
              }`}
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {submitting
                  ? 'Updating...'
                  : nextActive
                    ? 'Confirm Activation'
                    : 'Confirm Deactivation'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

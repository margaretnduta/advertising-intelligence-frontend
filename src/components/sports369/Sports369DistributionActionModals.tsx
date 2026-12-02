import React from 'react';
import {
  AlertCircle,
  CalendarClock,
  Loader2,
  Play,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react';
import type { Sports369ImportBatch } from '../../types';
import { formatNairobiDateTime, formatNumber } from '../../utils/formatters';

export type Sports369BatchDialogAction =
  | 'schedule'
  | 'reschedule'
  | 'cancel_schedule'
  | 'distribute_now';

interface Sports369DistributionActionModalsProps {
  action: Sports369BatchDialogAction | null;
  batch: Sports369ImportBatch | null;
  scheduleDate: string;
  scheduleTime: string;
  submitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function Sports369DistributionActionModals({
  action,
  batch,
  scheduleDate,
  scheduleTime,
  submitting,
  error,
  onCancel,
  onConfirm,
}: Sports369DistributionActionModalsProps) {
  if (!action || !batch) return null;

  const isSchedule = action === 'schedule';
  const isReschedule = action === 'reschedule';
  const isCancelSchedule = action === 'cancel_schedule';
  const isDistributeNow = action === 'distribute_now';

  const title = isSchedule
    ? 'Confirm Scheduled Distribution'
    : isReschedule
      ? 'Confirm Schedule Update'
      : isCancelSchedule
        ? 'Cancel Scheduled Distribution'
        : 'Confirm Immediate Distribution';

  const HeaderIcon = isSchedule
    ? CalendarClock
    : isReschedule
      ? RefreshCw
      : isCancelSchedule
        ? XCircle
        : Play;

  const iconWrapperClass = isCancelSchedule
    ? 'bg-[#FEF2F2] text-[#DC5656]'
    : 'bg-[#F4F7FF] text-[#3979EF]';

  const confirmButtonClass = isCancelSchedule
    ? 'bg-[#DC5656] hover:bg-[#C24141]'
    : 'bg-[#3979EF] hover:bg-[#2C67D6]';

  const confirmLabel = isSchedule
    ? submitting
      ? 'Scheduling...'
      : 'Confirm Schedule'
    : isReschedule
      ? submitting
        ? 'Updating...'
        : 'Confirm Reschedule'
      : isCancelSchedule
        ? submitting
          ? 'Cancelling...'
          : 'Cancel Schedule'
        : submitting
          ? 'Distributing...'
          : 'Confirm & Distribute';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17243A]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sports369-batch-action-title"
    >
      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_20px_50px_rgba(23,36,58,0.16)] max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAF2]">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconWrapperClass}`}
            >
              <HeaderIcon className="w-4 h-4" />
            </div>
            <h2
              id="sports369-batch-action-title"
              className="font-display text-[16px] font-semibold text-[#17243A]"
            >
              {title}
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
            {isSchedule &&
              'Schedule a one-time distribution run for this import batch. The system will execute the scheduled distribution automatically in the background.'}
            {isReschedule &&
              'Update the scheduled one-time execution date and time for this import batch.'}
            {isCancelSchedule &&
              'Cancel the pending scheduled distribution for this batch. Imported customer records will remain in the batch ready for future scheduling or manual distribution.'}
            {isDistributeNow &&
              'Distribute eligible unassigned records from this batch immediately to active employees.'}
          </p>

          <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-4 space-y-2.5 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#718096]">Batch ID</span>
              <span className="font-mono font-semibold text-[#17243A] tabular-nums">
                {batch.batch_id}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#718096]">File Name</span>
              <span className="font-medium text-[#17243A] truncate">
                {batch.file_name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#718096]">Eligible Records Ready</span>
              <span className="font-mono font-semibold text-[#16A36A] tabular-nums">
                {formatNumber(batch.eligible_records)}
              </span>
            </div>

            {(isSchedule || isReschedule) && (
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E5EAF2]">
                <span className="text-[#718096]">Scheduled Execution (EAT)</span>
                <span className="font-mono font-semibold text-[#3979EF] tabular-nums">
                  {scheduleDate} {scheduleTime}
                </span>
              </div>
            )}

            {isCancelSchedule && batch.schedule?.scheduled_at && (
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E5EAF2]">
                <span className="text-[#718096]">Current Schedule</span>
                <span className="font-mono font-medium text-[#B45309] tabular-nums">
                  {formatNairobiDateTime(batch.schedule.scheduled_at)}
                </span>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#B91C1C]"
            >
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
              Close
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={submitting}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-[13px] font-semibold disabled:opacity-60 transition-colors cursor-pointer ${confirmButtonClass}`}
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{confirmLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

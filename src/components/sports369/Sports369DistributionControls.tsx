import React from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Play,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import {
  canCancelBatchSchedule,
  canDistributeBatchNow,
  canRescheduleBatch,
  canScheduleBatch,
} from '../../api/sports369Import.api';
import type { Sports369ImportBatch } from '../../types';
import { formatNairobiDateTime, formatNumber } from '../../utils/formatters';
import { StatusBadge } from '../shared/StatusBadge';

interface Sports369DistributionControlsProps {
  selectedBatch: Sports369ImportBatch | null;
  scheduleDate: string;
  scheduleTime: string;
  onScheduleDateChange: (value: string) => void;
  onScheduleTimeChange: (value: string) => void;
  scheduleError: string | null;
  submittingAction: boolean;
  batchIntegrationPending?: boolean;
  onRequestSchedule: () => void;
  onRequestReschedule: () => void;
  onRequestCancelSchedule: () => void;
  onRequestDistributeNow: () => void;
  onViewBatchResults: (batch: Sports369ImportBatch) => void;
}

export function Sports369DistributionControls({
  selectedBatch,
  scheduleDate,
  scheduleTime,
  onScheduleDateChange,
  onScheduleTimeChange,
  scheduleError,
  submittingAction,
  batchIntegrationPending = false,
  onRequestSchedule,
  onRequestReschedule,
  onRequestCancelSchedule,
  onRequestDistributeNow,
  onViewBatchResults,
}: Sports369DistributionControlsProps) {
  const isCompleted = selectedBatch?.status === 'completed';
  const isProcessing = selectedBatch?.status === 'processing';
  const allowSchedule = selectedBatch ? canScheduleBatch(selectedBatch) : false;
  const allowReschedule = selectedBatch ? canRescheduleBatch(selectedBatch) : false;
  const allowCancelSchedule = selectedBatch ? canCancelBatchSchedule(selectedBatch) : false;
  const allowDistributeNow = selectedBatch ? canDistributeBatchNow(selectedBatch) : false;
  const hasDateAndTime = Boolean(scheduleDate && scheduleTime);

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
      {/* Option A: Schedule Distribution */}
      <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 sm:p-6 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11.5px] font-semibold text-[#3979EF]">
                Option A
              </span>
              <h3 className="font-display text-[16px] font-semibold text-[#17243A] mt-0.5">
                Schedule Distribution
              </h3>
              <p className="text-[13px] text-[#718096] mt-0.5">
                Set a one-time execution date and time for the selected import batch.
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] text-[#3979EF] flex items-center justify-center shrink-0">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>

          {/* Selected Batch Summary */}
          <div className="rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/60 p-3.5 text-[13px] space-y-1.5">
            {selectedBatch ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#718096]">Selected batch</span>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-semibold text-[#17243A] truncate">
                      {selectedBatch.batch_id}
                    </span>
                    <StatusBadge status={selectedBatch.status} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#718096]">File name</span>
                  <span className="text-[#17243A] font-medium truncate">
                    {selectedBatch.file_name}
                  </span>
                </div>
                {selectedBatch.schedule?.scheduled_at && (
                  <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-[#E5EAF2]">
                    <span className="text-[#718096]">Scheduled execution</span>
                    <span className="font-mono font-medium text-[#B45309] tabular-nums">
                      {formatNairobiDateTime(selectedBatch.schedule.scheduled_at)} EAT
                    </span>
                  </div>
                )}
              </>
            ) : (
              <p className="text-[#718096]">
                No batch selected. Import a CSV batch or choose a Ready or Scheduled batch from the Batch History table below.
              </p>
            )}
          </div>

          {/* Date & Time Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="sports369-schedule-date"
                className="block text-[12.5px] font-medium text-[#17243A] mb-1.5"
              >
                Execution date
              </label>
              <input
                id="sports369-schedule-date"
                type="date"
                value={scheduleDate}
                disabled={submittingAction || isCompleted || isProcessing}
                onChange={(e) => onScheduleDateChange(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF] disabled:opacity-50"
              />
            </div>

            <div>
              <label
                htmlFor="sports369-schedule-time"
                className="block text-[12.5px] font-medium text-[#17243A] mb-1.5"
              >
                Execution time (EAT)
              </label>
              <input
                id="sports369-schedule-time"
                type="time"
                value={scheduleTime}
                disabled={submittingAction || isCompleted || isProcessing}
                onChange={(e) => onScheduleTimeChange(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF] disabled:opacity-50"
              />
            </div>
          </div>

          {scheduleError && (
            <div
              role="alert"
              className="rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] px-3.5 py-2.5 flex items-start gap-2 text-[12.5px] text-[#B91C1C]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{scheduleError}</span>
            </div>
          )}

          {/* Scheduling Execution Notice */}
          <div className="rounded-xl border border-[#3979EF]/20 bg-[#F4F7FF] px-3.5 py-3 flex items-start gap-2.5 text-[12.5px] text-[#334155]">
            <Info className="w-4 h-4 text-[#3979EF] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium text-[#17243A]">
                {batchIntegrationPending
                  ? 'One-time batch scheduling is inactive until CSV batch processing is enabled for this workspace.'
                  : 'Scheduled batch distributions execute automatically in the background at the configured East Africa Time.'}
              </p>
              <p className="text-[#718096]">
                Applies as a one-time schedule for the selected import batch only. Recurring daily distribution preferences are managed in Distribution Settings.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-3.5 border-t border-[#E5EAF2] flex flex-wrap items-center justify-end gap-2.5">
          {allowCancelSchedule && (
            <button
              type="button"
              onClick={onRequestCancelSchedule}
              disabled={submittingAction}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DC5656]/30 bg-white text-[13px] font-medium text-[#DC5656] hover:bg-[#FEF2F2] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <XCircle className="w-4 h-4" />
              <span>Cancel Schedule</span>
            </button>
          )}

          {allowReschedule ? (
            <button
              type="button"
              onClick={onRequestReschedule}
              disabled={submittingAction || !hasDateAndTime}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold hover:bg-[#2C67D6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Reschedule</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestSchedule}
              disabled={submittingAction || !allowSchedule || !hasDateAndTime}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold hover:bg-[#2C67D6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Clock className="w-4 h-4" />
              <span>Schedule Distribution</span>
            </button>
          )}
        </div>
      </div>

      {/* Option B: Distribute Immediately */}
      <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 sm:p-6 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-[11.5px] font-semibold text-[#16A36A]">
                Option B
              </span>
              <h3 className="font-display text-[16px] font-semibold text-[#17243A] mt-0.5">
                Distribute Immediately
              </h3>
              <p className="text-[13px] text-[#718096] mt-0.5">
                Trigger immediate distribution for eligible records in the selected batch without scheduling.
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-[#ECFDF5] border border-[#16A36A]/20 text-[#16A36A] flex items-center justify-center shrink-0">
              <Play className="w-4 h-4" />
            </div>
          </div>

          {/* Selected Batch & Ready Records Count */}
          <div className="rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/60 p-3.5 text-[13px] space-y-2">
            {selectedBatch ? (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#718096]">Selected batch</span>
                  <span className="font-mono font-semibold text-[#17243A]">
                    {selectedBatch.batch_id}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#718096]">File name</span>
                  <span className="text-[#17243A] font-medium truncate">
                    {selectedBatch.file_name}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-[#E5EAF2]">
                  <span className="text-[#718096]">Records ready for distribution</span>
                  <span className="font-display text-[18px] font-semibold text-[#16A36A] tabular-nums">
                    {formatNumber(selectedBatch.eligible_records)}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#718096]">Records ready for distribution</span>
                <span className="font-display text-[18px] font-semibold text-[#17243A] tabular-nums">
                  —
                </span>
              </div>
            )}
          </div>

          {/* Processing State */}
          {isProcessing && selectedBatch && (
            <div className="rounded-xl border border-[#3979EF]/25 bg-[#F4F7FF] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[12.5px]">
                <span className="inline-flex items-center gap-2 font-medium text-[#17243A]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#3979EF]" />
                  <span>Batch distribution is processing...</span>
                </span>
                {selectedBatch.processing_progress !== undefined &&
                  selectedBatch.processing_progress !== null && (
                    <span className="font-mono font-semibold text-[#3979EF] tabular-nums">
                      {Math.round(selectedBatch.processing_progress)}%
                    </span>
                  )}
              </div>
              <div className="h-2 w-full rounded-full bg-white border border-[#E5EAF2] overflow-hidden">
                <div
                  className="h-full bg-[#3979EF] transition-all duration-300"
                  style={{
                    width: `${Math.max(12, Math.min(100, selectedBatch.processing_progress ?? 45))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Final Distribution Summary (when batch execution data exists) */}
          {selectedBatch?.latest_distribution && !isProcessing && (
            <div className="rounded-xl border border-[#16A36A]/25 bg-[#ECFDF5] p-3.5 space-y-2 text-[12.5px] text-[#15803D]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Final Distribution Summary</span>
                </span>
                <button
                  type="button"
                  onClick={() => onViewBatchResults(selectedBatch)}
                  className="text-[12px] font-semibold underline hover:no-underline cursor-pointer whitespace-nowrap"
                >
                  View Results
                </button>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums text-[12px]">
                <span>Assigned: {formatNumber(selectedBatch.latest_distribution.records_assigned)}</span>
                {selectedBatch.latest_distribution.records_skipped !== undefined &&
                  selectedBatch.latest_distribution.records_skipped !== null && (
                    <span>Skipped: {formatNumber(selectedBatch.latest_distribution.records_skipped)}</span>
                  )}
                {selectedBatch.latest_distribution.remaining_unassigned !== undefined &&
                  selectedBatch.latest_distribution.remaining_unassigned !== null && (
                    <span>
                      Unassigned: {formatNumber(selectedBatch.latest_distribution.remaining_unassigned)}
                    </span>
                  )}
              </div>
            </div>
          )}

          {isCompleted && (
            <div className="rounded-xl border border-[#E5EAF2] bg-[#F8FAFC] px-3.5 py-2.5 text-[12.5px] text-[#526075]">
              This batch has already completed distribution and cannot be distributed again.
            </div>
          )}

          <p className="text-[12px] text-[#718096] leading-relaxed">
            Batch-scoped distribution operates strictly on the selected import batch. To distribute all eligible unassigned records immediately, use General Unassigned Pool Distribution above.
          </p>
        </div>

        <div className="pt-3.5 border-t border-[#E5EAF2] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onRequestDistributeNow}
            disabled={submittingAction || !allowDistributeNow}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold hover:bg-[#2C67D6] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span>{isProcessing ? 'Processing...' : 'Distribute Now'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}

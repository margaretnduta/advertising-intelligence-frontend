import React from 'react';
import { CalendarClock, Loader2, X } from 'lucide-react';
import { toUserFriendlyErrorMessage } from '../../api/client';
import type { Sports369ImportBatch } from '../../types';
import { formatNairobiDateTime, formatNumber } from '../../utils/formatters';
import { StatusBadge } from '../shared/StatusBadge';

interface Sports369BatchDetailsDrawerProps {
  batch: Sports369ImportBatch | null;
  focusResults?: boolean;
  onClose: () => void;
}

export function Sports369BatchDetailsDrawer({
  batch,
  focusResults = false,
  onClose,
}: Sports369BatchDetailsDrawerProps) {
  if (!batch) return null;

  const isProcessing = batch.status === 'processing';
  const executionHistory = Array.isArray(batch.execution_history)
    ? batch.execution_history
    : batch.latest_distribution
      ? [batch.latest_distribution]
      : [];

  const summary = batch.import_summary ?? {
    rows_received: batch.total_records,
    imported: batch.imported_records,
    duplicates: batch.duplicate_records,
    invalid: batch.invalid_records,
    ready: batch.eligible_records,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#17243A]/30 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Import Batch Details"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-xl bg-white h-full border-l border-[#E5EAF2] shadow-2xl flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E5EAF2]">
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-semibold text-[#17243A] truncate">
              {focusResults ? 'Batch Distribution Results' : 'Import Batch Details'}
            </h2>
            <p className="text-[12.5px] font-mono text-[#718096] mt-0.5 truncate tabular-nums">
              {batch.batch_id} · {batch.file_name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Distribution Progress Indicator when Processing */}
          {isProcessing && (
            <div className="rounded-xl border border-[#3979EF]/25 bg-[#F4F7FF] p-4 space-y-2">
              <div className="flex items-center justify-between gap-3 text-[13px]">
                <span className="inline-flex items-center gap-2 font-semibold text-[#17243A]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#3979EF]" />
                  <span>Distribution in progress</span>
                </span>
                {batch.processing_progress !== undefined &&
                  batch.processing_progress !== null && (
                    <span className="font-mono font-semibold text-[#3979EF] tabular-nums">
                      {Math.round(batch.processing_progress)}%
                    </span>
                  )}
              </div>
              <div className="h-2 w-full rounded-full bg-white border border-[#E5EAF2] overflow-hidden">
                <div
                  className="h-full bg-[#3979EF] transition-all duration-300"
                  style={{
                    width: `${Math.max(12, Math.min(100, batch.processing_progress ?? 45))}%`,
                  }}
                />
              </div>
              <p className="text-[12px] text-[#526075]">
                Eligible batch records are being assigned according to employee queue limits and workday deduplication rules.
              </p>
            </div>
          )}

          {/* Import Summary */}
          <div className="space-y-2.5">
            <h3 className="font-display text-[14px] font-semibold text-[#17243A]">
              Import Summary
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5">
                <span className="block text-[11.5px] text-[#718096]">Total Records</span>
                <span className="font-display text-[19px] font-semibold text-[#17243A] tabular-nums">
                  {formatNumber(summary.rows_received)}
                </span>
              </div>
              <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5">
                <span className="block text-[11.5px] text-[#718096]">Imported</span>
                <span className="font-display text-[19px] font-semibold text-[#3979EF] tabular-nums">
                  {formatNumber(summary.imported)}
                </span>
              </div>
              <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5">
                <span className="block text-[11.5px] text-[#718096]">Duplicate Records</span>
                <span className="font-display text-[19px] font-semibold text-[#B45309] tabular-nums">
                  {formatNumber(summary.duplicates)}
                </span>
              </div>
              <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5">
                <span className="block text-[11.5px] text-[#718096]">Invalid Records</span>
                <span className="font-display text-[19px] font-semibold text-[#DC5656] tabular-nums">
                  {formatNumber(summary.invalid)}
                </span>
              </div>
              <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5">
                <span className="block text-[11.5px] text-[#718096]">Eligible Records</span>
                <span className="font-display text-[19px] font-semibold text-[#16A36A] tabular-nums">
                  {formatNumber(batch.eligible_records)}
                </span>
              </div>
              <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5">
                <span className="block text-[11.5px] text-[#718096]">Assigned / Unassigned</span>
                <span className="font-display text-[17px] font-semibold text-[#17243A] tabular-nums">
                  {formatNumber(batch.assigned_records)} / {formatNumber(batch.unassigned_records)}
                </span>
              </div>
            </div>
          </div>

          {/* Batch Metadata */}
          <dl className="divide-y divide-[#E5EAF2]">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[12.5px] font-medium text-[#718096]">Batch ID</dt>
              <dd className="font-mono text-[13px] font-semibold text-[#17243A] tabular-nums">
                {batch.batch_id}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[12.5px] font-medium text-[#718096]">Original Filename</dt>
              <dd className="text-[13px] text-[#17243A] text-right break-all">
                {batch.file_name}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[12.5px] font-medium text-[#718096]">Import Date (EAT)</dt>
              <dd className="text-[13px] text-[#17243A] tabular-nums">
                {formatNairobiDateTime(batch.imported_at)}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[12.5px] font-medium text-[#718096]">Current Status</dt>
              <dd>
                <StatusBadge status={batch.status} />
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[12.5px] font-medium text-[#718096]">Assigned Records</dt>
              <dd className="font-mono text-[13px] font-semibold text-[#3979EF] tabular-nums">
                {formatNumber(batch.assigned_records)}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[12.5px] font-medium text-[#718096]">Unassigned Records</dt>
              <dd className="font-mono text-[13px] font-semibold text-[#17243A] tabular-nums">
                {formatNumber(batch.unassigned_records)}
              </dd>
            </div>
            {batch.schedule?.scheduled_at && (
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-[12.5px] font-medium text-[#718096]">Scheduled Run (EAT)</dt>
                <dd className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#B45309] tabular-nums">
                  <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                  <span>{formatNairobiDateTime(batch.schedule.scheduled_at)}</span>
                </dd>
              </div>
            )}
          </dl>

          {batch.error_message && (
            <div className="rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] p-4 text-[12.5px] text-[#B91C1C]">
              <p className="font-semibold mb-1">Batch Error</p>
              <p>
                {toUserFriendlyErrorMessage(
                  batch.error_message,
                  'An error prevented this batch from completing.'
                )}
              </p>
            </div>
          )}

          {/* Distribution Execution History */}
          <div className="pt-4 border-t border-[#E5EAF2] space-y-3">
            <h3 className="font-display text-[14px] font-semibold text-[#17243A]">
              Distribution Execution History
            </h3>

            {executionHistory.length === 0 ? (
              <p className="text-[13px] text-[#718096] rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] px-4 py-3">
                No distribution runs have been executed for this batch yet.
              </p>
            ) : (
              <div className="space-y-3">
                {executionHistory.map((exec) => (
                  <div
                    key={exec.id}
                    className="rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/70 p-4 space-y-2.5 text-[12.5px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={exec.status} />
                        <span className="font-medium text-[#17243A] capitalize">
                          {exec.trigger_type} run
                        </span>
                      </div>
                      <span className="text-[#718096] tabular-nums">
                        {formatNairobiDateTime(exec.executed_at)}
                      </span>
                    </div>

                    {exec.message && (
                      <p className="text-[#17243A]">{exec.message}</p>
                    )}

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[#526075] tabular-nums">
                      <span>Assigned: {formatNumber(exec.records_assigned)}</span>
                      {exec.records_skipped !== undefined &&
                        exec.records_skipped !== null && (
                          <span>Skipped: {formatNumber(exec.records_skipped)}</span>
                        )}
                      {exec.remaining_unassigned !== undefined &&
                        exec.remaining_unassigned !== null && (
                          <span>
                            Remaining unassigned: {formatNumber(exec.remaining_unassigned)}
                          </span>
                        )}
                    </div>

                    {exec.employees && exec.employees.length > 0 && (
                      <ul className="pt-2 border-t border-[#E5EAF2] space-y-1 text-[12px] text-[#334155] tabular-nums">
                        {exec.employees.map((emp, idx) => (
                          <li key={emp.employee_id ?? idx}>
                            {emp.employee_name ||
                              emp.name ||
                              `Employee #${emp.employee_id ?? idx + 1}`}
                            {emp.assigned_count !== undefined &&
                              `: ${formatNumber(emp.assigned_count)} assigned`}
                          </li>
                        ))}
                      </ul>
                    )}

                    {exec.error_details && (
                      <p className="rounded-lg border border-[#DC5656]/25 bg-[#FEF2F2] p-2.5 text-[12px] text-[#B91C1C] break-words">
                        {toUserFriendlyErrorMessage(
                          exec.error_details,
                          'Some records in this batch could not be distributed.'
                        )}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

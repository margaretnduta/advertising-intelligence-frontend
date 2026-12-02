import React from 'react';
import { X } from 'lucide-react';
import type { IngestionRun } from '../../types';
import { formatNairobiDateTime, formatNumber } from '../../utils/formatters';
import { StatusBadge } from '../shared/StatusBadge';

interface IngestionRunDrawerProps {
  run: IngestionRun | null;
  onClose: () => void;
}

export function IngestionRunDrawer({ run, onClose }: IngestionRunDrawerProps) {
  if (!run) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#17243A]/30 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Ingestion Run Details"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-lg bg-white h-full border-l border-[#E5EAF2] shadow-2xl flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E5EAF2]">
          <div>
            <h2 className="font-display text-[17px] font-semibold text-[#17243A]">
              Ingestion Run Details
            </h2>
            <p className="text-[12.5px] font-mono text-[#718096] mt-0.5 tabular-nums">
              Run #{run.run_id || run.id}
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
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5">
              <span className="block text-[11.5px] text-[#718096]">Received</span>
              <span className="font-display text-[20px] font-semibold text-[#17243A] tabular-nums">
                {formatNumber(run.records_received)}
              </span>
            </div>
            <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5">
              <span className="block text-[11.5px] text-[#718096]">Created</span>
              <span className="font-display text-[20px] font-semibold text-[#16A36A] tabular-nums">
                {formatNumber(run.records_created)}
              </span>
            </div>
            <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5">
              <span className="block text-[11.5px] text-[#718096]">Updated</span>
              <span className="font-display text-[20px] font-semibold text-[#3979EF] tabular-nums">
                {formatNumber(run.records_updated)}
              </span>
            </div>
            <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5">
              <span className="block text-[11.5px] text-[#718096]">Skipped</span>
              <span className="font-display text-[20px] font-semibold text-[#718096] tabular-nums">
                {formatNumber(run.records_skipped)}
              </span>
            </div>
          </div>

          <dl className="divide-y divide-[#E5EAF2]">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[12.5px] font-medium text-[#718096]">Status</dt>
              <dd><StatusBadge status={run.status} /></dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[12.5px] font-medium text-[#718096]">Source System</dt>
              <dd className="text-[13.5px] text-[#17243A]">{run.source_system}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[12.5px] font-medium text-[#718096]">Start Time (EAT)</dt>
              <dd className="text-[13.5px] text-[#17243A] tabular-nums">
                {formatNairobiDateTime(run.started_at)}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-[12.5px] font-medium text-[#718096]">Completion Time (EAT)</dt>
              <dd className="text-[13.5px] text-[#17243A] tabular-nums">
                {formatNairobiDateTime(run.completed_at)}
              </dd>
            </div>
          </dl>

          {run.error_details && (
            <div>
              <h3 className="text-[13px] font-semibold text-[#DC5656] mb-2">
                Error Details
              </h3>
              <pre className="rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] p-4 text-[12px] font-mono text-[#17243A] whitespace-pre-wrap break-words">
                {run.error_details}
              </pre>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

import React from 'react';
import {
  BarChart3,
  CalendarClock,
  Eye,
  FileSpreadsheet,
  Play,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  canCancelBatchSchedule,
  canDistributeBatchNow,
  canRescheduleBatch,
  canScheduleBatch,
  hasBatchDistributionResults,
} from '../../api/sports369Import.api';
import type {
  PaginationMeta,
  Sports369BatchStatus,
  Sports369ImportBatch,
} from '../../types';
import { formatNairobiDateTime, formatNumber } from '../../utils/formatters';
import { EmptyState, ErrorState, TableSkeleton } from '../shared/StatePanels';
import { StatusBadge } from '../shared/StatusBadge';
import { Pagination } from '../tables/Pagination';

interface Sports369BatchHistoryTableProps {
  batches: Sports369ImportBatch[];
  meta: PaginationMeta;
  selectedBatchId: string | number | null;
  search: string;
  statusFilter: Sports369BatchStatus | '';
  loading: boolean;
  error: unknown;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: Sports369BatchStatus | '') => void;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onSelectBatch: (batch: Sports369ImportBatch) => void;
  onViewDetails: (batch: Sports369ImportBatch) => void;
  onViewResults: (batch: Sports369ImportBatch) => void;
  onScheduleBatch: (batch: Sports369ImportBatch) => void;
  onRescheduleBatch: (batch: Sports369ImportBatch) => void;
  onCancelSchedule: (batch: Sports369ImportBatch) => void;
  onDistributeNow: (batch: Sports369ImportBatch) => void;
}

const STATUS_FILTER_OPTIONS: Array<{ value: Sports369BatchStatus | ''; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'imported', label: 'Imported' },
  { value: 'ready', label: 'Ready' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'processing', label: 'Processing' },
  { value: 'completed', label: 'Completed' },
  { value: 'completed_with_errors', label: 'Completed with Errors' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'failed', label: 'Failed' },
];

export function Sports369BatchHistoryTable({
  batches,
  meta,
  selectedBatchId,
  search,
  statusFilter,
  loading,
  error,
  onSearchChange,
  onStatusFilterChange,
  onPageChange,
  onRetry,
  onSelectBatch,
  onViewDetails,
  onViewResults,
  onScheduleBatch,
  onRescheduleBatch,
  onCancelSchedule,
  onDistributeNow,
}: Sports369BatchHistoryTableProps) {
  const hasFilters = Boolean(search.trim() || statusFilter);

  const renderBatchActions = (batch: Sports369ImportBatch) => {
    const allowSchedule = canScheduleBatch(batch);
    const allowReschedule = canRescheduleBatch(batch);
    const allowCancelSchedule = canCancelBatchSchedule(batch);
    const allowDistributeNow = canDistributeBatchNow(batch);
    const showResults = hasBatchDistributionResults(batch);

    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onViewDetails(batch);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Eye className="w-3.5 h-3.5 text-[#718096]" />
          <span>View Details</span>
        </button>

        {allowSchedule && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onScheduleBatch(batch);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#3979EF] hover:bg-[#F4F7FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>Schedule</span>
          </button>
        )}

        {allowReschedule && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRescheduleBatch(batch);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#3979EF] hover:bg-[#F4F7FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reschedule</span>
          </button>
        )}

        {allowCancelSchedule && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCancelSchedule(batch);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DC5656]/25 bg-white text-[12px] font-medium text-[#DC5656] hover:bg-[#FEF2F2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancel Schedule</span>
          </button>
        )}

        {allowDistributeNow && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDistributeNow(batch);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#3979EF] text-white text-[12px] font-semibold hover:bg-[#2C67D6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-3 h-3" />
            <span>Distribute Now</span>
          </button>
        )}

        {showResults && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewResults(batch);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#16A36A]/25 bg-[#ECFDF5] text-[12px] font-medium text-[#15803D] hover:bg-[#D1FAE5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>View Distribution Results</span>
          </button>
        )}
      </div>
    );
  };

  return (
    <section className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
      <div className="p-5 border-b border-[#E5EAF2] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-[16px] font-semibold text-[#17243A]">
              Import Batch History
            </h3>
            <p className="text-[13px] text-[#718096] mt-0.5">
              Select a batch to schedule or trigger distribution, or inspect detailed import and execution logs.
            </p>
          </div>
          <span className="text-[12.5px] text-[#718096] tabular-nums">
            {formatNumber(meta.total)} {meta.total === 1 ? 'batch' : 'batches'}
          </span>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search batch ID or CSV filename..."
              aria-label="Search import batches"
              className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as Sports369BatchStatus | '')
            }
            aria-label="Filter batches by status"
            className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF] md:w-56"
          >
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onStatusFilterChange('');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#526075] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} columns={9} />
      ) : error ? (
        <div className="p-5">
          <ErrorState error={error} onRetry={onRetry} />
        </div>
      ) : batches.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="w-5 h-5" />}
          title={
            hasFilters
              ? 'No matching import batches'
              : 'No import batches to display.'
          }
          description={
            hasFilters
              ? 'No import batches match your current search or status filter.'
              : 'Upload a Sports369 CSV file above to create an import batch.'
          }
        />
      ) : (
        <>
          {/* Desktop & Tablet Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                  <th className="py-3 px-4">Batch ID</th>
                  <th className="py-3 px-4">File Name</th>
                  <th className="py-3 px-4">Imported At</th>
                  <th className="py-3 px-4 text-right">Total Records</th>
                  <th className="py-3 px-4 text-right">Ready</th>
                  <th className="py-3 px-4 text-right">Assigned</th>
                  <th className="py-3 px-4">Schedule (EAT)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                {batches.map((batch) => {
                  const isSelected =
                    selectedBatchId !== null &&
                    String(selectedBatchId) === String(batch.id);

                  return (
                    <tr
                      key={batch.id}
                      onClick={() => onSelectBatch(batch)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#EDF3FF]/70'
                          : 'hover:bg-[#F4F7FF]/50'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono text-[12.5px] font-semibold text-[#17243A] tabular-nums whitespace-nowrap">
                        {batch.batch_id}
                      </td>
                      <td className="py-3.5 px-4 text-[#17243A] font-medium max-w-[220px] truncate">
                        {batch.file_name}
                      </td>
                      <td className="py-3.5 px-4 text-[12.5px] text-[#526075] tabular-nums whitespace-nowrap">
                        {formatNairobiDateTime(batch.imported_at)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-[#17243A] tabular-nums">
                        {formatNumber(batch.total_records)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-medium text-[#16A36A] tabular-nums">
                        {formatNumber(batch.eligible_records)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-medium text-[#3979EF] tabular-nums">
                        {formatNumber(batch.assigned_records)}
                      </td>
                      <td className="py-3.5 px-4 text-[12.5px] tabular-nums whitespace-nowrap">
                        {batch.schedule?.scheduled_at ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#B45309]">
                            <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                            <span>{formatNairobiDateTime(batch.schedule.scheduled_at)}</span>
                          </span>
                        ) : (
                          <span className="text-[#718096]">Not scheduled</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={batch.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {renderBatchActions(batch)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Narrow Tablet Cards */}
          <div className="lg:hidden divide-y divide-[#E5EAF2]">
            {batches.map((batch) => {
              const isSelected =
                selectedBatchId !== null &&
                String(selectedBatchId) === String(batch.id);

              return (
                <div
                  key={batch.id}
                  onClick={() => onSelectBatch(batch)}
                  className={`p-4 space-y-3 cursor-pointer ${
                    isSelected ? 'bg-[#EDF3FF]/60' : 'hover:bg-[#F4F7FF]/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[12.5px] font-semibold text-[#3979EF] tabular-nums">
                        {batch.batch_id}
                      </p>
                      <p className="text-[14px] font-semibold text-[#17243A] truncate mt-0.5">
                        {batch.file_name}
                      </p>
                      <p className="text-[12px] text-[#718096] tabular-nums mt-0.5">
                        {formatNairobiDateTime(batch.imported_at)}
                      </p>
                    </div>
                    <StatusBadge status={batch.status} />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[12.5px] pt-1">
                    <div>
                      <span className="block text-[#718096]">Total</span>
                      <span className="font-mono font-semibold text-[#17243A] tabular-nums">
                        {formatNumber(batch.total_records)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#718096]">Ready</span>
                      <span className="font-mono font-semibold text-[#16A36A] tabular-nums">
                        {formatNumber(batch.eligible_records)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#718096]">Assigned</span>
                      <span className="font-mono font-semibold text-[#3979EF] tabular-nums">
                        {formatNumber(batch.assigned_records)}
                      </span>
                    </div>
                  </div>

                  {batch.schedule?.scheduled_at && (
                    <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#B45309] tabular-nums">
                      <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Scheduled: {formatNairobiDateTime(batch.schedule.scheduled_at)} EAT
                      </span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-[#E5EAF2]">
                    {renderBatchActions(batch)}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination meta={meta} onPageChange={onPageChange} />
        </>
      )}
    </section>
  );
}

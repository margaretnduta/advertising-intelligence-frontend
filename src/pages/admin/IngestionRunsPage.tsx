import React, { useCallback, useEffect, useState } from 'react';
import { Eye, GitBranch, Search, X } from 'lucide-react';
import { getIngestionRuns } from '../../api/ingestion.api';
import { IngestionRunDrawer } from '../../components/modals/IngestionRunDrawer';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/shared/StatePanels';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { Pagination } from '../../components/tables/Pagination';
import { useDebounce } from '../../hooks/useDebounce';
import type { IngestionRun, PaginationMeta } from '../../types';
import { formatNairobiDateTime, formatNumber } from '../../utils/formatters';

export function IngestionRunsPage() {
  const [runs, setRuns] = useState<IngestionRun[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [selectedRun, setSelectedRun] = useState<IngestionRun | null>(null);

  const loadRuns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getIngestionRuns({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        page,
        per_page: 15,
      });
      setRuns(result.data);
      setMeta(result.meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, startDate, endDate, page]);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, startDate, endDate]);

  const hasFilters = Boolean(search || statusFilter || startDate || endDate);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
          Ingestion Runs
        </h2>
        <p className="text-[13.5px] text-[#718096] mt-0.5">
          Automated data ingestion batches from external workflows. All timestamps shown in East Africa Time (Africa/Nairobi).
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E5EAF2] space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search run ID or source system..."
                aria-label="Search ingestion runs"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F7FF] rounded-xl border border-[#E5EAF2] self-start lg:self-auto">
              {[
                { id: '', label: 'All' },
                { id: 'received', label: 'Received' },
                { id: 'processing', label: 'Processing' },
                { id: 'completed', label: 'Completed' },
                { id: 'failed', label: 'Failed' },
              ].map((tab) => (
                <button
                  key={tab.id || 'all'}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#17243A] shadow-xs border border-[#E5EAF2]'
                      : 'text-[#718096] hover:text-[#17243A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="ingestion-start-date" className="text-[12px] text-[#718096]">
                From
              </label>
              <input
                id="ingestion-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="ingestion-end-date" className="text-[12px] text-[#718096]">
                To
              </label>
              <input
                id="ingestion-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-9 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
              />
            </div>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear filters</span>
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={8} />
        ) : error ? (
          <div className="p-5">
            <ErrorState
              error={error}
              onRetry={loadRuns}
            />
          </div>
        ) : runs.length === 0 ? (
          <EmptyState
            icon={<GitBranch className="w-5 h-5" />}
            title="No ingestion runs recorded"
            description={
              hasFilters
                ? 'No ingestion runs match your current search, status, or date range filters.'
                : 'Ingestion run logs will appear here once automated data batches are received.'
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                    <th className="py-3 px-4">Run ID</th>
                    <th className="py-3 px-4">Source</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Started (EAT)</th>
                    <th className="py-3 px-4">Completed (EAT)</th>
                    <th className="py-3 px-4 text-right">Received</th>
                    <th className="py-3 px-4 text-right">Created / Updated / Skipped</th>
                    <th className="py-3 px-4 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                  {runs.map((run) => (
                    <tr
                      key={run.id}
                      className="hover:bg-[#F4F7FF]/50 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-[12.5px] font-medium text-[#17243A] tabular-nums">
                        #{run.run_id || run.id}
                      </td>
                      <td className="py-3.5 px-4 text-[#17243A]">{run.source_system}</td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={run.status} />
                      </td>
                      <td className="py-3.5 px-4 text-[12.5px] text-[#526075] tabular-nums whitespace-nowrap">
                        {formatNairobiDateTime(run.started_at)}
                      </td>
                      <td className="py-3.5 px-4 text-[12.5px] text-[#526075] tabular-nums whitespace-nowrap">
                        {formatNairobiDateTime(run.completed_at)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-medium text-[#17243A] tabular-nums">
                        {formatNumber(run.records_received)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-[12.5px] text-[#526075] tabular-nums whitespace-nowrap">
                        <span className="text-[#16A36A]">{formatNumber(run.records_created)}</span>
                        {' / '}
                        <span className="text-[#3979EF]">{formatNumber(run.records_updated)}</span>
                        {' / '}
                        <span>{formatNumber(run.records_skipped)}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedRun(run)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#718096]" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </div>

      <IngestionRunDrawer run={selectedRun} onClose={() => setSelectedRun(null)} />
    </div>
  );
}

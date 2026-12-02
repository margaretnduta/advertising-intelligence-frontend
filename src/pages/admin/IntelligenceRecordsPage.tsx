import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpDown, Database, Eye, Search } from 'lucide-react';
import { getIntelligenceRecords } from '../../api/records.api';
import { RecordDetailsDrawer } from '../../components/modals/RecordDetailsDrawer';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/shared/StatePanels';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { Pagination } from '../../components/tables/Pagination';
import { useDebounce } from '../../hooks/useDebounce';
import type { IntelligenceRecord, PaginationMeta } from '../../types';
import { useSyncRefresh } from '../../utils/dataSync';
import { formatAmount, formatNairobiDateTime } from '../../utils/formatters';

export function IntelligenceRecordsPage() {
  const [records, setRecords] = useState<IntelligenceRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [assignmentFilter, setAssignmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [amountGroupFilter, setAmountGroupFilter] = useState('');
  const [sortBy, setSortBy] = useState('import_date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [selectedRecord, setSelectedRecord] = useState<IntelligenceRecord | null>(null);

  const requestSeqRef = useRef(0);

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await getIntelligenceRecords({
        search: debouncedSearch || undefined,
        assignment_status: assignmentFilter || undefined,
        status: statusFilter || undefined,
        amount_group: amountGroupFilter || undefined,
        sort_by: sortBy,
        sort_dir: sortDir,
        page,
        per_page: 20,
      });
      if (requestId !== requestSeqRef.current) return;
      setRecords(result.data);
      setMeta(result.meta);
    } catch (err) {
      if (requestId !== requestSeqRef.current) return;
      setError(err);
    } finally {
      if (requestId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [
    debouncedSearch,
    assignmentFilter,
    statusFilter,
    amountGroupFilter,
    sortBy,
    sortDir,
    page,
  ]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  useSyncRefresh(
    ['records', 'assignments', 'distribution', 'marketing_activity', 'marketed_archive'],
    loadRecords
  );

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, assignmentFilter, statusFilter, amountGroupFilter]);

  const hasFilters = Boolean(
    search || assignmentFilter || statusFilter || amountGroupFilter
  );

  const clearFilters = () => {
    setSearch('');
    setAssignmentFilter('');
    setStatusFilter('');
    setAmountGroupFilter('');
  };

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
          Intelligence Records
        </h2>
        <p className="text-[13.5px] text-[#718096] mt-0.5">
          Imported intelligence records with source details and assignment tracking.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E5EAF2] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, reference, cluster..."
                aria-label="Search intelligence records"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15"
              />
            </div>

            <select
              value={assignmentFilter}
              onChange={(e) => setAssignmentFilter(e.target.value)}
              aria-label="Filter by assignment status"
              className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
            >
              <option value="">All Assignment States</option>
              <option value="unassigned">Unassigned</option>
              <option value="assigned">Assigned</option>
              <option value="marketed">Marketed</option>
            </select>

            <input
              type="text"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder="Filter status..."
              aria-label="Filter by record status"
              className="h-10 px-3.5 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF]"
            />

            <input
              type="text"
              value={amountGroupFilter}
              onChange={(e) => setAmountGroupFilter(e.target.value)}
              placeholder="Filter amount group..."
              aria-label="Filter by amount group"
              className="h-10 px-3.5 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF]"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
            >
              <span>Clear filters</span>
            </button>
          )}
        </div>

        {loading ? (
          <TableSkeleton rows={7} columns={7} />
        ) : error ? (
          <div className="p-5">
            <ErrorState
              error={error}
              onRetry={loadRecords}
            />
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            icon={<Database className="w-5 h-5" />}
            title={
              hasFilters
                ? 'No matching intelligence records'
                : 'No intelligence records available'
            }
            description={
              hasFilters
                ? 'No records match your current search or filter criteria.'
                : 'Upload a Sports369 CSV file in Import & Distribution to add customer records.'
            }
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                >
                  Clear filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleSort('name')}
                        className="inline-flex items-center gap-1 hover:text-[#17243A] cursor-pointer"
                      >
                        <span>Name &amp; Phone</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('amount')}
                        className="inline-flex items-center gap-1 hover:text-[#17243A] cursor-pointer ml-auto"
                      >
                        <span>Amount</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Group / Cluster</th>
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleSort('sent_on')}
                        className="inline-flex items-center gap-1 hover:text-[#17243A] cursor-pointer"
                      >
                        <span>Sent On</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Assignment</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                  {records.map((rec) => (
                    <tr
                      key={rec.id}
                      className="hover:bg-[#F4F7FF]/50 transition-colors"
                    >
                      <td className="py-3.5 px-4 max-w-[220px]">
                        <p className="font-medium text-[#17243A] truncate">
                          {rec.name || '—'}
                        </p>
                        <p className="font-mono text-[12px] text-[#718096] tabular-nums truncate">
                          {rec.phone || '—'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 max-w-[160px]">
                        <span className="font-mono text-[12.5px] text-[#17243A] tabular-nums block truncate">
                          {rec.ref_no || '—'}
                        </span>
                        {rec.source_type && (
                          <span className="text-[11.5px] text-[#718096] block truncate">
                            {rec.source_type}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-medium text-[#17243A] tabular-nums whitespace-nowrap">
                        {formatAmount(rec.amount)}
                      </td>
                      <td className="py-3.5 px-4 max-w-[160px]">
                        <p className="text-[13px] text-[#17243A] truncate">
                          {rec.amount_group || '—'}
                        </p>
                        {rec.cluster && (
                          <p className="text-[11.5px] text-[#718096] truncate">
                            {rec.cluster}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[12.5px] text-[#526075] tabular-nums whitespace-nowrap">
                        {formatNairobiDateTime(rec.sent_on || rec.import_date)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge status={rec.assignment_status || rec.status} />
                          {rec.assigned_employee?.name && (
                            <span className="text-[11.5px] text-[#718096] truncate max-w-[140px]">
                              {rec.assigned_employee.name}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedRecord(rec)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#718096]" />
                          <span>Inspect</span>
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

      <RecordDetailsDrawer
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
      />
    </div>
  );
}

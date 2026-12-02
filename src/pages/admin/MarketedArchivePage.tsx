import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Archive, Eye, Lock, Search, X } from 'lucide-react';
import { getMarketedArchive } from '../../api/archive.api';
import { getAllEmployees } from '../../api/employees.api';
import { RecordDetailsDrawer } from '../../components/modals/RecordDetailsDrawer';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/shared/StatePanels';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { Pagination } from '../../components/tables/Pagination';
import { useDebounce } from '../../hooks/useDebounce';
import type { Employee, MarketedArchiveRecord, PaginationMeta } from '../../types';
import { useSyncRefresh } from '../../utils/dataSync';
import {
  formatAmount,
  formatNairobiDate,
  formatNairobiDateTime,
  formatNumber,
} from '../../utils/formatters';

function getPerformedByLabel(entry: MarketedArchiveRecord): {
  primary: string;
  isOnBehalf: boolean;
} {
  const hasActorId =
    entry.performed_by !== undefined && entry.performed_by !== null;
  const isOnBehalf =
    hasActorId && Number(entry.performed_by) !== Number(entry.employee_id);

  if (entry.performed_by_name) {
    return {
      primary: entry.performed_by_name,
      isOnBehalf,
    };
  }

  if (hasActorId && !isOnBehalf) {
    return {
      primary: entry.employee_name,
      isOnBehalf: false,
    };
  }

  if (isOnBehalf) {
    return {
      primary: `Administrator #${entry.performed_by}`,
      isOnBehalf: true,
    };
  }

  return {
    primary: '—',
    isOnBehalf: false,
  };
}

export function MarketedArchivePage() {
  const [records, setRecords] = useState<MarketedArchiveRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [employeeId, setEmployeeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [selectedArchive, setSelectedArchive] = useState<MarketedArchiveRecord | null>(null);

  const requestSeqRef = useRef(0);

  const loadEmployeeOptions = useCallback(async () => {
    try {
      const list = await getAllEmployees();
      setEmployees(list);
    } catch (err) {
      console.warn('Unable to refresh employee filter options.', err);
    }
  }, []);

  useEffect(() => {
    loadEmployeeOptions();
  }, [loadEmployeeOptions]);

  useSyncRefresh(['employees'], loadEmployeeOptions, { refreshOnFocus: false });

  const loadArchive = useCallback(async () => {
    const requestId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await getMarketedArchive({
        search: debouncedSearch || undefined,
        employee_id: employeeId || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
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
  }, [debouncedSearch, employeeId, startDate, endDate, page]);

  useEffect(() => {
    loadArchive();
  }, [loadArchive]);

  useSyncRefresh(
    ['marketed_archive', 'marketing_activity', 'employees'],
    loadArchive
  );

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, employeeId, startDate, endDate]);

  const hasFilters = Boolean(search || employeeId || startDate || endDate);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
            Marketed Archive
          </h2>
          <p className="text-[13.5px] text-[#718096] mt-0.5">
            Immutable historical snapshots of records confirmed as marketed by employees or administrators.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E5EAF2] text-[12.5px] font-medium text-[#526075] self-start sm:self-auto">
          <Lock className="w-3.5 h-3.5 text-[#3979EF]" />
          <span>Read-only historical archive</span>
        </div>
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
                placeholder="Search customer name, phone, reference..."
                aria-label="Search marketed archive"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF]"
              />
            </div>

            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              aria-label="Filter by assigned employee"
              className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
            >
              <option value="">All Assigned Employees</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Start date"
              className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
            />

            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="End date"
              className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setEmployeeId('');
                setStartDate('');
                setEndDate('');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={7} />
        ) : error ? (
          <div className="p-5">
            <ErrorState error={error} onRetry={loadArchive} />
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            icon={<Archive className="w-5 h-5" />}
            title="Marketed archive is empty"
            description={
              hasFilters
                ? 'No marketed records match your current search or filter criteria.'
                : 'Completed records and their historical snapshots will be preserved here once outreach is confirmed as marketed.'
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                    <th className="py-3 px-5">Customer</th>
                    <th className="py-3 px-4">Reference &amp; Amount</th>
                    <th className="py-3 px-4">Assigned Employee</th>
                    <th className="py-3 px-4">Performed By</th>
                    <th className="py-3 px-4">Call Outcome &amp; Notes</th>
                    <th className="py-3 px-4">Marketed (EAT)</th>
                    <th className="py-3 px-5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                  {records.map((entry) => {
                    const actor = getPerformedByLabel(entry);
                    const notes =
                      entry.call_notes || entry.snapshot?.call_notes || null;
                    const outcome =
                      entry.call_outcome || entry.snapshot?.call_outcome || null;
                    const attempts =
                      entry.call_attempt_count ??
                      entry.snapshot?.attempt_count ??
                      null;

                    return (
                      <tr
                        key={entry.id}
                        className="hover:bg-[#F4F7FF]/50 transition-colors align-top"
                      >
                        <td className="py-3.5 px-5 max-w-[220px]">
                          <p className="font-medium text-[#17243A] truncate">
                            {entry.snapshot?.name || `Record #${entry.record_id}`}
                          </p>
                          <p className="font-mono text-[12px] text-[#718096] tabular-nums truncate">
                            {entry.snapshot?.phone || '—'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="font-mono text-[12.5px] text-[#526075] tabular-nums">
                            {entry.snapshot?.ref_no || '—'}
                          </p>
                          <p className="font-mono font-medium text-[13px] text-[#17243A] tabular-nums mt-0.5">
                            {formatAmount(entry.snapshot?.amount)}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 text-[#17243A] whitespace-nowrap">
                          {entry.employee_name}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="text-[#17243A] font-medium">
                            {actor.primary}
                          </span>
                          {actor.isOnBehalf && (
                            <span className="block text-[11px] font-medium text-[#3979EF] mt-0.5">
                              On behalf of assignee
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 max-w-[240px] space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {outcome ? (
                              <StatusBadge status={outcome} />
                            ) : (
                              <span className="text-[12px] text-[#718096]">
                                No outcome
                              </span>
                            )}
                            {attempts !== null && (
                              <span className="text-[11.5px] text-[#718096] tabular-nums">
                                {formatNumber(attempts)}{' '}
                                {attempts === 1 ? 'attempt' : 'attempts'}
                              </span>
                            )}
                          </div>
                          <p className="text-[12.5px] text-[#526075] line-clamp-2">
                            {notes || 'No notes recorded yet'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 text-[12.5px] text-[#526075] tabular-nums whitespace-nowrap">
                          <p className="text-[#17243A]">
                            {formatNairobiDateTime(entry.marketed_at)}
                          </p>
                          <p className="text-[11.5px] text-[#718096] mt-0.5">
                            Work date: {formatNairobiDate(entry.work_date)}
                          </p>
                        </td>

                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedArchive(entry)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#718096]" />
                            <span>Snapshot</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </div>

      <RecordDetailsDrawer
        record={selectedArchive?.snapshot ?? null}
        title="Marketed Snapshot (Read-Only)"
        subtitle={
          selectedArchive
            ? (() => {
                const actor = getPerformedByLabel(selectedArchive);
                return actor.isOnBehalf
                  ? `Assigned to ${selectedArchive.employee_name} · Performed by ${actor.primary} · ${formatNairobiDateTime(selectedArchive.marketed_at)}`
                  : `Marketed by ${selectedArchive.employee_name} · ${formatNairobiDateTime(selectedArchive.marketed_at)}`;
              })()
            : undefined
        }
        showSensitiveFields={true}
        extraRows={
          selectedArchive
            ? [
                {
                  label: 'Assigned Employee',
                  value: selectedArchive.employee_name,
                },
                {
                  label: 'Performed By',
                  value: (() => {
                    const actor = getPerformedByLabel(selectedArchive);
                    return actor.isOnBehalf
                      ? `${actor.primary} (On behalf of ${selectedArchive.employee_name})`
                      : actor.primary;
                  })(),
                },
                {
                  label: 'Call Outcome',
                  value: selectedArchive.call_outcome ? (
                    <StatusBadge status={selectedArchive.call_outcome} />
                  ) : (
                    '—'
                  ),
                },
                {
                  label: 'Call Attempts',
                  value:
                    selectedArchive.call_attempt_count !== undefined &&
                    selectedArchive.call_attempt_count !== null ? (
                      <span className="font-mono tabular-nums">
                        {formatNumber(selectedArchive.call_attempt_count)}
                      </span>
                    ) : (
                      '—'
                    ),
                },
                {
                  label: 'Last Call Attempt',
                  value: selectedArchive.last_attempted_at
                    ? formatNairobiDateTime(selectedArchive.last_attempted_at)
                    : '—',
                },
                {
                  label: 'Call Notes / Takeaways',
                  value:
                    selectedArchive.call_notes ||
                    selectedArchive.snapshot?.call_notes ||
                    'No notes recorded yet',
                },
                {
                  label: 'Work Date',
                  value: formatNairobiDate(selectedArchive.work_date),
                },
                {
                  label: 'Marketing Timestamp (EAT)',
                  value: formatNairobiDateTime(selectedArchive.marketed_at),
                },
              ]
            : undefined
        }
        onClose={() => setSelectedArchive(null)}
      />
    </div>
  );
}

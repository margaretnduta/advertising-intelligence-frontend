import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, ClipboardCheck, RefreshCw, Search } from 'lucide-react';
import { getAggregatedAssignmentsOverview } from '../../api/assignments.api';
import { WorkloadDistributionChart } from '../../components/charts/WorkloadDistributionChart';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/shared/StatePanels';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { Pagination } from '../../components/tables/Pagination';
import { useDebounce } from '../../hooks/useDebounce';
import type { AggregatedAssignmentsOverview, PaginationMeta } from '../../types';
import {
  formatAmount,
  formatNairobiDate,
  formatNumber,
} from '../../utils/formatters';

const PAGE_SIZE = 15;

export function AssignmentsPage() {
  const location = useLocation();

  const [data, setData] = useState<AggregatedAssignmentsOverview | null>(null);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAggregatedAssignmentsOverview();
      setData(result);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments, location.key]);

  useEffect(() => {
    const handleRefresh = () => {
      loadAssignments();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadAssignments();
      }
    };

    window.addEventListener('sports369:distribution-completed', handleRefresh);
    window.addEventListener('focus', handleRefresh);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('sports369:distribution-completed', handleRefresh);
      window.removeEventListener('focus', handleRefresh);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [loadAssignments]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, employeeFilter]);

  const workloads = data?.workloads || [];
  const maxWorkload = Math.max(1, ...workloads.map((w) => w.pending_count));

  const filteredAssignments = useMemo(() => {
    const items = data?.assignments || [];
    const term = debouncedSearch.trim().toLowerCase();
    const normalizedStatus = statusFilter.trim().toLowerCase();

    return items.filter((item) => {
      if (employeeFilter && String(item.employee_id) !== String(employeeFilter)) {
        return false;
      }

      if (normalizedStatus) {
        const assignmentState = (item.assignment_status || 'pending').toLowerCase();
        const callState = (
          item.call_outcome ||
          item.call_status ||
          'not_called'
        ).toLowerCase();

        const matchesStatus =
          assignmentState === normalizedStatus || callState === normalizedStatus;
        if (!matchesStatus) {
          return false;
        }
      }

      if (term) {
        const searchable = [
          item.name,
          item.phone,
          item.ref_no,
          item.employee_name,
          item.call_outcome,
          item.call_notes,
          item.amount_group,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!searchable.includes(term)) {
          return false;
        }
      }

      return true;
    });
  }, [data?.assignments, employeeFilter, statusFilter, debouncedSearch]);

  const paginationMeta: PaginationMeta = useMemo(() => {
    const total = filteredAssignments.length;
    const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const currentPage = Math.min(page, lastPage);
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    const endIdx = Math.min(startIdx + PAGE_SIZE, total);

    return {
      current_page: currentPage,
      last_page: lastPage,
      per_page: PAGE_SIZE,
      total,
      from: total === 0 ? 0 : startIdx + 1,
      to: endIdx,
    };
  }, [filteredAssignments.length, page]);

  const paginatedAssignments = useMemo(() => {
    const startIdx = (paginationMeta.current_page - 1) * PAGE_SIZE;
    return filteredAssignments.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredAssignments, paginationMeta.current_page]);

  const selectedEmployeeSummary = useMemo(
    () =>
      employeeFilter
        ? workloads.find((w) => String(w.employee_id) === String(employeeFilter)) || null
        : null,
    [workloads, employeeFilter]
  );

  const hasActiveFilters = Boolean(search || employeeFilter || statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
            Assignments Oversight
          </h2>
          <p className="text-[13.5px] text-[#718096] mt-0.5">
            Monitor assigned records, pending counts, and active queues across all active employees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {data && (
            <>
              <div className="bg-white rounded-xl border border-[#E5EAF2] px-4 py-2.5 flex items-center gap-2.5">
                <span className="text-[12.5px] text-[#718096]">Active Employees</span>
                <span className="font-mono text-[16px] font-semibold text-[#17243A] tabular-nums">
                  {formatNumber(data.active_employees_count)}
                </span>
              </div>
              <div className="bg-white rounded-xl border border-[#E5EAF2] px-4 py-2.5 flex items-center gap-2.5">
                <span className="text-[12.5px] text-[#718096]">Active Queue Records</span>
                <span className="font-mono text-[16px] font-semibold text-[#3979EF] tabular-nums">
                  {formatNumber(data.total_active_queue_count)}
                </span>
              </div>
            </>
          )}
          <button
            type="button"
            onClick={loadAssignments}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {data && data.partial_errors.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-[#F59E0B]/35 bg-[#FFFBEB] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div className="text-[13px] text-[#92400E]">
              <p className="font-semibold">
                Some employee queues could not be loaded ({data.partial_errors.length})
              </p>
              <p className="mt-0.5">
                Affected: {data.partial_errors.map((e) => e.employee_name).join(', ')}. Other active employees&apos; records remain visible below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadAssignments}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#F59E0B]/40 bg-white text-[12.5px] font-medium text-[#92400E] hover:bg-[#FEF3C7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Workload Summary & Distribution Chart */}
      {!error && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)]">
            <h3 className="font-display text-[15.5px] font-semibold text-[#17243A] mb-1">
              Workload Distribution
            </h3>
            <p className="text-[12.5px] text-[#718096] mb-4">
              Current pending assignment count by active employee
            </p>
            <WorkloadDistributionChart workloads={workloads} />
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)]">
            <h3 className="font-display text-[15.5px] font-semibold text-[#17243A] mb-3">
              Employee Queues
            </h3>
            {loading && !data ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="h-12 rounded-xl bg-[#F4F7FF] animate-pulse" />
                ))}
              </div>
            ) : workloads.length === 0 ? (
              <EmptyState
                icon={<ClipboardCheck className="w-5 h-5" />}
                title="No active employees"
                description="Active employees and their work queue counts will appear here."
              />
            ) : (
              <ul className="divide-y divide-[#E5EAF2]">
                {workloads.map((emp) => {
                  const pct = Math.round((emp.pending_count / maxWorkload) * 100);
                  return (
                    <li key={emp.employee_id} className="py-3 first:pt-1 last:pb-1">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <Link
                          to={`/admin/employees/${emp.employee_id}/work-queue`}
                          className="text-[13.5px] font-medium text-[#17243A] hover:text-[#3979EF] transition-colors truncate"
                        >
                          {emp.employee_name}
                        </Link>
                        <div className="flex items-center gap-2 text-[12.5px] tabular-nums shrink-0">
                          <span className="font-mono font-semibold text-[#17243A]">
                            {formatNumber(emp.pending_count)} pending
                          </span>
                          <span className="text-[#CBD5E1]">·</span>
                          {emp.queue_error ? (
                            <span className="text-[#DC5656] font-medium">
                              Unavailable
                            </span>
                          ) : (
                            <span className="font-mono text-[#526075]">
                              {formatNumber(emp.active_queue_count ?? 0)} active
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F4F7FF] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#3979EF]"
                          style={{
                            width: `${Math.max(pct, emp.pending_count > 0 ? 6 : 0)}%`,
                          }}
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Assignments Table */}
      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E5EAF2] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search record, phone, reference, or employee..."
              aria-label="Search assignments"
              className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF]"
            />
          </div>

          <select
            value={employeeFilter}
            onChange={(e) => setEmployeeFilter(e.target.value)}
            aria-label="Filter by employee"
            className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
          >
            <option value="">All Active Employees</option>
            {workloads.map((w) => (
              <option key={w.employee_id} value={w.employee_id}>
                {w.employee_name} ({formatNumber(w.active_queue_count ?? 0)})
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by assignment status"
            className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="marketed">Marketed</option>
            <option value="not_called">Not Called</option>
            <option value="reached">Reached</option>
            <option value="interested">Interested</option>
            <option value="callback">Callback Scheduled</option>
            <option value="no_answer">No Answer</option>
            <option value="busy">Busy</option>
            <option value="voicemail">Voicemail</option>
            <option value="unreachable">Unreachable</option>
            <option value="wrong_number">Wrong Number</option>
            <option value="not_interested">Not Interested</option>
          </select>
        </div>

        {loading && !data ? (
          <TableSkeleton rows={6} columns={5} />
        ) : error ? (
          <div className="p-5">
            <ErrorState error={error} onRetry={loadAssignments} />
          </div>
        ) : selectedEmployeeSummary?.queue_error && paginatedAssignments.length === 0 ? (
          <div className="p-5">
            <ErrorState
              error={new Error(selectedEmployeeSummary.queue_error)}
              onRetry={loadAssignments}
            />
          </div>
        ) : paginatedAssignments.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="w-5 h-5" />}
            title={
              selectedEmployeeSummary
                ? `No assignments for ${selectedEmployeeSummary.employee_name}`
                : 'No assignments found'
            }
            description={
              selectedEmployeeSummary
                ? hasActiveFilters && (search || statusFilter)
                  ? `No records assigned to ${selectedEmployeeSummary.employee_name} match your search or status filter.`
                  : `${selectedEmployeeSummary.employee_name} currently has no assigned records in their work queue.`
                : hasActiveFilters
                  ? 'No assigned records match your current search or filter criteria.'
                  : 'Assigned records across active employees will appear here once records are distributed.'
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                    <th className="py-3 px-5">Record</th>
                    <th className="py-3 px-4">Reference &amp; Amount</th>
                    <th className="py-3 px-4">Assigned Employee</th>
                    <th className="py-3 px-4">Assignment Date</th>
                    <th className="py-3 px-5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                  {paginatedAssignments.map((item) => {
                    const callState =
                      item.call_outcome || item.call_status || null;
                    return (
                      <tr
                        key={`${item.employee_id}-${item.assignment_id}`}
                        className="hover:bg-[#F4F7FF]/50 transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <p className="font-medium text-[#17243A]">
                            {item.name || `Record #${item.record_id}`}
                          </p>
                          {item.phone && (
                            <p className="font-mono text-[12px] text-[#718096] tabular-nums">
                              {item.phone}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="font-mono text-[12.5px] text-[#526075] tabular-nums">
                            {item.ref_no || '—'}
                          </p>
                          {item.amount !== undefined && item.amount !== null && (
                            <p className="font-mono text-[12px] font-medium text-[#17243A] tabular-nums mt-0.5">
                              {formatAmount(item.amount)}
                              {item.amount_group ? ` · ${item.amount_group}` : ''}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <Link
                            to={`/admin/employees/${item.employee_id}/work-queue`}
                            className="font-medium text-[#17243A] hover:text-[#3979EF] transition-colors"
                          >
                            {item.employee_name}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 text-[#718096] tabular-nums whitespace-nowrap">
                          {formatNairobiDate(item.assigned_at || item.work_date)}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusBadge status={item.assignment_status} />
                            {callState &&
                              callState.toLowerCase() !==
                                item.assignment_status.toLowerCase() && (
                                <StatusBadge status={callState} />
                              )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={paginationMeta} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

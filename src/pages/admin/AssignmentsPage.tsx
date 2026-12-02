import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, Search } from 'lucide-react';
import { getAssignmentsOverview } from '../../api/assignments.api';
import { WorkloadDistributionChart } from '../../components/charts/WorkloadDistributionChart';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/shared/StatePanels';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { Pagination } from '../../components/tables/Pagination';
import { useDebounce } from '../../hooks/useDebounce';
import type { AssignmentsOverview } from '../../types';
import { formatNairobiDate, formatNumber } from '../../utils/formatters';

export function AssignmentsPage() {
  const [data, setData] = useState<AssignmentsOverview | null>(null);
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
      const result = await getAssignmentsOverview({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        employee_id: employeeFilter || undefined,
        page,
        per_page: 15,
      });
      setData(result);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, employeeFilter, page]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, employeeFilter]);

  const workloads = data?.workloads || [];
  const maxWorkload = Math.max(1, ...workloads.map((w) => w.pending_count));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
            Assignments Oversight
          </h2>
          <p className="text-[13.5px] text-[#718096] mt-0.5">
            Monitor employee pending queues and unassigned record counts.
          </p>
        </div>

        {data && (
          <div className="bg-white rounded-xl border border-[#E5EAF2] px-4 py-2.5 flex items-center gap-3 self-start sm:self-auto">
            <span className="text-[12.5px] text-[#718096]">Unassigned Records</span>
            <span className="font-mono text-[16px] font-semibold text-[#17243A] tabular-nums">
              {formatNumber(data.unassigned_count)}
            </span>
          </div>
        )}
      </div>

      {/* Workload Summary & Distribution Chart */}
      {!error && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)]">
            <h3 className="font-display text-[15.5px] font-semibold text-[#17243A] mb-1">
              Workload Distribution
            </h3>
            <p className="text-[12.5px] text-[#718096] mb-4">
              Current pending assignment count by employee
            </p>
            <WorkloadDistributionChart workloads={workloads} />
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)]">
            <h3 className="font-display text-[15.5px] font-semibold text-[#17243A] mb-3">
              Employee Queues
            </h3>
            {workloads.length === 0 ? (
              <EmptyState
                icon={<ClipboardCheck className="w-5 h-5" />}
                title="No active assignments"
                description="Employee workload will appear here once records are assigned."
              />
            ) : (
              <ul className="divide-y divide-[#E5EAF2]">
                {workloads.map((emp) => {
                  const pct = Math.round((emp.pending_count / maxWorkload) * 100);
                  return (
                    <li key={emp.employee_id} className="py-3 first:pt-1 last:pb-1">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[13.5px] font-medium text-[#17243A] truncate">
                          {emp.employee_name}
                        </span>
                        <span className="font-mono text-[13px] font-semibold text-[#17243A] tabular-nums">
                          {formatNumber(emp.pending_count)} pending
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F4F7FF] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#3979EF]"
                          style={{ width: `${Math.max(pct, emp.pending_count > 0 ? 6 : 0)}%` }}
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
              placeholder="Search record or employee..."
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
            <option value="">All Employees</option>
            {workloads.map((w) => (
              <option key={w.employee_id} value={w.employee_id}>
                {w.employee_name}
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
            <option value="unassigned">Unassigned</option>
            <option value="marketed">Marketed</option>
          </select>
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : error ? (
          <div className="p-5">
            <ErrorState
              error={error}
              onRetry={loadAssignments}
            />
          </div>
        ) : !data || data.assignments.data.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="w-5 h-5" />}
            title="No assignments found"
            description="Assigned records will display here once records are allocated to employees."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                    <th className="py-3 px-5">Record</th>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4">Assigned Employee</th>
                    <th className="py-3 px-4">Assignment Date</th>
                    <th className="py-3 px-5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                  {data.assignments.data.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#F4F7FF]/50 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-[#17243A]">
                          {item.record?.name || `Record #${item.record_id}`}
                        </p>
                        {item.record?.phone && (
                          <p className="font-mono text-[12px] text-[#718096] tabular-nums">
                            {item.record.phone}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[12.5px] text-[#526075] tabular-nums">
                        {item.record?.ref_no || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-[#17243A]">
                        {item.employee_name || 'Unassigned'}
                      </td>
                      <td className="py-3.5 px-4 text-[#718096] tabular-nums whitespace-nowrap">
                        {formatNairobiDate(item.assigned_at || item.work_date)}
                      </td>
                      <td className="py-3.5 px-5">
                        <StatusBadge status={item.assignment_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={data.assignments.meta} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

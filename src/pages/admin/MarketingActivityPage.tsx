import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Search, X } from 'lucide-react';
import { getMarketingActivity } from '../../api/activity.api';
import { getAllEmployees } from '../../api/employees.api';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/shared/StatePanels';
import { Pagination } from '../../components/tables/Pagination';
import { useDebounce } from '../../hooks/useDebounce';
import type { Employee, MarketingActivityRecord, PaginationMeta } from '../../types';
import { useSyncRefresh } from '../../utils/dataSync';
import {
  formatAmount,
  formatNairobiDate,
  formatNairobiTime,
  formatNumber,
} from '../../utils/formatters';

export function MarketingActivityPage() {
  const [items, setItems] = useState<MarketingActivityRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [totals, setTotals] = useState<{ total_marketed: number; today_marketed?: number } | null>(
    null
  );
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

  const loadActivity = useCallback(async () => {
    const requestId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await getMarketingActivity({
        search: debouncedSearch || undefined,
        employee_id: employeeId || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        page,
        per_page: 20,
      });
      if (requestId !== requestSeqRef.current) return;
      setItems(result.data);
      setMeta(result.meta);
      setTotals(result.totals || null);
    } catch (err) {
      if (requestId !== requestSeqRef.current) return;
      setTotals(null);
      setError(err);
    } finally {
      if (requestId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [debouncedSearch, employeeId, startDate, endDate, page]);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  useSyncRefresh(
    ['marketing_activity', 'marketed_archive', 'employees', 'overview'],
    loadActivity
  );

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, employeeId, startDate, endDate]);

  const hasFilters = Boolean(search || employeeId || startDate || endDate);

  const clearFilters = () => {
    setSearch('');
    setEmployeeId('');
    setStartDate('');
    setEndDate('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
            Marketing Activity
          </h2>
          <p className="text-[13.5px] text-[#718096] mt-0.5">
            Operational report of records marked as marketed by employees, logged in East Africa Time.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="bg-white rounded-xl border border-[#E5EAF2] px-4 py-2.5">
            <span className="block text-[11px] text-[#718096]">Total Marketed</span>
            <span className="font-display text-[18px] font-semibold text-[#17243A] tabular-nums">
              {loading || Boolean(error) || !totals
                ? '—'
                : formatNumber(totals.total_marketed)}
            </span>
          </div>
          {totals?.today_marketed !== undefined && !error && (
            <div className="bg-white rounded-xl border border-[#E5EAF2] px-4 py-2.5">
              <span className="block text-[11px] text-[#718096]">Today</span>
              <span className="font-display text-[18px] font-semibold text-[#3979EF] tabular-nums">
                {loading ? '—' : formatNumber(totals.today_marketed)}
              </span>
            </div>
          )}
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
                placeholder="Search record name, phone, reference..."
                aria-label="Search marketing activity"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF]"
              />
            </div>

            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              aria-label="Filter by employee"
              className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
            >
              <option value="">All Employees</option>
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
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : error ? (
          <div className="p-5">
            <ErrorState
              error={error}
              onRetry={loadActivity}
            />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Activity className="w-5 h-5" />}
            title="No marketing activity found"
            description={
              hasFilters
                ? 'No marketed records match your current search, employee, or date range filters.'
                : 'Employee marketing confirmations will appear here with date and time stamps.'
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
                    <th className="py-3 px-5">Employee</th>
                    <th className="py-3 px-4">Record Details</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Date Marketed</th>
                    <th className="py-3 px-5">Time Marketed (EAT)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#F4F7FF]/50 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-medium text-[#17243A]">
                        {item.employee_name}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#17243A]">
                          {item.record_name || `Record #${item.record_id}`}
                        </p>
                        <p className="font-mono text-[12px] text-[#718096] tabular-nums">
                          {item.record_phone || '—'} · {item.record_ref_no || '—'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-medium text-[#17243A] tabular-nums">
                        {formatAmount(item.record_amount)}
                      </td>
                      <td className="py-3.5 px-4 text-[#526075] tabular-nums whitespace-nowrap">
                        {formatNairobiDate(item.marketed_at || item.work_date)}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[12.5px] text-[#526075] tabular-nums whitespace-nowrap">
                        {formatNairobiTime(item.marketed_at)}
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
    </div>
  );
}

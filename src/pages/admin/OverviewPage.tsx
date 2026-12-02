import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Inbox,
  UploadCloud,
  Users,
} from 'lucide-react';
import { getAggregatedAssignmentsOverview } from '../../api/assignments.api';
import { getAllEmployees } from '../../api/employees.api';
import {
  getAdminOverview,
  getIntelligenceRecords,
  type OverviewQueryParams,
} from '../../api/records.api';
import { StatCard } from '../../components/cards/StatCard';
import { MarketingActivityChart } from '../../components/charts/MarketingActivityChart';
import { EmptyState, ErrorState } from '../../components/shared/StatePanels';
import { StatusBadge } from '../../components/shared/StatusBadge';
import type { AdminOverviewData } from '../../types';
import {
  computeQueueCapacityMetrics,
  type QueueCapacityMetrics,
} from '../../utils/businessMetrics';
import { useSyncRefresh } from '../../utils/dataSync';
import {
  formatAmount,
  formatNairobiDateTime,
  formatNumber,
} from '../../utils/formatters';

type PeriodOption = 'today' | '7d' | '30d' | 'custom';

export function OverviewPage() {
  const [period, setPeriod] = useState<PeriodOption>('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [activeEmployeesCount, setActiveEmployeesCount] = useState<number | null>(null);
  const [unassignedCount, setUnassignedCount] = useState<number | null>(null);
  const [capacityMetrics, setCapacityMetrics] = useState<QueueCapacityMetrics | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const requestSeqRef = useRef(0);

  const loadOverview = useCallback(async () => {
    const requestId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);

    const params: OverviewQueryParams = { period };
    if (period === 'custom') {
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
    }

    try {
      const [overviewResult, employeesResult, unassignedResult, aggregatedResult] =
        await Promise.allSettled([
          getAdminOverview(params),
          getAllEmployees({ status: 'active' }),
          getIntelligenceRecords({ assignment_status: 'unassigned', per_page: 1 }),
          getAggregatedAssignmentsOverview(),
        ]);

      if (requestId !== requestSeqRef.current) return;

      if (employeesResult.status === 'fulfilled') {
        setActiveEmployeesCount(employeesResult.value.length);
      } else {
        setActiveEmployeesCount(null);
      }

      if (unassignedResult.status === 'fulfilled') {
        setUnassignedCount(unassignedResult.value.meta.total);
      } else {
        setUnassignedCount(null);
      }

      if (aggregatedResult.status === 'fulfilled') {
        setCapacityMetrics(computeQueueCapacityMetrics(aggregatedResult.value));
      } else {
        setCapacityMetrics(null);
      }

      if (overviewResult.status === 'fulfilled') {
        setData(overviewResult.value);
      } else {
        setData(null);
        setError(overviewResult.reason);
      }
    } finally {
      if (requestId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [period, startDate, endDate]);

  useEffect(() => {
    if (period === 'custom' && (!startDate || !endDate)) {
      return;
    }
    loadOverview();
  }, [loadOverview, period, startDate, endDate]);

  useSyncRefresh(
    [
      'overview',
      'records',
      'employees',
      'assignments',
      'distribution',
      'marketing_activity',
      'marketed_archive',
    ],
    () => {
      if (period === 'custom' && (!startDate || !endDate)) return;
      return loadOverview();
    }
  );

  const metrics = data?.metrics;
  const maxWorkload = Math.max(
    1,
    ...(data?.employee_workloads || []).map((w) => w.pending_count)
  );

  const overviewUnavailable = !loading && Boolean(error);

  return (
    <div className="space-y-6">
      {Boolean(error) && <ErrorState error={error} onRetry={loadOverview} />}

      {/* Top 4 Metric Cards */}
      <section aria-label="Operational metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          title="Total Intelligence Records"
          value={
            loading || overviewUnavailable
              ? '—'
              : metrics?.total_intelligence_records ?? '—'
          }
          icon={Database}
          comparison={metrics?.comparisons?.total_records_delta}
          comparisonLabel={
            metrics?.comparisons?.total_records_delta !== undefined &&
            metrics?.comparisons?.total_records_delta !== null
              ? 'vs previous period'
              : undefined
          }
        />
        <StatCard
          title="Pending Assignments"
          value={
            loading || overviewUnavailable
              ? '—'
              : metrics?.pending_assignments ?? '—'
          }
          icon={ClipboardCheck}
          comparison={metrics?.comparisons?.pending_delta}
          comparisonLabel={
            metrics?.comparisons?.pending_delta !== undefined &&
            metrics?.comparisons?.pending_delta !== null
              ? 'vs previous period'
              : undefined
          }
        />
        <StatCard
          title="Marketed Records"
          value={
            loading || overviewUnavailable
              ? '—'
              : metrics?.marketed_records ?? '—'
          }
          icon={CheckCircle2}
          comparison={metrics?.comparisons?.marketed_delta}
          comparisonLabel={
            metrics?.comparisons?.marketed_delta !== undefined &&
            metrics?.comparisons?.marketed_delta !== null
              ? 'vs previous period'
              : undefined
          }
        />
        <StatCard
          title="Active Employees"
          value={
            loading
              ? '—'
              : metrics?.active_employees ?? activeEmployeesCount ?? '—'
          }
          icon={Users}
        />
      </section>

      {/* Main Analytics + Employee Workload Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Marketing Activity Over Time */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E5EAF2] p-5 sm:p-6 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-[#17243A]">
                Marketing Activity Over Time
              </h2>
              <p className="text-[12.5px] text-[#718096] mt-0.5">
                Verified marketed completions over time
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F4F7FF] rounded-xl border border-[#E5EAF2]">
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: '7d', label: 'Last 7 days' },
                  { id: '30d', label: 'Last 30 days' },
                  { id: 'custom', label: 'Custom' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPeriod(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    period === opt.id
                      ? 'bg-white text-[#17243A] shadow-xs border border-[#E5EAF2]'
                      : 'text-[#718096] hover:text-[#17243A]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {period === 'custom' && (
            <div className="flex flex-wrap items-center gap-3 mb-4 pb-4 border-b border-[#E5EAF2]">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#718096]" />
                <label htmlFor="overview-start" className="text-[12px] text-[#718096]">
                  From
                </label>
                <input
                  id="overview-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-[#E5EAF2] text-[12.5px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
                />
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="overview-end" className="text-[12px] text-[#718096]">
                  To
                </label>
                <input
                  id="overview-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-[#E5EAF2] text-[12.5px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
                />
              </div>
            </div>
          )}

          <div className="flex-1 flex flex-col justify-center">
            {overviewUnavailable ? (
              <EmptyState
                icon={<Activity className="w-5 h-5" />}
                title="Overview analytics unavailable"
                description="Activity trends are temporarily unavailable."
              />
            ) : (
              <MarketingActivityChart
                data={data?.activity_series || []}
                loading={loading}
              />
            )}
          </div>
        </div>

        {/* Employee Workload Panel */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E5EAF2] p-5 sm:p-6 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-[17px] font-semibold text-[#17243A]">
                Employee Workload
              </h2>
              <p className="text-[12.5px] text-[#718096] mt-0.5">
                Pending queue per assignee
              </p>
            </div>
            <Link
              to="/admin/assignments"
              className="text-[12.5px] font-medium text-[#3979EF] hover:text-[#2C67D6] whitespace-nowrap"
            >
              View all
            </Link>
          </div>

          <div className="flex-1">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 rounded-xl bg-[#F4F7FF] animate-pulse" />
                ))}
              </div>
            ) : overviewUnavailable ? (
              <EmptyState
                icon={<Users className="w-5 h-5" />}
                title="Workload summary unavailable"
                description="Workload figures are temporarily unavailable."
              />
            ) : !data?.employee_workloads || data.employee_workloads.length === 0 ? (
              <EmptyState
                icon={<Users className="w-5 h-5" />}
                title="No workload data yet"
                description="Employee assignment counts will appear here once records are distributed."
              />
            ) : (
              <ul className="divide-y divide-[#E5EAF2]">
                {data.employee_workloads.map((emp) => {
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
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[12.5px] font-semibold text-[#17243A] tabular-nums">
                            {formatNumber(emp.pending_count)}
                          </span>
                          <StatusBadge status={emp.is_active ? 'active' : 'inactive'} />
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F4F7FF] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#3979EF] transition-all duration-300"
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
      </section>

      {/* Lower 3 Operational Panels */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 1. Queue & Distribution Readiness */}
        <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <UploadCloud className="w-4 h-4 text-[#3979EF]" />
              <h2 className="font-display text-[15.5px] font-semibold text-[#17243A]">
                Distribution Readiness
              </h2>
            </div>
            <Link
              to="/admin/import-distribution"
              className="text-[12.5px] font-medium text-[#3979EF] hover:text-[#2C67D6] whitespace-nowrap"
            >
              Manage
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-10 rounded-xl bg-[#F4F7FF] animate-pulse" />
              ))}
            </div>
          ) : capacityMetrics === null && unassignedCount === null ? (
            <EmptyState
              icon={<UploadCloud className="w-5 h-5" />}
              title="Queue readiness unavailable"
              description="Live capacity and queue figures are temporarily unavailable."
            />
          ) : (
            <dl className="divide-y divide-[#E5EAF2] text-[13px] flex-1">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[#718096]">Eligible Unassigned</dt>
                <dd className="font-mono font-semibold text-[#17243A] tabular-nums">
                  {unassignedCount !== null ? formatNumber(unassignedCount) : '—'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[#718096]">Available Capacity</dt>
                <dd className="font-mono font-semibold text-[#3979EF] tabular-nums">
                  {capacityMetrics !== null
                    ? `${formatNumber(capacityMetrics.availableCapacity)} slots`
                    : '—'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[#718096]">Active Queue Utilization</dt>
                <dd className="font-mono font-medium text-[#17243A] tabular-nums">
                  {capacityMetrics !== null
                    ? `${formatNumber(capacityMetrics.totalActiveQueueCount)} / ${formatNumber(capacityMetrics.totalCapacity)} slots`
                    : '—'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[#718096]">Assigned Today (EAT)</dt>
                <dd className="font-mono font-medium text-[#17243A] tabular-nums">
                  {capacityMetrics?.assignedTodayCount !== null &&
                  capacityMetrics?.assignedTodayCount !== undefined
                    ? formatNumber(capacityMetrics.assignedTodayCount)
                    : '—'}
                </dd>
              </div>
            </dl>
          )}
        </div>

        {/* 2. Marketing Activity Summary */}
        <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#3979EF]" />
              <h2 className="font-display text-[15.5px] font-semibold text-[#17243A]">
                Marketing Activity Summary
              </h2>
            </div>
            <Link
              to="/admin/marketing-activity"
              className="text-[12.5px] font-medium text-[#3979EF] hover:text-[#2C67D6]"
            >
              View log
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-11 rounded-xl bg-[#F4F7FF] animate-pulse" />
              ))}
            </div>
          ) : overviewUnavailable ? (
            <EmptyState
              icon={<Activity className="w-5 h-5" />}
              title="Activity summary unavailable"
              description="Recent marketing activity is temporarily unavailable."
            />
          ) : !data?.marketing_activity_summary || data.marketing_activity_summary.length === 0 ? (
            <EmptyState
              icon={<Activity className="w-5 h-5" />}
              title="No recent marketing activity"
              description="Completed employee marketing actions will summarize here."
            />
          ) : (
            <div className="divide-y divide-[#E5EAF2]">
              {data.marketing_activity_summary.slice(0, 5).map((act) => (
                <div key={act.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#17243A] truncate">
                      {act.record_name || act.record_phone || `Record #${act.record_id}`}
                    </p>
                    <p className="text-[11.5px] text-[#718096] truncate mt-0.5">
                      {act.employee_name} ·{' '}
                      <span className="tabular-nums">
                        {formatNairobiDateTime(act.marketed_at)}
                      </span>
                    </p>
                  </div>
                  <StatusBadge status="marketed" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. Unassigned Intelligence Records */}
        <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Inbox className="w-4 h-4 text-[#3979EF]" />
              <h2 className="font-display text-[15.5px] font-semibold text-[#17243A]">
                Unassigned Intelligence Records
              </h2>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/admin/import-distribution"
                className="text-[12.5px] font-medium text-[#3979EF] hover:text-[#2C67D6] whitespace-nowrap"
              >
                Distribute
              </Link>
              <Link
                to="/admin/records"
                className="text-[12.5px] font-medium text-[#526075] hover:text-[#17243A] whitespace-nowrap"
              >
                View records
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-11 rounded-xl bg-[#F4F7FF] animate-pulse" />
              ))}
            </div>
          ) : overviewUnavailable ? (
            <EmptyState
              icon={<Inbox className="w-5 h-5" />}
              title="Unassigned summary unavailable"
              description="Unassigned record summaries are temporarily unavailable."
            />
          ) : !data?.unassigned_records || data.unassigned_records.length === 0 ? (
            <EmptyState
              icon={<Inbox className="w-5 h-5" />}
              title="No unassigned records"
              description="Eligible records awaiting assignment will appear here."
            />
          ) : (
            <div className="divide-y divide-[#E5EAF2]">
              {data.unassigned_records.slice(0, 5).map((rec) => (
                <div key={rec.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#17243A] truncate">
                      {rec.name || rec.phone || `Record #${rec.id}`}
                    </p>
                    <p className="text-[11.5px] text-[#718096] tabular-nums truncate mt-0.5">
                      {rec.ref_no || 'No ref'} · {formatAmount(rec.amount)}
                    </p>
                  </div>
                  <StatusBadge status="unassigned" />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

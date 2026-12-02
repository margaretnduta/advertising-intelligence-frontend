import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  ListTodo,
  Phone,
} from 'lucide-react';

import { getEmployeeDashboard } from '../../api/assignments.api';
import { getAdminEmployeeDashboard } from '../../api/employees.api';
import { StatCard } from '../../components/cards/StatCard';
import { EmptyState, ErrorState } from '../../components/shared/StatePanels';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import type {
  AdminEmployeeDashboardData,
  AssignmentItem,
  Employee,
  EmployeeAssignmentItem,
  EmployeeDashboardData,
} from '../../types';
import { useSyncRefresh } from '../../utils/dataSync';
import {
  buildTelHref,
  formatAmount,
  formatNairobiDateTime,
  formatNumber,
  formatTodayNairobi,
} from '../../utils/formatters';

export interface EmployeeDashboardPageProps {
  employeeId?: number | string;
  employeeName?: string;
  workQueuePath?: string;
  onEmployeeLoaded?: (employee: Employee) => void;
}

export function EmployeeDashboardPage({
  employeeId,
  employeeName,
  workQueuePath = '/employee/work-queue',
  onEmployeeLoaded,
}: EmployeeDashboardPageProps = {}) {
  const { user, isAdmin } = useAuth();
  const isAdminScoped = Boolean(
    isAdmin && employeeId !== undefined && employeeId !== null
  );

  const [data, setData] = useState<
    EmployeeDashboardData | AdminEmployeeDashboardData | null
  >(null);
  const [resolvedEmployee, setResolvedEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const requestSeqRef = useRef(0);

  const loadDashboard = useCallback(async () => {
    const requestId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);

    try {
      if (isAdminScoped && employeeId !== undefined) {
        const result = await getAdminEmployeeDashboard(employeeId);
        if (requestId !== requestSeqRef.current) return;
        setData(result);

        if (result.employee) {
          setResolvedEmployee(result.employee);
          onEmployeeLoaded?.(result.employee);
        }
      } else {
        const result = await getEmployeeDashboard();
        if (requestId !== requestSeqRef.current) return;
        setData(result);
      }
    } catch (err) {
      if (requestId !== requestSeqRef.current) return;
      setError(err);
    } finally {
      if (requestId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [employeeId, isAdminScoped, onEmployeeLoaded]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useSyncRefresh(
    ['employee_dashboard', 'employee_queue', 'employee_archive', 'distribution'],
    loadDashboard
  );

  const showCompletedToday =
    data?.completed_today_count !== undefined &&
    data?.completed_today_count !== null;

  const displayName = isAdminScoped
    ? resolvedEmployee?.name || employeeName || 'Employee'
    : user?.name || 'Team Member';

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-[#E5EAF2] p-6 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12.5px] font-medium text-[#718096]">
            {formatTodayNairobi()} · East Africa Time
          </p>

          <h2 className="font-display text-[22px] font-semibold text-[#17243A] mt-1">
            {isAdminScoped
              ? `${displayName}'s Dashboard`
              : `Welcome back, ${displayName}`}
          </h2>

          <p className="text-[13.5px] text-[#718096] mt-1">
            {isAdminScoped
              ? 'Review assigned intelligence records and monitor completed outreach.'
              : 'Review your assigned customer records, follow up on callbacks, and mark completed outreach in your work queue.'}
          </p>
        </div>

        <Link
          to={workQueuePath}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#3979EF] text-white text-[13.5px] font-medium hover:bg-[#2C67D6] transition-colors whitespace-nowrap shrink-0"
        >
          <ListTodo className="w-4 h-4" />
          <span>{isAdminScoped ? 'Open Work Queue' : 'Open My Work Queue'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {Boolean(error) && (
        <ErrorState error={error} onRetry={loadDashboard} />
      )}

      <section
        className={`grid grid-cols-1 ${
          showCompletedToday ? 'sm:grid-cols-2 max-w-2xl' : 'max-w-sm'
        } gap-5`}
      >
        <StatCard
          title="Pending Assignments"
          value={loading ? '—' : data?.pending_assignments_count ?? 0}
          icon={ClipboardList}
        />

        {showCompletedToday && (
          <StatCard
            title="Records Completed Today"
            value={loading ? '—' : data?.completed_today_count ?? 0}
            icon={CheckCircle2}
          />
        )}
      </section>

      <section className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5EAF2] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-[16px] font-semibold text-[#17243A]">
              Pending Work Summary
            </h3>

            <p className="text-[12.5px] text-[#718096] mt-0.5">
              {isAdminScoped
                ? `Quick access to records currently in ${displayName}'s queue`
                : 'Your active customer queue (up to 5 assigned records at a time)'}
            </p>
          </div>

          <Link
            to={workQueuePath}
            className="text-[13px] font-medium text-[#3979EF] hover:text-[#2C67D6] whitespace-nowrap"
          >
            Go to queue
          </Link>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-14 rounded-xl bg-[#F4F7FF] animate-pulse"
              />
            ))}
          </div>
        ) : !data?.recent_assignments ||
          data.recent_assignments.length === 0 ? (
          <EmptyState
            icon={<ListTodo className="w-5 h-5" />}
            title={
              isAdminScoped
                ? 'Pending queue is clear'
                : 'Your pending queue is clear'
            }
            description={
              isAdminScoped
                ? 'No pending intelligence records are currently assigned to this employee.'
                : 'You have no pending customer assignments right now. New eligible records will appear here automatically once allocated.'
            }
          />
        ) : (
          <div className="divide-y divide-[#E5EAF2]">
            {data.recent_assignments.map((item: EmployeeAssignmentItem | AssignmentItem) => {
              const adminItem = isAdminScoped ? (item as AssignmentItem) : null;
              const phone = item.record?.phone ?? null;
              const telHref = buildTelHref(phone);
              const callStatus =
                item.call_outcome ||
                item.call_status ||
                item.record?.call_outcome ||
                item.record?.call_status ||
                null;
              const callbackAt =
                item.callback_at || item.record?.callback_at || null;
              const lastAttemptedAt =
                item.last_attempted_at || item.record?.last_attempted_at || null;
              const attemptCount =
                item.attempt_count ?? item.record?.attempt_count ?? null;
              const callNotes =
                item.call_notes || item.record?.call_notes || null;
              const normalizedCallBadge =
                !callStatus || callStatus.toLowerCase() === 'pending'
                  ? 'not_called'
                  : callStatus;

              return (
                <div
                  key={item.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F4F7FF]/50 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      <p className="text-[14px] font-medium text-[#17243A] truncate">
                        {item.record?.name || `Customer #${item.record_id}`}
                      </p>
                      {!isAdminScoped && phone && telHref && (
                        <a
                          href={telHref}
                          className="font-mono text-[12.5px] font-medium text-[#3979EF] hover:underline tabular-nums"
                        >
                          {phone}
                        </a>
                      )}
                    </div>

                    {adminItem ? (
                      <p className="text-[12.5px] text-[#718096] tabular-nums">
                        {adminItem.record?.phone || 'No phone'}
                        {' · '}
                        Transaction:{' '}
                        {formatNairobiDateTime(
                          adminItem.record?.transaction_timestamp ||
                            adminItem.record?.sent_on
                        )}
                        {' · '}
                        Assigned:{' '}
                        {formatNairobiDateTime(
                          adminItem.assigned_at || adminItem.work_date
                        )}
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#718096]">
                        <span className="tabular-nums">
                          Assigned:{' '}
                          {formatNairobiDateTime(
                            item.assigned_at || item.work_date
                          )}
                        </span>
                        <span className="tabular-nums">
                          Last attempt:{' '}
                          {lastAttemptedAt
                            ? formatNairobiDateTime(lastAttemptedAt)
                            : 'No attempts yet'}
                        </span>
                        {attemptCount !== null && attemptCount > 0 && (
                          <span className="tabular-nums">
                            {formatNumber(attemptCount)}{' '}
                            {attemptCount === 1 ? 'attempt' : 'attempts'}
                          </span>
                        )}
                        {callbackAt && (
                          <span className="inline-flex items-center gap-1 text-[#B45309] font-medium tabular-nums">
                            <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Callback: {formatNairobiDateTime(callbackAt)}
                            </span>
                          </span>
                        )}
                        <span className="truncate max-w-md">
                          {callNotes ? callNotes : 'No notes recorded yet'}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {adminItem &&
                      adminItem.record?.amount !== undefined &&
                      adminItem.record?.amount !== null && (
                        <span className="font-mono text-[13.5px] font-semibold text-[#17243A] tabular-nums">
                          {formatAmount(adminItem.record.amount)}
                        </span>
                      )}

                    {!isAdminScoped && telHref && (
                      <a
                        href={telHref}
                        aria-label="Call customer"
                        title="Call customer"
                        className="w-8 h-8 rounded-lg border border-[#3979EF]/30 bg-[#F4F7FF] text-[#3979EF] hover:bg-[#3979EF] hover:text-white inline-flex items-center justify-center transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}

                    {!isAdminScoped && (
                      <StatusBadge status={normalizedCallBadge} />
                    )}

                    <StatusBadge status={item.assignment_status} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

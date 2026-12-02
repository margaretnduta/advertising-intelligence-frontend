import type { AggregatedAssignmentsOverview } from '../types';
import { getNairobiDateKey } from './formatters';

export const MAX_ACTIVE_ASSIGNMENTS_PER_EMPLOYEE = 5;

export interface QueueCapacityMetrics {
  activeEmployeesCount: number;
  loadedEmployeesCount: number;
  totalActiveQueueCount: number;
  totalPendingCount: number;
  totalCapacity: number;
  availableCapacity: number;
  assignedTodayCount: number | null;
  hasPartialQueueErrors: boolean;
}

export function computeQueueCapacityMetrics(
  aggregated: AggregatedAssignmentsOverview
): QueueCapacityMetrics {
  const loadedWorkloads = aggregated.workloads.filter((w) => !w.queue_error);
  const loadedEmployeesCount = loadedWorkloads.length;
  const totalCapacity = loadedEmployeesCount * MAX_ACTIVE_ASSIGNMENTS_PER_EMPLOYEE;

  const availableCapacity = loadedWorkloads.reduce((acc, w) => {
    const activeCount = Math.max(0, w.active_queue_count ?? w.pending_count ?? 0);
    return acc + Math.max(0, MAX_ACTIVE_ASSIGNMENTS_PER_EMPLOYEE - activeCount);
  }, 0);

  const todayKey = getNairobiDateKey(new Date());
  const assignedTodayCount = todayKey
    ? aggregated.assignments.filter((item) => {
        const workDateKey = getNairobiDateKey(item.work_date);
        const assignedDateKey = getNairobiDateKey(item.assigned_at);
        return workDateKey === todayKey || assignedDateKey === todayKey;
      }).length
    : null;

  return {
    activeEmployeesCount: aggregated.active_employees_count,
    loadedEmployeesCount,
    totalActiveQueueCount: aggregated.total_active_queue_count,
    totalPendingCount: aggregated.total_pending_count,
    totalCapacity,
    availableCapacity,
    assignedTodayCount,
    hasPartialQueueErrors: aggregated.partial_errors.length > 0,
  };
}

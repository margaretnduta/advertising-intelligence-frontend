import { apiRequest, normalizePaginatedResponse } from './client';
import type {
  AssignmentItem,
  AssignmentsOverview,
  EmployeeDashboardData,
  EmployeeQueueItem,
  EmployeeWorkloadSummary,
  PaginatedResponse,
} from '../types';

export interface AssignmentsQueryParams {
  employee_id?: number | string;
  status?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

export interface EmployeeQueueQueryParams {
  search?: string;
  cluster?: string;
  amount_group?: string;
  sort_by?: string;
  sort_dir?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
}

export async function getAssignmentsOverview(
  params: AssignmentsQueryParams = {}
): Promise<AssignmentsOverview> {
  const raw = await apiRequest<Record<string, unknown>>('/admin/assignments', {
    method: 'GET',
    params: { ...params },
  });

  const payload =
    raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
      ? (raw.data as Record<string, unknown>)
      : raw;

  return {
    workloads: Array.isArray(payload.workloads)
      ? (payload.workloads as EmployeeWorkloadSummary[])
      : [],
    unassigned_count: Number(payload.unassigned_count ?? 0),
    assignments: normalizePaginatedResponse<AssignmentItem>(
      payload.assignments ?? raw,
      params.page ?? 1,
      params.per_page ?? 15
    ),
  };
}

export async function getEmployeeDashboard(): Promise<EmployeeDashboardData> {
  const raw = await apiRequest<EmployeeDashboardData | { data: EmployeeDashboardData }>(
    '/employee/dashboard',
    {
      method: 'GET',
    }
  );

  if (raw && typeof raw === 'object' && 'data' in raw && raw.data) {
    return raw.data;
  }

  return raw as EmployeeDashboardData;
}

export async function getEmployeeWorkQueue(
  params: EmployeeQueueQueryParams = {}
): Promise<PaginatedResponse<EmployeeQueueItem>> {
  const raw = await apiRequest<unknown>('/employee/work-queue', {
    method: 'GET',
    params: { ...params },
  });

  return normalizePaginatedResponse<EmployeeQueueItem>(
    raw,
    params.page ?? 1,
    params.per_page ?? 20
  );
}

export async function markAssignmentMarketed(
  assignmentId: number | string
): Promise<{ message?: string; pending_count?: number }> {
  return apiRequest<{ message?: string; pending_count?: number }>(
    `/employee/assignments/${assignmentId}/marketed`,
    {
      method: 'POST',
    }
  );
}

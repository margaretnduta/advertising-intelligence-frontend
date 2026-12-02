import { apiRequest, normalizePaginatedResponse } from './client';
import type {
  AssignmentItem,
  AssignmentsOverview,
  CallAttemptEntry,
  CallAttemptResponse,
  EmployeeAssignmentItem,
  EmployeeDashboardData,
  EmployeeQueueItem,
  EmployeeWorkloadSummary,
  PaginatedResponse,
  RecordCallAttemptPayload,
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
  sort_by?: string;
  sort_dir?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
}

export interface AdminEmployeeQueueQueryParams extends EmployeeQueueQueryParams {
  cluster?: string;
  amount_group?: string;
}

function normalizeCallAttempts(raw: unknown): CallAttemptEntry[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.map((entry) => {
    const obj = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    return {
      id: (obj.id as number | string | undefined) ?? undefined,
      outcome: typeof obj.outcome === 'string' ? obj.outcome : null,
      notes: typeof obj.notes === 'string' ? obj.notes : null,
      attempted_at: typeof obj.attempted_at === 'string' ? obj.attempted_at : null,
      performed_by:
        obj.performed_by !== undefined && obj.performed_by !== null
          ? Number(obj.performed_by)
          : null,
      performed_by_name:
        typeof obj.performed_by_name === 'string' ? obj.performed_by_name : null,
    };
  });
}

function toEmployeeAssignmentItem(raw: unknown): EmployeeAssignmentItem {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const nestedRecord =
    obj.record && typeof obj.record === 'object'
      ? (obj.record as Record<string, unknown>)
      : null;

  return {
    id: (obj.id as number | string) ?? (obj.assignment_id as number | string) ?? 0,
    record_id: (obj.record_id ?? nestedRecord?.id ?? 0) as number | string,
    employee_id:
      obj.employee_id !== undefined && obj.employee_id !== null
        ? Number(obj.employee_id)
        : null,
    employee_name:
      typeof obj.employee_name === 'string' ? obj.employee_name : null,
    assignment_status: String(obj.assignment_status ?? obj.status ?? 'pending'),
    assigned_at: typeof obj.assigned_at === 'string' ? obj.assigned_at : null,
    work_date: typeof obj.work_date === 'string' ? obj.work_date : null,
    call_status:
      typeof obj.call_status === 'string'
        ? obj.call_status
        : typeof nestedRecord?.call_status === 'string'
          ? nestedRecord.call_status
          : null,
    call_outcome:
      typeof obj.call_outcome === 'string'
        ? obj.call_outcome
        : typeof nestedRecord?.call_outcome === 'string'
          ? nestedRecord.call_outcome
          : null,
    call_notes:
      typeof obj.call_notes === 'string'
        ? obj.call_notes
        : typeof nestedRecord?.call_notes === 'string'
          ? nestedRecord.call_notes
          : null,
    callback_at:
      typeof obj.callback_at === 'string'
        ? obj.callback_at
        : typeof nestedRecord?.callback_at === 'string'
          ? nestedRecord.callback_at
          : null,
    last_attempted_at:
      typeof obj.last_attempted_at === 'string'
        ? obj.last_attempted_at
        : typeof nestedRecord?.last_attempted_at === 'string'
          ? nestedRecord.last_attempted_at
          : null,
    attempt_count:
      obj.attempt_count !== undefined && obj.attempt_count !== null
        ? Number(obj.attempt_count)
        : nestedRecord?.attempt_count !== undefined && nestedRecord?.attempt_count !== null
          ? Number(nestedRecord.attempt_count)
          : null,
    call_attempts:
      normalizeCallAttempts(obj.call_attempts) ??
      normalizeCallAttempts(nestedRecord?.call_attempts),
    record: nestedRecord
      ? {
          id: (nestedRecord.id as number | string) ?? (obj.record_id as number | string) ?? 0,
          name: typeof nestedRecord.name === 'string' ? nestedRecord.name : null,
          phone: typeof nestedRecord.phone === 'string' ? nestedRecord.phone : null,
          call_status:
            typeof nestedRecord.call_status === 'string'
              ? nestedRecord.call_status
              : null,
          call_outcome:
            typeof nestedRecord.call_outcome === 'string'
              ? nestedRecord.call_outcome
              : null,
          call_notes:
            typeof nestedRecord.call_notes === 'string'
              ? nestedRecord.call_notes
              : null,
          callback_at:
            typeof nestedRecord.callback_at === 'string'
              ? nestedRecord.callback_at
              : null,
          last_attempted_at:
            typeof nestedRecord.last_attempted_at === 'string'
              ? nestedRecord.last_attempted_at
              : null,
          attempt_count:
            nestedRecord.attempt_count !== undefined && nestedRecord.attempt_count !== null
              ? Number(nestedRecord.attempt_count)
              : null,
          call_attempts: normalizeCallAttempts(nestedRecord.call_attempts),
        }
      : null,
  };
}

function toEmployeeQueueItem(raw: unknown): EmployeeQueueItem {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const nestedRecord =
    obj.record && typeof obj.record === 'object'
      ? (obj.record as Record<string, unknown>)
      : null;

  return {
    assignment_id: (obj.assignment_id ?? obj.id ?? 0) as number | string,
    record_id: (obj.record_id ?? nestedRecord?.id ?? 0) as number | string,
    assigned_at: typeof obj.assigned_at === 'string' ? obj.assigned_at : null,
    work_date: typeof obj.work_date === 'string' ? obj.work_date : null,
    name:
      typeof obj.name === 'string'
        ? obj.name
        : typeof nestedRecord?.name === 'string'
          ? nestedRecord.name
          : null,
    phone:
      typeof obj.phone === 'string'
        ? obj.phone
        : typeof nestedRecord?.phone === 'string'
          ? nestedRecord.phone
          : null,
    call_status:
      typeof obj.call_status === 'string'
        ? obj.call_status
        : typeof nestedRecord?.call_status === 'string'
          ? nestedRecord.call_status
          : null,
    call_outcome:
      typeof obj.call_outcome === 'string'
        ? obj.call_outcome
        : typeof nestedRecord?.call_outcome === 'string'
          ? nestedRecord.call_outcome
          : null,
    call_notes:
      typeof obj.call_notes === 'string'
        ? obj.call_notes
        : typeof nestedRecord?.call_notes === 'string'
          ? nestedRecord.call_notes
          : null,
    callback_at:
      typeof obj.callback_at === 'string'
        ? obj.callback_at
        : typeof nestedRecord?.callback_at === 'string'
          ? nestedRecord.callback_at
          : null,
    last_attempted_at:
      typeof obj.last_attempted_at === 'string'
        ? obj.last_attempted_at
        : typeof nestedRecord?.last_attempted_at === 'string'
          ? nestedRecord.last_attempted_at
          : null,
    attempt_count:
      obj.attempt_count !== undefined && obj.attempt_count !== null
        ? Number(obj.attempt_count)
        : nestedRecord?.attempt_count !== undefined && nestedRecord?.attempt_count !== null
          ? Number(nestedRecord.attempt_count)
          : null,
    call_attempts:
      normalizeCallAttempts(obj.call_attempts) ??
      normalizeCallAttempts(nestedRecord?.call_attempts),
  };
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
  const raw = await apiRequest<Record<string, unknown>>(
    '/employee/dashboard',
    {
      method: 'GET',
    }
  );

  const payload =
    raw && typeof raw === 'object' && 'data' in raw && raw.data && typeof raw.data === 'object'
      ? (raw.data as Record<string, unknown>)
      : (raw as Record<string, unknown>);

  const rawAssignments = Array.isArray(payload.recent_assignments)
    ? payload.recent_assignments
    : [];

  return {
    pending_assignments_count: Number(payload.pending_assignments_count ?? 0),
    completed_today_count:
      payload.completed_today_count !== undefined && payload.completed_today_count !== null
        ? Number(payload.completed_today_count)
        : null,
    recent_assignments: rawAssignments.map(toEmployeeAssignmentItem),
  };
}

export async function getEmployeeWorkQueue(
  params: EmployeeQueueQueryParams = {}
): Promise<PaginatedResponse<EmployeeQueueItem>> {
  const raw = await apiRequest<unknown>('/employee/work-queue', {
    method: 'GET',
    params: {
      search: params.search,
      sort_by: params.sort_by,
      sort_dir: params.sort_dir,
      page: params.page,
      per_page: params.per_page,
    },
  });

  const paginated = normalizePaginatedResponse<unknown>(
    raw,
    params.page ?? 1,
    params.per_page ?? 20
  );

  return {
    data: paginated.data.map(toEmployeeQueueItem),
    meta: paginated.meta,
  };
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

export async function recordEmployeeCallAttempt(
  assignmentId: number | string,
  payload: RecordCallAttemptPayload
): Promise<CallAttemptResponse> {
  const body: RecordCallAttemptPayload = {
    outcome: payload.outcome,
  };

  if (payload.notes && payload.notes.trim()) {
    body.notes = payload.notes.trim();
  }

  if (payload.callback_at) {
    body.callback_at = payload.callback_at;
  }

  return apiRequest<CallAttemptResponse>(
    `/employee/assignments/${assignmentId}/call-attempts`,
    {
      method: 'POST',
      body,
    }
  );
}

import { apiRequest, normalizePaginatedResponse } from './client';
import type {
  AdminEmployeeDashboardData,
  AdminEmployeeQueueItem,
  CallAttemptResponse,
  CreateEmployeePayload,
  Employee,
  PaginatedResponse,
  RecordCallAttemptPayload,
  UpdateEmployeePasswordPayload,
} from '../types';
import type { AdminEmployeeQueueQueryParams } from './assignments.api';

export interface EmployeeQueryParams {
  search?: string;
  status?: 'all' | 'active' | 'inactive';
  page?: number;
  per_page?: number;
}

function normalizeEmployee(raw: unknown): Employee {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const hasIsActive = obj.is_active !== undefined && obj.is_active !== null;
  const resolvedIsActive = hasIsActive
    ? obj.is_active === true || obj.is_active === 1 || obj.is_active === '1'
    : obj.status !== undefined && obj.status !== null
      ? String(obj.status).toLowerCase() === 'active'
      : true;

  return {
    id: Number(obj.id ?? 0),
    name: String(obj.name ?? ''),
    username: typeof obj.username === 'string' ? obj.username : null,
    email: typeof obj.email === 'string' ? obj.email : null,
    role: obj.role ? (String(obj.role).toLowerCase() as Employee['role']) : undefined,
    is_active: resolvedIsActive,
    status: resolvedIsActive ? 'active' : 'inactive',
    pending_assignments_count:
      obj.pending_assignments_count !== undefined && obj.pending_assignments_count !== null
        ? Number(obj.pending_assignments_count)
        : obj.active_assignments_count !== undefined && obj.active_assignments_count !== null
          ? Number(obj.active_assignments_count)
          : obj.work_queue_count !== undefined && obj.work_queue_count !== null
            ? Number(obj.work_queue_count)
            : undefined,
    created_at: String(obj.created_at ?? ''),
    updated_at: typeof obj.updated_at === 'string' ? obj.updated_at : undefined,
  };
}

function normalizeAdminQueueItem(raw: unknown): AdminEmployeeQueueItem {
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
    call_attempts: Array.isArray(obj.call_attempts)
      ? obj.call_attempts
      : Array.isArray(nestedRecord?.call_attempts)
        ? nestedRecord.call_attempts
        : null,
    transaction_timestamp:
      typeof obj.transaction_timestamp === 'string'
        ? obj.transaction_timestamp
        : typeof nestedRecord?.transaction_timestamp === 'string'
          ? nestedRecord.transaction_timestamp
          : null,
    cluster:
      typeof obj.cluster === 'string'
        ? obj.cluster
        : typeof nestedRecord?.cluster === 'string'
          ? nestedRecord.cluster
          : null,
    amount:
      (obj.amount as number | string | null | undefined) ??
      (nestedRecord?.amount as number | string | null | undefined) ??
      null,
    ref_no:
      typeof obj.ref_no === 'string'
        ? obj.ref_no
        : typeof nestedRecord?.ref_no === 'string'
          ? nestedRecord.ref_no
          : null,
    sent_on:
      typeof obj.sent_on === 'string'
        ? obj.sent_on
        : typeof nestedRecord?.sent_on === 'string'
          ? nestedRecord.sent_on
          : null,
    assignment_status:
      typeof obj.assignment_status === 'string'
        ? obj.assignment_status
        : typeof obj.status === 'string'
          ? obj.status
          : null,
    status:
      typeof obj.status === 'string'
        ? obj.status
        : typeof obj.assignment_status === 'string'
          ? obj.assignment_status
          : typeof nestedRecord?.status === 'string'
            ? nestedRecord.status
            : null,
    amount_group:
      typeof obj.amount_group === 'string'
        ? obj.amount_group
        : typeof nestedRecord?.amount_group === 'string'
          ? nestedRecord.amount_group
          : null,
    source_type:
      typeof obj.source_type === 'string'
        ? obj.source_type
        : typeof nestedRecord?.source_type === 'string'
          ? nestedRecord.source_type
          : null,
    source_status:
      typeof obj.source_status === 'string'
        ? obj.source_status
        : typeof nestedRecord?.source_status === 'string'
          ? nestedRecord.source_status
          : null,
    import_date:
      typeof obj.import_date === 'string'
        ? obj.import_date
        : typeof nestedRecord?.import_date === 'string'
          ? nestedRecord.import_date
          : null,
  };
}

export async function getEmployees(
  params: EmployeeQueryParams = {}
): Promise<PaginatedResponse<Employee>> {
  const query: Record<string, unknown> = {
    search: params.search,
    page: params.page ?? 1,
    per_page: params.per_page ?? 15,
  };

  if (params.status && params.status !== 'all') {
    query.status = params.status;
  }

  const raw = await apiRequest<unknown>('/admin/employees', {
    method: 'GET',
    params: query,
  });

  const paginated = normalizePaginatedResponse<unknown>(
    raw,
    params.page ?? 1,
    params.per_page ?? 15
  );

  return {
    data: paginated.data.map(normalizeEmployee),
    meta: paginated.meta,
  };
}

export async function getAllEmployees(
  params: Omit<EmployeeQueryParams, 'page' | 'per_page'> = {}
): Promise<Employee[]> {
  const firstPage = await getEmployees({
    ...params,
    page: 1,
    per_page: 100,
  });

  const all = [...firstPage.data];
  const lastPage = Math.max(1, firstPage.meta.last_page || 1);

  if (lastPage > 1) {
    const remaining = await Promise.all(
      Array.from({ length: lastPage - 1 }, (_, idx) =>
        getEmployees({
          ...params,
          page: idx + 2,
          per_page: 100,
        })
      )
    );
    remaining.forEach((res) => {
      all.push(...res.data);
    });
  }

  const seen = new Set<number>();
  return all.filter((emp) => {
    if (seen.has(emp.id)) return false;
    seen.add(emp.id);
    if (params.status === 'active') {
      return emp.is_active ?? emp.status === 'active';
    }
    if (params.status === 'inactive') {
      return !(emp.is_active ?? emp.status === 'active');
    }
    return true;
  });
}

export async function createEmployee(
  payload: CreateEmployeePayload
): Promise<Employee> {
  const body: CreateEmployeePayload = {
    name: payload.name,
    username: payload.username,
    password: payload.password,
    password_confirmation: payload.password_confirmation,
  };

  if (payload.email && payload.email.trim()) {
    body.email = payload.email.trim();
  }

  const raw = await apiRequest<Employee | { data: Employee }>(
    '/admin/employees',
    {
      method: 'POST',
      body,
    }
  );

  const entity = raw && typeof raw === 'object' && 'data' in raw && raw.data ? raw.data : raw;
  return normalizeEmployee(entity);
}

export async function updateEmployeeStatus(
  employeeId: number,
  isActive: boolean
): Promise<Employee> {
  const raw = await apiRequest<Employee | { data: Employee }>(
    `/admin/employees/${employeeId}/status`,
    {
      method: 'PATCH',
      body: {
        is_active: isActive,
        status: isActive ? 'active' : 'inactive',
      },
    }
  );

  const entity = raw && typeof raw === 'object' && 'data' in raw && raw.data ? raw.data : raw;
  return normalizeEmployee(entity);
}

export async function getEmployeeById(
  employeeId: number | string
): Promise<Employee> {
  const raw = await apiRequest<Employee | { data: Employee }>(
    `/admin/employees/${employeeId}`,
    {
      method: 'GET',
    }
  );

  const entity = raw && typeof raw === 'object' && 'data' in raw && raw.data ? raw.data : raw;
  return normalizeEmployee(entity);
}

export async function updateEmployeePassword(
  employeeId: number | string,
  payload: UpdateEmployeePasswordPayload
): Promise<{ message?: string }> {
  return apiRequest<{ message?: string }>(
    `/admin/employees/${employeeId}/password`,
    {
      method: 'PATCH',
      body: {
        password: payload.password,
        password_confirmation: payload.password_confirmation,
      },
    }
  );
}

export async function getAdminEmployeeDashboard(
  employeeId: number | string
): Promise<AdminEmployeeDashboardData> {
  const raw = await apiRequest<
    AdminEmployeeDashboardData | { data: AdminEmployeeDashboardData }
  >(`/admin/employees/${employeeId}/dashboard`, {
    method: 'GET',
  });

  if (raw && typeof raw === 'object' && 'data' in raw && raw.data) {
    return raw.data;
  }

  return raw as AdminEmployeeDashboardData;
}

export async function getAdminEmployeeWorkQueue(
  employeeId: number | string,
  params: AdminEmployeeQueueQueryParams = {}
): Promise<PaginatedResponse<AdminEmployeeQueueItem>> {
  const raw = await apiRequest<unknown>(
    `/admin/employees/${employeeId}/work-queue`,
    {
      method: 'GET',
      params: { ...params },
    }
  );

  const paginated = normalizePaginatedResponse<unknown>(
    raw,
    params.page ?? 1,
    params.per_page ?? 20
  );

  return {
    data: paginated.data.map(normalizeAdminQueueItem),
    meta: paginated.meta,
  };
}

export async function markAdminEmployeeAssignmentMarketed(
  employeeId: number | string,
  assignmentId: number | string
): Promise<{ message?: string; pending_count?: number }> {
  return apiRequest<{ message?: string; pending_count?: number }>(
    `/admin/employees/${employeeId}/assignments/${assignmentId}/marketed`,
    {
      method: 'POST',
    }
  );
}

export async function recordAdminEmployeeCallAttempt(
  employeeId: number | string,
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
    `/admin/employees/${employeeId}/assignments/${assignmentId}/call-attempts`,
    {
      method: 'POST',
      body,
    }
  );
}

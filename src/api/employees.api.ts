import { apiRequest, normalizePaginatedResponse } from './client';
import type {
  AdminEmployeeDashboardData,
  CreateEmployeePayload,
  Employee,
  EmployeeQueueItem,
  PaginatedResponse,
  UpdateEmployeePasswordPayload,
} from '../types';
import type { EmployeeQueueQueryParams } from './assignments.api';

export interface EmployeeQueryParams {
  search?: string;
  status?: 'all' | 'active' | 'inactive';
  page?: number;
  per_page?: number;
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

  return normalizePaginatedResponse<Employee>(
    raw,
    params.page ?? 1,
    params.per_page ?? 15
  );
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

  if (raw && typeof raw === 'object' && 'data' in raw && raw.data) {
    return raw.data;
  }

  return raw as Employee;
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

  if (raw && typeof raw === 'object' && 'data' in raw && raw.data) {
    return raw.data;
  }

  return raw as Employee;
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

  if (raw && typeof raw === 'object' && 'data' in raw && raw.data) {
    return raw.data;
  }

  return raw as Employee;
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
  params: EmployeeQueueQueryParams = {}
): Promise<PaginatedResponse<EmployeeQueueItem>> {
  const raw = await apiRequest<unknown>(
    `/admin/employees/${employeeId}/work-queue`,
    {
      method: 'GET',
      params: { ...params },
    }
  );

  return normalizePaginatedResponse<EmployeeQueueItem>(
    raw,
    params.page ?? 1,
    params.per_page ?? 20
  );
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

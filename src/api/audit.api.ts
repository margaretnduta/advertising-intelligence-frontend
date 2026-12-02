import { apiRequest, normalizePaginatedResponse } from './client';
import type { AuditLogEntry, PaginatedResponse } from '../types';

export interface AuditLogQueryParams {
  search?: string;
  action?: string;
  entity_type?: string;
  page?: number;
  per_page?: number;
}

export async function getAuditLogs(
  params: AuditLogQueryParams = {}
): Promise<PaginatedResponse<AuditLogEntry>> {
  const raw = await apiRequest<unknown>('/admin/audit-logs', {
    method: 'GET',
    params: { ...params },
  });

  return normalizePaginatedResponse<AuditLogEntry>(
    raw,
    params.page ?? 1,
    params.per_page ?? 20
  );
}

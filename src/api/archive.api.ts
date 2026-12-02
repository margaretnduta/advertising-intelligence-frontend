import { apiRequest, normalizePaginatedResponse } from './client';
import type { IntelligenceRecord, MarketedArchiveRecord, PaginatedResponse } from '../types';

export interface MarketedArchiveQueryParams {
  search?: string;
  employee_id?: number | string;
  start_date?: string;
  end_date?: string;
  page?: number;
  per_page?: number;
}

function normalizeArchiveRecord(raw: unknown): MarketedArchiveRecord {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const employeeObj = (obj.employee && typeof obj.employee === 'object'
    ? obj.employee
    : null) as Record<string, unknown> | null;
  const performedByObj = (
    (obj.performed_by_user && typeof obj.performed_by_user === 'object'
      ? obj.performed_by_user
      : obj.performedBy && typeof obj.performedBy === 'object'
        ? obj.performedBy
        : null)
  ) as Record<string, unknown> | null;

  const rawSnapshot =
    (obj.snapshot && typeof obj.snapshot === 'object'
      ? obj.snapshot
      : obj.record_snapshot && typeof obj.record_snapshot === 'object'
        ? obj.record_snapshot
        : {}) as IntelligenceRecord;

  const employeeId = Number(obj.employee_id ?? employeeObj?.id ?? 0);
  const performedById =
    obj.performed_by !== undefined && obj.performed_by !== null
      ? Number(obj.performed_by)
      : performedByObj?.id !== undefined && performedByObj?.id !== null
        ? Number(performedByObj.id)
        : null;

  return {
    id: (obj.id as number | string) ?? 0,
    record_id: (obj.record_id ?? obj.source_record_id ?? rawSnapshot.id ?? 0) as number | string,
    employee_id: employeeId,
    employee_name: String(obj.employee_name ?? employeeObj?.name ?? `Employee #${employeeId}`),
    performed_by: performedById,
    performed_by_name:
      typeof obj.performed_by_name === 'string'
        ? obj.performed_by_name
        : typeof performedByObj?.name === 'string'
          ? performedByObj.name
          : null,
    work_date: String(obj.work_date ?? ''),
    marketed_at: String(obj.marketed_at ?? ''),
    call_outcome:
      typeof obj.call_outcome === 'string' ? obj.call_outcome : null,
    call_notes:
      typeof obj.call_notes === 'string' ? obj.call_notes : null,
    last_attempted_at:
      typeof obj.last_attempted_at === 'string' ? obj.last_attempted_at : null,
    call_attempt_count:
      obj.call_attempt_count !== undefined && obj.call_attempt_count !== null
        ? Number(obj.call_attempt_count)
        : null,
    snapshot: rawSnapshot,
  };
}

export async function getMarketedArchive(
  params: MarketedArchiveQueryParams = {}
): Promise<PaginatedResponse<MarketedArchiveRecord>> {
  const raw = await apiRequest<unknown>('/admin/marketed-archive', {
    method: 'GET',
    params: { ...params },
  });

  const normalized = normalizePaginatedResponse<unknown>(
    raw,
    params.page ?? 1,
    params.per_page ?? 20
  );

  return {
    data: normalized.data.map(normalizeArchiveRecord),
    meta: normalized.meta,
  };
}

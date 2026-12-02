import { apiRequest, normalizePaginatedResponse } from './client';
import type {
  CallAttemptEntry,
  IntelligenceRecord,
  MarketedArchiveRecord,
  PaginatedResponse,
} from '../types';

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
    : obj.assigned_employee && typeof obj.assigned_employee === 'object'
      ? obj.assigned_employee
      : null) as Record<string, unknown> | null;
  const performedByObj = (
    (obj.performed_by_user && typeof obj.performed_by_user === 'object'
      ? obj.performed_by_user
      : obj.performedBy && typeof obj.performedBy === 'object'
        ? obj.performedBy
        : obj.actor && typeof obj.actor === 'object'
          ? obj.actor
          : null)
  ) as Record<string, unknown> | null;

  const rawSnapshot =
    (obj.snapshot && typeof obj.snapshot === 'object'
      ? obj.snapshot
      : obj.record_snapshot && typeof obj.record_snapshot === 'object'
        ? obj.record_snapshot
        : obj.record && typeof obj.record === 'object'
          ? obj.record
          : obj.intelligence_record && typeof obj.intelligence_record === 'object'
            ? obj.intelligence_record
            : {}) as IntelligenceRecord;

  const callAttempts = Array.isArray(obj.call_attempts)
    ? (obj.call_attempts as CallAttemptEntry[])
    : Array.isArray(rawSnapshot.call_attempts)
      ? rawSnapshot.call_attempts
      : null;

  const snapshot: IntelligenceRecord = {
    ...rawSnapshot,
    id: rawSnapshot.id ?? (obj.record_id as number | string) ?? (obj.id as number | string) ?? 0,
    ...(callAttempts ? { call_attempts: callAttempts } : {}),
  };

  const employeeId = Number(obj.employee_id ?? employeeObj?.id ?? 0);
  const performedById =
    obj.performed_by !== undefined && obj.performed_by !== null
      ? Number(obj.performed_by)
      : obj.performed_by_id !== undefined && obj.performed_by_id !== null
        ? Number(obj.performed_by_id)
        : performedByObj?.id !== undefined && performedByObj?.id !== null
          ? Number(performedByObj.id)
          : null;

  return {
    id: (obj.id as number | string) ?? 0,
    record_id: (obj.record_id ?? obj.source_record_id ?? snapshot.id ?? 0) as number | string,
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
      typeof obj.call_outcome === 'string'
        ? obj.call_outcome
        : typeof snapshot.call_outcome === 'string'
          ? snapshot.call_outcome
          : null,
    call_notes:
      typeof obj.call_notes === 'string'
        ? obj.call_notes
        : typeof snapshot.call_notes === 'string'
          ? snapshot.call_notes
          : null,
    last_attempted_at:
      typeof obj.last_attempted_at === 'string'
        ? obj.last_attempted_at
        : typeof snapshot.last_attempted_at === 'string'
          ? snapshot.last_attempted_at
          : null,
    call_attempt_count:
      obj.call_attempt_count !== undefined && obj.call_attempt_count !== null
        ? Number(obj.call_attempt_count)
        : obj.attempt_count !== undefined && obj.attempt_count !== null
          ? Number(obj.attempt_count)
          : snapshot.attempt_count !== undefined && snapshot.attempt_count !== null
            ? Number(snapshot.attempt_count)
            : null,
    call_attempts: callAttempts,
    snapshot,
  };
}

export async function getMarketedArchive(
  params: MarketedArchiveQueryParams = {}
): Promise<PaginatedResponse<MarketedArchiveRecord>> {
  const raw = await apiRequest<unknown>('/admin/marketed-records', {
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

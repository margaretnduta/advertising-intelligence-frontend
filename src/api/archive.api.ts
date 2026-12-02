import { getEmployeeWorkQueue } from './assignments.api';
import { apiRequest, normalizePaginatedResponse } from './client';
import { getAdminEmployeeWorkQueue } from './employees.api';
import type {
  AdminEmployeeQueueItem,
  CallAttemptEntry,
  EmployeeQueueItem,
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

export interface CallArchiveQueryParams {
  search?: string;
  outcome?: string;
}

export interface CallArchiveResult<TItem extends EmployeeQueueItem = EmployeeQueueItem> {
  items: TItem[];
  total: number;
}

export const CALL_ARCHIVE_OUTCOME_FILTERS = [
  { value: '', label: 'All Contacted Outcomes' },
  { value: 'no_answer', label: 'No Answer' },
  { value: 'busy', label: 'Busy' },
  { value: 'callback', label: 'Callback Requested' },
  { value: 'voicemail', label: 'Voicemail' },
  { value: 'unreachable', label: 'Unreachable' },
  { value: 'wrong_number', label: 'Wrong Number' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'reached', label: 'Reached' },
  { value: 'interested', label: 'Interested' },
  { value: 'answered', label: 'Answered' },
] as const;

const CONTACTED_OUTCOMES = new Set([
  'no_answer',
  'busy',
  'callback',
  'callback_requested',
  'callback_required',
  'callback_scheduled',
  'voicemail',
  'unreachable',
  'wrong_number',
  'not_interested',
  'reached',
  'interested',
  'answered',
]);

export const CALLBACK_OUTCOME_ALIASES = new Set([
  'callback',
  'callback_requested',
  'callback_required',
  'callback_scheduled',
]);

function getEffectiveArchiveOutcome(item: EmployeeQueueItem): string {
  return (item.call_outcome || item.call_status || '').toLowerCase().trim();
}

function isMarketedOrCompleted(item: EmployeeQueueItem | AdminEmployeeQueueItem): boolean {
  const adminItem = item as AdminEmployeeQueueItem;
  const statusValues = [
    adminItem.status,
    adminItem.assignment_status,
    item.call_outcome,
    item.call_status,
  ]
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.toLowerCase().trim());

  return statusValues.some((v) => v === 'marketed' || v === 'completed');
}

export function isContactedNonMarketedItem(
  item: EmployeeQueueItem | AdminEmployeeQueueItem
): boolean {
  if (isMarketedOrCompleted(item)) return false;

  const outcome = getEffectiveArchiveOutcome(item);
  const hasAttempts = (item.attempt_count ?? 0) > 0 || Boolean(item.last_attempted_at);

  if (!outcome || outcome === 'pending' || outcome === 'not_called') {
    return hasAttempts;
  }

  return CONTACTED_OUTCOMES.has(outcome) || hasAttempts;
}

function sanitizeEmployeeArchiveItem(item: EmployeeQueueItem): EmployeeQueueItem {
  return {
    assignment_id: item.assignment_id,
    record_id: item.record_id,
    assigned_at: item.assigned_at ?? null,
    work_date: item.work_date ?? null,
    name: item.name ?? null,
    phone: item.phone ?? null,
    call_status: item.call_status ?? null,
    call_outcome: item.call_outcome ?? null,
    call_notes: item.call_notes ?? null,
    callback_at: item.callback_at ?? null,
    last_attempted_at: item.last_attempted_at ?? null,
    attempt_count: item.attempt_count ?? null,
    call_attempts: item.call_attempts ?? null,
  };
}

function sortArchiveItemsByRecentActivity<TItem extends EmployeeQueueItem>(
  items: TItem[]
): TItem[] {
  return [...items].sort((a, b) => {
    const aTime = a.last_attempted_at || a.callback_at || a.assigned_at || '';
    const bTime = b.last_attempted_at || b.callback_at || b.assigned_at || '';
    return bTime.localeCompare(aTime);
  });
}

export function filterCallArchiveItems<TItem extends EmployeeQueueItem>(
  items: TItem[],
  params: CallArchiveQueryParams = {}
): TItem[] {
  const query = (params.search || '').trim().toLowerCase();
  const outcomeFilter = (params.outcome || '').trim().toLowerCase();

  return items.filter((item) => {
    const outcome = getEffectiveArchiveOutcome(item);

    if (outcomeFilter) {
      if (outcomeFilter === 'callback') {
        if (!CALLBACK_OUTCOME_ALIASES.has(outcome)) return false;
      } else if (outcome !== outcomeFilter) {
        return false;
      }
    }

    if (!query) return true;

    const searchableFields = [
      item.name,
      item.phone,
      item.call_notes,
      outcome.replace(/_/g, ' '),
    ]
      .filter((val): val is string => typeof val === 'string')
      .map((val) => val.toLowerCase());

    return searchableFields.some((val) => val.includes(query));
  });
}

export async function getEmployeeCallArchive(
  params: CallArchiveQueryParams = {}
): Promise<CallArchiveResult<EmployeeQueueItem>> {
  const firstPage = await getEmployeeWorkQueue({
    page: 1,
    per_page: 100,
    sort_by: 'assigned_at',
    sort_dir: 'desc',
  });

  const collected: EmployeeQueueItem[] = [...firstPage.data];
  const lastPage = Math.max(1, firstPage.meta.last_page || 1);

  if (lastPage > 1) {
    const remainingPages = await Promise.all(
      Array.from({ length: lastPage - 1 }, (_, idx) =>
        getEmployeeWorkQueue({
          page: idx + 2,
          per_page: 100,
          sort_by: 'assigned_at',
          sort_dir: 'desc',
        })
      )
    );
    remainingPages.forEach((res) => {
      collected.push(...res.data);
    });
  }

  const archived = sortArchiveItemsByRecentActivity(
    collected
      .filter(isContactedNonMarketedItem)
      .map(sanitizeEmployeeArchiveItem)
  );
  const filtered = filterCallArchiveItems(archived, params);

  return {
    items: filtered,
    total: filtered.length,
  };
}

export async function getAdminEmployeeCallArchive(
  employeeId: number | string,
  params: CallArchiveQueryParams = {}
): Promise<CallArchiveResult<AdminEmployeeQueueItem>> {
  const firstPage = await getAdminEmployeeWorkQueue(employeeId, {
    page: 1,
    per_page: 100,
    sort_by: 'assigned_at',
    sort_dir: 'desc',
  });

  const collected: AdminEmployeeQueueItem[] = [...firstPage.data];
  const lastPage = Math.max(1, firstPage.meta.last_page || 1);

  if (lastPage > 1) {
    const remainingPages = await Promise.all(
      Array.from({ length: lastPage - 1 }, (_, idx) =>
        getAdminEmployeeWorkQueue(employeeId, {
          page: idx + 2,
          per_page: 100,
          sort_by: 'assigned_at',
          sort_dir: 'desc',
        })
      )
    );
    remainingPages.forEach((res) => {
      collected.push(...res.data);
    });
  }

  const archived = sortArchiveItemsByRecentActivity(
    collected.filter(isContactedNonMarketedItem)
  );
  const filtered = filterCallArchiveItems(archived, params);

  return {
    items: filtered,
    total: filtered.length,
  };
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

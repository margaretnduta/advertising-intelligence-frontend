import { useEffect, useId, useRef } from 'react';

export type SyncDomain =
  | 'overview'
  | 'records'
  | 'employees'
  | 'assignments'
  | 'marketing_activity'
  | 'marketed_archive'
  | 'distribution'
  | 'audit_logs'
  | 'employee_dashboard'
  | 'employee_queue'
  | 'employee_archive';

export type DataMutationType =
  | 'distribution_completed'
  | 'csv_batch_updated'
  | 'employee_updated'
  | 'call_attempt_recorded'
  | 'record_marketed';

const SYNC_EVENT_NAME = 'aiq:data-sync';

const MUTATION_DOMAIN_MAP: Record<DataMutationType, SyncDomain[]> = {
  distribution_completed: [
    'overview',
    'records',
    'employees',
    'assignments',
    'distribution',
    'audit_logs',
    'employee_dashboard',
    'employee_queue',
  ],
  csv_batch_updated: [
    'distribution',
    'records',
    'overview',
    'audit_logs',
  ],
  employee_updated: [
    'employees',
    'assignments',
    'overview',
    'distribution',
    'marketing_activity',
    'marketed_archive',
    'audit_logs',
    'employee_dashboard',
    'employee_queue',
  ],
  call_attempt_recorded: [
    'employee_queue',
    'employee_archive',
    'employee_dashboard',
    'assignments',
    'records',
    'audit_logs',
  ],
  record_marketed: [
    'employee_queue',
    'employee_archive',
    'employee_dashboard',
    'assignments',
    'overview',
    'records',
    'employees',
    'marketing_activity',
    'marketed_archive',
    'distribution',
    'audit_logs',
  ],
};

interface SyncEventDetail {
  mutation: DataMutationType;
  domains: SyncDomain[];
  sourceId?: string;
  timestamp: number;
}

export function emitDataChange(
  mutation: DataMutationType,
  sourceId?: string
): void {
  if (typeof window === 'undefined') return;
  const detail: SyncEventDetail = {
    mutation,
    domains: MUTATION_DOMAIN_MAP[mutation],
    sourceId,
    timestamp: Date.now(),
  };
  window.dispatchEvent(new CustomEvent<SyncEventDetail>(SYNC_EVENT_NAME, { detail }));
}

export interface UseSyncRefreshOptions {
  refreshOnFocus?: boolean;
  minFocusIntervalMs?: number;
  enabled?: boolean;
  sourceId?: string;
}

/**
 * Subscribes a screen to relevant domain invalidation events and a single
 * deduplicated window/tab reactivation refresh without polling loops.
 */
export function useSyncRefresh(
  domains: readonly SyncDomain[],
  onRefresh: () => void | Promise<unknown>,
  options: UseSyncRefreshOptions = {}
): string {
  const generatedId = useId();
  const {
    refreshOnFocus = true,
    minFocusIntervalMs = 15_000,
    enabled = true,
    sourceId = generatedId,
  } = options;

  const callbackRef = useRef(onRefresh);
  callbackRef.current = onRefresh;

  const domainsRef = useRef<readonly SyncDomain[]>(domains);
  domainsRef.current = domains;

  const lastTriggeredRef = useRef<number>(Date.now());
  const domainKey = domains.join('|');

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    const triggerRefresh = () => {
      lastTriggeredRef.current = Date.now();
      void callbackRef.current();
    };

    const handleSyncEvent = (event: Event) => {
      const customEvent = event as CustomEvent<SyncEventDetail>;
      const detail = customEvent.detail;
      if (!detail || !Array.isArray(detail.domains)) return;
      if (detail.sourceId && detail.sourceId === sourceId) return;

      const isRelevant = detail.domains.some((domain) =>
        domainsRef.current.includes(domain)
      );
      if (isRelevant) {
        triggerRefresh();
      }
    };

    const handleVisibilityOrFocus = () => {
      if (!refreshOnFocus) return;
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastTriggeredRef.current < minFocusIntervalMs) {
        return;
      }
      triggerRefresh();
    };

    window.addEventListener(SYNC_EVENT_NAME, handleSyncEvent);
    if (refreshOnFocus) {
      window.addEventListener('focus', handleVisibilityOrFocus);
      document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    }

    return () => {
      window.removeEventListener(SYNC_EVENT_NAME, handleSyncEvent);
      if (refreshOnFocus) {
        window.removeEventListener('focus', handleVisibilityOrFocus);
        document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      }
    };
  }, [enabled, refreshOnFocus, minFocusIntervalMs, domainKey, sourceId]);

  return sourceId;
}

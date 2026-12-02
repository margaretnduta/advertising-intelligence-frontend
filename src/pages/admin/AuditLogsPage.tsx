import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, FileSearch, Search, X } from 'lucide-react';
import { getAuditLogs } from '../../api/audit.api';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/shared/StatePanels';
import { Pagination } from '../../components/tables/Pagination';
import { useDebounce } from '../../hooks/useDebounce';
import type { AuditLogEntry, PaginationMeta } from '../../types';
import { useSyncRefresh } from '../../utils/dataSync';
import { formatNairobiDateTime } from '../../utils/formatters';

const REDACTED_KEYS = new Set([
  'password',
  'token',
  'secret',
  'api_key',
  'authorization',
  'access_token',
]);

function getSafeEntries(details: AuditLogEntry['details']): Array<[string, string]> {
  if (!details || typeof details !== 'object') return [];
  return Object.entries(details)
    .filter(([key]) => !REDACTED_KEYS.has(key.toLowerCase()))
    .map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)]);
}

function formatSafeDetails(details: AuditLogEntry['details']): string {
  if (!details) return '—';
  if (typeof details === 'string') return details;
  try {
    const entries = getSafeEntries(details);
    if (entries.length === 0) return '—';
    return entries.map(([k, v]) => `${k}: ${v}`).join(' · ');
  } catch {
    return '—';
  }
}

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [entityType, setEntityType] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const requestSeqRef = useRef(0);

  const loadLogs = useCallback(async () => {
    const requestId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await getAuditLogs({
        search: debouncedSearch || undefined,
        entity_type: entityType || undefined,
        action: actionFilter || undefined,
        page,
        per_page: 20,
      });
      if (requestId !== requestSeqRef.current) return;
      setLogs(result.data);
      setMeta(result.meta);
    } catch (err) {
      if (requestId !== requestSeqRef.current) return;
      setError(err);
    } finally {
      if (requestId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [debouncedSearch, entityType, actionFilter, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useSyncRefresh(['audit_logs'], loadLogs);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, entityType, actionFilter]);

  const hasFilters = Boolean(search || actionFilter || entityType);

  const clearFilters = () => {
    setSearch('');
    setActionFilter('');
    setEntityType('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
          Audit Logs
        </h2>
        <p className="text-[13.5px] text-[#718096] mt-0.5">
          Security and operational activity log recorded in East Africa Time.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E5EAF2] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search actor, entity, or details..."
                aria-label="Search audit logs"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF]"
              />
            </div>

            <input
              type="text"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              placeholder="Filter by action..."
              aria-label="Filter by action"
              className="h-10 px-3.5 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF]"
            />

            <input
              type="text"
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              placeholder="Filter by entity type..."
              aria-label="Filter by entity type"
              className="h-10 px-3.5 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF]"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[12px] font-medium text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>

        {loading ? (
          <TableSkeleton rows={7} columns={6} />
        ) : error ? (
          <div className="p-5">
            <ErrorState
              error={error}
              onRetry={loadLogs}
            />
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            icon={<FileSearch className="w-5 h-5" />}
            title={hasFilters ? 'No matching audit events' : 'No audit events logged'}
            description={
              hasFilters
                ? 'No audit events match your current search, action, or entity filters.'
                : 'Administrative and employee actions will appear here once recorded.'
            }
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                >
                  Clear filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                    <th className="py-3 px-5">Actor</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Entity</th>
                    <th className="py-3 px-4">Date &amp; Time (EAT)</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-5 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF2] text-[13px]">
                  {logs.map((entry) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-[#F4F7FF]/50 transition-colors"
                    >
                      <td className="py-3 px-5 whitespace-nowrap">
                        <span className="font-medium text-[#17243A]">
                          {entry.actor_name}
                        </span>
                        {entry.actor_role && (
                          <span className="block text-[11.5px] text-[#718096] capitalize">
                            {entry.actor_role}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#3979EF] whitespace-nowrap">
                        {entry.action}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="text-[#17243A]">{entry.entity_type}</span>
                        <span className="text-[#718096] font-mono ml-1.5 tabular-nums">
                          #{entry.entity_identifier}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#526075] tabular-nums whitespace-nowrap">
                        {formatNairobiDateTime(entry.created_at)}
                      </td>
                      <td className="py-3 px-4 text-[#526075] max-w-xs truncate">
                        {formatSafeDetails(entry.details)}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(entry)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#718096]" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </div>

      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#17243A]/30 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Audit Log Entry Details"
        >
          <div
            className="fixed inset-0"
            onClick={() => setSelectedLog(null)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-full max-w-lg bg-white h-full border-l border-[#E5EAF2] shadow-2xl flex flex-col">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E5EAF2]">
              <div>
                <h3 className="font-display text-[17px] font-semibold text-[#17243A]">
                  Audit Event Details
                </h3>
                <p className="text-[12.5px] font-mono text-[#718096] mt-0.5">
                  #{selectedLog.id} · {selectedLog.action}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Close audit log drawer"
                className="p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <dl className="divide-y divide-[#E5EAF2] text-[13.5px]">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#718096]">Actor</dt>
                  <dd className="font-medium text-[#17243A]">{selectedLog.actor_name}</dd>
                </div>
                {selectedLog.actor_role && (
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#718096]">Actor Role</dt>
                    <dd className="text-[#17243A] capitalize">{selectedLog.actor_role}</dd>
                  </div>
                )}
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#718096]">Entity</dt>
                  <dd className="font-mono text-[#17243A]">
                    {selectedLog.entity_type} #{selectedLog.entity_identifier}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#718096]">Date &amp; Time (EAT)</dt>
                  <dd className="text-[#17243A] tabular-nums">
                    {formatNairobiDateTime(selectedLog.created_at)}
                  </dd>
                </div>
              </dl>

              <div>
                <h4 className="text-[13px] font-semibold text-[#17243A] mb-2">
                  Event Metadata
                </h4>
                {typeof selectedLog.details === 'string' ? (
                  <p className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-4 text-[13px] text-[#17243A] break-words">
                    {selectedLog.details}
                  </p>
                ) : getSafeEntries(selectedLog.details).length === 0 ? (
                  <p className="text-[13px] text-[#718096]">No additional metadata recorded.</p>
                ) : (
                  <dl className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] divide-y divide-[#E5EAF2] px-4">
                    {getSafeEntries(selectedLog.details).map(([k, v]) => (
                      <div key={k} className="py-2.5 flex justify-between gap-4 text-[12.5px]">
                        <dt className="font-mono text-[#718096]">{k}</dt>
                        <dd className="text-[#17243A] text-right break-all">{v}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  ListTodo,
  Phone,
  PhoneCall,
  PhoneOff,
  Search,
} from 'lucide-react';
import {
  getEmployeeWorkQueue,
  markAssignmentMarketed,
  recordEmployeeCallAttempt,
} from '../../api/assignments.api';
import {
  getAdminEmployeeWorkQueue,
  markAdminEmployeeAssignmentMarketed,
  recordAdminEmployeeCallAttempt,
} from '../../api/employees.api';
import { ConfirmMarketedModal } from '../../components/modals/ConfirmMarketedModal';
import { RecordCallAttemptModal } from '../../components/modals/RecordCallAttemptModal';
import { RecordDetailsDrawer } from '../../components/modals/RecordDetailsDrawer';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/shared/StatePanels';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { Pagination } from '../../components/tables/Pagination';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import type {
  AdminEmployeeQueueItem,
  EmployeeQueueItem,
  IntelligenceRecord,
  PaginationMeta,
  RecordCallAttemptPayload,
} from '../../types';
import {
  buildTelHref,
  formatAmount,
  formatNairobiDateTime,
  formatNumber,
} from '../../utils/formatters';

export interface EmployeeWorkQueuePageProps {
  employeeId?: number | string;
  employeeName?: string;
  onQueueUpdated?: () => void;
  embedded?: boolean;
}

function toIntelligenceRecord(
  item: EmployeeQueueItem | AdminEmployeeQueueItem,
  isAdminScoped: boolean,
  employeeId?: number | string,
  employeeName?: string
): IntelligenceRecord {
  const base: IntelligenceRecord = {
    id: item.record_id,
    name: item.name,
    phone: item.phone,
    assignment_status: 'assigned',
    call_status: item.call_status,
    call_outcome: item.call_outcome,
    call_notes: item.call_notes,
    callback_at: item.callback_at,
    last_attempted_at: item.last_attempted_at,
    attempt_count: item.attempt_count,
    call_attempts: item.call_attempts,
  };

  if (!isAdminScoped) {
    return base;
  }

  const adminItem = item as AdminEmployeeQueueItem;
  return {
    ...base,
    transaction_timestamp: adminItem.transaction_timestamp,
    amount: adminItem.amount,
    ref_no: adminItem.ref_no,
    sent_on: adminItem.sent_on,
    status: adminItem.status || 'pending',
    amount_group: adminItem.amount_group,
    source_type: adminItem.source_type,
    cluster: adminItem.cluster,
    source_status: adminItem.source_status,
    import_date: adminItem.import_date,
    assigned_employee:
      employeeName && employeeId !== undefined
        ? { id: Number(employeeId), name: employeeName }
        : undefined,
  };
}

function getNormalizedCallBadge(item: EmployeeQueueItem): string {
  const raw = item.call_outcome || item.call_status;
  if (!raw || raw.toLowerCase().trim() === 'pending') {
    return 'not_called';
  }
  return raw;
}

export function EmployeeWorkQueuePage({
  employeeId,
  employeeName,
  onQueueUpdated,
  embedded = false,
}: EmployeeWorkQueuePageProps = {}) {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const isAdminScoped = Boolean(
    isAdmin && employeeId !== undefined && employeeId !== null
  );

  const [items, setItems] = useState<Array<EmployeeQueueItem | AdminEmployeeQueueItem>>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [clusterFilter, setClusterFilter] = useState('');
  const [amountGroupFilter, setAmountGroupFilter] = useState('');
  const [sortBy, setSortBy] = useState('assigned_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [groupByCluster, setGroupByCluster] = useState(false);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [inspectedItem, setInspectedItem] = useState<
    EmployeeQueueItem | AdminEmployeeQueueItem | null
  >(null);

  const [callAttemptItem, setCallAttemptItem] = useState<
    EmployeeQueueItem | AdminEmployeeQueueItem | null
  >(null);
  const [callSubmitting, setCallSubmitting] = useState(false);
  const [callError, setCallError] = useState<unknown>(null);

  const [confirmItem, setConfirmItem] = useState<
    EmployeeQueueItem | AdminEmployeeQueueItem | null
  >(null);
  const [markingSubmitting, setMarkingSubmitting] = useState(false);
  const [markingError, setMarkingError] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    const query = isAdminScoped
      ? {
          search: debouncedSearch || undefined,
          cluster: clusterFilter || undefined,
          amount_group: amountGroupFilter || undefined,
          sort_by: sortBy,
          sort_dir: sortDir,
          page,
          per_page: 20,
        }
      : {
          search: debouncedSearch || undefined,
          sort_by: sortBy === 'name' ? 'name' : 'assigned_at',
          sort_dir: sortDir,
          page,
          per_page: 20,
        };

    try {
      const result =
        isAdminScoped && employeeId !== undefined
          ? await getAdminEmployeeWorkQueue(employeeId, query)
          : await getEmployeeWorkQueue(query);
      const nextItems = result.data;
      setItems(nextItems);
      setMeta(result.meta);
      setInspectedItem((prev) =>
        prev
          ? nextItems.find((i) => i.assignment_id === prev.assignment_id) || null
          : null
      );
      return nextItems;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [
    isAdminScoped,
    employeeId,
    debouncedSearch,
    clusterFilter,
    amountGroupFilter,
    sortBy,
    sortDir,
    page,
  ]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, clusterFilter, amountGroupFilter]);

  const adminItems = useMemo(
    () => (isAdminScoped ? (items as AdminEmployeeQueueItem[]) : []),
    [isAdminScoped, items]
  );

  const clusters = useMemo(() => {
    if (!isAdminScoped) return [];
    const set = new Set<string>();
    adminItems.forEach((item) => {
      if (item.cluster) set.add(item.cluster);
    });
    return Array.from(set);
  }, [isAdminScoped, adminItems]);

  const amountGroups = useMemo(() => {
    if (!isAdminScoped) return [];
    const set = new Set<string>();
    adminItems.forEach((item) => {
      if (item.amount_group) set.add(item.amount_group);
    });
    return Array.from(set);
  }, [isAdminScoped, adminItems]);

  const hasClusters = isAdminScoped && clusters.length > 0;

  const groupedItems = useMemo(() => {
    if (!isAdminScoped || !groupByCluster || !hasClusters) {
      return [{ clusterName: null as string | null, records: adminItems }];
    }
    const groups = new Map<string, AdminEmployeeQueueItem[]>();
    adminItems.forEach((item) => {
      const key = item.cluster || 'Unclustered';
      const existing = groups.get(key) || [];
      existing.push(item);
      groups.set(key, existing);
    });
    return Array.from(groups.entries()).map(([clusterName, records]) => ({
      clusterName,
      records,
    }));
  }, [isAdminScoped, groupByCluster, hasClusters, adminItems]);

  const toggleExpand = (key: string) => {
    setExpandedIds((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleConfirmMarketed = async () => {
    if (!confirmItem || markingSubmitting) return;
    setMarkingSubmitting(true);
    setMarkingError(null);

    try {
      const res =
        isAdminScoped && employeeId !== undefined
          ? await markAdminEmployeeAssignmentMarketed(
              employeeId,
              confirmItem.assignment_id
            )
          : await markAssignmentMarketed(confirmItem.assignment_id);

      const removedId = confirmItem.assignment_id;

      setItems((prev) => prev.filter((item) => item.assignment_id !== removedId));
      setMeta((prev) => ({
        ...prev,
        total:
          res.pending_count !== undefined
            ? res.pending_count
            : Math.max(0, prev.total - 1),
      }));

      showToast({
        variant: 'success',
        title: 'Record marked as marketed',
        description: isAdminScoped
          ? `${confirmItem.name || 'Customer record'} has been archived and removed from ${employeeName || "the employee"}'s pending queue.`
          : `${confirmItem.name || 'Customer record'} has been removed from your pending queue.`,
      });

      setConfirmItem(null);
      await loadQueue();
      onQueueUpdated?.();
    } catch (err) {
      setMarkingError(
        err instanceof Error
          ? err.message
          : 'Unable to confirm marketed status. Please retry.'
      );
    } finally {
      setMarkingSubmitting(false);
    }
  };

  const handleRecordCallAttempt = async (payload: RecordCallAttemptPayload) => {
    if (!callAttemptItem || callSubmitting) return;
    setCallSubmitting(true);
    setCallError(null);

    const targetAssignmentId = callAttemptItem.assignment_id;
    const customerLabel = callAttemptItem.name || `Customer #${callAttemptItem.record_id}`;

    try {
      const response =
        isAdminScoped && employeeId !== undefined
          ? await recordAdminEmployeeCallAttempt(
              employeeId,
              targetAssignmentId,
              payload
            )
          : await recordEmployeeCallAttempt(targetAssignmentId, payload);

      const refreshed = await loadQueue();

      // If backend returned an updated assignment/attempt directly and queue reload didn't include it yet, merge safely
      if (refreshed && response.call_attempt) {
        setItems((prev) =>
          prev.map((entry) => {
            if (entry.assignment_id !== targetAssignmentId) return entry;
            const existingAttempts = Array.isArray(entry.call_attempts)
              ? entry.call_attempts
              : [];
            const hasReturnedAttempt =
              response.call_attempt?.id !== undefined &&
              existingAttempts.some((a) => a.id === response.call_attempt?.id);

            return {
              ...entry,
              call_outcome: response.assignment?.call_outcome ?? entry.call_outcome ?? payload.outcome,
              call_notes: response.assignment?.call_notes ?? entry.call_notes ?? payload.notes ?? entry.call_notes,
              callback_at:
                response.assignment?.callback_at !== undefined
                  ? response.assignment.callback_at
                  : payload.callback_at ?? entry.callback_at,
              last_attempted_at:
                response.assignment?.last_attempted_at ??
                response.call_attempt?.attempted_at ??
                entry.last_attempted_at,
              attempt_count:
                response.assignment?.attempt_count ??
                entry.attempt_count ??
                existingAttempts.length + (hasReturnedAttempt ? 0 : 1),
              call_attempts: hasReturnedAttempt
                ? existingAttempts
                : [response.call_attempt!, ...existingAttempts],
            };
          })
        );
      }

      showToast({
        variant: 'success',
        title: 'Call attempt recorded',
        description: `Logged call outcome for ${customerLabel}.`,
      });

      setCallAttemptItem(null);
      onQueueUpdated?.();
    } catch (err) {
      setCallError(err);
    } finally {
      setCallSubmitting(false);
    }
  };

  const renderCallButton = (phone?: string | null) => {
    const telHref = buildTelHref(phone);
    if (!telHref) {
      return (
        <span
          title="Phone number unavailable"
          aria-label="Phone number unavailable"
          className="w-9 h-9 rounded-xl border border-[#E5EAF2] bg-[#F8FAFC] text-[#94A3B8] inline-flex items-center justify-center"
        >
          <PhoneOff className="w-4 h-4" />
        </span>
      );
    }

    return (
      <a
        href={telHref}
        aria-label="Call customer"
        title="Call customer"
        className="w-9 h-9 rounded-xl border border-[#3979EF]/30 bg-[#F4F7FF] text-[#3979EF] hover:bg-[#3979EF] hover:text-white inline-flex items-center justify-center transition-colors"
      >
        <Phone className="w-4 h-4" />
      </a>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          {embedded ? (
            <h3 className="font-display text-[18px] font-semibold text-[#17243A]">
              Employee Work Queue
            </h3>
          ) : (
            <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
              {isAdminScoped ? `${employeeName || 'Employee'} Work Queue` : 'My Work Queue'}
            </h2>
          )}
          <p className="text-[13.5px] text-[#718096] mt-0.5">
            {isAdminScoped
              ? `Pending intelligence records assigned to ${employeeName || 'this employee'}. Confirm each record as MARKETED once outreach is complete.`
              : 'Your active customer assignments (up to 5 active records). Callbacks stay in your queue until marked as MARKETED.'}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#E5EAF2] px-4 py-2.5 flex items-center gap-3 self-start sm:self-auto">
          <span className="text-[12.5px] text-[#718096]">Active Queue</span>
          <span className="font-mono text-[17px] font-semibold text-[#3979EF] tabular-nums">
            {formatNumber(meta.total)}
          </span>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white rounded-2xl border border-[#E5EAF2] p-4 sm:p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] space-y-3">
        {isAdminScoped ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, phone, reference..."
                aria-label="Search work queue"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF]"
              />
            </div>

            <select
              value={amountGroupFilter}
              onChange={(e) => setAmountGroupFilter(e.target.value)}
              aria-label="Filter by amount group"
              className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
            >
              <option value="">All Amount Groups</option>
              {amountGroups.map((grp) => (
                <option key={grp} value={grp}>
                  {grp}
                </option>
              ))}
            </select>

            <select
              value={clusterFilter}
              onChange={(e) => setClusterFilter(e.target.value)}
              aria-label="Filter by cluster"
              className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
            >
              <option value="">All Clusters</option>
              {clusters.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <select
                value={`${sortBy}:${sortDir}`}
                onChange={(e) => {
                  const [field, dir] = e.target.value.split(':');
                  setSortBy(field);
                  setSortDir((dir as 'asc' | 'desc') || 'desc');
                }}
                aria-label="Sort work queue"
                className="flex-1 h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
              >
                <option value="assigned_at:desc">Newest Assigned</option>
                <option value="sent_on:desc">Latest Sent Date</option>
                <option value="amount:desc">Highest Amount</option>
                <option value="amount:asc">Lowest Amount</option>
                <option value="name:asc">Name (A–Z)</option>
              </select>

              {hasClusters && (
                <button
                  type="button"
                  onClick={() => setGroupByCluster((prev) => !prev)}
                  title="Group records by cluster"
                  className={`h-10 px-3 rounded-xl border text-[12.5px] font-medium inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer ${
                    groupByCluster
                      ? 'bg-[#F4F7FF] border-[#3979EF] text-[#3979EF]'
                      : 'bg-white border-[#E5EAF2] text-[#526075] hover:bg-[#F4F7FF]'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span className="hidden xl:inline">Clusters</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer name or phone..."
                aria-label="Search work queue"
                className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF]"
              />
            </div>

            <select
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [field, dir] = e.target.value.split(':');
                setSortBy(field === 'name' ? 'name' : 'assigned_at');
                setSortDir((dir as 'asc' | 'desc') || 'desc');
              }}
              aria-label="Sort work queue"
              className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF] sm:w-52"
            >
              <option value="assigned_at:desc">Newest Assigned</option>
              <option value="assigned_at:asc">Oldest Assigned</option>
              <option value="name:asc">Customer Name (A–Z)</option>
              <option value="name:desc">Customer Name (Z–A)</option>
            </select>
          </div>
        )}
      </div>

      {/* Queue List */}
      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : error ? (
          <div className="p-5">
            <ErrorState error={error} onRetry={loadQueue} />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ListTodo className="w-5 h-5" />}
            title={
              isAdminScoped
                ? 'No pending records in this work queue'
                : 'No pending records in your queue'
            }
            description={
              debouncedSearch || (isAdminScoped && (clusterFilter || amountGroupFilter))
                ? 'No pending assignments match the current search or filter criteria.'
                : isAdminScoped
                  ? 'This employee has completed all assigned records, or no new records have been distributed yet.'
                  : 'You have completed all currently assigned records. New eligible records will appear here automatically once allocated.'
            }
          />
        ) : isAdminScoped ? (
          <>
            <div className="divide-y divide-[#E5EAF2]">
              {groupedItems.map((group) => (
                <div key={group.clusterName || 'ungrouped'}>
                  {group.clusterName && (
                    <div className="px-5 py-2.5 bg-[#F4F7FF] border-b border-[#E5EAF2] flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-[#17243A]">
                        Cluster: {group.clusterName}
                      </span>
                      <span className="text-[12px] text-[#718096] tabular-nums">
                        {group.records.length}{' '}
                        {group.records.length === 1 ? 'record' : 'records'}
                      </span>
                    </div>
                  )}

                  <div className="divide-y divide-[#E5EAF2]">
                    {group.records.map((item) => {
                      const key = String(item.assignment_id);
                      const isExpanded = Boolean(expandedIds[key]);

                      return (
                        <div
                          key={key}
                          className="p-4 sm:px-6 sm:py-4 hover:bg-[#F4F7FF]/40 transition-colors"
                        >
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1 min-w-0">
                              <div className="min-w-0">
                                <p className="text-[14.5px] font-semibold text-[#17243A] truncate">
                                  {item.name || 'Unnamed Record'}
                                </p>
                                <p className="font-mono text-[13px] text-[#3979EF] tabular-nums mt-0.5">
                                  {item.phone || '—'}
                                </p>
                              </div>

                              <div>
                                <span className="block text-[11px] text-[#718096]">
                                  Amount &amp; Group
                                </span>
                                <p className="font-mono text-[14px] font-semibold text-[#17243A] tabular-nums mt-0.5">
                                  {formatAmount(item.amount)}
                                  {item.amount_group && (
                                    <span className="font-sans text-[12px] font-normal text-[#718096] ml-1.5">
                                      · {item.amount_group}
                                    </span>
                                  )}
                                </p>
                              </div>

                              <div className="min-w-0">
                                <span className="block text-[11px] text-[#718096]">
                                  Reference &amp; Timestamp
                                </span>
                                <p className="font-mono text-[12.5px] text-[#17243A] tabular-nums truncate mt-0.5">
                                  {item.ref_no || '—'}
                                </p>
                                <p className="text-[11.5px] text-[#718096] tabular-nums">
                                  {formatNairobiDateTime(
                                    item.transaction_timestamp || item.sent_on
                                  )}
                                </p>
                              </div>

                              <div className="flex items-center lg:justify-start">
                                <StatusBadge status={item.status || 'pending'} />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => toggleExpand(key)}
                                aria-expanded={isExpanded}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#526075] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                              >
                                <span>Summary</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setInspectedItem(item)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-[#718096]" />
                                <span>Details</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setCallError(null);
                                  setCallAttemptItem(item);
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#3979EF]/30 bg-[#F4F7FF] text-[12.5px] font-semibold text-[#3979EF] hover:bg-[#3979EF] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                <span>Log Call</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setMarkingError(null);
                                  setConfirmItem(item);
                                }}
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[12.5px] font-semibold tracking-wide hover:bg-[#2C67D6] transition-colors whitespace-nowrap cursor-pointer min-h-[40px]"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>MARK AS MARKETED</span>
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="mt-4 pt-3.5 border-t border-[#E5EAF2] grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12.5px]">
                              <div>
                                <span className="block text-[#718096]">Assignment ID</span>
                                <span className="font-mono text-[#17243A] tabular-nums">
                                  #{item.assignment_id}
                                </span>
                              </div>
                              <div>
                                <span className="block text-[#718096]">Cluster</span>
                                <span className="text-[#17243A]">{item.cluster || '—'}</span>
                              </div>
                              <div>
                                <span className="block text-[#718096]">Source Type</span>
                                <span className="text-[#17243A]">{item.source_type || '—'}</span>
                              </div>
                              <div>
                                <span className="block text-[#718096]">Assigned At (EAT)</span>
                                <span className="text-[#17243A] tabular-nums">
                                  {formatNairobiDateTime(item.assigned_at || item.import_date)}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        ) : (
          <>
            {/* Employee Operational Table (Desktop & Tablet) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                    <th className="py-3 px-5">Customer</th>
                    <th className="py-3 px-3 text-center">Call</th>
                    <th className="py-3 px-4">Call Status</th>
                    <th className="py-3 px-4">Last Attempt</th>
                    <th className="py-3 px-4">Callback</th>
                    <th className="py-3 px-4">Notes &amp; Takeaways</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                  {items.map((item) => {
                    const key = String(item.assignment_id);
                    const isExpanded = Boolean(expandedIds[key]);
                    const callBadge = getNormalizedCallBadge(item);

                    return (
                      <React.Fragment key={key}>
                        <tr className="hover:bg-[#F4F7FF]/40 transition-colors align-top">
                          <td className="py-3.5 px-5 min-w-[170px]">
                            <p className="font-semibold text-[#17243A]">
                              {item.name || 'Unnamed Customer'}
                            </p>
                            {item.phone && buildTelHref(item.phone) && (
                              <a
                                href={buildTelHref(item.phone)!}
                                className="block font-mono text-[12.5px] text-[#3979EF] hover:underline tabular-nums mt-0.5"
                              >
                                {item.phone}
                              </a>
                            )}
                            <p className="text-[11.5px] text-[#718096] tabular-nums mt-0.5">
                              Assigned{' '}
                              {formatNairobiDateTime(
                                item.assigned_at || item.work_date
                              )}
                            </p>
                          </td>

                          <td className="py-3.5 px-3 text-center">
                            <div className="flex justify-center">
                              {renderCallButton(item.phone)}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <StatusBadge status={callBadge} />
                            {item.attempt_count !== undefined &&
                              item.attempt_count !== null &&
                              item.attempt_count > 0 && (
                                <span className="block text-[11.5px] text-[#718096] mt-1 tabular-nums">
                                  {item.attempt_count}{' '}
                                  {item.attempt_count === 1 ? 'attempt' : 'attempts'}
                                </span>
                              )}
                          </td>

                          <td className="py-3.5 px-4 text-[12.5px] whitespace-nowrap">
                            {item.last_attempted_at ? (
                              <span className="text-[#17243A] tabular-nums">
                                {formatNairobiDateTime(item.last_attempted_at)}
                              </span>
                            ) : (
                              <span className="text-[#718096]">No attempts yet</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-[12.5px] whitespace-nowrap">
                            {item.callback_at ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFBEB] border border-[#E5A43B]/30 text-[#B45309] font-medium tabular-nums">
                                <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                                <span>{formatNairobiDateTime(item.callback_at)}</span>
                              </span>
                            ) : (
                              <span className="text-[#718096]">None scheduled</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 max-w-[260px]">
                            {item.call_notes ? (
                              <p className="text-[13px] text-[#17243A] line-clamp-2 leading-relaxed">
                                {item.call_notes}
                              </p>
                            ) : (
                              <span className="text-[12.5px] text-[#718096] italic">
                                No notes recorded yet
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-5">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => toggleExpand(key)}
                                aria-expanded={isExpanded}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#526075] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                              >
                                <span>Summary</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setInspectedItem(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-[#718096]" />
                                <span>Details</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setCallError(null);
                                  setCallAttemptItem(item);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[#3979EF]/30 bg-[#F4F7FF] text-[12px] font-semibold text-[#3979EF] hover:bg-[#3979EF] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                <span>Log Call</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setMarkingError(null);
                                  setConfirmItem(item);
                                }}
                                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#3979EF] text-white text-[12px] font-semibold tracking-wide hover:bg-[#2C67D6] transition-colors whitespace-nowrap cursor-pointer min-h-[36px]"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>MARK AS MARKETED</span>
                              </button>
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-[#F4F7FF]/50">
                            <td colSpan={7} className="px-6 py-4">
                              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-[12.5px]">
                                <div>
                                  <span className="block text-[#718096]">
                                    Assignment ID
                                  </span>
                                  <span className="font-mono text-[#17243A] tabular-nums">
                                    #{item.assignment_id}
                                  </span>
                                </div>
                                <div>
                                  <span className="block text-[#718096]">
                                    Call Attempts
                                  </span>
                                  <span className="font-mono text-[#17243A] tabular-nums">
                                    {formatNumber(item.attempt_count ?? 0)}
                                  </span>
                                </div>
                                <div>
                                  <span className="block text-[#718096]">
                                    Last Call Attempt
                                  </span>
                                  <span className="text-[#17243A] tabular-nums">
                                    {item.last_attempted_at
                                      ? formatNairobiDateTime(item.last_attempted_at)
                                      : 'No attempts yet'}
                                  </span>
                                </div>
                                <div>
                                  <span className="block text-[#718096]">
                                    Callback Scheduled
                                  </span>
                                  <span className="text-[#17243A] tabular-nums">
                                    {item.callback_at
                                      ? formatNairobiDateTime(item.callback_at)
                                      : 'None scheduled'}
                                  </span>
                                </div>
                                <div className="sm:col-span-4 pt-2 border-t border-[#E5EAF2]">
                                  <span className="block text-[#718096] mb-1">
                                    Operational Notes &amp; Key Takeaways
                                  </span>
                                  <p className="text-[#17243A] leading-relaxed whitespace-pre-wrap">
                                    {item.call_notes || 'No notes recorded yet.'}
                                  </p>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Employee Operational Cards (Mobile) */}
            <div className="md:hidden divide-y divide-[#E5EAF2]">
              {items.map((item) => {
                const key = String(item.assignment_id);
                const isExpanded = Boolean(expandedIds[key]);
                const callBadge = getNormalizedCallBadge(item);

                return (
                  <div key={key} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[#17243A] truncate">
                          {item.name || 'Unnamed Customer'}
                        </p>
                        {item.phone && buildTelHref(item.phone) && (
                          <a
                            href={buildTelHref(item.phone)!}
                            className="block font-mono text-[12.5px] text-[#3979EF] hover:underline tabular-nums mt-0.5"
                          >
                            {item.phone}
                          </a>
                        )}
                        <p className="text-[12px] text-[#718096] tabular-nums mt-0.5">
                          Assigned{' '}
                          {formatNairobiDateTime(item.assigned_at || item.work_date)}
                        </p>
                      </div>
                      {renderCallButton(item.phone)}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={callBadge} />
                      {item.callback_at && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#FFFBEB] border border-[#E5A43B]/30 text-[12px] font-medium text-[#B45309] tabular-nums">
                          <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                          <span>{formatNairobiDateTime(item.callback_at)}</span>
                        </span>
                      )}
                    </div>

                    <div className="text-[12.5px] space-y-1">
                      <p className="text-[#718096] tabular-nums">
                        Last attempt:{' '}
                        <span className="text-[#17243A]">
                          {item.last_attempted_at
                            ? formatNairobiDateTime(item.last_attempted_at)
                            : 'No attempts yet'}
                        </span>
                      </p>
                      <p className="text-[#17243A] leading-relaxed">
                        {item.call_notes || (
                          <span className="text-[#718096] italic">
                            No notes recorded yet
                          </span>
                        )}
                      </p>
                    </div>

                    {isExpanded && (
                      <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3 grid grid-cols-2 gap-2.5 text-[12px]">
                        <div>
                          <span className="block text-[#718096]">Assignment ID</span>
                          <span className="font-mono text-[#17243A]">
                            #{item.assignment_id}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[#718096]">Attempts</span>
                          <span className="font-mono text-[#17243A]">
                            {formatNumber(item.attempt_count ?? 0)}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => toggleExpand(key)}
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#526075]"
                      >
                        <span>Summary</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setInspectedItem(item)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#17243A]"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#718096]" />
                        <span>Details</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCallError(null);
                          setCallAttemptItem(item);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#3979EF]/30 bg-[#F4F7FF] text-[12px] font-semibold text-[#3979EF]"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Log Call</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setMarkingError(null);
                          setConfirmItem(item);
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3979EF] text-white text-[12px] font-semibold"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>MARK AS MARKETED</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </div>

      <RecordDetailsDrawer
        record={
          inspectedItem
            ? toIntelligenceRecord(
                inspectedItem,
                isAdminScoped,
                employeeId,
                employeeName
              )
            : null
        }
        title={isAdminScoped ? 'Intelligence Record Details' : 'Customer Record Details'}
        subtitle={
          inspectedItem
            ? `Assignment #${inspectedItem.assignment_id} · Assigned ${formatNairobiDateTime(
                inspectedItem.assigned_at || inspectedItem.work_date
              )}`
            : undefined
        }
        showSensitiveFields={isAdminScoped}
        onRecordCallAttempt={
          inspectedItem
            ? () => {
                setCallError(null);
                setCallAttemptItem(inspectedItem);
              }
            : undefined
        }
        extraRows={
          inspectedItem
            ? [
                {
                  label: 'Assignment ID',
                  value: (
                    <span className="font-mono tabular-nums">
                      #{inspectedItem.assignment_id}
                    </span>
                  ),
                },
                {
                  label: 'Assigned At (EAT)',
                  value: formatNairobiDateTime(
                    inspectedItem.assigned_at || inspectedItem.work_date
                  ),
                },
              ]
            : undefined
        }
        onClose={() => setInspectedItem(null)}
      />

      <RecordCallAttemptModal
        item={callAttemptItem}
        submitting={callSubmitting}
        error={callError}
        onCancel={() => {
          if (!callSubmitting) {
            setCallAttemptItem(null);
            setCallError(null);
          }
        }}
        onSubmit={handleRecordCallAttempt}
      />

      <ConfirmMarketedModal
        item={confirmItem}
        isAdminScoped={isAdminScoped}
        submitting={markingSubmitting}
        error={markingError}
        onCancel={() => {
          if (!markingSubmitting) {
            setConfirmItem(null);
            setMarkingError(null);
          }
        }}
        onConfirm={handleConfirmMarketed}
      />
    </div>
  );
}

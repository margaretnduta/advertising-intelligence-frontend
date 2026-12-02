import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Eye,
  History,
  Info,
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
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import type {
  AdminEmployeeQueueItem,
  EmployeeQueueItem,
  IntelligenceRecord,
  RecordCallAttemptPayload,
} from '../../types';
import {
  buildTelHref,
  formatCallStatusLabel,
  formatNairobiDateTime,
  formatNumber,
} from '../../utils/formatters';

export interface EmployeeCallArchivePageProps {
  employeeId?: number | string;
  employeeName?: string;
  onQueueUpdated?: () => void;
}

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

const CALLBACK_OUTCOME_ALIASES = new Set([
  'callback',
  'callback_requested',
  'callback_required',
  'callback_scheduled',
]);

const ARCHIVE_OUTCOME_FILTERS = [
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

function getEffectiveOutcome(item: EmployeeQueueItem): string {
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

function isContactedNonMarketedItem(
  item: EmployeeQueueItem | AdminEmployeeQueueItem
): boolean {
  if (isMarketedOrCompleted(item)) return false;

  const outcome = getEffectiveOutcome(item);
  const hasAttempts = (item.attempt_count ?? 0) > 0 || Boolean(item.last_attempted_at);

  if (!outcome || outcome === 'pending' || outcome === 'not_called') {
    return hasAttempts;
  }

  return CONTACTED_OUTCOMES.has(outcome) || hasAttempts;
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

export function EmployeeCallArchivePage({
  employeeId,
  employeeName,
  onQueueUpdated,
}: EmployeeCallArchivePageProps = {}) {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const isAdminScoped = Boolean(
    isAdmin && employeeId !== undefined && employeeId !== null
  );

  const [items, setItems] = useState<Array<EmployeeQueueItem | AdminEmployeeQueueItem>>([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [outcomeFilter, setOutcomeFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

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

  const loadArchiveSource = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const firstPage =
        isAdminScoped && employeeId !== undefined
          ? await getAdminEmployeeWorkQueue(employeeId, {
              page: 1,
              per_page: 100,
              sort_by: 'assigned_at',
              sort_dir: 'desc',
            })
          : await getEmployeeWorkQueue({
              page: 1,
              per_page: 100,
              sort_by: 'assigned_at',
              sort_dir: 'desc',
            });

      const collected: Array<EmployeeQueueItem | AdminEmployeeQueueItem> = [
        ...firstPage.data,
      ];
      const lastPage = Math.max(1, firstPage.meta.last_page || 1);

      if (lastPage > 1) {
        const remainingPages = await Promise.all(
          Array.from({ length: lastPage - 1 }, (_, idx) => {
            const pageNum = idx + 2;
            return isAdminScoped && employeeId !== undefined
              ? getAdminEmployeeWorkQueue(employeeId, {
                  page: pageNum,
                  per_page: 100,
                  sort_by: 'assigned_at',
                  sort_dir: 'desc',
                })
              : getEmployeeWorkQueue({
                  page: pageNum,
                  per_page: 100,
                  sort_by: 'assigned_at',
                  sort_dir: 'desc',
                });
          })
        );

        remainingPages.forEach((res) => {
          collected.push(...res.data);
        });
      }

      setItems(collected);
      setInspectedItem((prev) =>
        prev
          ? collected.find((entry) => entry.assignment_id === prev.assignment_id) || null
          : null
      );
      return collected;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [isAdminScoped, employeeId]);

  useEffect(() => {
    loadArchiveSource();
  }, [loadArchiveSource]);

  const contactedItems = useMemo(() => {
    return items
      .filter(isContactedNonMarketedItem)
      .sort((a, b) => {
        const aTime = a.last_attempted_at || a.callback_at || a.assigned_at || '';
        const bTime = b.last_attempted_at || b.callback_at || b.assigned_at || '';
        return bTime.localeCompare(aTime);
      });
  }, [items]);

  const filteredItems = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return contactedItems.filter((item) => {
      const outcome = getEffectiveOutcome(item);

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
        formatCallStatusLabel(outcome),
      ]
        .filter((val): val is string => typeof val === 'string')
        .map((val) => val.toLowerCase());

      return searchableFields.some((val) => val.includes(query));
    });
  }, [contactedItems, outcomeFilter, debouncedSearch]);

  const handleRecordCallAttempt = async (payload: RecordCallAttemptPayload) => {
    if (!callAttemptItem || callSubmitting) return;
    setCallSubmitting(true);
    setCallError(null);

    const targetAssignmentId = callAttemptItem.assignment_id;
    const customerLabel =
      callAttemptItem.name || `Customer #${callAttemptItem.record_id}`;

    try {
      const response =
        isAdminScoped && employeeId !== undefined
          ? await recordAdminEmployeeCallAttempt(
              employeeId,
              targetAssignmentId,
              payload
            )
          : await recordEmployeeCallAttempt(targetAssignmentId, payload);

      const refreshed = await loadArchiveSource();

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
              call_outcome:
                response.assignment?.call_outcome ??
                entry.call_outcome ??
                payload.outcome,
              call_notes:
                response.assignment?.call_notes ??
                entry.call_notes ??
                payload.notes ??
                entry.call_notes,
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
        title: 'Follow-up call recorded',
        description: `Updated call outcome for ${customerLabel}.`,
      });

      setCallAttemptItem(null);
      onQueueUpdated?.();
    } catch (err) {
      setCallError(err);
    } finally {
      setCallSubmitting(false);
    }
  };

  const handleConfirmMarketed = async () => {
    if (!confirmItem || markingSubmitting) return;
    setMarkingSubmitting(true);
    setMarkingError(null);

    try {
      await (isAdminScoped && employeeId !== undefined
        ? markAdminEmployeeAssignmentMarketed(
            employeeId,
            confirmItem.assignment_id
          )
        : markAssignmentMarketed(confirmItem.assignment_id));

      const removedId = confirmItem.assignment_id;
      setItems((prev) => prev.filter((item) => item.assignment_id !== removedId));
      setInspectedItem((prev) =>
        prev?.assignment_id === removedId ? null : prev
      );

      showToast({
        variant: 'success',
        title: 'Record marked as marketed',
        description: isAdminScoped
          ? `${confirmItem.name || 'Customer record'} has been moved to the marketed archive.`
          : `${confirmItem.name || 'Customer record'} has been completed and removed from follow-up.`,
      });

      setConfirmItem(null);
      await loadArchiveSource();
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

  const renderCallButton = (phone?: string | null, customerName?: string | null) => {
    const telHref = buildTelHref(phone);
    if (!telHref) {
      return (
        <span
          title="Phone number unavailable"
          aria-label="Phone number unavailable"
          className="w-9 h-9 rounded-xl border border-[#E5EAF2] bg-[#F8FAFC] text-[#94A3B8] inline-flex items-center justify-center shrink-0"
        >
          <PhoneOff className="w-4 h-4" />
        </span>
      );
    }

    return (
      <a
        href={telHref}
        aria-label={customerName ? `Call ${customerName}` : 'Call customer'}
        title={customerName ? `Call ${customerName}` : 'Call customer'}
        className="w-9 h-9 rounded-xl border border-[#3979EF]/30 bg-[#F4F7FF] text-[#3979EF] hover:bg-[#3979EF] hover:text-white inline-flex items-center justify-center transition-colors shrink-0"
      >
        <Phone className="w-4 h-4" />
      </a>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
            {isAdminScoped
              ? `${employeeName || 'Employee'} Call Archive`
              : 'My Call Archive'}
          </h2>
          <p className="text-[13.5px] text-[#718096] mt-0.5">
            {isAdminScoped
              ? `Non-marketed customers already contacted by ${employeeName || 'this employee'} requiring follow-up or callback.`
              : 'Customers you have already contacted whose outreach is still in progress and not yet marked as marketed.'}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#E5EAF2] px-4 py-2.5 flex items-center gap-3 self-start sm:self-auto">
          <span className="text-[12.5px] text-[#718096]">Follow-up Records</span>
          <span className="font-mono text-[17px] font-semibold text-[#3979EF] tabular-nums">
            {loading ? '—' : formatNumber(filteredItems.length)}
          </span>
        </div>
      </div>

      {/* Honest Scope Notice */}
      <div className="rounded-2xl border border-[#3979EF]/20 bg-[#F4F7FF] px-4 py-3.5 flex items-start gap-3 text-[13px] text-[#334155]">
        <Info className="w-4 h-4 text-[#3979EF] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Displays non-marketed contacted records currently returned by{' '}
          <span className="font-mono text-[12px] text-[#17243A]">
            {isAdminScoped
              ? `GET /api/admin/employees/${employeeId}/work-queue`
              : 'GET /api/employee/work-queue'}
          </span>
          . Records already moved out of the active queue require a dedicated backend
          call-archive endpoint to retrieve historical entries.
        </p>
      </div>

      {/* Search & Outcome Filters */}
      <div className="bg-white rounded-2xl border border-[#E5EAF2] p-4 sm:p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)]">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer name, outcome, or call notes..."
              aria-label="Search call archive"
              className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF]"
            />
          </div>

          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            aria-label="Filter by call outcome"
            className="h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13px] text-[#17243A] focus:outline-none focus:border-[#3979EF] sm:w-56"
          >
            {ARCHIVE_OUTCOME_FILTERS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Call Archive List */}
      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} columns={5} />
        ) : error ? (
          <div className="p-5">
            <ErrorState error={error} onRetry={loadArchiveSource} />
          </div>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={<History className="w-5 h-5" />}
            title={
              debouncedSearch || outcomeFilter
                ? 'No matching contacted records'
                : 'No contacted follow-up records yet'
            }
            description={
              debouncedSearch || outcomeFilter
                ? 'No contacted, non-marketed records match your current search or outcome filter.'
                : 'Once you log call attempts for customers who still need follow-up (such as No Answer, Busy, Voicemail, or Callback Scheduled), they will appear here.'
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                    <th className="py-3 px-5">Customer</th>
                    <th className="py-3 px-4">Call Outcome</th>
                    <th className="py-3 px-4">Last Attempted</th>
                    <th className="py-3 px-4">Callback Scheduled</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                  {filteredItems.map((item) => {
                    const key = String(item.assignment_id);
                    const customerName = item.name || 'Unnamed Customer';
                    const outcomeValue =
                      item.call_outcome || item.call_status || 'reached';

                    return (
                      <tr
                        key={key}
                        className="hover:bg-[#F4F7FF]/40 transition-colors"
                      >
                        <td className="py-3.5 px-5 min-w-[180px]">
                          <p className="font-semibold text-[#17243A]">
                            {customerName}
                          </p>
                          {item.attempt_count !== undefined &&
                            item.attempt_count !== null &&
                            item.attempt_count > 0 && (
                              <span className="block text-[11.5px] text-[#718096] mt-0.5 tabular-nums">
                                {formatNumber(item.attempt_count)}{' '}
                                {item.attempt_count === 1 ? 'attempt' : 'attempts'}
                              </span>
                            )}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusBadge status={outcomeValue} />
                        </td>

                        <td className="py-3.5 px-4 text-[12.5px] whitespace-nowrap">
                          {item.last_attempted_at ? (
                            <span className="text-[#17243A] tabular-nums">
                              {formatNairobiDateTime(item.last_attempted_at)}
                            </span>
                          ) : (
                            <span className="text-[#718096]">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-[12.5px] whitespace-nowrap">
                          {item.callback_at ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFBEB] border border-[#E5A43B]/30 text-[#B45309] font-medium tabular-nums">
                              <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                              <span>{formatNairobiDateTime(item.callback_at)}</span>
                            </span>
                          ) : (
                            <span className="text-[#718096]">—</span>
                          )}
                        </td>

                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-2">
                            {renderCallButton(item.phone, customerName)}

                            <button
                              type="button"
                              onClick={() => setInspectedItem(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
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
                              <span>Follow Up</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-[#E5EAF2]">
              {filteredItems.map((item) => {
                const key = String(item.assignment_id);
                const customerName = item.name || 'Unnamed Customer';
                const outcomeValue =
                  item.call_outcome || item.call_status || 'reached';

                return (
                  <div key={key} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[#17243A] truncate">
                          {customerName}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <StatusBadge status={outcomeValue} />
                          {item.attempt_count !== undefined &&
                            item.attempt_count !== null &&
                            item.attempt_count > 0 && (
                              <span className="text-[12px] text-[#718096] tabular-nums">
                                {formatNumber(item.attempt_count)}{' '}
                                {item.attempt_count === 1 ? 'attempt' : 'attempts'}
                              </span>
                            )}
                        </div>
                      </div>
                      {renderCallButton(item.phone, customerName)}
                    </div>

                    <div className="text-[12.5px] space-y-1.5">
                      <p className="text-[#718096] tabular-nums">
                        Last attempted:{' '}
                        <span className="text-[#17243A]">
                          {item.last_attempted_at
                            ? formatNairobiDateTime(item.last_attempted_at)
                            : '—'}
                        </span>
                      </p>

                      {item.callback_at && (
                        <p className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFBEB] border border-[#E5A43B]/30 text-[#B45309] font-medium tabular-nums">
                          <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Callback: {formatNairobiDateTime(item.callback_at)}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setInspectedItem(item)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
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
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#3979EF]/30 bg-[#F4F7FF] text-[12.5px] font-semibold text-[#3979EF] hover:bg-[#3979EF] hover:text-white transition-colors cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Follow Up</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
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
        onMarkMarketed={
          inspectedItem
            ? () => {
                setMarkingError(null);
                setConfirmItem(inspectedItem);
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

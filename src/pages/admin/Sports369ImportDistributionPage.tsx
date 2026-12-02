import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Database,
  Loader2,
  Play,
  RefreshCw,
  Users,
} from 'lucide-react';
import { getAggregatedAssignmentsOverview } from '../../api/assignments.api';
import { getAuditLogs } from '../../api/audit.api';
import { toUserFriendlyErrorMessage } from '../../api/client';
import { getAdminOverview, getIntelligenceRecords } from '../../api/records.api';
import { runSports369Distribution } from '../../api/settings.api';
import {
  cancelSports369BatchSchedule,
  distributeSports369BatchNow,
  getSports369ImportOverview,
  rescheduleSports369Batch,
  scheduleSports369Batch,
  uploadSports369CsvBatch,
} from '../../api/sports369Import.api';
import { StatCard } from '../../components/cards/StatCard';
import { ConfirmSports369DistributionModal } from '../../components/modals/ConfirmSports369DistributionModal';
import { CardSkeleton } from '../../components/shared/StatePanels';
import { Sports369BatchDetailsDrawer } from '../../components/sports369/Sports369BatchDetailsDrawer';
import { Sports369BatchHistoryTable } from '../../components/sports369/Sports369BatchHistoryTable';
import { Sports369CsvUploadCard } from '../../components/sports369/Sports369CsvUploadCard';
import {
  Sports369DistributionActionModals,
  type Sports369BatchDialogAction,
} from '../../components/sports369/Sports369DistributionActionModals';
import { Sports369DistributionControls } from '../../components/sports369/Sports369DistributionControls';
import { Sports369DistributionRulesPanel } from '../../components/sports369/Sports369DistributionRulesPanel';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import type {
  AggregatedAssignmentsOverview,
  PaginationMeta,
  Sports369BatchStatus,
  Sports369DistributionEmployeeSummary,
  Sports369DistributionRunResponse,
  Sports369ImportBatch,
  Sports369ImportOverviewSummary,
  Sports369ImportSummary,
} from '../../types';
import { computeQueueCapacityMetrics } from '../../utils/businessMetrics';
import { emitDataChange, useSyncRefresh } from '../../utils/dataSync';
import {
  formatNairobiDateTime,
  formatNumber,
} from '../../utils/formatters';

function getNumericField(
  result: Sports369DistributionRunResponse,
  keys: string[]
): number | undefined {
  for (const key of keys) {
    const val = result[key];
    if (typeof val === 'number' && !Number.isNaN(val)) {
      return val;
    }
    if (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val))) {
      return Number(val);
    }
  }
  return undefined;
}

function getDistributionEntries(
  result: Sports369DistributionRunResponse
): Sports369DistributionEmployeeSummary[] {
  if (Array.isArray(result.employees)) return result.employees;
  if (Array.isArray(result.assignments)) return result.assignments;
  return [];
}

interface OperationalReadinessMetrics {
  unassignedCount: number | null;
  activeEmployeesCount: number | null;
  totalActiveQueueCount: number | null;
  totalCapacity: number | null;
  availableCapacity: number | null;
  assignedTodayCount: number | null;
  hasPartialQueueErrors: boolean;
  lastDistributionAt: string | null;
}

export function Sports369ImportDistributionPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  // Live operational readiness state (backed by existing Laravel APIs)
  const [readinessLoading, setReadinessLoading] = useState(true);
  const [readiness, setReadiness] = useState<OperationalReadinessMetrics>({
    unassignedCount: null,
    activeEmployeesCount: null,
    totalActiveQueueCount: null,
    totalCapacity: null,
    availableCapacity: null,
    assignedTodayCount: null,
    hasPartialQueueErrors: false,
    lastDistributionAt: null,
  });

  // Manual General Pool Distribution State (POST /api/admin/distribution/sports369/run)
  const [confirmRunOpen, setConfirmRunOpen] = useState(false);
  const [runningSports369, setRunningSports369] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [lastRunResult, setLastRunResult] =
    useState<Sports369DistributionRunResponse | null>(null);
  const [lastSessionRunAt, setLastSessionRunAt] = useState<string | null>(null);
  const [refreshedOverview, setRefreshedOverview] =
    useState<AggregatedAssignmentsOverview | null>(null);

  // Batch Import & Batch History State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [batchIntegrationPending, setBatchIntegrationPending] = useState(true);

  const [summary, setSummary] = useState<Sports369ImportOverviewSummary | null>(null);
  const [batches, setBatches] = useState<Sports369ImportBatch[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState<Sports369BatchStatus | ''>('');
  const [page, setPage] = useState(1);

  const [selectedBatch, setSelectedBatch] = useState<Sports369ImportBatch | null>(null);
  const [inspectedBatch, setInspectedBatch] = useState<Sports369ImportBatch | null>(null);
  const [inspectResultsMode, setInspectResultsMode] = useState(false);

  // CSV Upload & Import State
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccessMessage, setUploadSuccessMessage] = useState<string | null>(null);
  const [lastImportSummary, setLastImportSummary] =
    useState<Sports369ImportSummary | null>(null);
  const [lastImportedFileName, setLastImportedFileName] = useState<string | null>(null);

  // Scheduling & Batch Action State
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const [dialogAction, setDialogAction] =
    useState<Sports369BatchDialogAction | null>(null);
  const [dialogBatch, setDialogBatch] = useState<Sports369ImportBatch | null>(null);
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const readinessSeqRef = useRef(0);
  const batchSeqRef = useRef(0);

  const loadOperationalReadiness = useCallback(async () => {
    const requestId = ++readinessSeqRef.current;
    setReadinessLoading(true);
    try {
      const [unassignedRes, aggregatedRes, auditRes] = await Promise.allSettled([
        getIntelligenceRecords({ assignment_status: 'unassigned', per_page: 1 }),
        getAggregatedAssignmentsOverview(),
        getAuditLogs({ per_page: 25 }),
      ]);

      if (requestId !== readinessSeqRef.current) return;

      let unassignedCount: number | null = null;
      if (unassignedRes.status === 'fulfilled') {
        unassignedCount = unassignedRes.value.meta.total;
      }

      let activeEmployeesCount: number | null = null;
      let totalActiveQueueCount: number | null = null;
      let totalCapacity: number | null = null;
      let availableCapacity: number | null = null;
      let assignedTodayCount: number | null = null;
      let hasPartialQueueErrors = false;

      if (aggregatedRes.status === 'fulfilled') {
        const capacity = computeQueueCapacityMetrics(aggregatedRes.value);
        activeEmployeesCount = capacity.activeEmployeesCount;
        hasPartialQueueErrors = capacity.hasPartialQueueErrors;

        if (capacity.loadedEmployeesCount > 0 || capacity.activeEmployeesCount === 0) {
          totalActiveQueueCount = capacity.totalActiveQueueCount;
          totalCapacity = capacity.totalCapacity;
          availableCapacity = capacity.availableCapacity;
          assignedTodayCount = capacity.assignedTodayCount;
        }
      }

      let lastDistributionAt: string | null = null;
      if (auditRes.status === 'fulfilled') {
        const distributionLogs = auditRes.value.data
          .filter((entry) =>
            /distribut|sports369/i.test(`${entry.action} ${entry.entity_type}`)
          )
          .sort((a, b) => b.created_at.localeCompare(a.created_at));

        if (distributionLogs.length > 0) {
          lastDistributionAt = distributionLogs[0].created_at;
        }
      }

      setReadiness({
        unassignedCount,
        activeEmployeesCount,
        totalActiveQueueCount,
        totalCapacity,
        availableCapacity,
        assignedTodayCount,
        hasPartialQueueErrors,
        lastDistributionAt,
      });
    } finally {
      if (requestId === readinessSeqRef.current) {
        setReadinessLoading(false);
      }
    }
  }, []);

  const loadBatchOverview = useCallback(async () => {
    const requestId = ++batchSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await getSports369ImportOverview({
        search: debouncedSearch || undefined,
        status: statusFilter,
        page,
        per_page: 15,
      });
      if (requestId !== batchSeqRef.current) return;
      setBatchIntegrationPending(result.integrationPending);
      setSummary(result.summary);
      setBatches(result.batches.data);
      setMeta(result.batches.meta);

      setSelectedBatch((prev) =>
        prev
          ? result.batches.data.find((b) => String(b.id) === String(prev.id)) || prev
          : null
      );
      setInspectedBatch((prev) =>
        prev
          ? result.batches.data.find((b) => String(b.id) === String(prev.id)) || prev
          : null
      );
    } catch (err) {
      if (requestId !== batchSeqRef.current) return;
      setError(err);
    } finally {
      if (requestId === batchSeqRef.current) {
        setLoading(false);
      }
    }
  }, [debouncedSearch, statusFilter, page]);

  useEffect(() => {
    loadOperationalReadiness();
  }, [loadOperationalReadiness]);

  useEffect(() => {
    loadBatchOverview();
  }, [loadBatchOverview]);

  const syncSourceId = useSyncRefresh(
    ['distribution', 'records', 'employees', 'assignments', 'audit_logs'],
    () => Promise.all([loadOperationalReadiness(), loadBatchOverview()])
  );

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

  const handleConfirmRunSports369 = async () => {
    if (!isAdmin || runningSports369) return;
    setRunningSports369(true);
    setRunError(null);

    try {
      const result = await runSports369Distribution();
      setLastRunResult(result);
      setLastSessionRunAt(new Date().toISOString());
      setConfirmRunOpen(false);

      const [aggregatedRes] = await Promise.allSettled([
        getAggregatedAssignmentsOverview(),
        getAdminOverview({ period: '30d' }),
        loadOperationalReadiness(),
        loadBatchOverview(),
      ]);

      if (aggregatedRes.status === 'fulfilled') {
        setRefreshedOverview(aggregatedRes.value);
      }

      emitDataChange('distribution_completed', syncSourceId);

      const assignedCount = getNumericField(result, [
        'assigned_count',
        'distributed_count',
        'records_assigned',
      ]);

      showToast({
        variant: 'success',
        title: 'Sports369 distribution completed',
        description:
          result.message ||
          (assignedCount !== undefined
            ? `${formatNumber(assignedCount)} record(s) assigned across active employees.`
            : 'Sports369 record distribution completed.'),
      });
    } catch (err) {
      const message = toUserFriendlyErrorMessage(
        err,
        'Unable to run Sports369 distribution right now.'
      );
      setRunError(message);
      showToast({
        variant: 'error',
        title: 'Distribution run failed',
        description: message,
      });
    } finally {
      setRunningSports369(false);
    }
  };

  const syncSelectedBatch = (batch: Sports369ImportBatch) => {
    setSelectedBatch(batch);
    setScheduleError(null);
    if (batch.schedule?.scheduled_date) {
      setScheduleDate(batch.schedule.scheduled_date);
    }
    if (batch.schedule?.scheduled_time) {
      setScheduleTime(batch.schedule.scheduled_time.slice(0, 5));
    }
  };

  const handleUploadCsv = async (file: File) => {
    if (!isAdmin || uploading) return;
    setUploading(true);
    setUploadProgress(15);
    setUploadError(null);
    setUploadSuccessMessage(null);

    try {
      const response = await uploadSports369CsvBatch(file, (percent) => {
        setUploadProgress(percent);
      });
      setUploadProgress(100);
      setLastImportSummary(response.import_summary);
      setLastImportedFileName(response.batch.file_name || file.name);
      setUploadSuccessMessage(
        response.message ||
          `Batch ${response.batch.batch_id} imported and validated. Ready for review before distribution.`
      );
      syncSelectedBatch(response.batch);
      showToast({
        variant: 'success',
        title: 'CSV batch imported',
        description: `${file.name} imported as batch ${response.batch.batch_id}.`,
      });
      await Promise.all([loadBatchOverview(), loadOperationalReadiness()]);
      emitDataChange('csv_batch_updated', syncSourceId);
    } catch (err) {
      const message = toUserFriendlyErrorMessage(
        err,
        'The file could not be imported. Please review it and try again.'
      );
      setUploadError(message);
      setUploadProgress(null);
      showToast({
        variant: 'error',
        title: 'Unable to import file',
        description: message,
      });
    } finally {
      setUploading(false);
    }
  };

  const openScheduleModal = (
    targetBatch: Sports369ImportBatch | null,
    mode: 'schedule' | 'reschedule'
  ) => {
    if (!targetBatch) {
      setScheduleError('Please select a batch before scheduling distribution.');
      return;
    }

    if (!scheduleDate || !scheduleTime) {
      setScheduleError('Please choose both an execution date and time (EAT).');
      return;
    }

    setScheduleError(null);
    setActionError(null);
    setDialogBatch(targetBatch);
    setDialogAction(mode);
  };

  const openCancelScheduleModal = (targetBatch: Sports369ImportBatch | null) => {
    if (!targetBatch) return;
    setActionError(null);
    setDialogBatch(targetBatch);
    setDialogAction('cancel_schedule');
  };

  const openDistributeNowModal = (targetBatch: Sports369ImportBatch | null) => {
    if (!targetBatch) return;
    setActionError(null);
    setDialogBatch(targetBatch);
    setDialogAction('distribute_now');
  };

  const handleConfirmBatchAction = async () => {
    if (!dialogAction || !dialogBatch || actionSubmitting) return;
    setActionSubmitting(true);
    setActionError(null);

    try {
      if (dialogAction === 'schedule') {
        const res = await scheduleSports369Batch(dialogBatch.batch_id, {
          scheduled_date: scheduleDate,
          scheduled_time: scheduleTime,
          timezone: 'Africa/Nairobi',
        });
        showToast({
          variant: 'success',
          title: 'Batch distribution scheduled',
          description:
            res.message ||
            `Scheduled ${dialogBatch.batch_id} for ${scheduleDate} at ${scheduleTime} EAT.`,
        });
      } else if (dialogAction === 'reschedule') {
        const res = await rescheduleSports369Batch(dialogBatch.batch_id, {
          scheduled_date: scheduleDate,
          scheduled_time: scheduleTime,
          timezone: 'Africa/Nairobi',
        });
        showToast({
          variant: 'success',
          title: 'Batch schedule updated',
          description:
            res.message ||
            `Rescheduled ${dialogBatch.batch_id} to ${scheduleDate} at ${scheduleTime} EAT.`,
        });
      } else if (dialogAction === 'cancel_schedule') {
        const res = await cancelSports369BatchSchedule(dialogBatch.batch_id);
        showToast({
          variant: 'success',
          title: 'Scheduled distribution cancelled',
          description:
            res.message ||
            `Cancelled pending schedule for batch ${dialogBatch.batch_id}.`,
        });
      } else if (dialogAction === 'distribute_now') {
        const res = await distributeSports369BatchNow(dialogBatch.batch_id);
        showToast({
          variant: 'success',
          title: 'Batch distribution triggered',
          description:
            res.message ||
            `Distribution completed for batch ${dialogBatch.batch_id}.`,
        });
      }

      if (dialogAction === 'distribute_now') {
        emitDataChange('distribution_completed', syncSourceId);
      } else {
        emitDataChange('csv_batch_updated', syncSourceId);
      }

      setDialogAction(null);
      setDialogBatch(null);
      await Promise.all([loadBatchOverview(), loadOperationalReadiness()]);
    } catch (err) {
      const message = toUserFriendlyErrorMessage(
        err,
        'Unable to complete your request. Please try again.'
      );
      setActionError(message);
    } finally {
      setActionSubmitting(false);
    }
  };

  const assignedCount = lastRunResult
    ? getNumericField(lastRunResult, [
        'assigned_count',
        'distributed_count',
        'records_assigned',
      ])
    : undefined;
  const eligibleCount = lastRunResult
    ? getNumericField(lastRunResult, ['eligible_count'])
    : undefined;
  const skippedCount = lastRunResult
    ? getNumericField(lastRunResult, ['skipped_count'])
    : undefined;
  const remainingCount = lastRunResult
    ? getNumericField(lastRunResult, ['remaining_unassigned_count'])
    : undefined;
  const employeeDistributionEntries = lastRunResult
    ? getDistributionEntries(lastRunResult)
    : [];

  const nextScheduledBatch = useMemo(() => {
    const scheduled = batches
      .filter((b) => b.status === 'scheduled' && b.schedule?.scheduled_at)
      .sort((a, b) =>
        (a.schedule?.scheduled_at || '').localeCompare(b.schedule?.scheduled_at || '')
      );
    return scheduled[0] ?? null;
  }, [batches]);

  const effectiveLastDistribution = useMemo(() => {
    if (lastSessionRunAt && readiness.lastDistributionAt) {
      return lastSessionRunAt > readiness.lastDistributionAt
        ? lastSessionRunAt
        : readiness.lastDistributionAt;
    }
    return lastSessionRunAt || readiness.lastDistributionAt;
  }, [lastSessionRunAt, readiness.lastDistributionAt]);

  const effectiveRemainingUnassigned =
    readiness.unassignedCount !== null
      ? readiness.unassignedCount
      : remainingCount ?? null;

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-semibold text-[#17243A] text-balance">
            Sports369 Import &amp; Distribution
          </h2>
          <p className="text-[13.5px] text-[#718096] mt-0.5">
            Monitor live queue capacity, trigger Sports369 distribution, and manage CSV import batches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              loadOperationalReadiness();
              loadBatchOverview();
            }}
            disabled={readinessLoading || loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${readinessLoading || loading ? 'animate-spin' : ''}`}
            />
            <span>Refresh</span>
          </button>

          <Link
            to="/admin/settings/distribution"
            className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors whitespace-nowrap shrink-0"
          >
            Distribution Settings
          </Link>
        </div>
      </div>

      {/* Live Operational Readiness Metrics */}
      {readinessLoading && readiness.unassignedCount === null ? (
        <CardSkeleton count={4} />
      ) : (
        <section
          aria-label="Live distribution readiness"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5"
        >
          <StatCard
            title="Eligible Unassigned"
            value={readiness.unassignedCount ?? '—'}
            icon={Database}
          />
          <StatCard
            title="Active Employees"
            value={readiness.activeEmployeesCount ?? '—'}
            icon={Users}
          />
          <StatCard
            title="Available Capacity"
            value={
              readiness.availableCapacity !== null
                ? `${formatNumber(readiness.availableCapacity)} slots`
                : '—'
            }
            icon={ClipboardCheck}
          />
          <StatCard
            title="Assigned Today"
            value={readiness.assignedTodayCount ?? '—'}
            icon={CheckCircle2}
          />
        </section>
      )}

      {/* General Unassigned Pool Distribution (Manual Endpoint: POST /api/admin/distribution/sports369/run) */}
      <section className="bg-white rounded-2xl border border-[#E5EAF2] p-5 sm:p-6 shadow-[0_2px_10px_rgba(23,36,58,0.03)] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-[17px] font-semibold text-[#17243A]">
              General Unassigned Pool Distribution
            </h3>
            <p className="text-[13px] text-[#718096] max-w-2xl">
              Distribute all eligible unassigned Sports369 records across active employees up to the 5-record active queue limit with workday duplicate-phone protection.
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setRunError(null);
                setConfirmRunOpen(true);
              }}
              disabled={runningSports369}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold hover:bg-[#2C67D6] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto"
            >
              {runningSports369 ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>
                {runningSports369 ? 'Distributing...' : 'Run Sports369 Distribution'}
              </span>
            </button>
          )}
        </div>

        {/* Structured Operational Status Strip */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[#E5EAF2] text-[13px]">
          <div>
            <dt className="text-[12px] text-[#718096]">Remaining Unassigned</dt>
            <dd className="font-mono text-[15px] font-semibold text-[#17243A] tabular-nums mt-0.5">
              {effectiveRemainingUnassigned !== null
                ? formatNumber(effectiveRemainingUnassigned)
                : '—'}
            </dd>
          </div>

          <div>
            <dt className="text-[12px] text-[#718096]">Active Queue Utilization</dt>
            <dd className="font-mono text-[15px] font-semibold text-[#17243A] tabular-nums mt-0.5">
              {readiness.totalActiveQueueCount !== null &&
              readiness.totalCapacity !== null
                ? `${formatNumber(readiness.totalActiveQueueCount)} / ${formatNumber(readiness.totalCapacity)} slots`
                : '—'}
              {readiness.hasPartialQueueErrors && (
                <span className="block font-sans text-[11px] font-normal text-[#B45309]">
                  Calculated from loaded queues
                </span>
              )}
            </dd>
          </div>

          <div>
            <dt className="text-[12px] text-[#718096]">Last Successful Distribution</dt>
            <dd className="text-[13.5px] font-medium text-[#17243A] tabular-nums mt-0.5">
              {effectiveLastDistribution
                ? `${formatNairobiDateTime(effectiveLastDistribution)} EAT`
                : 'No runs recorded'}
            </dd>
          </div>

          <div>
            <dt className="text-[12px] text-[#718096]">Next Scheduled Distribution</dt>
            <dd className="text-[13.5px] font-medium text-[#17243A] tabular-nums mt-0.5">
              {nextScheduledBatch?.schedule?.scheduled_at ? (
                <span className="inline-flex items-center gap-1.5 text-[#B45309]">
                  <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {formatNairobiDateTime(nextScheduledBatch.schedule.scheduled_at)} EAT
                  </span>
                </span>
              ) : (
                <Link
                  to="/admin/settings/distribution"
                  className="text-[#3979EF] hover:text-[#2C67D6] font-medium"
                >
                  Daily schedule in Settings
                </Link>
              )}
            </dd>
          </div>
        </dl>

        {runError && (
          <div
            role="alert"
            className="rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#B91C1C]"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{runError}</span>
          </div>
        )}

        {lastRunResult && !runError && (
          <div className="rounded-xl border border-[#16A36A]/25 bg-[#ECFDF5] px-4 py-3.5 space-y-2 text-[12.5px] text-[#15803D]">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[13px]">
                  {lastRunResult.message || 'Sports369 distribution completed.'}
                </p>
                {(assignedCount !== undefined ||
                  eligibleCount !== undefined ||
                  skippedCount !== undefined ||
                  remainingCount !== undefined ||
                  lastRunResult.work_date ||
                  lastRunResult.status) && (
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] tabular-nums">
                    {assignedCount !== undefined && (
                      <span>Records assigned: {formatNumber(assignedCount)}</span>
                    )}
                    {eligibleCount !== undefined && (
                      <span>Eligible: {formatNumber(eligibleCount)}</span>
                    )}
                    {skippedCount !== undefined && (
                      <span>Skipped: {formatNumber(skippedCount)}</span>
                    )}
                    {remainingCount !== undefined && (
                      <span>Remaining unassigned: {formatNumber(remainingCount)}</span>
                    )}
                    {lastRunResult.work_date && (
                      <span>Work date: {String(lastRunResult.work_date)}</span>
                    )}
                    {lastRunResult.status && (
                      <span>Status: {String(lastRunResult.status)}</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {employeeDistributionEntries.length > 0 && (
              <ul className="pl-6 pt-2 border-t border-[#16A36A]/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1 text-[12px] tabular-nums">
                {employeeDistributionEntries.map((entry, idx) => (
                  <li key={entry.employee_id ?? idx}>
                    {entry.employee_name ||
                      entry.name ||
                      `Employee #${entry.employee_id ?? idx + 1}`}
                    {entry.assigned_count !== undefined &&
                      `: ${formatNumber(entry.assigned_count)} assigned`}
                    {entry.pending_count !== undefined &&
                      ` (${formatNumber(entry.pending_count)} active)`}
                  </li>
                ))}
              </ul>
            )}

            {refreshedOverview && (
              <p className="pl-6 text-[11.5px] text-[#166534] tabular-nums">
                Work queues synced: {formatNumber(refreshedOverview.total_active_queue_count)} active{' '}
                {refreshedOverview.total_active_queue_count === 1 ? 'record' : 'records'} across{' '}
                {formatNumber(refreshedOverview.active_employees_count)} active{' '}
                {refreshedOverview.active_employees_count === 1 ? 'employee' : 'employees'}.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Batch Summary Strip (rendered when batch summary metrics are supplied) */}
      {summary && (
        <section
          aria-label="CSV batch totals"
          className="bg-white rounded-2xl border border-[#E5EAF2] px-5 py-4 grid grid-cols-2 sm:grid-cols-4 gap-4"
        >
          <div>
            <span className="block text-[12px] text-[#718096]">Total Imported Records</span>
            <span className="font-display text-[20px] font-semibold text-[#17243A] tabular-nums">
              {formatNumber(summary.total_imported_records)}
            </span>
          </div>
          <div>
            <span className="block text-[12px] text-[#718096]">Batch Ready to Distribute</span>
            <span className="font-display text-[20px] font-semibold text-[#16A36A] tabular-nums">
              {formatNumber(summary.ready_to_distribute)}
            </span>
          </div>
          <div>
            <span className="block text-[12px] text-[#718096]">Scheduled Batches</span>
            <span className="font-display text-[20px] font-semibold text-[#B45309] tabular-nums">
              {formatNumber(summary.scheduled_batches)}
            </span>
          </div>
          <div>
            <span className="block text-[12px] text-[#718096]">Completed Batches</span>
            <span className="font-display text-[20px] font-semibold text-[#3979EF] tabular-nums">
              {formatNumber(summary.completed_batches)}
            </span>
          </div>
        </section>
      )}

      {/* CSV Upload Section */}
      <Sports369CsvUploadCard
        uploading={uploading}
        uploadProgress={uploadProgress}
        uploadError={uploadError}
        uploadSuccessMessage={uploadSuccessMessage}
        importSummary={lastImportSummary}
        lastImportedFileName={lastImportedFileName}
        onUpload={handleUploadCsv}
        onClearFeedback={() => {
          setUploadError(null);
          setUploadSuccessMessage(null);
        }}
      />

      {/* Batch-Scoped Controls: Option A (Schedule) & Option B (Distribute Immediately) */}
      <Sports369DistributionControls
        selectedBatch={selectedBatch}
        scheduleDate={scheduleDate}
        scheduleTime={scheduleTime}
        onScheduleDateChange={(val) => {
          setScheduleDate(val);
          setScheduleError(null);
        }}
        onScheduleTimeChange={(val) => {
          setScheduleTime(val);
          setScheduleError(null);
        }}
        scheduleError={scheduleError}
        submittingAction={actionSubmitting}
        batchIntegrationPending={batchIntegrationPending}
        onRequestSchedule={() => openScheduleModal(selectedBatch, 'schedule')}
        onRequestReschedule={() => openScheduleModal(selectedBatch, 'reschedule')}
        onRequestCancelSchedule={() => openCancelScheduleModal(selectedBatch)}
        onRequestDistributeNow={() => openDistributeNowModal(selectedBatch)}
        onViewBatchResults={(batch) => {
          setInspectResultsMode(true);
          setInspectedBatch(batch);
        }}
      />

      {/* Batch History Table */}
      <Sports369BatchHistoryTable
        batches={batches}
        meta={meta}
        selectedBatchId={selectedBatch?.id ?? null}
        search={search}
        statusFilter={statusFilter}
        loading={loading}
        error={error}
        onSearchChange={setSearch}
        onStatusFilterChange={setStatusFilter}
        onPageChange={setPage}
        onRetry={loadBatchOverview}
        onSelectBatch={syncSelectedBatch}
        onViewDetails={(batch) => {
          setInspectResultsMode(false);
          setInspectedBatch(batch);
        }}
        onViewResults={(batch) => {
          setInspectResultsMode(true);
          setInspectedBatch(batch);
        }}
        onScheduleBatch={(batch) => {
          syncSelectedBatch(batch);
          openScheduleModal(batch, 'schedule');
        }}
        onRescheduleBatch={(batch) => {
          syncSelectedBatch(batch);
          openScheduleModal(batch, 'reschedule');
        }}
        onCancelSchedule={(batch) => {
          syncSelectedBatch(batch);
          openCancelScheduleModal(batch);
        }}
        onDistributeNow={(batch) => {
          syncSelectedBatch(batch);
          openDistributeNowModal(batch);
        }}
      />

      {/* Distribution Rules Panel */}
      <Sports369DistributionRulesPanel />

      {/* Batch Details Drawer */}
      <Sports369BatchDetailsDrawer
        batch={inspectedBatch}
        focusResults={inspectResultsMode}
        onClose={() => setInspectedBatch(null)}
      />

      {/* Batch Action Confirmation Modal */}
      <Sports369DistributionActionModals
        action={dialogAction}
        batch={dialogBatch}
        scheduleDate={scheduleDate}
        scheduleTime={scheduleTime}
        submitting={actionSubmitting}
        error={actionError}
        onCancel={() => {
          if (!actionSubmitting) {
            setDialogAction(null);
            setDialogBatch(null);
            setActionError(null);
          }
        }}
        onConfirm={handleConfirmBatchAction}
      />

      {/* General Unassigned Pool Distribution Confirmation Modal */}
      {isAdmin && (
        <ConfirmSports369DistributionModal
          open={confirmRunOpen}
          submitting={runningSports369}
          error={runError}
          onCancel={() => {
            if (!runningSports369) {
              setConfirmRunOpen(false);
              setRunError(null);
            }
          }}
          onConfirm={handleConfirmRunSports369}
        />
      )}
    </div>
  );
}

import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Database,
  FileCheck2,
} from 'lucide-react';
import { toUserFriendlyErrorMessage } from '../../api/client';
import {
  cancelSports369BatchSchedule,
  distributeSports369BatchNow,
  getSports369ImportOverview,
  rescheduleSports369Batch,
  scheduleSports369Batch,
  uploadSports369CsvBatch,
} from '../../api/sports369Import.api';
import { StatCard } from '../../components/cards/StatCard';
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
  PaginationMeta,
  Sports369BatchStatus,
  Sports369ImportBatch,
  Sports369ImportOverviewSummary,
  Sports369ImportSummary,
} from '../../types';

export function Sports369ImportDistributionPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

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

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getSports369ImportOverview({
        search: debouncedSearch || undefined,
        status: statusFilter,
        page,
        per_page: 15,
      });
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
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, page]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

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
      await loadOverview();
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

      setDialogAction(null);
      setDialogBatch(null);
      await loadOverview();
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

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-semibold text-[#17243A] text-balance">
            Sports369 Import &amp; Distribution
          </h2>
          <p className="text-[13.5px] text-[#718096] mt-0.5">
            Import customer records, review batch readiness and control when customer assignments begin.
          </p>
        </div>

        <Link
          to="/admin/settings/distribution"
          className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Distribution Settings
        </Link>
      </div>

      {/* Four Summary Cards */}
      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <StatCard
            title="Total Imported Records"
            value={summary?.total_imported_records ?? '—'}
            icon={Database}
          />
          <StatCard
            title="Ready to Distribute"
            value={summary?.ready_to_distribute ?? '—'}
            icon={FileCheck2}
          />
          <StatCard
            title="Scheduled Batches"
            value={summary?.scheduled_batches ?? '—'}
            icon={CalendarClock}
          />
          <StatCard
            title="Completed Batches"
            value={summary?.completed_batches ?? '—'}
            icon={CheckCircle2}
          />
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

      {/* Option A (Schedule) & Option B (Distribute Immediately) */}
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
        onRetry={loadOverview}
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

      {/* Action Confirmation Modal */}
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
    </div>
  );
}

import { ApiError } from './client';
import type {
  PaginatedResponse,
  Sports369BatchListQuery,
  Sports369BatchStatus,
  Sports369DistributionExecution,
  Sports369ImportBatch,
  Sports369ImportOverviewSummary,
  Sports369ImportSummary,
  Sports369ScheduleBatchPayload,
} from '../types';

export interface Sports369ImportOverviewResult {
  integrationPending: boolean;
  summary: Sports369ImportOverviewSummary | null;
  batches: PaginatedResponse<Sports369ImportBatch>;
}

export interface Sports369CsvValidationResult {
  valid: boolean;
  error?: string;
}

export interface Sports369BackendContractSpec {
  key: string;
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  proposedPath: string;
  purpose: string;
}

export const SPORTS369_REQUIRED_BACKEND_CONTRACTS: Sports369BackendContractSpec[] = [
  {
    key: 'list_batches',
    method: 'GET',
    proposedPath: '/api/admin/sports369/import-batches',
    purpose: 'Return 4 summary metrics and paginated CSV import batches with search and status filters.',
  },
  {
    key: 'upload_csv',
    method: 'POST',
    proposedPath: '/api/admin/sports369/import-batches',
    purpose: 'Accept multipart/form-data CSV upload, validate rows without auto-distributing, and return batch summary counts.',
  },
  {
    key: 'batch_details',
    method: 'GET',
    proposedPath: '/api/admin/sports369/import-batches/{batchId}',
    purpose: 'Return detailed batch metrics, schedule metadata, processing progress, and distribution execution history.',
  },
  {
    key: 'schedule_batch',
    method: 'POST',
    proposedPath: '/api/admin/sports369/import-batches/{batchId}/schedule',
    purpose: 'Schedule a one-time Africa/Nairobi background distribution execution for a single batch.',
  },
  {
    key: 'reschedule_batch',
    method: 'PATCH',
    proposedPath: '/api/admin/sports369/import-batches/{batchId}/schedule',
    purpose: 'Update the one-time scheduled date and time for a pending scheduled batch before execution.',
  },
  {
    key: 'cancel_schedule',
    method: 'DELETE',
    proposedPath: '/api/admin/sports369/import-batches/{batchId}/schedule',
    purpose: 'Cancel an active one-time schedule on a batch before execution.',
  },
  {
    key: 'distribute_batch',
    method: 'POST',
    proposedPath: '/api/admin/sports369/import-batches/{batchId}/distribute',
    purpose: 'Trigger immediate distribution strictly scoped to eligible unassigned records in the specified batch.',
  },
];

export const SPORTS369_MAX_CSV_SIZE_BYTES = 25 * 1024 * 1024;

export function validateSports369CsvFile(file: File): Sports369CsvValidationResult {
  const lowerName = file.name.toLowerCase().trim();
  const hasCsvExtension = lowerName.endsWith('.csv');
  const allowedMimeTypes = new Set([
    'text/csv',
    'application/csv',
    'application/vnd.ms-excel',
    'text/plain',
    '',
  ]);

  if (!hasCsvExtension) {
    return {
      valid: false,
      error: 'Only .csv files are supported. Please select a valid CSV export file.',
    };
  }

  if (file.type && !allowedMimeTypes.has(file.type.toLowerCase())) {
    return {
      valid: false,
      error: `Unsupported file type (${file.type}). Please upload a standard CSV file.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected CSV file is empty. Please choose a file with customer records.',
    };
  }

  if (file.size > SPORTS369_MAX_CSV_SIZE_BYTES) {
    return {
      valid: false,
      error: 'The selected CSV file exceeds the 25 MB upload limit.',
    };
  }

  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function canScheduleBatch(batch: Sports369ImportBatch): boolean {
  const blocked: Sports369BatchStatus[] = [
    'completed',
    'processing',
    'cancelled',
    'failed',
  ];
  if (blocked.includes(batch.status)) return false;
  if (batch.status === 'scheduled') return false;
  return batch.eligible_records > 0;
}

export function canRescheduleBatch(batch: Sports369ImportBatch): boolean {
  return batch.status === 'scheduled';
}

export function canCancelBatchSchedule(batch: Sports369ImportBatch): boolean {
  return batch.status === 'scheduled';
}

export function canDistributeBatchNow(batch: Sports369ImportBatch): boolean {
  const blocked: Sports369BatchStatus[] = [
    'completed',
    'processing',
    'cancelled',
    'failed',
  ];
  if (blocked.includes(batch.status)) return false;
  return batch.eligible_records > 0 && batch.unassigned_records > 0;
}

export function hasBatchDistributionResults(batch: Sports369ImportBatch): boolean {
  return (
    batch.status === 'completed' ||
    batch.status === 'completed_with_errors' ||
    Boolean(batch.latest_distribution) ||
    Boolean(batch.execution_history && batch.execution_history.length > 0)
  );
}

function createPendingIntegrationError(
  actionDescription: string,
  userFacingMessage = 'This feature is temporarily unavailable. Please check back shortly.'
): ApiError {
  console.warn(
    `[Sports369 Integration Pending] ${actionDescription} requires a dedicated Sports369 batch API endpoint.`
  );
  return new ApiError(userFacingMessage, {
    status: 501,
    isIntegrationPending: true,
  });
}

/**
 * Fetches summary metrics and paginated CSV import batches.
 * Returns a clean empty dataset while batch endpoints are pending, without
 * fabricating records or firing failing requests.
 */
export async function getSports369ImportOverview(
  query: Sports369BatchListQuery = {}
): Promise<Sports369ImportOverviewResult> {
  return {
    integrationPending: true,
    summary: null,
    batches: {
      data: [],
      meta: {
        current_page: query.page ?? 1,
        last_page: 1,
        per_page: query.per_page ?? 15,
        total: 0,
        from: 0,
        to: 0,
      },
    },
  };
}

export async function uploadSports369CsvBatch(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{
  batch: Sports369ImportBatch;
  import_summary: Sports369ImportSummary;
  message?: string;
}> {
  const validation = validateSports369CsvFile(file);
  if (!validation.valid) {
    throw new ApiError(validation.error || 'Invalid CSV file.', { status: 422 });
  }

  onProgress?.(0);
  throw createPendingIntegrationError(
    'CSV batch upload',
    'The file could not be imported at the moment. Please try again shortly.'
  );
}

export async function getSports369BatchDetails(
  _batchId: string | number
): Promise<Sports369ImportBatch> {
  throw createPendingIntegrationError('Loading batch details');
}

export async function scheduleSports369Batch(
  _batchId: string | number,
  _payload: Sports369ScheduleBatchPayload
): Promise<{ batch?: Sports369ImportBatch; message?: string }> {
  throw createPendingIntegrationError('Scheduling batch distribution');
}

export async function rescheduleSports369Batch(
  _batchId: string | number,
  _payload: Sports369ScheduleBatchPayload
): Promise<{ batch?: Sports369ImportBatch; message?: string }> {
  throw createPendingIntegrationError('Rescheduling batch distribution');
}

export async function cancelSports369BatchSchedule(
  _batchId: string | number
): Promise<{ batch?: Sports369ImportBatch; message?: string }> {
  throw createPendingIntegrationError('Cancelling scheduled batch distribution');
}

export async function distributeSports369BatchNow(
  _batchId: string | number
): Promise<{
  batch?: Sports369ImportBatch;
  execution?: Sports369DistributionExecution;
  message?: string;
}> {
  throw createPendingIntegrationError('Batch-specific immediate distribution');
}

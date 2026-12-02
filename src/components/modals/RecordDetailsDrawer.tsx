import React from 'react';
import { CheckCircle2, Phone, X } from 'lucide-react';
import type { IntelligenceRecord } from '../../types';
import {
  buildTelHref,
  formatAmount,
  formatNairobiDateTime,
  formatNumber,
} from '../../utils/formatters';
import { StatusBadge } from '../shared/StatusBadge';

interface RecordDetailsDrawerProps {
  record: IntelligenceRecord | null;
  title?: string;
  subtitle?: string;
  extraRows?: Array<{ label: string; value: React.ReactNode }>;
  showSensitiveFields?: boolean;
  onRecordCallAttempt?: () => void;
  onMarkMarketed?: () => void;
  onClose: () => void;
}

export function RecordDetailsDrawer({
  record,
  title = 'Intelligence Record Details',
  subtitle,
  extraRows,
  showSensitiveFields = true,
  onRecordCallAttempt,
  onMarkMarketed,
  onClose,
}: RecordDetailsDrawerProps) {
  if (!record) return null;

  const telHref = buildTelHref(record.phone);
  const effectiveCallStatus = record.call_outcome || record.call_status;
  const callBadgeValue =
    !effectiveCallStatus || effectiveCallStatus.toLowerCase() === 'pending'
      ? 'not_called'
      : effectiveCallStatus;

  const hasOperationalCallData = Boolean(
    effectiveCallStatus ||
      record.call_notes ||
      record.callback_at ||
      record.last_attempted_at ||
      (record.attempt_count !== undefined && record.attempt_count !== null)
  );

  const detailRows: Array<{ label: string; value: React.ReactNode }> = showSensitiveFields
    ? [
        {
          label: 'Record ID',
          value: <span className="font-mono tabular-nums">{String(record.id)}</span>,
        },
        { label: 'Name', value: record.name || '—' },
        {
          label: 'Phone Number',
          value: (
            <div className="inline-flex items-center justify-end gap-2">
              <span className="font-mono tabular-nums">{record.phone || '—'}</span>
              {telHref && (
                <a
                  href={telHref}
                  aria-label="Call customer"
                  title="Call customer"
                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-[#3979EF]/30 bg-[#F4F7FF] text-[#3979EF] hover:bg-[#3979EF] hover:text-white transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ),
        },
        {
          label: 'Transaction Date',
          value: (
            <span className="tabular-nums">
              {formatNairobiDateTime(record.transaction_timestamp || record.sent_on)}
            </span>
          ),
        },
        {
          label: 'Reference No.',
          value: (
            <span className="font-mono tabular-nums break-all">
              {record.ref_no || '—'}
            </span>
          ),
        },
        {
          label: 'Amount',
          value: (
            <span className="font-mono font-medium tabular-nums">
              {formatAmount(record.amount)}
            </span>
          ),
        },
        { label: 'Amount Group', value: record.amount_group || '—' },
        {
          label: 'Record Status',
          value: record.status ? <StatusBadge status={record.status} /> : '—',
        },
        { label: 'Source Type', value: record.source_type || '—' },
        { label: 'Cluster', value: record.cluster || '—' },
        { label: 'Source Status', value: record.source_status || '—' },
        {
          label: 'Assignment Status',
          value: record.assignment_status ? (
            <StatusBadge status={record.assignment_status} />
          ) : (
            '—'
          ),
        },
        {
          label: 'Assigned Employee',
          value: record.assigned_employee?.name || 'Unassigned',
        },
        {
          label: 'Import Date',
          value: (
            <span className="tabular-nums">
              {formatNairobiDateTime(record.import_date || record.created_at)}
            </span>
          ),
        },
        ...(record.ingestion_run_id
          ? [
              {
                label: 'Ingestion Run',
                value: (
                  <span className="font-mono tabular-nums">
                    {String(record.ingestion_run_id)}
                  </span>
                ),
              },
            ]
          : []),
        ...(hasOperationalCallData
          ? [
              {
                label: 'Call Status',
                value: <StatusBadge status={callBadgeValue} />,
              },
              {
                label: 'Call Attempts',
                value: (
                  <span className="font-mono tabular-nums">
                    {formatNumber(record.attempt_count ?? 0)}
                  </span>
                ),
              },
              {
                label: 'Last Call Attempt',
                value: record.last_attempted_at ? (
                  <span className="tabular-nums">
                    {formatNairobiDateTime(record.last_attempted_at)}
                  </span>
                ) : (
                  'No attempts yet'
                ),
              },
              {
                label: 'Callback Scheduled',
                value: record.callback_at ? (
                  <span className="tabular-nums text-[#B45309] font-medium">
                    {formatNairobiDateTime(record.callback_at)}
                  </span>
                ) : (
                  'None scheduled'
                ),
              },
              {
                label: 'Operational Notes',
                value: record.call_notes || (
                  <span className="text-[#718096]">No notes recorded yet</span>
                ),
              },
            ]
          : []),
        ...(extraRows || []),
      ]
    : [
        { label: 'Customer Name', value: record.name || 'Unnamed Customer' },
        {
          label: 'Phone Number',
          value: telHref ? (
            <div className="inline-flex items-center justify-end gap-2">
              <a
                href={telHref}
                aria-label={`Call ${record.name || 'customer'}`}
                title="Call customer"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#3979EF]/30 bg-[#F4F7FF] text-[12.5px] font-semibold text-[#3979EF] hover:bg-[#3979EF] hover:text-white transition-colors font-mono tabular-nums"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{record.phone}</span>
              </a>
            </div>
          ) : (
            <span className="text-[#718096]">Phone number unavailable</span>
          ),
        },
        {
          label: 'Assignment Status',
          value: record.assignment_status ? (
            <StatusBadge status={record.assignment_status} />
          ) : (
            '—'
          ),
        },
        {
          label: 'Call Status',
          value: <StatusBadge status={callBadgeValue} />,
        },
        {
          label: 'Call Attempts',
          value: (
            <span className="font-mono tabular-nums">
              {formatNumber(record.attempt_count ?? 0)}
            </span>
          ),
        },
        {
          label: 'Last Call Attempt',
          value: record.last_attempted_at ? (
            <span className="tabular-nums">
              {formatNairobiDateTime(record.last_attempted_at)}
            </span>
          ) : (
            <span className="text-[#718096]">No attempts yet</span>
          ),
        },
        {
          label: 'Callback Scheduled',
          value: record.callback_at ? (
            <span className="tabular-nums text-[#B45309] font-medium">
              {formatNairobiDateTime(record.callback_at)}
            </span>
          ) : (
            <span className="text-[#718096]">None scheduled</span>
          ),
        },
        {
          label: 'Operational Notes',
          value: record.call_notes ? (
            <span className="whitespace-pre-wrap">{record.call_notes}</span>
          ) : (
            <span className="text-[#718096]">No notes recorded yet</span>
          ),
        },
        ...(extraRows || []),
      ];

  const callAttempts = Array.isArray(record.call_attempts)
    ? record.call_attempts
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#17243A]/30 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-lg bg-white h-full border-l border-[#E5EAF2] shadow-2xl flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E5EAF2]">
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-semibold text-[#17243A] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[12.5px] text-[#718096] mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <dl className="divide-y divide-[#E5EAF2]">
            {detailRows.map((row) => (
              <div
                key={row.label}
                className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-1 sm:gap-4"
              >
                <dt className="text-[12.5px] font-medium text-[#718096] shrink-0">
                  {row.label}
                </dt>
                <dd className="text-[13.5px] text-[#17243A] sm:text-right break-words min-w-0">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          {(!showSensitiveFields || callAttempts.length > 0 || onRecordCallAttempt) && (
            <div className="pt-4 border-t border-[#E5EAF2]">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h3 className="font-display text-[14px] font-semibold text-[#17243A]">
                  Call History
                </h3>
              </div>
              {callAttempts.length === 0 ? (
                <p className="text-[13px] text-[#718096] rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] px-4 py-3">
                  No call attempts recorded yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {callAttempts.map((attempt, idx) => (
                    <div
                      key={attempt.id ?? idx}
                      className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status={attempt.outcome || 'reached'} />
                        <span className="text-[11.5px] text-[#718096] tabular-nums">
                          {formatNairobiDateTime(attempt.attempted_at)}
                        </span>
                      </div>
                      <p className="text-[13px] text-[#17243A] leading-relaxed">
                        {attempt.notes || 'No notes recorded for this attempt.'}
                      </p>
                      {showSensitiveFields && attempt.performed_by_name && (
                        <p className="text-[11.5px] text-[#718096]">
                          Logged by {attempt.performed_by_name}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {(onRecordCallAttempt || onMarkMarketed) && (
          <div className="px-6 py-4 border-t border-[#E5EAF2] bg-[#F8FAFC] flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 shrink-0">
            {onRecordCallAttempt && (
              <button
                type="button"
                onClick={onRecordCallAttempt}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#3979EF]/30 bg-white text-[13px] font-semibold text-[#3979EF] hover:bg-[#3979EF] hover:text-white transition-colors cursor-pointer"
              >
                <Phone className="w-4 h-4" />
                <span>Record Call Attempt</span>
              </button>
            )}
            {onMarkMarketed && (
              <button
                type="button"
                onClick={onMarkMarketed}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold hover:bg-[#2C67D6] transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark as Marketed</span>
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

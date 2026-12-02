import React, { useEffect, useState } from 'react';
import { AlertCircle, CalendarClock, Loader2, Phone, PhoneCall, X } from 'lucide-react';
import { ApiError } from '../../api/client';
import type { EmployeeQueueItem, RecordCallAttemptPayload } from '../../types';
import { buildTelHref, formatNairobiDateTime } from '../../utils/formatters';

interface RecordCallAttemptModalProps {
  item: EmployeeQueueItem | null;
  submitting: boolean;
  error: unknown;
  onCancel: () => void;
  onSubmit: (payload: RecordCallAttemptPayload) => Promise<void>;
}

const CALL_OUTCOME_OPTIONS = [
  { value: 'reached', label: 'Reached' },
  { value: 'interested', label: 'Interested' },
  { value: 'callback', label: 'Callback Scheduled' },
  { value: 'no_answer', label: 'No Answer' },
  { value: 'busy', label: 'Busy' },
  { value: 'voicemail', label: 'Voicemail' },
  { value: 'unreachable', label: 'Unreachable' },
  { value: 'wrong_number', label: 'Wrong Number' },
  { value: 'not_interested', label: 'Not Interested' },
] as const;

function toNairobiDateTimeLocalValue(iso?: string | null): string {
  if (!iso) return '';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(parsed);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')}T${hour}:${get('minute')}`;
}

function toNairobiIsoString(localValue: string): string {
  if (!localValue) return '';
  return `${localValue}:00+03:00`;
}

export function RecordCallAttemptModal({
  item,
  submitting,
  error,
  onCancel,
  onSubmit,
}: RecordCallAttemptModalProps) {
  const [outcome, setOutcome] = useState<string>('reached');
  const [notes, setNotes] = useState<string>('');
  const [callbackLocal, setCallbackLocal] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) {
      setOutcome('reached');
      setNotes('');
      setCallbackLocal('');
      setValidationError(null);
      return;
    }

    const existingOutcome = (item.call_outcome || item.call_status || '').toLowerCase().trim();
    const isCallbackAlias =
      existingOutcome === 'callback' ||
      existingOutcome === 'callback_requested' ||
      existingOutcome === 'callback_required' ||
      existingOutcome === 'callback_scheduled';
    const normalizedOutcome = isCallbackAlias ? 'callback' : existingOutcome;
    const matched = CALL_OUTCOME_OPTIONS.some((opt) => opt.value === normalizedOutcome);
    setOutcome(matched ? normalizedOutcome : 'reached');
    setNotes('');
    setCallbackLocal(
      isCallbackAlias && item.callback_at
        ? toNairobiDateTimeLocalValue(item.callback_at)
        : ''
    );
    setValidationError(null);
  }, [item]);

  if (!item) return null;

  const telHref = buildTelHref(item.phone);
  const apiError = error instanceof ApiError ? error : null;
  const fieldErrors = apiError?.errors ?? {};
  const errorMessage =
    validationError ||
    (error instanceof Error ? error.message : error ? 'Unable to record call attempt. Please try again.' : null);

  const outcomeError = fieldErrors.outcome?.[0] || fieldErrors.call_outcome?.[0];
  const notesError = fieldErrors.notes?.[0] || fieldErrors.call_notes?.[0];
  const callbackError = fieldErrors.callback_at?.[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setValidationError(null);

    if (!outcome) {
      setValidationError('Please select a call outcome.');
      return;
    }

    if (outcome === 'callback' && !callbackLocal) {
      setValidationError('Please select a callback date and time.');
      return;
    }

    const payload: RecordCallAttemptPayload = {
      outcome,
    };

    if (notes.trim()) {
      payload.notes = notes.trim();
    }

    if (outcome === 'callback' && callbackLocal) {
      payload.callback_at = toNairobiIsoString(callbackLocal);
    }

    await onSubmit(payload);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17243A]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-call-attempt-title"
    >
      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_20px_50px_rgba(23,36,58,0.16)] max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5EAF2]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F4F7FF] text-[#3979EF] flex items-center justify-center">
              <PhoneCall className="w-4 h-4" />
            </div>
            <h2
              id="record-call-attempt-title"
              className="font-display text-[16px] font-semibold text-[#17243A]"
            >
              Record Call Attempt
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-40 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] p-4 space-y-2.5 text-[13px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#718096]">Customer</span>
              <span className="font-medium text-[#17243A] text-right">
                {item.name || `Customer #${item.record_id}`}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[#718096]">Phone</span>
              {telHref ? (
                <a
                  href={telHref}
                  className="inline-flex items-center gap-1.5 font-mono text-[#3979EF] hover:text-[#2C67D6] font-medium tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{item.phone}</span>
                </a>
              ) : (
                <span className="text-[#718096]">Unavailable</span>
              )}
            </div>

            {item.last_attempted_at && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#718096]">Last attempt</span>
                <span className="text-[#17243A] text-right tabular-nums">
                  {formatNairobiDateTime(item.last_attempted_at)}
                </span>
              </div>
            )}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#DC5656]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="call-attempt-outcome"
              className="block text-[13px] font-medium text-[#17243A] mb-1.5"
            >
              Call outcome
            </label>
            <select
              id="call-attempt-outcome"
              value={outcome}
              disabled={submitting}
              onChange={(e) => setOutcome(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white text-[13.5px] text-[#17243A] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15 disabled:opacity-60"
            >
              {CALL_OUTCOME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {outcomeError && (
              <p className="text-[12px] text-[#DC5656] mt-1">{outcomeError}</p>
            )}
          </div>

          {outcome === 'callback' && (
            <div>
              <label
                htmlFor="call-attempt-callback"
                className="flex items-center gap-1.5 text-[13px] font-medium text-[#17243A] mb-1.5"
              >
                <CalendarClock className="w-3.5 h-3.5 text-[#3979EF]" />
                <span>Callback date &amp; time (EAT)</span>
              </label>
              <input
                id="call-attempt-callback"
                type="datetime-local"
                required
                disabled={submitting}
                value={callbackLocal}
                onChange={(e) => setCallbackLocal(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl border border-[#E5EAF2] bg-white text-[13.5px] text-[#17243A] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15 disabled:opacity-60"
              />
              {callbackError && (
                <p className="text-[12px] text-[#DC5656] mt-1">{callbackError}</p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="call-attempt-notes"
              className="block text-[13px] font-medium text-[#17243A] mb-1.5"
            >
              Call notes
            </label>
            <textarea
              id="call-attempt-notes"
              rows={3}
              disabled={submitting}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summarize key takeaways, customer response, or callback context..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5EAF2] bg-white text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15 disabled:opacity-60 resize-y"
            />
            {notesError && (
              <p className="text-[12px] text-[#DC5656] mt-1">{notesError}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={submitting}
              className="px-4 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold hover:bg-[#2C67D6] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Saving...' : 'Save Call Attempt'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

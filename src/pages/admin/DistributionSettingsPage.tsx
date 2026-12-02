import React, { useCallback, useEffect, useState } from 'react';
import { Clock, Globe, Loader2, RefreshCw, Save, Sliders } from 'lucide-react';
import { ApiError } from '../../api/client';
import {
  BASELINE_DISTRIBUTION_SETTINGS,
  getDistributionSettings,
  updateDistributionSettings,
} from '../../api/settings.api';
import { ErrorState } from '../../components/shared/StatePanels';
import { useToast } from '../../context/ToastContext';
import type { DistributionSettings } from '../../types';

const STRATEGY_LABELS: Record<string, string> = {
  least_pending_round_robin: 'Least pending with fair rotating allocation',
};

function formatTimeShort(timeStr: string): string {
  return timeStr.length >= 5 ? timeStr.slice(0, 5) : timeStr;
}

export function DistributionSettingsPage() {
  const { showToast } = useToast();

  const [settings, setSettings] = useState<DistributionSettings>(
    BASELINE_DISTRIBUTION_SETTINGS
  );
  const [draft, setDraft] = useState<DistributionSettings>(
    BASELINE_DISTRIBUTION_SETTINGS
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [backendSupported, setBackendSupported] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getDistributionSettings();
      setSettings(result);
      setDraft(result);
      setBackendSupported(true);
    } catch (err) {
      if (err instanceof ApiError && err.isIntegrationPending) {
        setBackendSupported(false);
        setSettings(BASELINE_DISTRIBUTION_SETTINGS);
        setDraft(BASELINE_DISTRIBUTION_SETTINGS);
      } else {
        setError(err);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!backendSupported) return;

    setSaving(true);
    try {
      const updated = await updateDistributionSettings(draft);
      setSettings(updated);
      setDraft(updated);
      showToast({
        variant: 'success',
        title: 'Distribution settings updated',
        description: 'Your distribution settings have been saved.',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Unable to save settings',
        description:
          err instanceof Error
            ? err.message
            : 'Unable to save distribution settings. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const hasChanges =
    draft.automatic_distribution_enabled !== settings.automatic_distribution_enabled ||
    draft.assignment_strategy !== settings.assignment_strategy ||
    draft.timezone !== settings.timezone ||
    draft.daily_distribution_time !== settings.daily_distribution_time;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
          Distribution Settings
        </h2>
        <p className="text-[13.5px] text-[#718096] mt-0.5">
          Configure automated assignment rules, business timezone, and daily distribution schedule.
        </p>
      </div>

      {Boolean(error) && <ErrorState error={error} onRetry={loadSettings} />}

      {!loading && !backendSupported && !error && (
        <div className="rounded-2xl border border-[#E5EAF2] bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[13.5px] font-semibold text-[#17243A]">
              Settings are currently read-only
            </p>
            <p className="text-[12.5px] text-[#718096] mt-0.5">
              Showing the current default configuration. Editing is temporarily unavailable.
            </p>
          </div>
          <button
            type="button"
            onClick={loadSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF] text-[12.5px] font-medium text-[#17243A] hover:bg-[#EDF3FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Automatic Distribution */}
          <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Sliders className="w-4 h-4 text-[#3979EF]" />
                  <h3 className="font-display text-[15px] font-semibold text-[#17243A]">
                    Automatic distribution
                  </h3>
                </div>
                <p className="text-[13px] text-[#718096] leading-relaxed">
                  Automatically allocate eligible intelligence records to active employees.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={draft.automatic_distribution_enabled}
                disabled={!backendSupported || loading}
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    automatic_distribution_enabled: !prev.automatic_distribution_enabled,
                  }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3979EF] ${
                  draft.automatic_distribution_enabled ? 'bg-[#3979EF]' : 'bg-[#CBD5E1]'
                } ${!backendSupported || loading ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition duration-200 ${
                    draft.automatic_distribution_enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#E5EAF2] flex items-center justify-between text-[13px]">
              <span className="text-[#718096]">Current state</span>
              <span className="font-semibold text-[#16A36A]">
                {draft.automatic_distribution_enabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>

          {/* Assignment Strategy */}
          <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between">
            <div>
              <h3 className="font-display text-[15px] font-semibold text-[#17243A] mb-1.5">
                Assignment strategy
              </h3>
              <p className="text-[13px] text-[#718096] leading-relaxed">
                Method used to distribute records fairly across active employees.
              </p>
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#E5EAF2]">
              <p className="text-[13.5px] font-medium text-[#17243A]">
                {STRATEGY_LABELS[draft.assignment_strategy] || draft.assignment_strategy}
              </p>
            </div>
          </div>

          {/* Business Timezone */}
          <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Globe className="w-4 h-4 text-[#3979EF]" />
                <h3 className="font-display text-[15px] font-semibold text-[#17243A]">
                  Business timezone
                </h3>
              </div>
              <p className="text-[13px] text-[#718096] leading-relaxed">
                Reference timezone used for daily work dates, cutoffs, and operational timestamps.
              </p>
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#E5EAF2]">
              <p className="text-[14px] font-semibold text-[#17243A]">
                {draft.timezone === 'Africa/Nairobi'
                  ? 'Africa/Nairobi (UTC+3)'
                  : draft.timezone}
              </p>
            </div>
          </div>

          {/* Daily Distribution Time */}
          <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Clock className="w-4 h-4 text-[#3979EF]" />
                <h3 className="font-display text-[15px] font-semibold text-[#17243A]">
                  Daily distribution
                </h3>
              </div>
              <p className="text-[13px] text-[#718096] leading-relaxed">
                Scheduled daily batch execution time in the business timezone.
              </p>
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#E5EAF2] flex items-center justify-between gap-3">
              <span className="text-[13px] text-[#718096]">Scheduled run</span>
              {backendSupported ? (
                <input
                  type="time"
                  value={formatTimeShort(draft.daily_distribution_time)}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      daily_distribution_time: `${e.target.value}:00`,
                    }))
                  }
                  className="h-9 px-3 rounded-lg border border-[#E5EAF2] font-mono text-[13.5px] text-[#17243A] focus:outline-none focus:border-[#3979EF]"
                />
              ) : (
                <span className="font-mono text-[15px] font-semibold text-[#17243A] tabular-nums">
                  {formatTimeShort(draft.daily_distribution_time)}
                </span>
              )}
            </div>
          </div>
        </div>

        {backendSupported && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!hasChanges || saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#3979EF] text-white text-[13.5px] font-medium hover:bg-[#2C67D6] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{saving ? 'Saving...' : 'Save Distribution Settings'}</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

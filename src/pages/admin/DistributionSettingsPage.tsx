import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  Play,
  Sliders,
} from 'lucide-react';
import {
  BASELINE_DISTRIBUTION_SETTINGS,
  runSports369Distribution,
  updateAutomaticDistribution,
} from '../../api/settings.api';
import { useToast } from '../../context/ToastContext';
import type { Sports369DistributionRunResponse } from '../../types';
import { formatNumber } from '../../utils/formatters';

const STRATEGY_LABELS: Record<string, string> = {
  least_pending_round_robin: 'Least pending with fair rotating allocation',
};

function formatTimeShort(timeStr: string): string {
  return timeStr.length >= 5 ? timeStr.slice(0, 5) : timeStr;
}

export function DistributionSettingsPage() {
  const { showToast } = useToast();

  const [automaticEnabled, setAutomaticEnabled] = useState<boolean>(
    BASELINE_DISTRIBUTION_SETTINGS.automatic_distribution_enabled
  );
  const [automaticSyncedFromBackend, setAutomaticSyncedFromBackend] = useState(false);
  const [togglingAutomatic, setTogglingAutomatic] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const [runningSports369, setRunningSports369] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [lastRunResult, setLastRunResult] =
    useState<Sports369DistributionRunResponse | null>(null);

  const handleToggleAutomatic = async () => {
    if (togglingAutomatic) return;
    const nextEnabled = !automaticEnabled;
    setTogglingAutomatic(true);
    setToggleError(null);

    try {
      const response = await updateAutomaticDistribution(nextEnabled);
      const confirmedState =
        response.automatic_distribution_enabled ?? response.enabled ?? nextEnabled;
      setAutomaticEnabled(Boolean(confirmedState));
      setAutomaticSyncedFromBackend(true);
      showToast({
        variant: 'success',
        title: `Automatic distribution ${confirmedState ? 'enabled' : 'disabled'}`,
        description:
          response.message ||
          `Automatic distribution is now ${confirmedState ? 'enabled' : 'disabled'}.`,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to update automatic distribution setting.';
      setToggleError(message);
      showToast({
        variant: 'error',
        title: 'Unable to update automatic distribution',
        description: message,
      });
    } finally {
      setTogglingAutomatic(false);
    }
  };

  const handleRunSports369 = async () => {
    if (runningSports369) return;
    setRunningSports369(true);
    setRunError(null);

    try {
      const result = await runSports369Distribution();
      setLastRunResult(result);
      showToast({
        variant: 'success',
        title: 'Sports369 distribution completed',
        description:
          result.message || 'Sports369 record distribution run was triggered successfully.',
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to trigger Sports369 distribution run.';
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

  const settings = BASELINE_DISTRIBUTION_SETTINGS;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
          Distribution Settings
        </h2>
        <p className="text-[13.5px] text-[#718096] mt-0.5">
          Control automatic record distribution, trigger manual Sports369 runs, and review baseline schedule rules.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E5EAF2] bg-white px-5 py-4">
        <p className="text-[13.5px] font-semibold text-[#17243A]">
          General schedule configuration is read-only
        </p>
        <p className="text-[12.5px] text-[#718096] mt-0.5">
          Automatic distribution defaults to disabled until updated. Strategy, timezone, and daily schedule values reflect system defaults while general settings retrieval is unavailable from the backend.
        </p>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Automatic Distribution */}
          <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between">
            <div>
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
                  aria-checked={automaticEnabled}
                  aria-label="Toggle automatic distribution"
                  disabled={togglingAutomatic}
                  onClick={handleToggleAutomatic}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3979EF] ${
                    automaticEnabled ? 'bg-[#3979EF]' : 'bg-[#CBD5E1]'
                  } ${togglingAutomatic ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-xs transform transition duration-200 ${
                      automaticEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {toggleError && (
                <div className="mt-3 rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] px-3 py-2 flex items-start gap-2 text-[12px] text-[#B91C1C]">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{toggleError}</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#E5EAF2] flex items-center justify-between text-[13px]">
              <span className="text-[#718096]">
                {togglingAutomatic
                  ? 'Updating setting...'
                  : automaticSyncedFromBackend
                    ? 'Confirmed state'
                    : 'Default state (unconfirmed)'}
              </span>
              <span
                className={`font-semibold ${
                  automaticEnabled ? 'text-[#16A36A]' : 'text-[#526075]'
                }`}
              >
                {automaticEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>

          {/* Manual Sports369 Distribution Run */}
          <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Play className="w-4 h-4 text-[#3979EF]" />
                <h3 className="font-display text-[15px] font-semibold text-[#17243A]">
                  Sports369 distribution run
                </h3>
              </div>
              <p className="text-[13px] text-[#718096] leading-relaxed">
                Immediately trigger backend allocation for eligible Sports369 records across active employees.
              </p>

              {runError && (
                <div className="mt-3 rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] px-3 py-2 flex items-start gap-2 text-[12px] text-[#B91C1C]">
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{runError}</span>
                </div>
              )}

              {lastRunResult && !runError && (
                <div className="mt-3 rounded-xl border border-[#16A36A]/25 bg-[#ECFDF5] px-3 py-2 flex items-start gap-2 text-[12px] text-[#15803D]">
                  <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-medium">
                      {lastRunResult.message || 'Distribution run completed.'}
                    </p>
                    {(lastRunResult.distributed_count !== undefined ||
                      lastRunResult.assigned_count !== undefined ||
                      lastRunResult.skipped_count !== undefined) && (
                      <p className="mt-0.5 text-[11.5px] tabular-nums">
                        {lastRunResult.distributed_count !== undefined &&
                          `Distributed: ${formatNumber(lastRunResult.distributed_count)} `}
                        {lastRunResult.assigned_count !== undefined &&
                          `Assigned: ${formatNumber(lastRunResult.assigned_count)} `}
                        {lastRunResult.skipped_count !== undefined &&
                          `Skipped: ${formatNumber(lastRunResult.skipped_count)}`}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#E5EAF2] flex items-center justify-between gap-3">
              <span className="text-[12.5px] text-[#718096]">Manual batch trigger</span>
              <button
                type="button"
                onClick={handleRunSports369}
                disabled={runningSports369}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-medium hover:bg-[#2C67D6] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {runningSports369 ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{runningSports369 ? 'Running...' : 'Run Sports369 Distribution'}</span>
              </button>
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
                {STRATEGY_LABELS[settings.assignment_strategy] || settings.assignment_strategy}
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
                {settings.timezone === 'Africa/Nairobi'
                  ? 'Africa/Nairobi (UTC+3)'
                  : settings.timezone}
              </p>
            </div>
          </div>

          {/* Daily Distribution Time */}
          <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between md:col-span-2">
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
              <span className="font-mono text-[15px] font-semibold text-[#17243A] tabular-nums">
                {formatTimeShort(settings.daily_distribution_time)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

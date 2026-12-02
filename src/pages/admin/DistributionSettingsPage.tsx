import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Clock,
  Globe,
  ShieldCheck,
  Sliders,
  UploadCloud,
} from 'lucide-react';
import { toUserFriendlyErrorMessage } from '../../api/client';
import {
  BASELINE_DISTRIBUTION_SETTINGS,
  updateAutomaticDistribution,
} from '../../api/settings.api';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const STRATEGY_LABELS: Record<string, string> = {
  least_pending_round_robin: 'Least pending with fair rotating allocation',
};

const GLOBAL_GUARDRAILS = [
  'Maximum of 5 active assignments per active employee at any time.',
  'All active employees are eligible for record distribution.',
  'Customer phone numbers cannot be assigned more than once per workday.',
  'Existing assignments are preserved and never overwritten.',
] as const;

function formatTimeShort(timeStr: string): string {
  return timeStr.length >= 5 ? timeStr.slice(0, 5) : timeStr;
}

export function DistributionSettingsPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [automaticEnabled, setAutomaticEnabled] = useState<boolean>(
    BASELINE_DISTRIBUTION_SETTINGS.automatic_distribution_enabled
  );
  const [automaticUpdated, setAutomaticUpdated] = useState(false);
  const [togglingAutomatic, setTogglingAutomatic] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

  const handleToggleAutomatic = async () => {
    if (!isAdmin || togglingAutomatic) return;
    const nextEnabled = !automaticEnabled;
    setTogglingAutomatic(true);
    setToggleError(null);

    try {
      const response = await updateAutomaticDistribution(nextEnabled);
      const confirmedState =
        response.automatic_distribution_enabled ?? response.enabled ?? nextEnabled;
      setAutomaticEnabled(Boolean(confirmedState));
      setAutomaticUpdated(true);
      showToast({
        variant: 'success',
        title: `Automatic distribution ${confirmedState ? 'enabled' : 'disabled'}`,
        description:
          response.message ||
          `Automatic daily distribution is now ${confirmedState ? 'enabled' : 'disabled'}.`,
      });
    } catch (err) {
      const message = toUserFriendlyErrorMessage(
        err,
        'Unable to update automatic distribution setting.'
      );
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

  const settings = BASELINE_DISTRIBUTION_SETTINGS;
  const dailyTimeLabel = `${formatTimeShort(settings.daily_distribution_time)} EAT`;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
            Distribution Settings
          </h2>
          <p className="text-[13.5px] text-[#718096] mt-0.5">
            Configure automatic daily distribution, workspace timezone, and global allocation rules.
          </p>
        </div>

        <Link
          to="/admin/import-distribution"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-medium hover:bg-[#2C67D6] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <UploadCloud className="w-4 h-4" />
          <span>Open Import &amp; Distribution</span>
        </Link>
      </div>

      {/* Automatic Daily Distribution + Next Scheduled Run */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Sliders className="w-4 h-4 text-[#3979EF]" />
                  <h3 className="font-display text-[15px] font-semibold text-[#17243A]">
                    Automatic daily distribution
                  </h3>
                </div>
                <p className="text-[13px] text-[#718096] leading-relaxed">
                  Automatically distribute eligible unassigned records to active employees at the daily schedule time.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={automaticEnabled}
                aria-label="Toggle automatic daily distribution"
                disabled={!isAdmin || togglingAutomatic}
                onClick={handleToggleAutomatic}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3979EF] ${
                  automaticEnabled ? 'bg-[#3979EF]' : 'bg-[#CBD5E1]'
                } ${!isAdmin || togglingAutomatic ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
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
                : automaticUpdated
                  ? 'Updated status'
                  : 'Default status'}
            </span>
            <StatusBadge status={automaticEnabled ? 'active' : 'inactive'} />
          </div>
        </div>

        {/* Next Scheduled Execution */}
        <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <CalendarClock className="w-4 h-4 text-[#3979EF]" />
              <h3 className="font-display text-[15px] font-semibold text-[#17243A]">
                Next scheduled distribution
              </h3>
            </div>
            <p className="text-[13px] text-[#718096] leading-relaxed">
              Daily automated distribution cadence based on your current automatic distribution preference.
            </p>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#E5EAF2] flex items-center justify-between gap-3 text-[13px]">
            <span className="text-[#718096]">Next daily cycle</span>
            <span className="font-mono font-semibold text-[#17243A] tabular-nums">
              {automaticEnabled ? `Daily at ${dailyTimeLabel}` : 'Not scheduled (disabled)'}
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
              Method used to distribute eligible records fairly across active employees.
            </p>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#E5EAF2]">
            <p className="text-[13.5px] font-medium text-[#17243A]">
              {STRATEGY_LABELS[settings.assignment_strategy] || settings.assignment_strategy}
            </p>
          </div>
        </div>

        {/* Business Timezone & Daily Window */}
        <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <Globe className="w-4 h-4 text-[#3979EF]" />
              <h3 className="font-display text-[15px] font-semibold text-[#17243A]">
                Business timezone &amp; daily time
              </h3>
            </div>
            <p className="text-[13px] text-[#718096] leading-relaxed">
              Reference timezone and scheduled run window used for daily work dates and cutoffs.
            </p>
          </div>

          <div className="mt-4 pt-3.5 border-t border-[#E5EAF2] flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <span className="font-semibold text-[#17243A]">
              {settings.timezone === 'Africa/Nairobi'
                ? 'Africa/Nairobi (UTC+3)'
                : settings.timezone}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#17243A] tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#718096]" />
              <span>{dailyTimeLabel}</span>
            </span>
          </div>
        </div>
      </section>

      {/* Operational Guardrails & Manual Run Location */}
      <section className="bg-white rounded-2xl border border-[#E5EAF2] p-5 sm:p-6 shadow-[0_2px_10px_rgba(23,36,58,0.03)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] text-[#3979EF] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-[15.5px] font-semibold text-[#17243A]">
                Global distribution rules
              </h3>
              <p className="text-[12.5px] text-[#718096]">
                Consistent safeguards applied across automatic and manual distribution runs.
              </p>
            </div>
          </div>

          <Link
            to="/admin/import-distribution"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#3979EF] hover:text-[#2C67D6] whitespace-nowrap shrink-0"
          >
            <span>Run manual distribution or import CSV</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 pt-3 border-t border-[#E5EAF2]">
          {GLOBAL_GUARDRAILS.map((rule, index) => (
            <li
              key={rule}
              className="flex items-start gap-2.5 text-[13px] text-[#334155] leading-relaxed"
            >
              <span className="font-mono text-[12px] font-semibold text-[#3979EF] tabular-nums mt-0.5 shrink-0">
                {String(index + 1).padStart(2, '0')}.
              </span>
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

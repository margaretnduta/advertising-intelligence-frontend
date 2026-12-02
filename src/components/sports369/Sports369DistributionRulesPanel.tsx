import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';

const DISTRIBUTION_RULES = [
  'Each active employee can have a maximum of five active assignments.',
  'All active employees are eligible for assignments.',
  'Distribution should balance workloads fairly.',
  'A customer phone number must not be assigned more than once per workday.',
  'Existing assignments must not be overwritten.',
  'Amount group must not determine employee eligibility.',
  'Importing and distributing are separate operations.',
  'Manual and scheduled distribution follow the same distribution rules.',
] as const;

export function Sports369DistributionRulesPanel() {
  const [expanded, setExpanded] = useState(true);

  return (
    <section className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F4F7FF]/50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#F4F7FF] border border-[#E5EAF2] text-[#3979EF] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-[15px] font-semibold text-[#17243A]">
              Sports369 Distribution Rules
            </h3>
            <p className="text-[12.5px] text-[#718096] truncate">
              Operational constraints enforced for manual and scheduled batch distribution
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#526075] shrink-0 whitespace-nowrap">
          <span>{expanded ? 'Hide rules' : 'View rules'}</span>
          {expanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="px-5 sm:px-6 pb-5 pt-2 border-t border-[#E5EAF2]">
          <ol className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5 pt-2">
            {DISTRIBUTION_RULES.map((rule, index) => (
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
          </ol>
        </div>
      )}
    </section>
  );
}

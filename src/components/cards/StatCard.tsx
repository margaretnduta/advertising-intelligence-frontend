import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { formatNumber } from '../../utils/formatters';

interface StatCardProps {
  title: string;
  value: number | string | null | undefined;
  icon: LucideIcon;
  comparison?: number | null;
  comparisonLabel?: string;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  comparison,
  comparisonLabel,
}: StatCardProps) {
  const hasComparison = comparison !== undefined && comparison !== null;
  const isPositive = hasComparison && comparison >= 0;

  return (
    <div className="bg-white rounded-2xl border border-[#E5EAF2] p-5 shadow-[0_2px_10px_rgba(23,36,58,0.03)] hover:border-[#CFD9EA] transition-colors flex flex-col justify-between">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-full bg-[#F4F7FF] border border-[#E5EAF2] flex items-center justify-center text-[#17243A] shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <span className="text-[13.5px] font-medium text-[#17243A] leading-snug">
          {title}
        </span>
      </div>

      <div className="flex items-end justify-between gap-3">
        <span className="font-display text-[28px] font-semibold text-[#17243A] leading-none tabular-nums tracking-tight">
          {typeof value === 'number' ? formatNumber(value) : value ?? '0'}
        </span>

        {hasComparison && (
          <div className="text-right leading-tight">
            <span
              className={`block text-[12.5px] font-semibold tabular-nums ${
                isPositive ? 'text-[#16A36A]' : 'text-[#DC5656]'
              }`}
            >
              {isPositive ? `+${comparison}%` : `${comparison}%`}
            </span>
            {comparisonLabel && (
              <span className="block text-[11px] text-[#718096] mt-0.5">
                {comparisonLabel}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

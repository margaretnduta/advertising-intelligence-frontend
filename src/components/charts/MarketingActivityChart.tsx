import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import type { MarketingActivityPoint } from '../../types';
import { EmptyState } from '../shared/StatePanels';

interface MarketingActivityChartProps {
  data: MarketingActivityPoint[];
  loading?: boolean;
}

export function MarketingActivityChart({
  data,
  loading = false,
}: MarketingActivityChartProps) {
  if (loading) {
    return (
      <div className="h-[260px] w-full flex flex-col justify-end gap-3 p-2">
        <div className="h-full w-full rounded-xl bg-[#F4F7FF] animate-pulse" />
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center">
        <EmptyState
          icon={<BarChart3 className="w-5 h-5" />}
          title="No marketing activity recorded yet"
          description="Activity will appear here once employees begin marking assigned records as marketed."
        />
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 12, left: -12, bottom: 4 }}>
          <defs>
            <linearGradient id="marketingActivityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3979EF" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#3979EF" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="0"
            vertical={false}
            stroke="#EDF3FF"
            strokeWidth={1}
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#718096', fontSize: 12 }}
            dy={8}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#718096', fontSize: 12 }}
          />
          <Tooltip
            cursor={{ stroke: '#3979EF', strokeWidth: 1, strokeDasharray: '4 4' }}
            content={({ active, payload, label }) => {
              if (!active || !payload || !payload.length) return null;
              const point = payload[0].payload as MarketingActivityPoint;
              return (
                <div className="bg-white rounded-xl border border-[#E5EAF2] shadow-[0_8px_20px_rgba(23,36,58,0.1)] px-3.5 py-2.5">
                  <p className="text-[11px] font-medium text-[#718096]">
                    {point.date || label}
                  </p>
                  <p className="font-display text-[15px] font-semibold text-[#17243A] tabular-nums mt-0.5">
                    {point.count} {point.count === 1 ? 'record' : 'records'} marketed
                  </p>
                </div>
              );
            }}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#3979EF"
            strokeWidth={2.5}
            fill="url(#marketingActivityFill)"
            activeDot={{
              r: 5,
              fill: '#3979EF',
              stroke: '#FFFFFF',
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Users } from 'lucide-react';
import type { EmployeeWorkloadSummary } from '../../types';
import { EmptyState } from '../shared/StatePanels';

interface WorkloadDistributionChartProps {
  workloads: EmployeeWorkloadSummary[];
}

export function WorkloadDistributionChart({ workloads }: WorkloadDistributionChartProps) {
  if (!workloads || workloads.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center">
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No employee workload data"
          description="Pending workload distribution will render once active employees hold assigned records."
        />
      </div>
    );
  }

  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={workloads}
          margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
          barSize={18}
        >
          <CartesianGrid
            strokeDasharray="0"
            vertical={false}
            stroke="#EDF3FF"
            strokeWidth={1}
          />
          <XAxis
            dataKey="employee_name"
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#718096', fontSize: 12 }}
            tickFormatter={(val: string) =>
              val.length > 12 ? `${val.slice(0, 12)}...` : val
            }
            dy={6}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: '#718096', fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: '#F4F7FF' }}
            content={({ active, payload }) => {
              if (!active || !payload || !payload.length) return null;
              const item = payload[0].payload as EmployeeWorkloadSummary;
              return (
                <div className="bg-white rounded-xl border border-[#E5EAF2] shadow-[0_8px_20px_rgba(23,36,58,0.1)] px-3.5 py-2.5">
                  <p className="text-[12px] font-medium text-[#17243A]">
                    {item.employee_name}
                  </p>
                  <p className="text-[13px] font-semibold text-[#3979EF] tabular-nums mt-0.5">
                    {item.pending_count} pending
                  </p>
                </div>
              );
            }}
          />
          <Bar
            dataKey="pending_count"
            fill="#3979EF"
            radius={[6, 6, 0, 0]}
            background={{ fill: '#F4F7FF', radius: 6 }}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

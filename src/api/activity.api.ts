import { apiRequest, normalizePaginatedResponse } from './client';
import type { MarketingActivityRecord, PaginatedResponse } from '../types';

export interface MarketingActivityQueryParams {
  search?: string;
  employee_id?: number | string;
  start_date?: string;
  end_date?: string;
  page?: number;
  per_page?: number;
}

export interface MarketingActivityResponse extends PaginatedResponse<MarketingActivityRecord> {
  totals?: {
    total_marketed: number;
    today_marketed?: number;
  };
}

export async function getMarketingActivity(
  params: MarketingActivityQueryParams = {}
): Promise<MarketingActivityResponse> {
  const raw = await apiRequest<Record<string, unknown>>('/admin/marketing-activity', {
    method: 'GET',
    params: { ...params },
  });

  const paginated = normalizePaginatedResponse<MarketingActivityRecord>(
    raw,
    params.page ?? 1,
    params.per_page ?? 20
  );

  const totals =
    raw.totals && typeof raw.totals === 'object'
      ? (raw.totals as { total_marketed: number; today_marketed?: number })
      : { total_marketed: paginated.meta.total };

  return {
    ...paginated,
    totals,
  };
}

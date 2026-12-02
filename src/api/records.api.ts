import { apiRequest, normalizePaginatedResponse } from './client';
import type {
  AdminOverviewData,
  IntelligenceRecord,
  PaginatedResponse,
} from '../types';

export interface IntelligenceRecordQueryParams {
  search?: string;
  status?: string;
  assignment_status?: string;
  amount_group?: string;
  source_type?: string;
  sort_by?: string;
  sort_dir?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
}

export interface OverviewQueryParams {
  period?: 'today' | '7d' | '30d' | 'custom';
  start_date?: string;
  end_date?: string;
}

export async function getAdminOverview(
  params: OverviewQueryParams = {}
): Promise<AdminOverviewData> {
  const raw = await apiRequest<AdminOverviewData | { data: AdminOverviewData }>(
    '/admin/dashboard/overview',
    {
      method: 'GET',
      params: { ...params },
    }
  );

  if (raw && typeof raw === 'object' && 'data' in raw && raw.data) {
    return raw.data;
  }

  return raw as AdminOverviewData;
}

export async function getIntelligenceRecords(
  params: IntelligenceRecordQueryParams = {}
): Promise<PaginatedResponse<IntelligenceRecord>> {
  const raw = await apiRequest<unknown>('/admin/intelligence-records', {
    method: 'GET',
    params: { ...params },
  });

  return normalizePaginatedResponse<IntelligenceRecord>(
    raw,
    params.page ?? 1,
    params.per_page ?? 20
  );
}

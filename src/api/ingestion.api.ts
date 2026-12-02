import { apiRequest, normalizePaginatedResponse } from './client';
import type { IngestionRun, PaginatedResponse } from '../types';

export interface IngestionQueryParams {
  status?: string;
  search?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  per_page?: number;
}

export async function getIngestionRuns(
  params: IngestionQueryParams = {}
): Promise<PaginatedResponse<IngestionRun>> {
  const raw = await apiRequest<unknown>('/admin/ingestion-runs', {
    method: 'GET',
    params: { ...params },
  });

  return normalizePaginatedResponse<IngestionRun>(
    raw,
    params.page ?? 1,
    params.per_page ?? 15
  );
}

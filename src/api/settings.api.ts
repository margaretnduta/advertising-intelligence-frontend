import { apiRequest } from './client';
import type { DistributionSettings } from '../types';

export const BASELINE_DISTRIBUTION_SETTINGS: DistributionSettings = {
  automatic_distribution_enabled: true,
  assignment_strategy: 'least_pending_round_robin',
  timezone: 'Africa/Nairobi',
  daily_distribution_time: '07:00:00',
};

export async function getDistributionSettings(): Promise<DistributionSettings> {
  const raw = await apiRequest<DistributionSettings | { data: DistributionSettings }>(
    '/admin/distribution-settings',
    {
      method: 'GET',
    }
  );

  if (raw && typeof raw === 'object' && 'data' in raw && raw.data) {
    return raw.data;
  }

  return raw as DistributionSettings;
}

export async function updateDistributionSettings(
  payload: Partial<DistributionSettings>
): Promise<DistributionSettings> {
  const raw = await apiRequest<DistributionSettings | { data: DistributionSettings }>(
    '/admin/distribution-settings',
    {
      method: 'PATCH',
      body: payload,
    }
  );

  if (raw && typeof raw === 'object' && 'data' in raw && raw.data) {
    return raw.data;
  }

  return raw as DistributionSettings;
}

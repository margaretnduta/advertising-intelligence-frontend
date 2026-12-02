import { apiRequest } from './client';
import type {
  AutomaticDistributionResponse,
  DistributionSettings,
  Sports369DistributionRunResponse,
} from '../types';

export const BASELINE_DISTRIBUTION_SETTINGS: DistributionSettings = {
  automatic_distribution_enabled: false,
  assignment_strategy: 'least_pending_round_robin',
  timezone: 'Africa/Nairobi',
  daily_distribution_time: '07:00:00',
};

export async function updateAutomaticDistribution(
  enabled: boolean
): Promise<AutomaticDistributionResponse> {
  const raw = await apiRequest<
    AutomaticDistributionResponse | { data: AutomaticDistributionResponse }
  >('/admin/distribution/automatic', {
    method: 'PUT',
    body: {
      automatic_distribution_enabled: enabled,
    },
  });

  if (raw && typeof raw === 'object' && 'data' in raw && raw.data) {
    return raw.data;
  }

  return (raw && typeof raw === 'object' ? raw : {}) as AutomaticDistributionResponse;
}

export async function runSports369Distribution(): Promise<Sports369DistributionRunResponse> {
  const raw = await apiRequest<
    | Sports369DistributionRunResponse
    | { data: Sports369DistributionRunResponse; message?: string }
  >('/admin/distribution/sports369/run', {
    method: 'POST',
  });

  if (
    raw &&
    typeof raw === 'object' &&
    'data' in raw &&
    raw.data &&
    typeof raw.data === 'object'
  ) {
    const nested = raw.data as Sports369DistributionRunResponse;
    const topLevelMessage =
      typeof (raw as { message?: unknown }).message === 'string'
        ? (raw as { message: string }).message
        : undefined;

    return {
      ...nested,
      ...(topLevelMessage && !nested.message ? { message: topLevelMessage } : {}),
    };
  }

  return (raw && typeof raw === 'object' ? raw : {}) as Sports369DistributionRunResponse;
}

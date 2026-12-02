const NAIROBI_TIMEZONE = 'Africa/Nairobi';

export function formatNairobiDateTime(value?: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: NAIROBI_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(parsed);
}

export function formatNairobiDate(value?: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: NAIROBI_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(parsed);
}

export function formatNairobiTime(value?: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: NAIROBI_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(parsed);
}

export function formatTodayNairobi(): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: NAIROBI_TIMEZONE,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
}

export function getNairobiDateKey(value?: string | Date | null): string | null {
  if (!value) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
  }
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: NAIROBI_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(parsed);
}

export function formatNumber(value?: number | string | null): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = typeof value === 'string' ? Number(value) : value;
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat('en-US').format(num);
}

export function formatAmount(value?: number | string | null): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = typeof value === 'string' ? Number(value) : value;
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
}

export function getInitials(name?: string | null): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function isAdminRole(role?: string | null): boolean {
  return role === 'admin' || role === 'administrator';
}

export function buildTelHref(phone?: string | null): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (!trimmed) return null;
  const hasLeadingPlus = trimmed.startsWith('+');
  const digitsOnly = trimmed.replace(/\D+/g, '');
  if (!digitsOnly) return null;
  const dialString = hasLeadingPlus ? `+${digitsOnly}` : digitsOnly;
  const encoded = hasLeadingPlus
    ? `+${encodeURIComponent(digitsOnly)}`
    : encodeURIComponent(dialString);
  return `tel:${encoded}`;
}

export function formatCallStatusLabel(value?: string | null): string {
  if (!value) return 'Not called yet';
  const normalized = value.toLowerCase().trim();
  const labels: Record<string, string> = {
    pending: 'Not called yet',
    not_called: 'Not called yet',
    callback: 'Callback scheduled',
    callback_required: 'Callback scheduled',
    callback_requested: 'Callback scheduled',
    callback_scheduled: 'Callback scheduled',
    reached: 'Reached',
    answered: 'Answered',
    interested: 'Interested',
    no_answer: 'No answer',
    unreachable: 'Unreachable',
    busy: 'Busy',
    voicemail: 'Voicemail',
    wrong_number: 'Wrong number',
    not_interested: 'Not interested',
    marketed: 'Marketed',
  };
  if (labels[normalized]) return labels[normalized];
  return normalized
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

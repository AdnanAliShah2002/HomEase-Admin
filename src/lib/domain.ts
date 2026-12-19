import {
  AdminRole,
  BookingType,
  Job,
  JobStatus,
  ServiceCategory,
  ServiceProvider,
} from '../types';

export const ACTIVE_VERTICAL_SLUGS = [
  'plumbing',
  'electrical',
  'ac_repair',
  'appliance_repair',
] as const;

export const JOB_STATUS_ORDER: JobStatus[] = [
  'searching',
  'accepted',
  'on_the_way',
  'arrived',
  'in_progress',
  'awaiting_customer_confirmation',
  'completed',
  'cancelled',
];

export const UNRESOLVED_JOB_STATUSES: ReadonlySet<JobStatus> = new Set([
  'searching',
  'accepted',
  'on_the_way',
  'arrived',
  'in_progress',
  'awaiting_customer_confirmation',
]);

export const IN_FIELD_JOB_STATUSES: ReadonlySet<JobStatus> = new Set([
  'accepted',
  'on_the_way',
  'arrived',
  'in_progress',
]);

export function normalizeCategorySlug(raw: string | null | undefined): string {
  if (!raw) return '';
  const cleaned = raw.trim().toLowerCase();
  if (
    cleaned === 'plumbing' ||
    cleaned === 'plumbing & water' ||
    cleaned.includes('plumb') ||
    cleaned.includes('geyser')
  ) {
    return 'plumbing';
  }
  if (
    cleaned === 'electrical' ||
    cleaned === 'electrical & power' ||
    cleaned.includes('electr')
  ) {
    return 'electrical';
  }
  if (
    cleaned === 'ac_repair' ||
    cleaned === 'ac-repair' ||
    cleaned === 'ac_climate' ||
    cleaned === 'ac_servicing' ||
    cleaned === 'ac servicing' ||
    cleaned === 'ac & climate' ||
    cleaned.includes('air condition')
  ) {
    return 'ac_repair';
  }
  if (
    cleaned === 'appliance_repair' ||
    cleaned === 'appliance-repair' ||
    cleaned === 'appliance repair' ||
    cleaned.includes('appliance') ||
    cleaned.includes('fridge')
  ) {
    return 'appliance_repair';
  }
  if (
    cleaned === 'dry_cleaning' ||
    cleaned === 'laundry' ||
    cleaned === 'laundry & ironing'
  ) {
    return 'dry_cleaning';
  }
  if (cleaned === 'cleaning' || cleaned === 'home cleaning') {
    return 'cleaning';
  }
  if (cleaned === 'car_care' || cleaned === 'car care' || cleaned === 'car care/wash') {
    return 'car_care';
  }
  return cleaned;
}

export function isActiveVerticalSlug(slug: string | null | undefined): boolean {
  const normalized = normalizeCategorySlug(slug);
  return (ACTIVE_VERTICAL_SLUGS as readonly string[]).includes(normalized);
}

export function normalizeJobStatus(raw: string | null | undefined): JobStatus {
  const normalized = (raw ?? 'searching').trim().toLowerCase();
  if (normalized === 'awaiting_confirmation') {
    return 'awaiting_customer_confirmation';
  }
  if (JOB_STATUS_ORDER.includes(normalized as JobStatus)) {
    return normalized as JobStatus;
  }
  return 'searching';
}

export function normalizeBookingType(raw: string | null | undefined): BookingType {
  const normalized = (raw ?? 'custom_quote').trim().toLowerCase();
  if (normalized === 'instant' || normalized === 'diagnostic' || normalized === 'custom_quote') {
    return normalized;
  }
  return 'custom_quote';
}

export function formatJobStatusLabel(status: JobStatus | string): string {
  switch (normalizeJobStatus(status)) {
    case 'searching':
      return 'Searching';
    case 'accepted':
      return 'Accepted';
    case 'on_the_way':
      return 'On the way';
    case 'arrived':
      return 'Arrived';
    case 'in_progress':
      return 'In progress';
    case 'awaiting_customer_confirmation':
      return 'Awaiting confirmation';
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
  }
}

export function formatBookingTypeLabel(type: BookingType | string): string {
  switch (normalizeBookingType(type)) {
    case 'instant':
      return 'Instant Fixed';
    case 'diagnostic':
      return 'Diagnostic Visit';
    case 'custom_quote':
      return 'Custom Quote';
  }
}

export function isSearchingDelayed(job: Pick<Job, 'status' | 'created_at'>, nowMs = Date.now()): boolean {
  if (job.status !== 'searching') return false;
  const createdMs = new Date(job.created_at).getTime();
  if (Number.isNaN(createdMs)) return false;
  return nowMs - createdMs >= 2 * 60 * 60 * 1000;
}

export function isFieldJobDelayed(
  job: Pick<Job, 'status' | 'status_updated_at' | 'created_at'>,
  nowMs = Date.now()
): boolean {
  if (!IN_FIELD_JOB_STATUSES.has(job.status)) return false;
  const refTime = job.status_updated_at || job.created_at;
  const refMs = new Date(refTime).getTime();
  if (Number.isNaN(refMs)) return false;
  return nowMs - refMs >= 4 * 60 * 60 * 1000;
}

export function isJobDelayed(
  job: Pick<Job, 'status' | 'status_updated_at' | 'created_at'>,
  nowMs = Date.now()
): boolean {
  return isSearchingDelayed(job, nowMs) || isFieldJobDelayed(job, nowMs);
}

export function needsQuoteApproval(
  job: Pick<Job, 'booking_type' | 'status' | 'quoted_repair_price_rs' | 'quote_approved_at'>
): boolean {
  return (
    job.booking_type === 'diagnostic' &&
    (job.status === 'arrived' || job.status === 'in_progress') &&
    (job.quoted_repair_price_rs ?? 0) > 0 &&
    !job.quote_approved_at
  );
}

export function canManageCatalogAndThemes(role: AdminRole | string | null | undefined): boolean {
  const normalized = (role ?? '').toLowerCase();
  return normalized === 'super_admin' || normalized === 'admin';
}

export function canReviewProvidersAndDisputes(role: AdminRole | string | null | undefined): boolean {
  const normalized = (role ?? '').toLowerCase();
  return normalized === 'super_admin' || normalized === 'admin' || normalized === 'reviewer';
}

export function extractStorageObjectPath(rawPathOrUrl: string | null | undefined, bucketName: string): string | null {
  if (!rawPathOrUrl) return null;
  const trimmed = rawPathOrUrl.trim();
  if (!trimmed) return null;

  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return trimmed.replace(/^\/+/, '');
  }

  try {
    const parsed = new URL(trimmed);
    const markers = [
      `/storage/v1/object/authenticated/${bucketName}/`,
      `/storage/v1/object/public/${bucketName}/`,
      `/storage/v1/object/sign/${bucketName}/`,
      `/storage/v1/object/${bucketName}/`,
    ];
    for (const marker of markers) {
      const idx = parsed.pathname.indexOf(marker);
      if (idx !== -1) {
        return decodeURIComponent(parsed.pathname.slice(idx + marker.length));
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function resolveCategoryDisplayName(
  rawCategoryOrId: string | null | undefined,
  categories: ServiceCategory[]
): string {
  const norm = normalizeCategorySlug(rawCategoryOrId);
  const match = categories.find(
    (c) =>
      c.id === rawCategoryOrId ||
      normalizeCategorySlug(c.slug) === norm ||
      normalizeCategorySlug(c.name) === norm
  );
  if (match) return match.display_name_en || match.name;
  if (!rawCategoryOrId) return 'Uncategorized';
  return rawCategoryOrId.replace(/_/g, ' ');
}

export function providerMatchesCategory(
  provider: Pick<ServiceProvider, 'service_categories'>,
  categorySlugOrName: string
): boolean {
  const target = normalizeCategorySlug(categorySlugOrName);
  return provider.service_categories.some((sc) => normalizeCategorySlug(sc) === target);
}

export function formatCurrencyPkr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  return `PKR ${amount.toLocaleString('en-PK')}`;
}

export function formatRelativeAge(isoDate: string | null | undefined, nowMs = Date.now()): string {
  if (!isoDate) return '—';
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return '—';
  const diffMin = Math.max(0, Math.floor((nowMs - ts) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
}

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import {
  AdminAuditLog,
  AdminUser,
  AppTheme,
  Customer,
  IssueReport,
  IssueStatus,
  Job,
  JobDispute,
  JobDisputeStatus,
  JobOffer,
  JobRating,
  MarketplaceIntelligenceSnapshot,
  ProviderStatus,
  RealtimeSyncState,
  ServiceCategory,
  ServiceProvider,
  SystemHealthSnapshot,
} from '../types';
import { createPrivateSignedUrl, getSupabaseClient } from '../lib/supabase';
import {
  IN_FIELD_JOB_STATUSES,
  isJobDelayed,
  needsQuoteApproval,
  normalizeBookingType,
  normalizeJobStatus,
  UNRESOLVED_JOB_STATUSES,
} from '../lib/domain';
import { useAuth } from './AuthContext';

export interface CategoryUpsertInput {
  id?: string | null;
  slug: string;
  name: string;
  display_name_en: string;
  display_name_ur: string | null;
  icon: string;
  pricing_type: 'hourly' | 'fixed' | 'per_unit';
  default_booking_type: 'instant' | 'diagnostic' | 'custom_quote';
  default_diagnostic_fee_rs: number;
  price_min_rs: number;
  price_max_rs: number;
  reference_price_text: string;
  is_featured: boolean;
  is_popular: boolean;
  is_active: boolean;
  display_order: number;
}

export interface OpsMetrics {
  totalCustomers: number;
  totalProviders: number;
  pendingProviders: number;
  approvedProviders: number;
  rejectedProviders: number;
  onlineApprovedProviders: number;
  totalJobs: number;
  unresolvedJobsCount: number;
  inFieldJobsCount: number;
  awaitingConfirmationCount: number;
  pendingQuoteApprovalCount: number;
  delayedJobsCount: number;
  jobsByStatus: Record<string, number>;
  completedThisWeek: number;
  completedThisMonth: number;
  openJobDisputesCount: number;
  openIssueReportsCount: number;
  totalOpenExceptionsCount: number;
  avgRating: number | null;
  ratingsCount: number;
}

interface ActionResult {
  success: boolean;
  error?: string;
}

interface DataContextType {
  adminDirectory: AdminUser[];
  providers: ServiceProvider[];
  categories: ServiceCategory[];
  jobs: Job[];
  customers: Customer[];
  issueReports: IssueReport[];
  jobDisputes: JobDispute[];
  ratings: JobRating[];
  themes: AppTheme[];
  auditLogs: AdminAuditLog[];
  systemHealth: SystemHealthSnapshot | null;
  marketplaceIntel: MarketplaceIntelligenceSnapshot | null;
  loading: boolean;
  refreshing: boolean;
  lastSynced: Date | null;
  syncError: string | null;
  feedWarnings: string[];
  realtimeState: RealtimeSyncState;
  isStale: boolean;
  refreshAllData: (opts?: { silent?: boolean }) => Promise<void>;

  reviewProvider: (
    id: string,
    decision: 'approved' | 'rejected' | 'suspended',
    reason?: string
  ) => Promise<ActionResult>;
  fetchSignedCnicUrls: (provider: ServiceProvider) => Promise<{
    frontUrl: string | null;
    backUrl: string | null;
    profileUrl: string | null;
    businessUrl: string | null;
    frontError: string | null;
    backError: string | null;
  }>;

  resolveJobDispute: (
    disputeId: string,
    status: JobDisputeStatus,
    resolutionNote?: string
  ) => Promise<ActionResult>;
  resolveIssueReport: (
    reportId: string,
    status: IssueStatus,
    internalNote?: string
  ) => Promise<ActionResult>;

  upsertCategory: (input: CategoryUpsertInput) => Promise<ActionResult>;
  toggleCategoryActive: (id: string, isActive: boolean) => Promise<ActionResult>;
  reorderCategories: (orderedIds: string[]) => Promise<ActionResult>;

  activateTheme: (themeId: string) => Promise<ActionResult>;
  setAiOrchestrationConfig: (opts: {
    ai_enabled?: boolean;
    actions_enabled?: boolean;
    per_user_daily_limit?: number;
    monthly_budget_cents?: number;
    reason?: string;
  }) => Promise<ActionResult>;
  setMarketplaceAutomationConfig: (opts: {
    smart_booking_enabled?: boolean;
    stage1_km?: number;
    stage2_km?: number;
    stage3_km?: number;
    stage_delay_sec?: number;
    reason?: string;
  }) => Promise<ActionResult>;
  setProviderCopilotConfig: (opts: {
    copilot_enabled?: boolean;
    copilot_actions_enabled?: boolean;
    reason?: string;
  }) => Promise<ActionResult>;
  triggerMarketplaceReconciliation: (reason?: string) => Promise<ActionResult>;
  resolveAdminLabel: (adminId: string | null | undefined) => string;

  metrics: OpsMetrics;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

const POLL_INTERVAL_MS = 30_000;
const STALE_THRESHOLD_MS = 120_000;

function mapProviderRow(raw: Record<string, unknown>): ServiceProvider {
  const statusRaw = String(raw.status ?? 'pending').trim().toLowerCase();
  const status: ProviderStatus =
    statusRaw === 'approved' || statusRaw === 'rejected' || statusRaw === 'suspended'
      ? statusRaw
      : statusRaw === 'active'
      ? 'approved'
      : 'pending';

  const categoriesRaw = raw.service_categories;
  const serviceCategories = Array.isArray(categoriesRaw)
    ? categoriesRaw.map((c) => String(c).trim()).filter(Boolean)
    : typeof categoriesRaw === 'string' && categoriesRaw.trim()
    ? categoriesRaw.split(',').map((c) => c.trim()).filter(Boolean)
    : [];

  return {
    id: String(raw.id ?? ''),
    phone: String(raw.phone ?? ''),
    full_name: String(raw.full_name ?? 'Unnamed Provider'),
    profile_photo_url: raw.profile_photo_url ? String(raw.profile_photo_url) : null,
    cnic_number: String(raw.cnic_number ?? ''),
    cnic_front_url: raw.cnic_front_url ? String(raw.cnic_front_url) : null,
    cnic_back_url: raw.cnic_back_url ? String(raw.cnic_back_url) : null,
    date_of_birth: raw.date_of_birth ? String(raw.date_of_birth) : null,
    home_address: raw.home_address ? String(raw.home_address) : null,
    city_area: raw.city_area ? String(raw.city_area) : null,
    service_categories: serviceCategories,
    years_of_experience:
      raw.years_of_experience !== null && raw.years_of_experience !== undefined
        ? String(raw.years_of_experience)
        : null,
    service_area: raw.service_area ? String(raw.service_area) : null,
    service_radius_km:
      raw.service_radius_km !== null && raw.service_radius_km !== undefined
        ? Number(raw.service_radius_km)
        : null,
    business_name: raw.business_name ? String(raw.business_name) : null,
    business_photo_url: raw.business_photo_url ? String(raw.business_photo_url) : null,
    bio: raw.bio ? String(raw.bio) : null,
    reference_name: raw.reference_name ? String(raw.reference_name) : null,
    reference_phone: raw.reference_phone ? String(raw.reference_phone) : null,
    payout_method: raw.payout_method ? String(raw.payout_method) : null,
    payout_account_number: raw.payout_account_number ? String(raw.payout_account_number) : null,
    status,
    is_online: raw.is_online === true,
    last_lat: raw.last_lat !== null && raw.last_lat !== undefined ? Number(raw.last_lat) : null,
    last_lng: raw.last_lng !== null && raw.last_lng !== undefined ? Number(raw.last_lng) : null,
    location_updated_at: raw.location_updated_at ? String(raw.location_updated_at) : null,
    availability_window: raw.availability_window ? String(raw.availability_window) : null,
    consent_agreed: raw.consent_agreed !== false,
    reviewed_by: raw.reviewed_by ? String(raw.reviewed_by) : null,
    reviewed_at: raw.reviewed_at ? String(raw.reviewed_at) : null,
    rejection_reason: raw.rejection_reason ? String(raw.rejection_reason) : null,
    avg_rating:
      raw.avg_rating !== null && raw.avg_rating !== undefined && Number(raw.avg_rating) > 0
        ? Number(raw.avg_rating)
        : null,
    total_jobs: Number(raw.total_jobs ?? 0),
    created_at: String(raw.created_at ?? ''),
    updated_at: String(raw.updated_at ?? raw.created_at ?? ''),
  };
}

function mapCategoryRow(raw: Record<string, unknown>): ServiceCategory {
  const minRs = Number(raw.price_min_rs ?? raw.price_range_min ?? 0);
  const maxRs = Number(raw.price_max_rs ?? raw.price_range_max ?? 0);
  const order = Number(raw.sort_order ?? raw.display_order ?? 100);
  const pricingTypeRaw = String(raw.pricing_type ?? 'fixed').toLowerCase();
  const pricingType: ServiceCategory['pricing_type'] =
    pricingTypeRaw === 'hourly' || pricingTypeRaw === 'per_unit' ? pricingTypeRaw : 'fixed';

  return {
    id: String(raw.id ?? ''),
    slug: String(raw.slug ?? ''),
    name: String(raw.name ?? ''),
    display_name_en: raw.display_name_en ? String(raw.display_name_en) : null,
    display_name_ur: raw.display_name_ur ? String(raw.display_name_ur) : null,
    icon: String(raw.icon ?? 'Wrench'),
    pricing_type: pricingType,
    price_range_min: Number(raw.price_range_min ?? minRs),
    price_range_max: Number(raw.price_range_max ?? maxRs),
    price_min_rs: minRs,
    price_max_rs: maxRs,
    reference_price_text: String(raw.reference_price_text ?? ''),
    default_booking_type: normalizeBookingType(
      raw.default_booking_type ? String(raw.default_booking_type) : undefined
    ),
    default_diagnostic_fee_rs: Number(raw.default_diagnostic_fee_rs ?? 0),
    is_featured: Boolean(raw.is_featured),
    is_popular: Boolean(raw.is_popular),
    is_active: raw.is_active !== false,
    display_order: Number(raw.display_order ?? order),
    sort_order: order,
    created_at: String(raw.created_at ?? ''),
    updated_at: raw.updated_at ? String(raw.updated_at) : null,
  };
}

function mapOfferRow(raw: Record<string, unknown>): JobOffer {
  const statusRaw = String(raw.status ?? 'pending').trim().toLowerCase();
  const status: JobOffer['status'] =
    statusRaw === 'accepted' || statusRaw === 'rejected' || statusRaw === 'withdrawn'
      ? statusRaw
      : 'pending';

  return {
    id: String(raw.id ?? ''),
    job_id: String(raw.job_id ?? ''),
    provider_id: raw.provider_id ? String(raw.provider_id) : null,
    provider_name: String(raw.provider_name ?? 'Provider'),
    provider_phone: String(raw.provider_phone ?? ''),
    offer_price_rs: Number(raw.offer_price_rs ?? 0),
    counter_price_rs:
      raw.counter_price_rs !== null && raw.counter_price_rs !== undefined
        ? Number(raw.counter_price_rs)
        : null,
    distance_km:
      raw.distance_km !== null && raw.distance_km !== undefined ? Number(raw.distance_km) : null,
    provider_rating:
      raw.provider_rating !== null && raw.provider_rating !== undefined
        ? Number(raw.provider_rating)
        : null,
    offer_note: raw.offer_note ? String(raw.offer_note) : null,
    status,
    created_at: String(raw.created_at ?? ''),
    updated_at: String(raw.updated_at ?? raw.created_at ?? ''),
  };
}

function mapJobRow(raw: Record<string, unknown>): Job {
  const rawOffers = Array.isArray(raw.job_offers) ? (raw.job_offers as Record<string, unknown>[]) : [];
  const offers = rawOffers
    .map(mapOfferRow)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return {
    id: String(raw.id ?? ''),
    customer_id: raw.customer_id ? String(raw.customer_id) : null,
    customer_name: String(raw.customer_name ?? 'Customer'),
    customer_phone: String(raw.customer_phone ?? ''),
    provider_id: raw.provider_id ? String(raw.provider_id) : null,
    provider_name: raw.provider_name ? String(raw.provider_name) : null,
    provider_phone: raw.provider_phone ? String(raw.provider_phone) : null,
    category: String(raw.category ?? ''),
    category_id: String(raw.category_id ?? ''),
    service_title: String(raw.service_title ?? 'Service Request'),
    description: raw.description ? String(raw.description) : null,
    city_area: String(raw.city_area ?? ''),
    full_address: String(raw.full_address ?? ''),
    budget_rs: Number(raw.budget_rs ?? 0),
    agreed_price_rs: Number(raw.agreed_price_rs ?? 0),
    booking_type: normalizeBookingType(raw.booking_type ? String(raw.booking_type) : undefined),
    diagnostic_fee_rs: Number(raw.diagnostic_fee_rs ?? 0),
    quoted_repair_price_rs:
      raw.quoted_repair_price_rs !== null && raw.quoted_repair_price_rs !== undefined
        ? Number(raw.quoted_repair_price_rs)
        : null,
    quote_approved_at: raw.quote_approved_at ? String(raw.quote_approved_at) : null,
    accepted_offer_id: raw.accepted_offer_id ? String(raw.accepted_offer_id) : null,
    status: normalizeJobStatus(raw.status ? String(raw.status) : undefined),
    status_updated_at: raw.status_updated_at ? String(raw.status_updated_at) : null,
    lat: raw.lat !== null && raw.lat !== undefined ? Number(raw.lat) : null,
    lng: raw.lng !== null && raw.lng !== undefined ? Number(raw.lng) : null,
    cancelled_by: raw.cancelled_by ? String(raw.cancelled_by) : null,
    cancellation_reason: raw.cancellation_reason ? String(raw.cancellation_reason) : null,
    cancelled_at: raw.cancelled_at ? String(raw.cancelled_at) : null,
    urgency: raw.urgency ? String(raw.urgency) : null,
    preferred_schedule: raw.preferred_schedule ? String(raw.preferred_schedule) : null,
    asset_name: raw.asset_name ? String(raw.asset_name) : null,
    dispatch_mode: raw.dispatch_mode ? String(raw.dispatch_mode) : null,
    is_safety_sensitive: raw.is_safety_sensitive === true,
    requested_date: raw.requested_date ? String(raw.requested_date) : null,
    preferred_time_window: raw.preferred_time_window ? String(raw.preferred_time_window) : null,
    prior_service_context: raw.prior_service_context ? String(raw.prior_service_context) : null,
    created_at: String(raw.created_at ?? ''),
    completed_at: raw.completed_at ? String(raw.completed_at) : null,
    offers_count: offers.length,
    offers,
  };
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { admin } = useAuth();
  const [adminDirectory, setAdminDirectory] = useState<AdminUser[]>([]);
  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [issueReports, setIssueReports] = useState<IssueReport[]>([]);
  const [jobDisputes, setJobDisputes] = useState<JobDispute[]>([]);
  const [ratings, setRatings] = useState<JobRating[]>([]);
  const [themes, setThemes] = useState<AppTheme[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealthSnapshot | null>(null);
  const [marketplaceIntel, setMarketplaceIntel] = useState<MarketplaceIntelligenceSnapshot | null>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [feedWarnings, setFeedWarnings] = useState<string[]>([]);
  const [realtimeState, setRealtimeState] = useState<RealtimeSyncState>('connecting');
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  const debounceRef = useRef<number | null>(null);
  const refreshInFlightRef = useRef<boolean>(false);

  const clearOperationalState = useCallback(() => {
    setAdminDirectory([]);
    setProviders([]);
    setCategories([]);
    setJobs([]);
    setCustomers([]);
    setIssueReports([]);
    setJobDisputes([]);
    setRatings([]);
    setThemes([]);
    setAuditLogs([]);
    setSystemHealth(null);
    setMarketplaceIntel(null);
    setLastSynced(null);
    setSyncError(null);
    setFeedWarnings([]);
    setLoading(false);
    setRefreshing(false);
  }, []);

  const refreshAllData = useCallback(
    async (opts?: { silent?: boolean }) => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        clearOperationalState();
        return;
      }

      if (refreshInFlightRef.current) return;
      refreshInFlightRef.current = true;

      if (!opts?.silent) {
        setRefreshing(true);
      }

      const warnings: string[] = [];
      let successfulCoreFeeds = 0;

      try {
        const [
          adminsRes,
          categoriesRes,
          providersRes,
          customersRes,
          jobsRes,
          disputesRes,
          issuesRes,
          ratingsRes,
          themesRes,
          auditRes,
          healthRes,
          mktIntelRes,
        ] = await Promise.all([
          client
            .from('admin_users')
            .select('id, email, full_name, role, is_active, created_at')
            .order('created_at', { ascending: true }),
          client
            .from('service_categories')
            .select('*')
            .order('sort_order', { ascending: true })
            .order('display_order', { ascending: true }),
          client
            .from('service_providers')
            .select(
              'id, phone, full_name, profile_photo_url, cnic_number, cnic_front_url, cnic_back_url, date_of_birth, home_address, city_area, service_categories, years_of_experience, service_area, service_radius_km, business_name, business_photo_url, bio, reference_name, reference_phone, payout_method, payout_account_number, status, is_online, consent_agreed, reviewed_by, reviewed_at, rejection_reason, avg_rating, total_jobs, created_at, updated_at'
            )
            .order('created_at', { ascending: false }),
          client
            .from('users')
            .select(
              'id, phone, full_name, city, role, notification_preference, is_verified, created_at, updated_at'
            )
            .eq('role', 'customer')
            .order('created_at', { ascending: false }),
          client
            .from('jobs')
            .select('*, job_offers(*)')
            .order('created_at', { ascending: false }),
          client
            .from('job_disputes')
            .select('*')
            .order('created_at', { ascending: false }),
          client
            .from('issue_reports')
            .select('*')
            .order('created_at', { ascending: false }),
          client
            .from('job_ratings')
            .select('*')
            .order('created_at', { ascending: false }),
          client
            .from('app_themes')
            .select('*')
            .order('created_at', { ascending: true }),
          client
            .from('admin_audit_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100),
          client.rpc('admin_get_system_health'),
          client.rpc('admin_get_marketplace_intelligence'),
        ]);

        if (!adminsRes.error && adminsRes.data) {
          setAdminDirectory(
            adminsRes.data.map((a) => ({
              id: String(a.id),
              email: String(a.email ?? ''),
              full_name: String(a.full_name ?? 'Admin'),
              role: (String(a.role ?? 'reviewer').toLowerCase() as AdminUser['role']),
              is_active: a.is_active === true,
              created_at: String(a.created_at ?? ''),
            }))
          );
        } else if (adminsRes.error) {
          warnings.push(`admin_users: ${adminsRes.error.message}`);
        }

        let mappedCategories: ServiceCategory[] = [];
        if (!categoriesRes.error && categoriesRes.data) {
          mappedCategories = categoriesRes.data.map((c) =>
            mapCategoryRow(c as Record<string, unknown>)
          );
          setCategories(mappedCategories);
          successfulCoreFeeds += 1;
        } else if (categoriesRes.error) {
          warnings.push(`service_categories: ${categoriesRes.error.message}`);
        }

        let mappedProviders: ServiceProvider[] = [];
        if (!providersRes.error && providersRes.data) {
          mappedProviders = providersRes.data.map((p) =>
            mapProviderRow(p as Record<string, unknown>)
          );
          setProviders(mappedProviders);
          successfulCoreFeeds += 1;
        } else if (providersRes.error) {
          warnings.push(`service_providers: ${providersRes.error.message}`);
        }

        let mappedJobs: Job[] = [];
        if (!jobsRes.error && jobsRes.data) {
          mappedJobs = jobsRes.data.map((j) => mapJobRow(j as Record<string, unknown>));
          setJobs(mappedJobs);
          successfulCoreFeeds += 1;
        } else if (jobsRes.error) {
          warnings.push(`jobs: ${jobsRes.error.message}`);
        }

        if (!customersRes.error && customersRes.data) {
          const customerList: Customer[] = customersRes.data.map((u) => {
            const custId = String(u.id);
            const custJobs = mappedJobs.filter((j) => j.customer_id === custId);
            const totalSpentRs = custJobs
              .filter((j) => j.status === 'completed')
              .reduce((sum, j) => sum + (j.agreed_price_rs > 0 ? j.agreed_price_rs : 0), 0);
            return {
              id: custId,
              phone: String(u.phone ?? ''),
              full_name: String(u.full_name ?? 'Customer'),
              city: u.city ? String(u.city) : null,
              role: String(u.role ?? 'customer'),
              notification_preference: u.notification_preference
                ? String(u.notification_preference)
                : null,
              is_verified: Boolean(u.is_verified),
              created_at: String(u.created_at ?? ''),
              updated_at: String(u.updated_at ?? u.created_at ?? ''),
              total_jobs_booked: custJobs.length,
              total_spent_rs: totalSpentRs,
            };
          });
          setCustomers(customerList);
          successfulCoreFeeds += 1;
        } else if (customersRes.error) {
          warnings.push(`users (customers): ${customersRes.error.message}`);
        }

        if (!disputesRes.error && disputesRes.data) {
          setJobDisputes(
            disputesRes.data.map((d) => ({
              id: String(d.id),
              job_id: String(d.job_id),
              reporter_id: String(d.reporter_id),
              reporter_role:
                String(d.reporter_role ?? 'customer').toLowerCase() === 'provider'
                  ? 'provider'
                  : 'customer',
              category: String(d.category ?? ''),
              description: String(d.description ?? ''),
              status: (String(d.status ?? 'open').toLowerCase() as JobDisputeStatus),
              resolution_note: d.resolution_note ? String(d.resolution_note) : null,
              resolved_by: d.resolved_by ? String(d.resolved_by) : null,
              created_at: String(d.created_at ?? ''),
              resolved_at: d.resolved_at ? String(d.resolved_at) : null,
              updated_at: d.updated_at ? String(d.updated_at) : null,
            }))
          );
        } else if (disputesRes.error) {
          warnings.push(`job_disputes: ${disputesRes.error.message}`);
        }

        if (!issuesRes.error && issuesRes.data) {
          setIssueReports(
            issuesRes.data.map((i) => ({
              id: String(i.id),
              reporter_type:
                String(i.reporter_type ?? 'customer').toLowerCase() === 'provider'
                  ? 'provider'
                  : 'customer',
              reporter_id: String(i.reporter_id ?? ''),
              reporter_name: String(i.reporter_name ?? 'User'),
              reporter_phone: String(i.reporter_phone ?? ''),
              job_id: i.job_id ? String(i.job_id) : null,
              category: String(i.category ?? ''),
              description: String(i.description ?? ''),
              status: (String(i.status ?? 'open').toLowerCase() as IssueStatus),
              internal_note: i.internal_note ? String(i.internal_note) : null,
              resolved_by: i.resolved_by ? String(i.resolved_by) : null,
              created_at: String(i.created_at ?? ''),
              resolved_at: i.resolved_at ? String(i.resolved_at) : null,
            }))
          );
        } else if (issuesRes.error) {
          warnings.push(`issue_reports: ${issuesRes.error.message}`);
        }

        if (!ratingsRes.error && ratingsRes.data) {
          const customerById = new Map((customersRes.data ?? []).map((u) => [String(u.id), u]));
          const providerById = new Map(mappedProviders.map((p) => [p.id, p]));
          const jobById = new Map(mappedJobs.map((j) => [j.id, j]));

          setRatings(
            ratingsRes.data.map((r) => {
              const cust = customerById.get(String(r.customer_id));
              const prov = providerById.get(String(r.provider_id));
              const jb = jobById.get(String(r.job_id));
              return {
                id: String(r.id),
                job_id: String(r.job_id),
                provider_id: String(r.provider_id),
                customer_id: String(r.customer_id),
                provider_phone: r.provider_phone ? String(r.provider_phone) : null,
                customer_phone: r.customer_phone ? String(r.customer_phone) : null,
                rating: Number(r.rating ?? 0),
                comment: r.comment ? String(r.comment) : null,
                created_at: String(r.created_at ?? ''),
                customer_name: cust?.full_name
                  ? String(cust.full_name)
                  : jb?.customer_name || 'Customer',
                provider_name: prov?.full_name || jb?.provider_name || 'Provider',
                service_title: jb?.service_title || null,
                category: jb?.category_id || jb?.category || null,
              };
            })
          );
        } else if (ratingsRes.error) {
          warnings.push(`job_ratings: ${ratingsRes.error.message}`);
        }

        if (!themesRes.error && themesRes.data) {
          setThemes(
            themesRes.data.map((t) => ({
              id: String(t.id),
              name: String(t.name ?? ''),
              primary_color: String(t.primary_color ?? '#183E34'),
              accent_color: String(t.accent_color ?? '#5C7C6B'),
              background_color: String(t.background_color ?? '#F5F6F1'),
              text_color: String(t.text_color ?? '#141E1A'),
              is_active: Boolean(t.is_active),
              created_at: String(t.created_at ?? ''),
              updated_at: t.updated_at ? String(t.updated_at) : null,
            }))
          );
        } else if (themesRes.error) {
          warnings.push(`app_themes: ${themesRes.error.message}`);
        }

        if (!auditRes.error && auditRes.data) {
          setAuditLogs(
            auditRes.data.map((l) => ({
              id: String(l.id),
              actor_id: String(l.actor_id),
              actor_email: String(l.actor_email ?? ''),
              actor_role: String(l.actor_role ?? ''),
              action: String(l.action ?? ''),
              target_table: String(l.target_table ?? ''),
              target_id: String(l.target_id ?? ''),
              reason: l.reason ? String(l.reason) : null,
              metadata: (l.metadata as Record<string, unknown>) ?? {},
              created_at: String(l.created_at ?? ''),
            }))
          );
        } else if (auditRes.error) {
          warnings.push(`admin_audit_logs: ${auditRes.error.message}`);
        }

        if (!healthRes.error && healthRes.data) {
          setSystemHealth(healthRes.data as SystemHealthSnapshot);
        } else if (healthRes.error) {
          warnings.push(`admin_get_system_health: ${healthRes.error.message}`);
        }

        if (!mktIntelRes.error && mktIntelRes.data) {
          setMarketplaceIntel(mktIntelRes.data as MarketplaceIntelligenceSnapshot);
        } else if (mktIntelRes.error) {
          warnings.push(`admin_get_marketplace_intelligence: ${mktIntelRes.error.message}`);
        }

        setFeedWarnings(warnings);

        if (successfulCoreFeeds > 0) {
          setLastSynced(new Date());
          setSyncError(null);
        } else {
          setSyncError(
            warnings[0] || 'Unable to synchronize core operational data from Supabase.'
          );
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unexpected synchronization failure.';
        setSyncError(msg);
      } finally {
        refreshInFlightRef.current = false;
        setRefreshing(false);
        setLoading(false);
      }
    },
    [admin?.is_active, clearOperationalState]
  );

  // Initial load + periodic polling fallback + visibility refresh
  useEffect(() => {
    if (!admin?.is_active) {
      clearOperationalState();
      return;
    }

    setLoading(true);
    refreshAllData();

    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshAllData({ silent: true });
      }
    }, POLL_INTERVAL_MS);

    const staleClock = window.setInterval(() => {
      setNowTick(Date.now());
    }, 15_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshAllData({ silent: true });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(pollTimer);
      window.clearInterval(staleClock);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [admin?.id, admin?.is_active, clearOperationalState, refreshAllData]);

  // Supabase Realtime subscription with debounced refresh
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client || !admin?.is_active) {
      setRealtimeState('polling');
      return;
    }

    setRealtimeState('connecting');

    const scheduleSync = () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
      debounceRef.current = window.setTimeout(() => {
        refreshAllData({ silent: true });
      }, 450);
    };

    const channel = client
      .channel('ops-hq-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'jobs' }, scheduleSync)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'job_offers' }, scheduleSync)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'service_providers' },
        scheduleSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'job_disputes' },
        scheduleSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'issue_reports' },
        scheduleSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'service_categories' },
        scheduleSync
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_themes' }, scheduleSync)
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeState('live');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeState('polling');
        } else if (status === 'CLOSED') {
          setRealtimeState('polling');
        }
      });

    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
      client.removeChannel(channel);
    };
  }, [admin?.id, admin?.is_active, refreshAllData]);

  // Server-enforced provider verification review
  const reviewProvider = useCallback(
    async (
      id: string,
      decision: 'approved' | 'rejected' | 'suspended',
      reason?: string
    ): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }

      if ((decision === 'rejected' || decision === 'suspended') && (!reason || reason.trim().length < 5)) {
        return {
          success: false,
          error: `${decision === 'suspended' ? 'Suspension' : 'Rejection'} requires a clear reason of at least 5 characters.`,
        };
      }

      const { data, error } = await client.rpc('admin_review_provider', {
        p_provider_id: id,
        p_decision: decision,
        p_reason: decision === 'rejected' || decision === 'suspended' ? reason?.trim() : null,
      });

      if (error || !data) {
        return {
          success: false,
          error: error?.message || 'Database did not confirm provider update.',
        };
      }

      const confirmed = mapProviderRow(data as Record<string, unknown>);
      if (confirmed.id !== id || confirmed.status !== decision) {
        return {
          success: false,
          error: 'Server returned mismatched provider review state.',
        };
      }

      setProviders((prev) => prev.map((p) => (p.id === id ? confirmed : p)));
      refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const fetchSignedCnicUrls = useCallback(
    async (provider: ServiceProvider) => {
      const [frontRes, backRes, profileRes, businessRes] = await Promise.all([
        provider.cnic_front_url
          ? createPrivateSignedUrl('provider-documents', provider.cnic_front_url)
          : Promise.resolve({ url: null, error: null }),
        provider.cnic_back_url
          ? createPrivateSignedUrl('provider-documents', provider.cnic_back_url)
          : Promise.resolve({ url: null, error: null }),
        provider.profile_photo_url
          ? createPrivateSignedUrl('provider-documents', provider.profile_photo_url)
          : Promise.resolve({ url: null, error: null }),
        provider.business_photo_url
          ? createPrivateSignedUrl('provider-documents', provider.business_photo_url)
          : Promise.resolve({ url: null, error: null }),
      ]);

      return {
        frontUrl: frontRes.url,
        backUrl: backRes.url,
        profileUrl: profileRes.url,
        businessUrl: businessRes.url,
        frontError: frontRes.error,
        backError: backRes.error,
      };
    },
    []
  );

  const resolveJobDispute = useCallback(
    async (
      disputeId: string,
      status: JobDisputeStatus,
      resolutionNote?: string
    ): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }

      if (
        (status === 'resolved' || status === 'dismissed') &&
        (!resolutionNote || resolutionNote.trim().length < 5)
      ) {
        return {
          success: false,
          error: 'Closing a dispute requires a resolution note of at least 5 characters.',
        };
      }

      const { data, error } = await client.rpc('admin_resolve_job_dispute', {
        p_dispute_id: disputeId,
        p_status: status,
        p_resolution_note: resolutionNote?.trim() || null,
      });

      if (error || !data) {
        return {
          success: false,
          error: error?.message || 'Database did not confirm dispute update.',
        };
      }

      const row = data as Record<string, unknown>;
      if (String(row.id) !== disputeId || String(row.status).toLowerCase() !== status) {
        return { success: false, error: 'Server returned mismatched dispute status.' };
      }

      await refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const resolveIssueReport = useCallback(
    async (
      reportId: string,
      status: IssueStatus,
      internalNote?: string
    ): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }

      if (status === 'resolved' && (!internalNote || internalNote.trim().length < 5)) {
        return {
          success: false,
          error: 'Resolving an issue report requires an internal note of at least 5 characters.',
        };
      }

      const { data, error } = await client.rpc('admin_resolve_issue_report', {
        p_report_id: reportId,
        p_status: status,
        p_internal_note: internalNote?.trim() || null,
      });

      if (error || !data) {
        return {
          success: false,
          error: error?.message || 'Database did not confirm issue report update.',
        };
      }

      const row = data as Record<string, unknown>;
      if (String(row.id) !== reportId || String(row.status).toLowerCase() !== status) {
        return { success: false, error: 'Server returned mismatched issue report status.' };
      }

      await refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const upsertCategory = useCallback(
    async (input: CategoryUpsertInput): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }

      const { data, error } = await client.rpc('admin_upsert_service_category', {
        p_id: input.id ?? null,
        p_slug: input.slug,
        p_name: input.name,
        p_display_name_en: input.display_name_en,
        p_display_name_ur: input.display_name_ur,
        p_icon: input.icon,
        p_pricing_type: input.pricing_type,
        p_default_booking_type: input.default_booking_type,
        p_default_diagnostic_fee_rs: input.default_diagnostic_fee_rs,
        p_price_min_rs: input.price_min_rs,
        p_price_max_rs: input.price_max_rs,
        p_reference_price_text: input.reference_price_text,
        p_is_featured: input.is_featured,
        p_is_popular: input.is_popular,
        p_is_active: input.is_active,
        p_display_order: input.display_order,
      });

      if (error || !data) {
        return {
          success: false,
          error: error?.message || 'Database did not confirm category update.',
        };
      }

      await refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const toggleCategoryActive = useCallback(
    async (id: string, isActive: boolean): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }

      const { data, error } = await client.rpc('admin_toggle_service_category', {
        p_id: id,
        p_is_active: isActive,
      });

      if (error || !data) {
        return {
          success: false,
          error: error?.message || 'Database did not confirm category toggle.',
        };
      }

      await refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const reorderCategories = useCallback(
    async (orderedIds: string[]): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }

      const { data, error } = await client.rpc('admin_reorder_service_categories', {
        p_category_ids: orderedIds,
      });

      if (error || !Array.isArray(data)) {
        return {
          success: false,
          error: error?.message || 'Database did not confirm category reorder.',
        };
      }

      setCategories(data.map((c) => mapCategoryRow(c as Record<string, unknown>)));
      await refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const activateTheme = useCallback(
    async (themeId: string): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }

      const { data, error } = await client.rpc('admin_set_active_theme', {
        p_theme_id: themeId,
      });

      if (error || !Array.isArray(data)) {
        return {
          success: false,
          error: error?.message || 'Database did not confirm active theme update.',
        };
      }

      const activated = data.find((t) => String(t.id) === themeId && t.is_active === true);
      if (!activated) {
        return { success: false, error: 'Target theme activation was not confirmed.' };
      }

      await refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const setAiOrchestrationConfig = useCallback(
    async (opts: {
      ai_enabled?: boolean;
      actions_enabled?: boolean;
      per_user_daily_limit?: number;
      monthly_budget_cents?: number;
      reason?: string;
    }): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }

      const { data, error } = await client.rpc('admin_set_ai_orchestration_config', {
        p_ai_enabled: opts.ai_enabled ?? null,
        p_actions_enabled: opts.actions_enabled ?? null,
        p_per_user_daily_limit: opts.per_user_daily_limit ?? null,
        p_monthly_budget_cents: opts.monthly_budget_cents ?? null,
        p_reason: opts.reason?.trim() || 'Operational AI control toggle',
      });

      if (error || !data) {
        return {
          success: false,
          error: error?.message || 'Database did not confirm AI configuration update.',
        };
      }

      await refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const setMarketplaceAutomationConfig = useCallback(
    async (opts: {
      smart_booking_enabled?: boolean;
      stage1_km?: number;
      stage2_km?: number;
      stage3_km?: number;
      stage_delay_sec?: number;
      reason?: string;
    }): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }

      const { data, error } = await client.rpc('admin_set_marketplace_automation_config', {
        p_smart_booking_enabled: opts.smart_booking_enabled ?? null,
        p_stage1_km: opts.stage1_km ?? null,
        p_stage2_km: opts.stage2_km ?? null,
        p_stage3_km: opts.stage3_km ?? null,
        p_stage_delay_sec: opts.stage_delay_sec ?? null,
        p_reason: opts.reason?.trim() || 'Updated marketplace automation controls',
      });

      if (error || !data) {
        return {
          success: false,
          error: error?.message || 'Database did not confirm marketplace automation update.',
        };
      }

      await refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const setProviderCopilotConfig = useCallback(
    async (opts: {
      copilot_enabled?: boolean;
      copilot_actions_enabled?: boolean;
      reason?: string;
    }): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }
      const { data, error } = await client.rpc('admin_set_provider_copilot_config', {
        p_copilot_enabled: opts.copilot_enabled ?? null,
        p_copilot_actions_enabled: opts.copilot_actions_enabled ?? null,
        p_reason: opts.reason?.trim() || 'Updated Provider Copilot operational controls',
      });
      if (error || !data) {
        return {
          success: false,
          error: error?.message || 'Database did not confirm Provider Copilot configuration update.',
        };
      }
      await refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const triggerMarketplaceReconciliation = useCallback(
    async (reason?: string): Promise<ActionResult> => {
      const client = getSupabaseClient();
      if (!client || !admin?.is_active) {
        return { success: false, error: 'Active administrator session required.' };
      }
      const { data, error } = await client.rpc('admin_trigger_marketplace_reconciliation', {
        p_reason: reason?.trim() || 'Manual reconciliation run from Ops HQ',
      });
      if (error || !data) {
        return {
          success: false,
          error: error?.message || 'Could not trigger reconciliation run.',
        };
      }
      await refreshAllData({ silent: true });
      return { success: true };
    },
    [admin?.is_active, refreshAllData]
  );

  const resolveAdminLabel = useCallback(
    (adminId: string | null | undefined): string => {
      if (!adminId) return '—';
      const found = adminDirectory.find((a) => a.id === adminId);
      if (found) return `${found.full_name} (${found.role.replace('_', ' ')})`;
      if (adminId.length > 12) return `${adminId.slice(0, 8)}…`;
      return adminId;
    },
    [adminDirectory]
  );

  const metrics: OpsMetrics = useMemo(() => {
    const now = new Date(nowTick);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const jobsByStatus = jobs.reduce((acc, j) => {
      acc[j.status] = (acc[j.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const completedJobs = jobs.filter((j) => j.status === 'completed');
    const completedThisWeek = completedJobs.filter((j) => {
      const ref = j.completed_at || j.created_at;
      return ref ? new Date(ref) >= startOfWeek : false;
    }).length;
    const completedThisMonth = completedJobs.filter((j) => {
      const ref = j.completed_at || j.created_at;
      return ref ? new Date(ref) >= startOfMonth : false;
    }).length;

    const unresolvedJobsCount = jobs.filter((j) => UNRESOLVED_JOB_STATUSES.has(j.status)).length;
    const inFieldJobsCount = jobs.filter((j) => IN_FIELD_JOB_STATUSES.has(j.status)).length;
    const awaitingConfirmationCount = jobsByStatus['awaiting_customer_confirmation'] || 0;
    const pendingQuoteApprovalCount = jobs.filter((j) => needsQuoteApproval(j)).length;
    const delayedJobsCount = jobs.filter((j) => isJobDelayed(j, nowTick)).length;

    const openJobDisputesCount = jobDisputes.filter(
      (d) => d.status === 'open' || d.status === 'under_review'
    ).length;
    const openIssueReportsCount = issueReports.filter(
      (i) => i.status === 'open' || i.status === 'investigating'
    ).length;

    const ratingsSum = ratings.reduce((sum, r) => sum + r.rating, 0);
    const avgRating = ratings.length > 0 ? Number((ratingsSum / ratings.length).toFixed(2)) : null;

    return {
      totalCustomers: customers.length,
      totalProviders: providers.length,
      pendingProviders: providers.filter((p) => p.status === 'pending').length,
      approvedProviders: providers.filter((p) => p.status === 'approved').length,
      rejectedProviders: providers.filter((p) => p.status === 'rejected').length,
      onlineApprovedProviders: providers.filter((p) => p.status === 'approved' && p.is_online).length,
      totalJobs: jobs.length,
      unresolvedJobsCount,
      inFieldJobsCount,
      awaitingConfirmationCount,
      pendingQuoteApprovalCount,
      delayedJobsCount,
      jobsByStatus,
      completedThisWeek,
      completedThisMonth,
      openJobDisputesCount,
      openIssueReportsCount,
      totalOpenExceptionsCount: openJobDisputesCount + openIssueReportsCount,
      avgRating,
      ratingsCount: ratings.length,
    };
  }, [customers.length, issueReports, jobDisputes, jobs, nowTick, providers, ratings]);

  const isStale = Boolean(
    lastSynced && nowTick - lastSynced.getTime() > STALE_THRESHOLD_MS
  );

  return (
    <DataContext.Provider
      value={{
        adminDirectory,
        providers,
        categories,
        jobs,
        customers,
        issueReports,
        jobDisputes,
        ratings,
        themes,
        auditLogs,
        systemHealth,
        marketplaceIntel,
        loading,
        refreshing,
        lastSynced,
        syncError,
        feedWarnings,
        realtimeState,
        isStale,
        refreshAllData,
        reviewProvider,
        fetchSignedCnicUrls,
        resolveJobDispute,
        resolveIssueReport,
        upsertCategory,
        toggleCategoryActive,
        reorderCategories,
        activateTheme,
        setAiOrchestrationConfig,
        setMarketplaceAutomationConfig,
        setProviderCopilotConfig,
        triggerMarketplaceReconciliation,
        resolveAdminLabel,
        metrics,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

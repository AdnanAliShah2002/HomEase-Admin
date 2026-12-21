export type AdminRole = 'super_admin' | 'admin' | 'reviewer';

export type ProviderStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type JobStatus =
  | 'searching'
  | 'accepted'
  | 'on_the_way'
  | 'arrived'
  | 'in_progress'
  | 'awaiting_customer_confirmation'
  | 'completed'
  | 'cancelled';

export type BookingType = 'instant' | 'diagnostic' | 'custom_quote';

export type IssueStatus = 'open' | 'investigating' | 'resolved';

export type JobDisputeStatus = 'open' | 'under_review' | 'resolved' | 'dismissed';

export type ActiveTab =
  | 'operations'
  | 'requests'
  | 'providers'
  | 'customers'
  | 'exceptions'
  | 'pricing'
  | 'system_health';

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
}

export interface ServiceProvider {
  id: string;
  phone: string;
  full_name: string;
  profile_photo_url: string | null;
  cnic_number: string;
  cnic_front_url: string | null;
  cnic_back_url: string | null;
  date_of_birth: string | null;
  home_address: string | null;
  city_area: string | null;
  service_categories: string[];
  years_of_experience: string | null;
  service_area: string | null;
  service_radius_km: number | null;
  business_name: string | null;
  business_photo_url: string | null;
  bio: string | null;
  reference_name: string | null;
  reference_phone: string | null;
  payout_method: string | null;
  payout_account_number: string | null;
  status: ProviderStatus;
  is_online: boolean;
  last_lat?: number | null;
  last_lng?: number | null;
  location_updated_at?: string | null;
  availability_window?: string | null;
  consent_agreed: boolean;
  reviewed_by: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  avg_rating: number | null;
  total_jobs: number;
  created_at: string;
  updated_at: string;
}

export interface ServiceCategory {
  id: string;
  slug: string;
  name: string;
  display_name_en: string | null;
  display_name_ur: string | null;
  icon: string;
  pricing_type: 'hourly' | 'fixed' | 'per_unit';
  price_range_min: number;
  price_range_max: number;
  price_min_rs: number;
  price_max_rs: number;
  reference_price_text: string;
  default_booking_type: BookingType;
  default_diagnostic_fee_rs: number;
  is_featured: boolean;
  is_popular: boolean;
  is_active: boolean;
  display_order: number;
  sort_order: number;
  created_at: string;
  updated_at: string | null;
}

export interface JobOffer {
  id: string;
  job_id: string;
  provider_id: string | null;
  provider_name: string;
  provider_phone: string;
  offer_price_rs: number;
  counter_price_rs: number | null;
  distance_km: number | null;
  provider_rating: number | null;
  offer_note: string | null;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  provider_id: string | null;
  provider_name: string | null;
  provider_phone: string | null;
  category: string;
  category_id: string;
  service_title: string;
  description: string | null;
  city_area: string;
  full_address: string;
  budget_rs: number;
  agreed_price_rs: number;
  booking_type: BookingType;
  diagnostic_fee_rs: number;
  quoted_repair_price_rs: number | null;
  quote_approved_at: string | null;
  accepted_offer_id: string | null;
  status: JobStatus;
  status_updated_at: string | null;
  lat: number | null;
  lng: number | null;
  cancelled_by: string | null;
  cancellation_reason: string | null;
  cancelled_at: string | null;
  urgency: string | null;
  preferred_schedule: string | null;
  asset_name: string | null;
  dispatch_mode?: string | null;
  is_safety_sensitive?: boolean;
  requested_date?: string | null;
  preferred_time_window?: string | null;
  prior_service_context?: string | null;
  created_at: string;
  completed_at: string | null;
  offers_count: number;
  offers: JobOffer[];
}

export interface Customer {
  id: string;
  phone: string;
  full_name: string;
  city: string | null;
  role: string;
  notification_preference: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
  total_jobs_booked: number;
  total_spent_rs: number;
}

export interface IssueReport {
  id: string;
  reporter_type: 'customer' | 'provider';
  reporter_id: string;
  reporter_name: string;
  reporter_phone: string;
  job_id: string | null;
  category: string;
  description: string;
  status: IssueStatus;
  internal_note: string | null;
  resolved_by: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface JobDispute {
  id: string;
  job_id: string;
  reporter_id: string;
  reporter_role: 'customer' | 'provider';
  category: string;
  description: string;
  status: JobDisputeStatus;
  resolution_note: string | null;
  resolved_by: string | null;
  created_at: string;
  resolved_at: string | null;
  updated_at: string | null;
}

export interface JobRating {
  id: string;
  job_id: string;
  provider_id: string;
  customer_id: string;
  provider_phone: string | null;
  customer_phone: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
  customer_name: string;
  provider_name: string;
  service_title: string | null;
  category: string | null;
}

export interface AppTheme {
  id: string;
  name: string;
  primary_color: string;
  accent_color: string;
  background_color: string;
  text_color: string;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface AdminAuditLog {
  id: string;
  actor_id: string;
  actor_email: string;
  actor_role: string;
  action: string;
  target_table: string;
  target_id: string;
  reason: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface SystemHealthSnapshot {
  server_time_utc: string;
  month_key: string;
  otp_budget: {
    paid_attempts: number;
    monthly_limit: number;
    updated_at: string | null;
  };
  ai_usage: {
    requests_today: number;
    active_users_today: number;
    requests_last_7d: number;
    per_user_daily_limit: number;
  };
  ai_intelligence?: {
    ai_enabled: boolean;
    actions_enabled: boolean;
    smart_booking_enabled?: boolean;
    provider_copilot_enabled?: boolean;
    provider_copilot_actions_enabled?: boolean;
    monthly_cost_cents: number;
    monthly_budget_cents: number;
    monthly_requests: number;
    monthly_request_limit: number;
    successful_7d: number;
    failed_7d: number;
    rate_limited_7d: number;
    kill_switched_7d: number;
    confirmation_required_7d: number;
    auto_permitted_7d: number;
    level3_executed_7d: number;
    action_counts_7d: Record<string, number>;
  };
  active_theme: {
    id: string;
    name: string;
    primary_color: string;
    accent_color: string;
    background_color: string;
    text_color: string;
  } | null;
}

export interface SmartBookingPolicyRecord {
  id: string;
  job_id: string;
  service_title: string | null;
  category_id: string | null;
  city_area: string | null;
  status: 'active' | 'executed' | 'cancelled' | 'expired' | 'failed';
  strategy: string;
  max_price_rs: number;
  min_rating: number | null;
  version: number;
  status_reason: string | null;
  created_by: string;
  expires_at: string;
  created_at: string;
  executed_at: string | null;
  offers_count: number;
}

export interface SmartBookingEvaluationRecord {
  id: string;
  policy_id: string | null;
  job_id: string;
  outcome: 'qualified' | 'rejected' | 'executed' | 'skipped_kill_switch' | 'expired' | 'race_lost' | 'failed';
  reason: string;
  offer_price_rs: number | null;
  provider_rating: number | null;
  distance_km: number | null;
  computed_score: number | null;
  created_at: string;
}

export interface SchedulerRunRecord {
  id: string;
  trigger_source: string;
  status: 'running' | 'success' | 'partial' | 'failed';
  expired_policies_count: number;
  executed_policies_count: number;
  escalated_jobs_count: number;
  retried_notifications_count: number;
  http_dispatched: boolean;
  error_message: string | null;
  duration_ms: number;
  started_at: string;
  finished_at: string | null;
}

export interface MarketplaceIntelligenceSnapshot {
  config: {
    smart_booking_enabled: boolean;
    provider_copilot_enabled?: boolean;
    provider_copilot_actions_enabled?: boolean;
    dispatch_stage1_radius_km: number;
    dispatch_stage2_radius_km: number;
    dispatch_stage3_radius_km: number;
    dispatch_stage_delay_seconds: number;
  };
  dispatch_summary: {
    open_searching_jobs: number;
    active_stage_1: number;
    active_stage_2: number;
    active_stage_3: number;
    notified_targets_7d: number;
  };
  policy_counts: {
    active: number;
    executed: number;
    cancelled: number;
    expired: number;
  };
  assignment_breakdown_7d: {
    manual: number;
    fastest_available: number;
    smart_booking: number;
  };
  recent_policies: SmartBookingPolicyRecord[];
  recent_evaluations: SmartBookingEvaluationRecord[];
  scheduler?: {
    pg_cron_installed: boolean;
    cron_active: boolean;
    cron_schedule: string | null;
    last_run_at: string | null;
    last_finished_at: string | null;
    last_status: string | null;
    last_error: string | null;
    last_duration_ms: number | null;
    expired_policies_7d: number;
    escalated_jobs_7d: number;
    failures_7d: number;
    recent_runs: SchedulerRunRecord[];
  };
  provider_copilot?: {
    enabled: boolean;
    actions_enabled: boolean;
    conversations_7d: number;
    turns_ok_7d: number;
    failures_7d: number;
    confirmation_required_7d: number;
    level3_executed_7d: number;
    action_counts_7d: Record<string, number>;
    provider_offers_7d: number;
    provider_completed_7d: number;
  };
}

export type RealtimeSyncState = 'connecting' | 'live' | 'polling' | 'error';

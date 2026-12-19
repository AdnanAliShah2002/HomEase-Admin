-- ============================================================================
-- HomEase Admin — Operations HQ Security, Auditability & Schema Alignment
-- Migration: 20261219_admin_ops_hq.sql
--
-- Goals:
--   1. Enforce server-side administrator verification & role-based RPCs
--   2. Add justified rejection_reason on service_providers and resolver audit
--      metadata on job_disputes without touching unrelated mobile behavior
--   3. Grant active admins RLS read access to job_disputes and private
--      provider-documents storage bucket for CNIC inspection
--   4. Create immutable admin_audit_logs table populated strictly by RPCs
--   5. Expose minimal, aggregate-only admin_get_system_health() telemetry
--      (OTP monthly cap + AI intake usage) with zero PII or secret exposure
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Server-Side Admin Verification Helpers
-- ----------------------------------------------------------------------------
create or replace function public.is_active_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where id = auth.uid()
      and is_active = true
  );
$$;

revoke all on function public.is_active_admin() from public;
grant execute on function public.is_active_admin() to authenticated, service_role;

create or replace function public.require_active_admin(
  p_allowed_roles text[] default array['super_admin', 'admin', 'reviewer']
)
returns public.admin_users
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_admin public.admin_users%rowtype;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_admin
  from public.admin_users
  where id = v_uid
    and is_active = true;

  if not found then
    raise exception 'Unauthorized: active administrator account required';
  end if;

  if p_allowed_roles is not null
     and not (lower(coalesce(v_admin.role, '')) = any(p_allowed_roles)) then
    raise exception 'Forbidden: administrator role % lacks permission for this action', v_admin.role;
  end if;

  return v_admin;
end;
$$;

revoke all on function public.require_active_admin(text[]) from public;
grant execute on function public.require_active_admin(text[]) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 2. Reconcile admin_users & Operational Table RLS Policies
-- ----------------------------------------------------------------------------
alter table public.admin_users enable row level security;

drop policy if exists "Active admins can read all admins" on public.admin_users;
drop policy if exists "Users can read own admin record" on public.admin_users;
drop policy if exists "Active admins can read admin directory" on public.admin_users;

create policy "Users can read own admin record"
  on public.admin_users for select
  to authenticated
  using (id = auth.uid());

create policy "Active admins can read admin directory"
  on public.admin_users for select
  to authenticated
  using (public.is_active_admin());

-- Justified schema additions for provider rejection notes & dispute auditability:
-- service_providers already carries reviewed_by & reviewed_at; rejection_reason
-- stores the mandatory operator rationale surfaced back to the provider.
alter table public.service_providers
  add column if not exists rejection_reason text;

alter table public.job_disputes
  add column if not exists resolved_by uuid references public.admin_users(id),
  add column if not exists updated_at timestamptz not null default now();

-- Ensure active admins can read & update job_disputes (alongside participant policies)
alter table if exists public.job_disputes enable row level security;
drop policy if exists "Admins can view all job disputes" on public.job_disputes;
create policy "Admins can view all job disputes"
  on public.job_disputes for select
  to authenticated
  using (public.is_active_admin());

drop policy if exists "Admins can update job disputes" on public.job_disputes;
create policy "Admins can update job disputes"
  on public.job_disputes for update
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- Reconcile admin read/manage policies across core tables
drop policy if exists "Admins can manage issue reports" on public.issue_reports;
create policy "Admins can manage issue reports"
  on public.issue_reports for all
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "Admins can view all providers" on public.service_providers;
create policy "Admins can view all providers"
  on public.service_providers for select
  to authenticated
  using (public.is_active_admin());

drop policy if exists "Admins can update provider status" on public.service_providers;
create policy "Admins can update provider status"
  on public.service_providers for update
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

drop policy if exists "Admins can view all jobs" on public.jobs;
create policy "Admins can view all jobs"
  on public.jobs for select
  to authenticated
  using (public.is_active_admin());

drop policy if exists "Admins can view all job offers" on public.job_offers;
create policy "Admins can view all job offers"
  on public.job_offers for select
  to authenticated
  using (public.is_active_admin());

drop policy if exists "Admins can view all users" on public.users;
create policy "Admins can view all users"
  on public.users for select
  to authenticated
  using (public.is_active_admin());

drop policy if exists "Admins can view all ratings" on public.job_ratings;
create policy "Admins can view all ratings"
  on public.job_ratings for select
  to authenticated
  using (public.is_active_admin());

drop policy if exists "Admins can manage categories" on public.service_categories;
create policy "Admins can manage categories"
  on public.service_categories for all
  to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- Allow active admins to read private provider CNIC verification documents
drop policy if exists "Admins can read provider documents" on storage.objects;
create policy "Admins can read provider documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'provider-documents'
    and public.is_active_admin()
  );

-- ----------------------------------------------------------------------------
-- 3. Immutable Administrative Audit Log
-- ----------------------------------------------------------------------------
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.admin_users(id),
  actor_email text not null,
  actor_role text not null,
  action text not null,
  target_table text not null,
  target_id text not null,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created_at
  on public.admin_audit_logs(created_at desc);
create index if not exists idx_admin_audit_logs_target
  on public.admin_audit_logs(target_table, target_id);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "Active admins can view audit logs" on public.admin_audit_logs;
create policy "Active admins can view audit logs"
  on public.admin_audit_logs for select
  to authenticated
  using (public.is_active_admin());
-- Zero client INSERT/UPDATE/DELETE policies: logs are written solely inside SECURITY DEFINER RPCs.

-- ----------------------------------------------------------------------------
-- 4. Atomic Server-Enforced Administrative RPCs
-- ----------------------------------------------------------------------------

-- A) Provider verification review (super_admin, admin, reviewer)
create or replace function public.admin_review_provider(
  p_provider_id uuid,
  p_decision text,
  p_reason text default null
)
returns public.service_providers
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.admin_users%rowtype;
  v_decision text := lower(trim(coalesce(p_decision, '')));
  v_reason text := nullif(trim(coalesce(p_reason, '')), '');
  v_before public.service_providers%rowtype;
  v_after public.service_providers%rowtype;
begin
  v_admin := public.require_active_admin(array['super_admin', 'admin', 'reviewer']);

  if p_provider_id is null then
    raise exception 'Provider identifier is required';
  end if;
  if v_decision not in ('approved', 'rejected') then
    raise exception 'Invalid provider review decision: %', p_decision;
  end if;
  if v_decision = 'rejected' and (v_reason is null or length(v_reason) < 5) then
    raise exception 'Rejection requires a clear reason of at least 5 characters';
  end if;

  select * into v_before
  from public.service_providers
  where id = p_provider_id
  for update;

  if not found then
    raise exception 'Service provider % not found', p_provider_id;
  end if;

  update public.service_providers
  set status = v_decision,
      reviewed_by = v_admin.id::text,
      reviewed_at = now(),
      rejection_reason = case when v_decision = 'rejected' then v_reason else null end,
      updated_at = now()
  where id = p_provider_id
  returning * into v_after;

  if not found then
    raise exception 'Failed to update service provider %', p_provider_id;
  end if;

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, action, target_table, target_id, reason, metadata
  )
  values (
    v_admin.id,
    v_admin.email,
    v_admin.role,
    case when v_decision = 'approved' then 'provider.approve' else 'provider.reject' end,
    'service_providers',
    p_provider_id::text,
    v_reason,
    jsonb_build_object(
      'previous_status', v_before.status,
      'new_status', v_after.status,
      'provider_name', v_after.full_name,
      'reviewer_name', v_admin.full_name
    )
  );

  return v_after;
end;
$$;

revoke all on function public.admin_review_provider(uuid, text, text) from public, anon;
grant execute on function public.admin_review_provider(uuid, text, text) to authenticated, service_role;

-- B) Job dispute triage & resolution (job_disputes)
create or replace function public.admin_resolve_job_dispute(
  p_dispute_id uuid,
  p_status text,
  p_resolution_note text default null
)
returns public.job_disputes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.admin_users%rowtype;
  v_status text := lower(trim(coalesce(p_status, '')));
  v_note text := nullif(trim(coalesce(p_resolution_note, '')), '');
  v_before public.job_disputes%rowtype;
  v_after public.job_disputes%rowtype;
begin
  v_admin := public.require_active_admin(array['super_admin', 'admin', 'reviewer']);

  if p_dispute_id is null then
    raise exception 'Dispute identifier is required';
  end if;
  if v_status not in ('open', 'under_review', 'resolved', 'dismissed') then
    raise exception 'Invalid job dispute status: %', p_status;
  end if;
  if v_status in ('resolved', 'dismissed') and (v_note is null or length(v_note) < 5) then
    raise exception 'Closing a dispute requires a resolution note of at least 5 characters';
  end if;

  select * into v_before
  from public.job_disputes
  where id = p_dispute_id
  for update;

  if not found then
    raise exception 'Job dispute % not found', p_dispute_id;
  end if;

  update public.job_disputes
  set status = v_status,
      resolution_note = coalesce(v_note, resolution_note),
      resolved_by = case when v_status in ('resolved', 'dismissed') then v_admin.id else null end,
      resolved_at = case when v_status in ('resolved', 'dismissed') then now() else null end,
      updated_at = now()
  where id = p_dispute_id
  returning * into v_after;

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, action, target_table, target_id, reason, metadata
  )
  values (
    v_admin.id,
    v_admin.email,
    v_admin.role,
    'job_dispute.' || v_status,
    'job_disputes',
    p_dispute_id::text,
    v_note,
    jsonb_build_object(
      'job_id', v_after.job_id,
      'previous_status', v_before.status,
      'new_status', v_after.status,
      'reviewer_name', v_admin.full_name
    )
  );

  return v_after;
end;
$$;

revoke all on function public.admin_resolve_job_dispute(uuid, text, text) from public, anon;
grant execute on function public.admin_resolve_job_dispute(uuid, text, text) to authenticated, service_role;

-- C) Legacy/existing issue_reports triage & resolution (resolved_by is UUID)
create or replace function public.admin_resolve_issue_report(
  p_report_id uuid,
  p_status text,
  p_internal_note text default null
)
returns public.issue_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.admin_users%rowtype;
  v_status text := lower(trim(coalesce(p_status, '')));
  v_note text := nullif(trim(coalesce(p_internal_note, '')), '');
  v_before public.issue_reports%rowtype;
  v_after public.issue_reports%rowtype;
begin
  v_admin := public.require_active_admin(array['super_admin', 'admin', 'reviewer']);

  if p_report_id is null then
    raise exception 'Issue report identifier is required';
  end if;
  if v_status not in ('open', 'investigating', 'resolved') then
    raise exception 'Invalid issue report status: %', p_status;
  end if;
  if v_status = 'resolved' and (v_note is null or length(v_note) < 5) then
    raise exception 'Resolving an issue report requires an internal note of at least 5 characters';
  end if;

  select * into v_before
  from public.issue_reports
  where id = p_report_id
  for update;

  if not found then
    raise exception 'Issue report % not found', p_report_id;
  end if;

  update public.issue_reports
  set status = v_status,
      internal_note = coalesce(v_note, internal_note),
      resolved_by = case when v_status = 'resolved' then v_admin.id else null end,
      resolved_at = case when v_status = 'resolved' then now() else null end
  where id = p_report_id
  returning * into v_after;

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, action, target_table, target_id, reason, metadata
  )
  values (
    v_admin.id,
    v_admin.email,
    v_admin.role,
    'issue_report.' || v_status,
    'issue_reports',
    p_report_id::text,
    v_note,
    jsonb_build_object(
      'job_id', v_after.job_id,
      'previous_status', v_before.status,
      'new_status', v_after.status,
      'reviewer_name', v_admin.full_name
    )
  );

  return v_after;
end;
$$;

revoke all on function public.admin_resolve_issue_report(uuid, text, text) from public, anon;
grant execute on function public.admin_resolve_issue_report(uuid, text, text) to authenticated, service_role;

-- D) Service Category & Pricing Management (super_admin, admin only)
create or replace function public.admin_upsert_service_category(
  p_id uuid default null,
  p_slug text default null,
  p_name text default null,
  p_display_name_en text default null,
  p_display_name_ur text default null,
  p_icon text default 'Wrench',
  p_pricing_type text default 'fixed',
  p_default_booking_type text default 'custom_quote',
  p_default_diagnostic_fee_rs int default 0,
  p_price_min_rs int default 300,
  p_price_max_rs int default 2000,
  p_reference_price_text text default null,
  p_is_featured boolean default false,
  p_is_popular boolean default false,
  p_is_active boolean default true,
  p_display_order int default 100
)
returns public.service_categories
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.admin_users%rowtype;
  v_slug text := lower(trim(coalesce(p_slug, '')));
  v_name text := trim(coalesce(p_name, ''));
  v_pricing_type text := lower(trim(coalesce(p_pricing_type, 'fixed')));
  v_booking_type text := lower(trim(coalesce(p_default_booking_type, 'custom_quote')));
  v_min int := greatest(coalesce(p_price_min_rs, 0), 0);
  v_max int := greatest(coalesce(p_price_max_rs, 0), 0);
  v_diag int := greatest(coalesce(p_default_diagnostic_fee_rs, 0), 0);
  v_ref text;
  v_row public.service_categories%rowtype;
begin
  v_admin := public.require_active_admin(array['super_admin', 'admin']);

  if v_name = '' then
    raise exception 'Category name is required';
  end if;
  if v_slug = '' then
    raise exception 'Category slug is required';
  end if;
  if v_pricing_type not in ('hourly', 'fixed', 'per_unit') then
    raise exception 'Invalid pricing type: %', v_pricing_type;
  end if;
  if v_booking_type not in ('instant', 'diagnostic', 'custom_quote') then
    raise exception 'Invalid default booking type: %', v_booking_type;
  end if;
  if v_max < v_min then
    raise exception 'Maximum price must be greater than or equal to minimum price';
  end if;

  v_ref := coalesce(
    nullif(trim(coalesce(p_reference_price_text, '')), ''),
    format('Rs %s - %s', to_char(v_min, 'FM999,999,999'), to_char(v_max, 'FM999,999,999'))
  );

  if p_id is null then
    insert into public.service_categories (
      slug, name, display_name_en, display_name_ur, icon, pricing_type,
      price_range_min, price_range_max, price_min_rs, price_max_rs,
      reference_price_text, default_booking_type, default_diagnostic_fee_rs,
      is_featured, is_popular, is_active, display_order, sort_order, updated_at
    )
    values (
      v_slug, v_name, coalesce(nullif(trim(p_display_name_en), ''), v_name),
      nullif(trim(coalesce(p_display_name_ur, '')), ''),
      coalesce(nullif(trim(p_icon), ''), 'Wrench'),
      v_pricing_type, v_min, v_max, v_min, v_max,
      v_ref, v_booking_type, v_diag,
      coalesce(p_is_featured, false), coalesce(p_is_popular, false), coalesce(p_is_active, true),
      coalesce(p_display_order, 100), coalesce(p_display_order, 100), now()
    )
    returning * into v_row;
  else
    update public.service_categories
    set slug = v_slug,
        name = v_name,
        display_name_en = coalesce(nullif(trim(p_display_name_en), ''), v_name),
        display_name_ur = coalesce(nullif(trim(coalesce(p_display_name_ur, '')), ''), display_name_ur),
        icon = coalesce(nullif(trim(p_icon), ''), icon),
        pricing_type = v_pricing_type,
        price_range_min = v_min,
        price_range_max = v_max,
        price_min_rs = v_min,
        price_max_rs = v_max,
        reference_price_text = v_ref,
        default_booking_type = v_booking_type,
        default_diagnostic_fee_rs = v_diag,
        is_featured = coalesce(p_is_featured, is_featured),
        is_popular = coalesce(p_is_popular, is_popular),
        is_active = coalesce(p_is_active, is_active),
        display_order = coalesce(p_display_order, display_order),
        sort_order = coalesce(p_display_order, sort_order),
        updated_at = now()
    where id = p_id
    returning * into v_row;

    if not found then
      raise exception 'Service category % not found', p_id;
    end if;
  end if;

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, action, target_table, target_id, reason, metadata
  )
  values (
    v_admin.id,
    v_admin.email,
    v_admin.role,
    case when p_id is null then 'category.create' else 'category.update' end,
    'service_categories',
    v_row.id::text,
    v_row.name,
    jsonb_build_object(
      'slug', v_row.slug,
      'default_booking_type', v_row.default_booking_type,
      'default_diagnostic_fee_rs', v_row.default_diagnostic_fee_rs,
      'price_min_rs', v_row.price_min_rs,
      'price_max_rs', v_row.price_max_rs,
      'is_active', v_row.is_active
    )
  );

  return v_row;
end;
$$;

revoke all on function public.admin_upsert_service_category(uuid, text, text, text, text, text, text, text, int, int, int, text, boolean, boolean, boolean, int) from public, anon;
grant execute on function public.admin_upsert_service_category(uuid, text, text, text, text, text, text, text, int, int, int, text, boolean, boolean, boolean, int) to authenticated, service_role;

create or replace function public.admin_toggle_service_category(
  p_id uuid,
  p_is_active boolean
)
returns public.service_categories
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.admin_users%rowtype;
  v_row public.service_categories%rowtype;
begin
  v_admin := public.require_active_admin(array['super_admin', 'admin']);

  update public.service_categories
  set is_active = p_is_active,
      updated_at = now()
  where id = p_id
  returning * into v_row;

  if not found then
    raise exception 'Service category % not found', p_id;
  end if;

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, action, target_table, target_id, metadata
  )
  values (
    v_admin.id,
    v_admin.email,
    v_admin.role,
    case when p_is_active then 'category.activate' else 'category.deactivate' end,
    'service_categories',
    v_row.id::text,
    jsonb_build_object('slug', v_row.slug, 'is_active', v_row.is_active)
  );

  return v_row;
end;
$$;

revoke all on function public.admin_toggle_service_category(uuid, boolean) from public, anon;
grant execute on function public.admin_toggle_service_category(uuid, boolean) to authenticated, service_role;

create or replace function public.admin_reorder_service_categories(
  p_category_ids uuid[]
)
returns setof public.service_categories
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.admin_users%rowtype;
  v_id uuid;
  v_idx int := 1;
begin
  v_admin := public.require_active_admin(array['super_admin', 'admin']);

  if p_category_ids is null or array_length(p_category_ids, 1) is null then
    raise exception 'Ordered category IDs are required';
  end if;

  foreach v_id in array p_category_ids loop
    update public.service_categories
    set display_order = v_idx,
        sort_order = v_idx,
        updated_at = now()
    where id = v_id;
    v_idx := v_idx + 1;
  end loop;

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, action, target_table, target_id, metadata
  )
  values (
    v_admin.id,
    v_admin.email,
    v_admin.role,
    'category.reorder',
    'service_categories',
    'batch',
    jsonb_build_object('ordered_ids', p_category_ids)
  );

  return query
  select *
  from public.service_categories
  order by coalesce(sort_order, display_order, 100) asc, created_at asc;
end;
$$;

revoke all on function public.admin_reorder_service_categories(uuid[]) from public, anon;
grant execute on function public.admin_reorder_service_categories(uuid[]) to authenticated, service_role;

-- E) Atomic single-transaction active mobile theme switcher (super_admin, admin only)
create or replace function public.admin_set_active_theme(
  p_theme_id uuid
)
returns setof public.app_themes
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.admin_users%rowtype;
  v_target public.app_themes%rowtype;
begin
  v_admin := public.require_active_admin(array['super_admin', 'admin']);

  select * into v_target
  from public.app_themes
  where id = p_theme_id
  for update;

  if not found then
    raise exception 'Theme % not found', p_theme_id;
  end if;

  update public.app_themes
  set is_active = false,
      updated_at = now()
  where is_active = true
    and id != p_theme_id;

  update public.app_themes
  set is_active = true,
      updated_at = now()
  where id = p_theme_id;

  insert into public.admin_audit_logs (
    actor_id, actor_email, actor_role, action, target_table, target_id, reason, metadata
  )
  values (
    v_admin.id,
    v_admin.email,
    v_admin.role,
    'theme.activate',
    'app_themes',
    p_theme_id::text,
    v_target.name,
    jsonb_build_object('theme_name', v_target.name, 'primary_color', v_target.primary_color)
  );

  return query
  select *
  from public.app_themes
  order by created_at asc;
end;
$$;

revoke all on function public.admin_set_active_theme(uuid) from public, anon;
grant execute on function public.admin_set_active_theme(uuid) to authenticated, service_role;

-- F) Aggregate-only System Health Telemetry (no PII, no OTPs, no secrets)
create or replace function public.admin_get_system_health()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_admin public.admin_users%rowtype;
  v_month_key text := to_char(now() at time zone 'UTC', 'YYYY-MM');
  v_today date := (now() at time zone 'UTC')::date;
  v_otp_used int := 0;
  v_otp_limit int := 200;
  v_otp_updated_at timestamptz := null;
  v_ai_today int := 0;
  v_ai_today_users int := 0;
  v_ai_7d int := 0;
  v_active_theme jsonb := null;
begin
  v_admin := public.require_active_admin(array['super_admin', 'admin', 'reviewer']);

  select paid_attempts, monthly_limit, updated_at
  into v_otp_used, v_otp_limit, v_otp_updated_at
  from public.otp_monthly_spend
  where month_key = v_month_key;

  select
    coalesce(sum(request_count), 0),
    count(*)
  into v_ai_today, v_ai_today_users
  from public.ai_intake_usage
  where usage_date = v_today;

  select coalesce(sum(request_count), 0)
  into v_ai_7d
  from public.ai_intake_usage
  where usage_date >= (v_today - interval '6 days')::date;

  select jsonb_build_object(
    'id', id,
    'name', name,
    'primary_color', primary_color,
    'accent_color', accent_color,
    'background_color', background_color,
    'text_color', text_color
  )
  into v_active_theme
  from public.app_themes
  where is_active = true
  limit 1;

  return jsonb_build_object(
    'server_time_utc', now(),
    'month_key', v_month_key,
    'otp_budget', jsonb_build_object(
      'paid_attempts', coalesce(v_otp_used, 0),
      'monthly_limit', coalesce(v_otp_limit, 200),
      'updated_at', v_otp_updated_at
    ),
    'ai_usage', jsonb_build_object(
      'requests_today', coalesce(v_ai_today, 0),
      'active_users_today', coalesce(v_ai_today_users, 0),
      'requests_last_7d', coalesce(v_ai_7d, 0),
      'per_user_daily_limit', 30
    ),
    'active_theme', v_active_theme
  );
end;
$$;

revoke all on function public.admin_get_system_health() from public, anon;
grant execute on function public.admin_get_system_health() to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 5. Realtime Publication Coverage for Live Operations HQ
-- ----------------------------------------------------------------------------
do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'jobs',
    'job_offers',
    'service_providers',
    'job_disputes',
    'issue_reports',
    'service_categories',
    'app_themes'
  ] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', v_table);
    exception when duplicate_object then
      null;
    end;
  end loop;
end $$;

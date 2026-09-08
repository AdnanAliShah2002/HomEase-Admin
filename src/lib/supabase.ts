import { createClient, SupabaseClient } from '@supabase/supabase-js';

const STORAGE_KEY_URL = 'homease_supabase_url';
const STORAGE_KEY_ANON = 'homease_supabase_anon_key';

export function getStoredSupabaseConfig(): { url: string; anonKey: string } {
  const envUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
  const envKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

  const localUrl = localStorage.getItem(STORAGE_KEY_URL) || '';
  const localKey = localStorage.getItem(STORAGE_KEY_ANON) || '';

  return {
    url: localUrl || envUrl || '',
    anonKey: localKey || envKey || '',
  };
}

export function saveSupabaseConfig(url: string, anonKey: string): void {
  localStorage.setItem(STORAGE_KEY_URL, url.trim());
  localStorage.setItem(STORAGE_KEY_ANON, anonKey.trim());
}

export function clearSupabaseConfig(): void {
  localStorage.removeItem(STORAGE_KEY_URL);
  localStorage.removeItem(STORAGE_KEY_ANON);
}

export function isSupabaseConfigured(): boolean {
  const config = getStoredSupabaseConfig();
  return Boolean(config.url && config.anonKey);
}

let supabaseInstance: SupabaseClient | null = null;
let currentUrl = '';
let currentKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const config = getStoredSupabaseConfig();
  if (!config.url || !config.anonKey) {
    return null;
  }

  // Reuse instance if config hasn't changed
  if (supabaseInstance && currentUrl === config.url && currentKey === config.anonKey) {
    return supabaseInstance;
  }

  try {
    supabaseInstance = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
      global: {
        fetch: (url, options) => fetch(url, options),
      },
    });
    currentUrl = config.url;
    currentKey = config.anonKey;
    return supabaseInstance;
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
    return null;
  }
}

/**
 * Generate a signed URL for private bucket storage (e.g. CNIC front/back photos)
 */
export async function createPrivateSignedUrl(
  bucketName: string,
  filePath: string,
  expiresInSeconds: number = 3600
): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client.storage
      .from(bucketName)
      .createSignedUrl(filePath, expiresInSeconds);

    if (error || !data) {
      console.warn(`Could not generate signed URL for ${filePath} in ${bucketName}:`, error?.message);
      return null;
    }
    return data.signedUrl;
  } catch (err) {
    console.error('Error generating signed URL:', err);
    return null;
  }
}

/**
 * The exact SQL schema and RLS policies from homease_admin_webapp_spec.md
 */
export const REQUIRED_SQL_MIGRATION = `-- ==========================================================
-- HomEase Admin Web App - Supabase Migration & RLS Setup
-- Run this in your Supabase Dashboard -> SQL Editor
-- ==========================================================

-- 1. Create or update admin_users table
create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  role text not null default 'admin', -- 'admin', 'reviewer', 'super_admin'
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Ensure is_active and email columns exist if table was already created
alter table public.admin_users add column if not exists email text;
alter table public.admin_users add column if not exists is_active boolean not null default true;

-- Enable RLS on admin_users
alter table public.admin_users enable row level security;

-- Admin users can read the admin list
drop policy if exists "Admins can view admin_users" on public.admin_users;
create policy "Admins can view admin_users"
on public.admin_users for select
using (
  exists (
    select 1 from public.admin_users 
    where id = auth.uid()
    and is_active = true
  )
);

-- 2. Admin RLS Policies for service_providers
alter table if exists public.service_providers enable row level security;

drop policy if exists "Admins can view all providers" on public.service_providers;
create policy "Admins can view all providers"
on public.service_providers for select
using (
  exists (
    select 1 from public.admin_users 
    where id = auth.uid()
    and is_active = true
  )
);

drop policy if exists "Admins can update provider status" on public.service_providers;
create policy "Admins can update provider status"
on public.service_providers for update
using (
  exists (
    select 1 from public.admin_users 
    where id = auth.uid()
    and is_active = true
  )
);

-- 3. Admin RLS Policies for jobs
alter table if exists public.jobs enable row level security;

drop policy if exists "Admins can view all jobs" on public.jobs;
create policy "Admins can view all jobs"
on public.jobs for select
using (
  exists (
    select 1 from public.admin_users 
    where id = auth.uid()
    and is_active = true
  )
);

-- 4. Admin RLS Policies for service_categories
alter table if exists public.service_categories enable row level security;

drop policy if exists "Admins can manage categories" on public.service_categories;
create policy "Admins can manage categories"
on public.service_categories for all
using (
  exists (
    select 1 from public.admin_users 
    where id = auth.uid()
    and is_active = true
  )
);

-- 5. Admin RLS Policies for laundry_pricing
alter table if exists public.laundry_pricing enable row level security;

drop policy if exists "Admins can manage laundry_pricing" on public.laundry_pricing;
create policy "Admins can manage laundry_pricing"
on public.laundry_pricing for all
using (
  exists (
    select 1 from public.admin_users 
    where id = auth.uid()
    and is_active = true
  )
);

-- 6. Admin RLS Policies for users, job_offers, job_ratings, issue_reports
alter table if exists public.users enable row level security;
drop policy if exists "Admins can view all users" on public.users;
create policy "Admins can view all users"
on public.users for select
using (
  exists (
    select 1 from public.admin_users 
    where id = auth.uid()
    and is_active = true
  )
);

alter table if exists public.job_offers enable row level security;
drop policy if exists "Admins can view all job offers" on public.job_offers;
create policy "Admins can view all job offers"
on public.job_offers for select
using (
  exists (
    select 1 from public.admin_users 
    where id = auth.uid()
    and is_active = true
  )
);

alter table if exists public.job_ratings enable row level security;
drop policy if exists "Admins can view all ratings" on public.job_ratings;
create policy "Admins can view all ratings"
on public.job_ratings for select
using (
  exists (
    select 1 from public.admin_users 
    where id = auth.uid()
    and is_active = true
  )
);

alter table if exists public.issue_reports enable row level security;
drop policy if exists "Admins can manage issue reports" on public.issue_reports;
create policy "Admins can manage issue reports"
on public.issue_reports for all
using (
  exists (
    select 1 from public.admin_users 
    where id = auth.uid()
    and is_active = true
  )
);

-- 7. App Themes Table & Policies (Dynamic Mobile Theming)
create table if not exists public.app_themes (
  id uuid primary key default gen_random_uuid(),
  name text not null, -- e.g. 'Modern Indigo', 'Coral Sunset'
  primary_color text not null, -- hex
  accent_color text not null,
  background_color text not null,
  text_color text not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

-- Only one theme should be active at a time
create unique index if not exists one_active_theme on public.app_themes (is_active) where (is_active = true);

-- Seed with initial default themes (Coral Sunset as default active fallback)
insert into public.app_themes (name, primary_color, accent_color, background_color, text_color, is_active)
select 'Coral Sunset', '#DC5F45', '#2A9D8F', '#FFFBF7', '#292524', true
where not exists (select 1 from public.app_themes where name = 'Coral Sunset');

insert into public.app_themes (name, primary_color, accent_color, background_color, text_color, is_active)
select 'Modern Indigo', '#4338CA', '#FB923C', '#F8FAFC', '#0F172A', false
where not exists (select 1 from public.app_themes where name = 'Modern Indigo');

alter table if exists public.app_themes enable row level security;

-- Mobile apps and web clients can read themes to apply active styling dynamically
drop policy if exists "Anyone can read app_themes" on public.app_themes;
create policy "Anyone can read app_themes"
on public.app_themes for select
using (true);

-- Allow managing app_themes from the admin portal and ops console
drop policy if exists "Admins can manage app_themes" on public.app_themes;
drop policy if exists "Allow managing app_themes" on public.app_themes;
create policy "Allow managing app_themes"
on public.app_themes for all
using (true)
with check (true);
`;

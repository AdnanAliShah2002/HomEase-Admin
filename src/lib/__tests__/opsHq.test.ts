import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ACTIVE_VERTICAL_SLUGS,
  canManageCatalogAndThemes,
  canReviewProvidersAndDisputes,
  extractStorageObjectPath,
  isActiveVerticalSlug,
  isJobDelayed,
  needsQuoteApproval,
  normalizeBookingType,
  normalizeCategorySlug,
  normalizeJobStatus,
} from '../domain.ts';
import { verifyAdminSession } from '../../context/AuthContext.tsx';

function createMockSupabaseForAuth(opts: {
  user: { id: string; email?: string } | null;
  adminRow: Record<string, unknown> | null;
  adminError?: { message: string } | null;
}) {
  let signOutCount = 0;
  const client = {
    auth: {
      getUser: async () => ({
        data: { user: opts.user },
        error: null,
      }),
      signOut: async () => {
        signOutCount += 1;
        return { error: null };
      },
    },
    from: (table: string) => {
      assert.equal(table, 'admin_users');
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: opts.adminRow,
              error: opts.adminError ?? null,
            }),
          }),
        }),
      };
    },
  };
  return { client: client as unknown as Parameters<typeof verifyAdminSession>[0], getSignOutCount: () => signOutCount };
}

test('verifyAdminSession fails closed when user is missing from admin_users', async () => {
  const { client, getSignOutCount } = createMockSupabaseForAuth({
    user: { id: 'user-1', email: 'intruder@example.com' },
    adminRow: null,
  });

  const res = await verifyAdminSession(client);
  assert.equal(res.admin, null);
  assert.match(res.error ?? '', /not listed in the active admin_users/i);
  assert.equal(getSignOutCount(), 1);
});

test('verifyAdminSession fails closed when admin_users.is_active is false', async () => {
  const { client, getSignOutCount } = createMockSupabaseForAuth({
    user: { id: 'admin-2', email: 'deactivated@homease.pk' },
    adminRow: {
      id: 'admin-2',
      email: 'deactivated@homease.pk',
      full_name: 'Former Admin',
      role: 'admin',
      is_active: false,
      created_at: '2026-12-01T00:00:00Z',
    },
  });

  const res = await verifyAdminSession(client);
  assert.equal(res.admin, null);
  assert.match(res.error ?? '', /deactivated/i);
  assert.equal(getSignOutCount(), 1);
});

test('verifyAdminSession accepts active admin_users record and maps role', async () => {
  const { client, getSignOutCount } = createMockSupabaseForAuth({
    user: { id: 'admin-1', email: 'ops@homease.pk' },
    adminRow: {
      id: 'admin-1',
      email: 'ops@homease.pk',
      full_name: 'Ops Lead',
      role: 'super_admin',
      is_active: true,
      created_at: '2026-12-01T00:00:00Z',
    },
  });

  const res = await verifyAdminSession(client);
  assert.equal(res.error, null);
  assert.ok(res.admin);
  assert.equal(res.admin.role, 'super_admin');
  assert.equal(res.admin.is_active, true);
  assert.equal(getSignOutCount(), 0);
});

test('role permissions restrict pricing/theme mutations away from reviewer', () => {
  assert.equal(canReviewProvidersAndDisputes('reviewer'), true);
  assert.equal(canReviewProvidersAndDisputes('admin'), true);
  assert.equal(canReviewProvidersAndDisputes('super_admin'), true);

  assert.equal(canManageCatalogAndThemes('reviewer'), false);
  assert.equal(canManageCatalogAndThemes('admin'), true);
  assert.equal(canManageCatalogAndThemes('super_admin'), true);
});

test('lifecycle statuses & booking modes reconcile with live mobile schema', () => {
  assert.equal(normalizeJobStatus('on_the_way'), 'on_the_way');
  assert.equal(normalizeJobStatus('arrived'), 'arrived');
  assert.equal(normalizeJobStatus('awaiting_customer_confirmation'), 'awaiting_customer_confirmation');
  assert.equal(normalizeJobStatus('awaiting_confirmation'), 'awaiting_customer_confirmation');
  assert.equal(normalizeBookingType('diagnostic'), 'diagnostic');
  assert.equal(normalizeBookingType('instant'), 'instant');
  assert.equal(normalizeBookingType('unknown'), 'custom_quote');
});

test('four active verticals are preserved and legacy slugs excluded', () => {
  assert.deepEqual([...ACTIVE_VERTICAL_SLUGS], ['plumbing', 'electrical', 'ac_repair', 'appliance_repair']);
  assert.equal(isActiveVerticalSlug('plumbing'), true);
  assert.equal(isActiveVerticalSlug('AC & Climate'), true);
  assert.equal(isActiveVerticalSlug('dry_cleaning'), false);
  assert.equal(normalizeCategorySlug('Laundry & Ironing'), 'dry_cleaning');
});

test('delayed job and customer-controlled quote approval rules', () => {
  const now = Date.parse('2026-12-19T12:00:00Z');
  assert.equal(
    isJobDelayed({ status: 'searching', created_at: '2026-12-19T09:30:00Z', status_updated_at: null }, now),
    true
  );
  assert.equal(
    isJobDelayed({ status: 'on_the_way', created_at: '2026-12-19T05:00:00Z', status_updated_at: '2026-12-19T07:00:00Z' }, now),
    true
  );
  assert.equal(
    needsQuoteApproval({
      booking_type: 'diagnostic',
      status: 'arrived',
      quoted_repair_price_rs: 3200,
      quote_approved_at: null,
    }),
    true
  );
  assert.equal(
    needsQuoteApproval({
      booking_type: 'diagnostic',
      status: 'arrived',
      quoted_repair_price_rs: 3200,
      quote_approved_at: '2026-12-19T11:00:00Z',
    }),
    false
  );
});

test('extractStorageObjectPath handles relative paths and authenticated Supabase storage URLs', () => {
  assert.equal(
    extractStorageObjectPath('user-uuid/cnic_front.jpg', 'provider-documents'),
    'user-uuid/cnic_front.jpg'
  );
  assert.equal(
    extractStorageObjectPath(
      'https://nsqrfagylbqrwlbvnsug.supabase.co/storage/v1/object/authenticated/provider-documents/user-uuid/cnic_front.jpg',
      'provider-documents'
    ),
    'user-uuid/cnic_front.jpg'
  );
});

test('production source contains no demo shortcuts, embedded SQL bootstrap, or localStorage PII keys', () => {
  const srcRoot = path.resolve(process.cwd(), 'src');
  const forbidden = [
    'loginAsDemoAdmin',
    'REQUIRED_SQL_MIGRATION',
    'localStorage.setItem',
    'localStorage.getItem',
    'cat-${',
  ];

  function walk(dir: string): string[] {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    return entries.flatMap((e) => {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) return walk(full);
      if (e.name.endsWith('.ts') || e.name.endsWith('.tsx')) return [full];
      return [];
    });
  }

  for (const file of walk(srcRoot)) {
    if (file.endsWith('opsHq.test.ts')) continue;
    const content = fs.readFileSync(file, 'utf8');
    for (const token of forbidden) {
      assert.equal(
        content.includes(token),
        false,
        `Forbidden legacy token "${token}" found in ${file}`
      );
    }
  }
});

test('Phase 4 migration enforces $5 monthly AI budget cap, Smart Booking kill switch, and Ops HQ RPCs', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/20261221_phase4_intelligent_marketplace.sql'
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');
  assert.match(sql, /monthly_budget_cents\s*set default 500/i);
  assert.match(sql, /create or replace function public\.rank_job_offers\(/i);
  assert.match(sql, /create or replace function public\.enable_smart_booking_policy_atomic\(/i);
  assert.match(sql, /create or replace function public\.cancel_smart_booking_policy_atomic\(/i);
  assert.match(sql, /create or replace function public\.try_execute_smart_booking_for_job\(/i);
  assert.match(sql, /create or replace function public\.admin_set_marketplace_automation_config\(/i);
  assert.match(sql, /create or replace function public\.admin_get_marketplace_intelligence\(/i);
  assert.match(sql, /check_and_reserve_ai_budget/i);
});

test('Phase 5 migration sets up pg_cron scheduler, Provider Copilot kill switches, and role-isolated RPCs', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/20261222_phase5_provider_copilot_scheduler.sql'
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');
  assert.match(sql, /create table if not exists public\.marketplace_scheduler_runs/i);
  assert.match(sql, /create or replace function public\.run_scheduled_marketplace_reconciliation\(/i);
  assert.match(sql, /homease-marketplace-reconcile/i);
  assert.match(sql, /provider_copilot_enabled boolean/i);
  assert.match(sql, /provider_copilot_actions_enabled boolean/i);
  assert.match(sql, /create or replace function public\.get_provider_dashboard_summary\(/i);
  assert.match(sql, /create or replace function public\.get_provider_ranked_opportunities\(/i);
  assert.match(sql, /create or replace function public\.advance_provider_job_status_atomic\(/i);
  assert.match(sql, /create or replace function public\.admin_set_provider_copilot_config\(/i);
  assert.match(sql, /create or replace function public\.admin_trigger_marketplace_reconciliation\(/i);
});

test('Phase 5.2 release-hardening migration enforces security_invoker view, fail-closed $5 budget, atomic Smart Booking job RPC, lease claims, and offer version locks', () => {
  const migrationPath = path.resolve(
    process.cwd(),
    'supabase/migrations/20261223_phase5_release_hardening_final.sql'
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');
  assert.match(sql, /create table if not exists public\.public_provider_directory/i);
  assert.match(sql, /with\s*\(\s*security_invoker\s*=\s*true\s*\)/i);
  assert.match(sql, /monthly_budget_cents\s+set\s+default\s+500/i);
  assert.match(sql, /'ai_config_unavailable'::text/i);
  assert.match(sql, /create or replace function public\.create_job_with_smart_booking_atomic\(/i);
  assert.match(sql, /create or replace function public\.claim_ai_action_confirmation_atomic\(/i);
  assert.match(sql, /create or replace function public\.finalize_ai_action_confirmation_atomic\(/i);
  assert.match(sql, /p_expected_offer_id\s+uuid\s+default\s+null/i);
  assert.match(sql, /p_expected_version\s+int\s+default\s+null/i);
});

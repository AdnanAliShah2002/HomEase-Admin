import React, { useState } from 'react';
import {
  Activity,
  Bot,
  MessageSquareLock,
  Palette,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { canManageCatalogAndThemes, formatRelativeAge } from '../../lib/domain';

export const SystemHealthView: React.FC = () => {
  const { admin, runtimeStatus } = useAuth();
  const {
    systemHealth,
    marketplaceIntel,
    themes,
    auditLogs,
    realtimeState,
    lastSynced,
    syncError,
    feedWarnings,
    activateTheme,
    setAiOrchestrationConfig,
    setMarketplaceAutomationConfig,
    setProviderCopilotConfig,
    triggerMarketplaceReconciliation,
  } = useData();

  const canManageThemes = canManageCatalogAndThemes(admin?.role);
  const [themeFeedback, setThemeFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [aiControlBusy, setAiControlBusy] = useState<boolean>(false);
  const [aiControlFeedback, setAiControlFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [mktBusy, setMktBusy] = useState<boolean>(false);
  const [mktFeedback, setMktFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [stage1Km, setStage1Km] = useState<string>('');
  const [stage2Km, setStage2Km] = useState<string>('');
  const [stage3Km, setStage3Km] = useState<string>('');
  const [stageDelaySec, setStageDelaySec] = useState<string>('');
  const [copilotBusy, setCopilotBusy] = useState<boolean>(false);
  const [copilotFeedback, setCopilotFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [schedBusy, setSchedBusy] = useState<boolean>(false);

  const aiIntel = systemHealth?.ai_intelligence;
  const provCopilot = marketplaceIntel?.provider_copilot;
  const scheduler = marketplaceIntel?.scheduler;

  const handleToggleAiConfig = async (patch: { ai_enabled?: boolean; actions_enabled?: boolean }) => {
    if (!canManageThemes || aiControlBusy) return;
    setAiControlFeedback(null);
    setAiControlBusy(true);
    const res = await setAiOrchestrationConfig({
      ...patch,
      reason: patch.ai_enabled !== undefined
        ? `Operations ${patch.ai_enabled ? 'enabled' : 'paused'} AI Concierge`
        : `Operations ${patch.actions_enabled ? 'enabled' : 'paused'} Level-3 AI Action Execution`,
    });
    setAiControlBusy(false);
    setAiControlFeedback(
      res.success
        ? { type: 'success', message: 'AI operational control updated and logged to admin_audit_logs.' }
        : { type: 'error', message: res.error || 'Failed to update AI controls.' }
    );
  };

  const handleToggleSmartBookingKillSwitch = async () => {
    if (!canManageThemes || mktBusy || !marketplaceIntel) return;
    const next = !marketplaceIntel.config.smart_booking_enabled;
    setMktFeedback(null);
    setMktBusy(true);
    const res = await setMarketplaceAutomationConfig({
      smart_booking_enabled: next,
      reason: `Operations ${next ? 'enabled' : 'paused'} Smart Booking automation`,
    });
    setMktBusy(false);
    setMktFeedback(
      res.success
        ? { type: 'success', message: `Smart Booking automation ${next ? 'ENABLED' : 'PAUSED'} without affecting manual bidding.` }
        : { type: 'error', message: res.error || 'Failed to update Smart Booking switch.' }
    );
  };

  const handleSaveDispatchConfig = async () => {
    if (!canManageThemes || mktBusy || !marketplaceIntel) return;
    const s1 = Number(stage1Km || marketplaceIntel.config.dispatch_stage1_radius_km);
    const s2 = Number(stage2Km || marketplaceIntel.config.dispatch_stage2_radius_km);
    const s3 = Number(stage3Km || marketplaceIntel.config.dispatch_stage3_radius_km);
    const delay = Number(stageDelaySec || marketplaceIntel.config.dispatch_stage_delay_seconds);
    setMktFeedback(null);
    setMktBusy(true);
    const res = await setMarketplaceAutomationConfig({
      stage1_km: Number.isFinite(s1) ? s1 : undefined,
      stage2_km: Number.isFinite(s2) ? s2 : undefined,
      stage3_km: Number.isFinite(s3) ? s3 : undefined,
      stage_delay_sec: Number.isFinite(delay) ? delay : undefined,
      reason: `Updated staged dispatch radii (${s1}/${s2}/${s3} km, delay ${delay}s)`,
    });
    setMktBusy(false);
    setMktFeedback(
      res.success
        ? { type: 'success', message: 'Staged dispatch radii saved and logged to admin_audit_logs.' }
        : { type: 'error', message: res.error || 'Failed to save dispatch settings.' }
    );
  };

  const handleToggleProviderCopilot = async (patch: {
    copilot_enabled?: boolean;
    copilot_actions_enabled?: boolean;
  }) => {
    if (!canManageThemes || copilotBusy) return;
    setCopilotFeedback(null);
    setCopilotBusy(true);
    const res = await setProviderCopilotConfig({
      ...patch,
      reason: patch.copilot_enabled !== undefined
        ? `Operations ${patch.copilot_enabled ? 'enabled' : 'paused'} Provider Copilot`
        : `Operations ${patch.copilot_actions_enabled ? 'enabled' : 'paused'} Provider Copilot action execution`,
    });
    setCopilotBusy(false);
    setCopilotFeedback(
      res.success
        ? { type: 'success', message: 'Provider Copilot governance flags updated and logged to admin_audit_logs.' }
        : { type: 'error', message: res.error || 'Failed to update Provider Copilot controls.' }
    );
  };

  const handleTriggerReconcile = async () => {
    if (!canManageThemes || schedBusy) return;
    setMktFeedback(null);
    setSchedBusy(true);
    const res = await triggerMarketplaceReconciliation('Ops HQ manual reconciliation run');
    setSchedBusy(false);
    setMktFeedback(
      res.success
        ? { type: 'success', message: 'Marketplace reconciliation executed and logged to marketplace_scheduler_runs.' }
        : { type: 'error', message: res.error || 'Failed to run reconciliation.' }
    );
  };

  const otpUsed = systemHealth?.otp_budget.paid_attempts ?? 0;
  const otpLimit = systemHealth?.otp_budget.monthly_limit ?? 200;
  const otpPct = otpLimit > 0 ? Math.min(100, Math.round((otpUsed / otpLimit) * 100)) : 0;

  const activeTheme = themes.find((t) => t.is_active) ?? null;

  const handleActivateTheme = async (themeId: string) => {
    if (!canManageThemes || activatingId) return;
    setThemeFeedback(null);
    setActivatingId(themeId);
    const res = await activateTheme(themeId);
    setActivatingId(null);

    if (res.success) {
      setThemeFeedback({
        type: 'success',
        message: 'Active mobile palette updated atomically and recorded in admin_audit_logs.',
      });
    } else {
      setThemeFeedback({
        type: 'error',
        message: res.error || 'Failed to switch active theme.',
      });
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h2 className="text-lg font-bold text-[#141E1A] tracking-tight">
          System Health & Governance
        </h2>
        <p className="text-xs text-[#52605A]">
          Aggregate telemetry from <code className="font-mono">admin_get_system_health()</code>,
          mobile runtime theme state, and immutable administrative audit trail.
        </p>
      </div>

      {(syncError || feedWarnings.length > 0) && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {syncError && <div className="font-bold">{syncError}</div>}
            {feedWarnings.length > 0 && (
              <div>Feed diagnostics: {feedWarnings.join(' · ')}</div>
            )}
          </div>
        </div>
      )}

      {/* Telemetry Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Sync & Connectivity */}
        <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#141E1A] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#183E34]" />
              <span>Backend & Sync Status</span>
            </span>
            <span
              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                realtimeState === 'live'
                  ? 'bg-[#E9F3EE] text-[#183E34] border-[#BFD6CA]'
                  : 'bg-amber-50 text-amber-900 border-amber-200'
              }`}
            >
              {realtimeState === 'live' ? 'Realtime' : 'Polling (30s)'}
            </span>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-[#52605A]">Supabase host</span>
              <span className="font-mono text-[#141E1A]">{runtimeStatus.urlHost || 'Unset'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52605A]">Last confirmed sync</span>
              <span className="font-mono text-[#141E1A]">
                {lastSynced ? lastSynced.toLocaleTimeString() : 'Not synced'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#52605A]">DB server UTC</span>
              <span className="font-mono text-[#141E1A]">
                {systemHealth?.server_time_utc
                  ? new Date(systemHealth.server_time_utc).toLocaleTimeString()
                  : 'Unavailable'}
              </span>
            </div>
          </div>
        </div>

        {/* WhatsApp OTP Monthly Cap */}
        <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#141E1A] flex items-center gap-2">
              <MessageSquareLock className="w-4 h-4 text-[#183E34]" />
              <span>WhatsApp OTP Budget</span>
            </span>
            <span className="font-mono text-[10px] text-[#52605A]">
              {systemHealth?.month_key || 'Current month'}
            </span>
          </div>

          {systemHealth ? (
            <>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-extrabold font-mono text-[#141E1A] tabular-nums">
                  {otpUsed}
                </span>
                <span className="text-xs font-mono text-[#52605A] tabular-nums">
                  / {otpLimit} monthly cap ({otpPct}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#EEF1EB] overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all ${
                    otpPct >= 85 ? 'bg-rose-600' : 'bg-[#183E34]'
                  }`}
                  style={{ width: `${otpPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#52605A]">
                Aggregate count only; phone numbers and OTP payloads remain isolated server-side.
              </p>
            </>
          ) : (
            <p className="text-xs text-[#6B7A73]">
              Apply <code className="font-mono">20261219_admin_ops_hq.sql</code> to inspect live
              OTP budget utilization.
            </p>
          )}
        </div>

        {/* AI Intake Usage */}
        <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#141E1A] flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#183E34]" />
              <span>AI Service Intake Usage</span>
            </span>
            <span className="text-[10px] font-mono text-[#52605A]">detect-category</span>
          </div>

          {systemHealth ? (
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#52605A]">Requests today (UTC)</span>
                <span className="font-mono font-bold text-[#141E1A] tabular-nums">
                  {systemHealth.ai_usage.requests_today}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52605A]">Active users today</span>
                <span className="font-mono font-bold text-[#141E1A] tabular-nums">
                  {systemHealth.ai_usage.active_users_today}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52605A]">7-day total requests</span>
                <span className="font-mono font-bold text-[#183E34] tabular-nums">
                  {systemHealth.ai_usage.requests_last_7d}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52605A]">Per-user daily cap</span>
                <span className="font-mono text-[#52605A] tabular-nums">
                  {systemHealth.ai_usage.per_user_daily_limit}/day
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#6B7A73]">
              Apply <code className="font-mono">20261219_admin_ops_hq.sql</code> to inspect live AI
              intake totals.
            </p>
          )}
        </div>
      </div>

      {/* HomEase Intelligence & Agentic Controls */}
      <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#141E1A] flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#183E34]" />
              <span>HomEase Intelligence &amp; Action Governance</span>
            </h3>
            <p className="text-xs text-[#52605A] mt-0.5">
              Aggregate spending, execution outcomes, confirmation gates, and emergency kill switches (customer transcripts remain private).
            </p>
          </div>
          {canManageThemes && aiIntel && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={aiControlBusy}
                onClick={() => handleToggleAiConfig({ ai_enabled: !aiIntel.ai_enabled })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-50 ${
                  aiIntel.ai_enabled
                    ? 'bg-[#E9F3EE] text-[#183E34] border-[#BFD6CA] hover:bg-[#DCECE4]'
                    : 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100'
                }`}
              >
                AI Concierge: {aiIntel.ai_enabled ? 'ACTIVE (Click to Pause)' : 'PAUSED (Click to Resume)'}
              </button>
              <button
                type="button"
                disabled={aiControlBusy}
                onClick={() => handleToggleAiConfig({ actions_enabled: !aiIntel.actions_enabled })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-50 ${
                  aiIntel.actions_enabled
                    ? 'bg-[#E9F3EE] text-[#183E34] border-[#BFD6CA] hover:bg-[#DCECE4]'
                    : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                }`}
              >
                Level-3 Action Kill Switch: {aiIntel.actions_enabled ? 'ENABLED' : 'PAUSED'}
              </button>
            </div>
          )}
        </div>

        {aiControlFeedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              aiControlFeedback.type === 'success'
                ? 'bg-[#E9F3EE] border-[#BFD6CA] text-[#183E34]'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {aiControlFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{aiControlFeedback.message}</span>
          </div>
        )}

        {aiIntel ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">Monthly Est. Spend</span>
                <span className="font-mono font-extrabold text-base text-[#141E1A]">
                  ${(aiIntel.monthly_cost_cents / 100).toFixed(2)}
                </span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  Cap ${(aiIntel.monthly_budget_cents / 100).toFixed(2)} · {aiIntel.monthly_requests}/{aiIntel.monthly_request_limit} reqs
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">7d Success / Failed</span>
                <span className="font-mono font-extrabold text-base text-[#183E34]">
                  {aiIntel.successful_7d}
                </span>
                <span className="text-xs text-[#52605A]"> / </span>
                <span className="font-mono font-bold text-rose-700">{aiIntel.failed_7d}</span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  Rate limits: {aiIntel.rate_limited_7d} · Kill-switch: {aiIntel.kill_switched_7d}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">Confirmations vs Auto</span>
                <span className="font-mono font-extrabold text-base text-[#141E1A]">
                  {aiIntel.confirmation_required_7d} / {aiIntel.auto_permitted_7d}
                </span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  Level-3 confirmed: {aiIntel.level3_executed_7d}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">AI Action Mix (7d)</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {Object.entries(aiIntel.action_counts_7d || {}).slice(0, 4).map(([act, cnt]) => (
                    <span
                      key={act}
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-[#DDE2D8] text-[#141E1A]"
                    >
                      {act}: {cnt}
                    </span>
                  ))}
                  {Object.keys(aiIntel.action_counts_7d || {}).length === 0 && (
                    <span className="text-[10px] text-[#78867F] italic">No calls yet</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#6B7A73]">
            Apply <code className="font-mono">20261221_phase2_intelligence_engine.sql</code> to inspect live intelligence metrics.
          </p>
        )}
      </div>

      {/* Phase 4: Intelligent Dispatch & Smart Booking Automation Controls */}
      <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#141E1A] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#183E34]" />
              <span>Intelligent Dispatch &amp; Smart Booking Controls</span>
            </h3>
            <p className="text-xs text-[#52605A] mt-0.5">
              Staged radius expansion (10→20→40 km), manual vs automated assignments, policy audit reasons, and immediate Smart Booking kill switch.
            </p>
          </div>
          {canManageThemes && marketplaceIntel && (
            <button
              type="button"
              disabled={mktBusy}
              onClick={handleToggleSmartBookingKillSwitch}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-50 ${
                marketplaceIntel.config.smart_booking_enabled
                  ? 'bg-[#E9F3EE] text-[#183E34] border-[#BFD6CA] hover:bg-[#DCECE4]'
                  : 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100'
              }`}
            >
              Smart Booking Kill Switch: {marketplaceIntel.config.smart_booking_enabled ? 'ACTIVE' : 'PAUSED'}
            </button>
          )}
        </div>

        {mktFeedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              mktFeedback.type === 'success'
                ? 'bg-[#E9F3EE] border-[#BFD6CA] text-[#183E34]'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {mktFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{mktFeedback.message}</span>
          </div>
        )}

        {marketplaceIntel ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">Active Dispatch Stages</span>
                <span className="font-mono font-extrabold text-base text-[#141E1A]">
                  {marketplaceIntel.dispatch_summary.open_searching_jobs} open
                </span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  S1:{marketplaceIntel.dispatch_summary.active_stage_1} · S2:{marketplaceIntel.dispatch_summary.active_stage_2} · S3:{marketplaceIntel.dispatch_summary.active_stage_3}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">Smart Booking Policies</span>
                <span className="font-mono font-extrabold text-base text-[#183E34]">
                  {marketplaceIntel.policy_counts.active} active / {marketplaceIntel.policy_counts.executed} booked
                </span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  Cancelled: {marketplaceIntel.policy_counts.cancelled} · Expired: {marketplaceIntel.policy_counts.expired}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">7d Assignment Split</span>
                <span className="font-mono font-extrabold text-base text-[#141E1A]">
                  {marketplaceIntel.assignment_breakdown_7d.manual} manual · {marketplaceIntel.assignment_breakdown_7d.smart_booking} auto
                </span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  Fastest mode: {marketplaceIntel.assignment_breakdown_7d.fastest_available}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">Dispatched Targets (7d)</span>
                <span className="font-mono font-extrabold text-base text-[#141E1A]">
                  {marketplaceIntel.dispatch_summary.notified_targets_7d}
                </span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  Ceiling: {marketplaceIntel.config.dispatch_stage3_radius_km} km
                </span>
              </div>
            </div>

            {canManageThemes && (
              <div className="p-3.5 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8] flex flex-wrap items-end gap-3 text-xs">
                <div>
                  <label className="block text-[10px] font-semibold text-[#52605A] mb-1">Stage 1 (km)</label>
                  <input
                    type="number"
                    min={2}
                    max={40}
                    placeholder={String(marketplaceIntel.config.dispatch_stage1_radius_km)}
                    value={stage1Km}
                    onChange={(e) => setStage1Km(e.target.value)}
                    className="w-20 px-2.5 py-1.5 rounded-lg border border-[#CFD6C8] bg-white font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-[#52605A] mb-1">Stage 2 (km)</label>
                  <input
                    type="number"
                    min={5}
                    max={40}
                    placeholder={String(marketplaceIntel.config.dispatch_stage2_radius_km)}
                    value={stage2Km}
                    onChange={(e) => setStage2Km(e.target.value)}
                    className="w-20 px-2.5 py-1.5 rounded-lg border border-[#CFD6C8] bg-white font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-[#52605A] mb-1">Stage 3 Max (km)</label>
                  <input
                    type="number"
                    min={10}
                    max={40}
                    placeholder={String(marketplaceIntel.config.dispatch_stage3_radius_km)}
                    value={stage3Km}
                    onChange={(e) => setStage3Km(e.target.value)}
                    className="w-20 px-2.5 py-1.5 rounded-lg border border-[#CFD6C8] bg-white font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-[#52605A] mb-1">Escalation Delay (s)</label>
                  <input
                    type="number"
                    min={30}
                    max={1800}
                    placeholder={String(marketplaceIntel.config.dispatch_stage_delay_seconds)}
                    value={stageDelaySec}
                    onChange={(e) => setStageDelaySec(e.target.value)}
                    className="w-24 px-2.5 py-1.5 rounded-lg border border-[#CFD6C8] bg-white font-mono text-xs"
                  />
                </div>
                <button
                  type="button"
                  disabled={mktBusy}
                  onClick={handleSaveDispatchConfig}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#183E34] text-white hover:bg-[#112D25] cursor-pointer disabled:opacity-50"
                >
                  Save Dispatch Config
                </button>
              </div>
            )}

            {marketplaceIntel.recent_policies.length > 0 && (
              <div className="overflow-x-auto border border-[#E4E8DF] rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] uppercase text-[10px] font-bold">
                      <th className="py-2 px-3">Scope / Area</th>
                      <th className="py-2 px-3">Strategy</th>
                      <th className="py-2 px-3">Cap / Min★</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF2EA]">
                    {marketplaceIntel.recent_policies.slice(0, 8).map((p) => (
                      <tr key={p.id}>
                        <td className="py-2 px-3">
                          <div className="font-semibold text-[#141E1A]">{p.service_title || p.category_id || 'Service'}</div>
                          <div className="text-[10px] text-[#52605A]">{p.city_area || 'Area'} · v{p.version} ({p.offers_count} offers)</div>
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px]">{p.strategy}</td>
                        <td className="py-2 px-3 font-mono text-[11px]">
                          Rs {p.max_price_rs}{p.min_rating ? ` · ${p.min_rating}★` : ''}
                        </td>
                        <td className="py-2 px-3">
                          <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#EEF4F0] text-[#183E34]">
                            {p.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-[11px] text-[#52605A] max-w-xs truncate">
                          {p.status_reason || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {marketplaceIntel.recent_evaluations.length > 0 && (
              <div className="overflow-x-auto border border-[#E4E8DF] rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] uppercase text-[10px] font-bold">
                      <th className="py-2 px-3">When</th>
                      <th className="py-2 px-3">Outcome</th>
                      <th className="py-2 px-3">Offer Metrics</th>
                      <th className="py-2 px-3">Deterministic Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF2EA]">
                    {marketplaceIntel.recent_evaluations.slice(0, 10).map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-2 px-3 font-mono text-[10px] text-[#52605A] whitespace-nowrap">
                          {formatRelativeAge(ev.created_at)}
                        </td>
                        <td className="py-2 px-3">
                          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-white border border-[#DDE2D8]">
                            {ev.outcome}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-[#141E1A]">
                          {ev.offer_price_rs ? `Rs ${ev.offer_price_rs}` : '—'}
                          {ev.provider_rating ? ` · ${ev.provider_rating}★` : ''}
                          {ev.distance_km != null ? ` · ${ev.distance_km.toFixed(1)} km` : ''}
                        </td>
                        <td className="py-2 px-3 text-[11px] text-[#52605A] max-w-md truncate">
                          {ev.reason}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#6B7A73]">
            Apply <code className="font-mono">20261221_phase4_intelligent_marketplace.sql</code> to inspect live dispatch stages, Smart Booking policies, and audit trails.
          </p>
        )}
      </div>

      {/* Phase 5: Provider Copilot Governance & pg_cron Scheduler */}
      <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#141E1A] flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#183E34]" />
              <span>Provider Copilot Governance &amp; Scheduled Reconciliation</span>
            </h3>
            <p className="text-xs text-[#52605A] mt-0.5">
              Provider Copilot kill switches (shared $5/mo AI cap), role-isolated confirmation telemetry, and automated <code className="font-mono">pg_cron</code> marketplace reconciliation.
            </p>
          </div>
          {canManageThemes && provCopilot && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={copilotBusy}
                onClick={() => handleToggleProviderCopilot({ copilot_enabled: !provCopilot.enabled })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-50 ${
                  provCopilot.enabled
                    ? 'bg-[#E9F3EE] text-[#183E34] border-[#BFD6CA] hover:bg-[#DCECE4]'
                    : 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100'
                }`}
              >
                Provider Copilot: {provCopilot.enabled ? 'ACTIVE' : 'PAUSED'}
              </button>
              <button
                type="button"
                disabled={copilotBusy}
                onClick={() => handleToggleProviderCopilot({ copilot_actions_enabled: !provCopilot.actions_enabled })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer disabled:opacity-50 ${
                  provCopilot.actions_enabled
                    ? 'bg-[#E9F3EE] text-[#183E34] border-[#BFD6CA] hover:bg-[#DCECE4]'
                    : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                }`}
              >
                Copilot Executions: {provCopilot.actions_enabled ? 'ACTIVE' : 'PAUSED'}
              </button>
              <button
                type="button"
                disabled={schedBusy}
                onClick={handleTriggerReconcile}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#183E34] text-white hover:bg-[#112D25] cursor-pointer disabled:opacity-50"
              >
                {schedBusy ? 'Running...' : 'Run Reconcile Now'}
              </button>
            </div>
          )}
        </div>

        {copilotFeedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              copilotFeedback.type === 'success'
                ? 'bg-[#E9F3EE] border-[#BFD6CA] text-[#183E34]'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {copilotFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{copilotFeedback.message}</span>
          </div>
        )}

        {provCopilot && scheduler ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">Copilot Usage (7d)</span>
                <span className="font-mono font-extrabold text-base text-[#141E1A]">
                  {provCopilot.conversations_7d} chats · {provCopilot.turns_ok_7d} turns
                </span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  Failures/Blocked: {provCopilot.failures_7d}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">Confirmations vs Executed</span>
                <span className="font-mono font-extrabold text-base text-[#183E34]">
                  {provCopilot.confirmation_required_7d} req / {provCopilot.level3_executed_7d} exec
                </span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  Offers 7d: {provCopilot.provider_offers_7d} · Done: {provCopilot.provider_completed_7d}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">pg_cron Reconciler</span>
                <span className="font-mono font-extrabold text-base text-[#141E1A]">
                  {scheduler.pg_cron_installed && scheduler.cron_active ? 'ACTIVE' : 'INACTIVE'} ({scheduler.cron_schedule || 'none'})
                </span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  Last: {scheduler.last_status || 'none'} ({scheduler.last_duration_ms ?? 0}ms)
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#F9FAF6] border border-[#DDE2D8]">
                <span className="text-[11px] text-[#52605A] block">Reconciled (7d)</span>
                <span className="font-mono font-extrabold text-base text-[#141E1A]">
                  {scheduler.expired_policies_7d} expired · {scheduler.escalated_jobs_7d} esc
                </span>
                <span className="block text-[10px] font-mono text-[#52605A]">
                  Scheduler warnings/fails: {scheduler.failures_7d}
                </span>
              </div>
            </div>

            {scheduler.recent_runs.length > 0 && (
              <div className="overflow-x-auto border border-[#E4E8DF] rounded-xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] uppercase text-[10px] font-bold">
                      <th className="py-2 px-3">Run Time</th>
                      <th className="py-2 px-3">Source</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 px-3">Expired / Esc / Retry</th>
                      <th className="py-2 px-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF2EA]">
                    {scheduler.recent_runs.slice(0, 6).map((sr) => (
                      <tr key={sr.id}>
                        <td className="py-2 px-3 font-mono text-[10px] text-[#52605A] whitespace-nowrap">
                          {formatRelativeAge(sr.started_at)}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px]">{sr.trigger_source}</td>
                        <td className="py-2 px-3">
                          <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#EEF4F0] text-[#183E34]">
                            {sr.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px]">
                          {sr.expired_policies_count} / {sr.escalated_jobs_count} / {sr.retried_notifications_count}
                        </td>
                        <td className="py-2 px-3 text-[11px] text-[#52605A] max-w-xs truncate">
                          {sr.error_message || `${sr.duration_ms}ms`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#6B7A73]">
            Apply <code className="font-mono">20261222_phase5_provider_copilot_scheduler.sql</code> to inspect Provider Copilot usage &amp; scheduler telemetry.
          </p>
        )}
      </div>

      {/* Mobile Runtime Theme Control (No Auto-Seed, Single Atomic RPC) */}
      <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#141E1A] flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#183E34]" />
              <span>Mobile Design System (`app_themes`)</span>
            </h3>
            <p className="text-xs text-[#52605A] mt-0.5">
              Preserves the Botanical Editorial design system. Switching executes a single atomic
              RPC without client seeding.
            </p>
          </div>
          {!canManageThemes && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F2EC] text-[#52605A] text-[11px] font-semibold border border-[#DDE2D8]">
              <Lock className="w-3 h-3" />
              <span>Read-only for reviewer role</span>
            </span>
          )}
        </div>

        {themeFeedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              themeFeedback.type === 'success'
                ? 'bg-[#E9F3EE] border-[#BFD6CA] text-[#183E34]'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {themeFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{themeFeedback.message}</span>
          </div>
        )}

        {themes.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#6B7A73] border border-dashed border-[#DDE2D8] rounded-xl">
            No records loaded from <code className="font-mono">app_themes</code>.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {themes.map((theme) => (
              <div
                key={theme.id}
                className={`p-4 rounded-xl border space-y-3 ${
                  theme.is_active
                    ? 'border-[#183E34] bg-[#F4F7F3]'
                    : 'border-[#DDE2D8] bg-[#F9FAF6]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#141E1A]">{theme.name}</span>
                  {theme.is_active && (
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#183E34] text-white">
                      Active
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: 'Primary', hex: theme.primary_color },
                    { label: 'Accent', hex: theme.accent_color },
                    { label: 'Canvas', hex: theme.background_color },
                    { label: 'Text', hex: theme.text_color },
                  ].map((swatch) => (
                    <div key={swatch.label} className="space-y-1">
                      <div
                        className="h-7 rounded-lg border border-[#CFD6C8]"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <div className="text-[10px] font-mono text-[#52605A]">{swatch.hex}</div>
                    </div>
                  ))}
                </div>

                {canManageThemes && !theme.is_active && (
                  <button
                    type="button"
                    disabled={activatingId === theme.id}
                    onClick={() => handleActivateTheme(theme.id)}
                    className="w-full py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#CFD6C8] hover:border-[#183E34] text-[#183E34] cursor-pointer disabled:opacity-50"
                  >
                    {activatingId === theme.id ? 'Activating...' : 'Set Active'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {activeTheme && (
          <div className="text-[11px] text-[#52605A]">
            Active mobile palette: <strong className="text-[#141E1A]">{activeTheme.name}</strong>
          </div>
        )}
      </div>

      {/* Immutable Admin Audit Log */}
      <div className="bg-white rounded-2xl border border-[#DDE2D8] shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F9FAF6] border-b border-[#E4E8DF] flex items-center justify-between">
          <span className="text-xs font-bold text-[#141E1A] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#183E34]" />
            <span>Administrative Audit Trail ({auditLogs.length})</span>
          </span>
          <span className="font-mono text-[10px] text-[#52605A]">admin_audit_logs</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] uppercase text-[10px] font-bold tracking-wider">
                <th className="py-2.5 px-4">Time</th>
                <th className="py-2.5 px-4">Administrator</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Target</th>
                <th className="py-2.5 px-4">Reason / Context</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2EA]">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-[#6B7A73]">
                    No administrative audit entries recorded yet.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F9FAF6]">
                    <td className="py-2.5 px-4 font-mono text-[11px] text-[#52605A] whitespace-nowrap">
                      {formatRelativeAge(log.created_at)}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-[#141E1A]">{log.actor_email}</div>
                      <div className="text-[10px] uppercase text-[#5C7C6B] font-semibold">
                        {log.actor_role}
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono text-[11px] font-semibold text-[#183E34] bg-[#EEF4F0] px-2 py-0.5 rounded border border-[#D4DFD5]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-[#52605A]">
                      {log.target_table}:{log.target_id.slice(0, 8)}
                    </td>
                    <td className="py-2.5 px-4 text-[#141E1A] max-w-md truncate">
                      {log.reason || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

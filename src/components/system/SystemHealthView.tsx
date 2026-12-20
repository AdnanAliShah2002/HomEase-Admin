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
    themes,
    auditLogs,
    realtimeState,
    lastSynced,
    syncError,
    feedWarnings,
    activateTheme,
    setAiOrchestrationConfig,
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

  const aiIntel = systemHealth?.ai_intelligence;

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

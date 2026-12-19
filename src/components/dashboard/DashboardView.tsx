import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileWarning,
  ShieldAlert,
  UserCheck,
  Wrench,
  TrendingUp,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { ActiveTab, Job } from '../../types';
import {
  ACTIVE_VERTICAL_SLUGS,
  JOB_STATUS_ORDER,
  formatCurrencyPkr,
  formatJobStatusLabel,
  formatRelativeAge,
  isJobDelayed,
  needsQuoteApproval,
  normalizeCategorySlug,
  resolveCategoryDisplayName,
} from '../../lib/domain';
import { StatusBadge } from '../common/StatusBadge';

interface DashboardViewProps {
  onNavigate: (tab: ActiveTab) => void;
  onSelectProvider: (providerId: string) => void;
  onSelectJob: (job: Job) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onSelectProvider,
  onSelectJob,
}) => {
  const {
    metrics,
    providers,
    jobs,
    jobDisputes,
    issueReports,
    categories,
    loading,
    syncError,
    feedWarnings,
  } = useData();

  const [hoveredDay, setHoveredDay] = useState<{ label: string; count: number; x: number; y: number } | null>(null);

  const pendingProviders = useMemo(
    () => providers.filter((p) => p.status === 'pending'),
    [providers]
  );

  const openDisputes = useMemo(
    () => jobDisputes.filter((d) => d.status === 'open' || d.status === 'under_review'),
    [jobDisputes]
  );

  const openIssues = useMemo(
    () => issueReports.filter((i) => i.status === 'open' || i.status === 'investigating'),
    [issueReports]
  );

  const delayedJobs = useMemo(
    () => jobs.filter((j) => isJobDelayed(j)),
    [jobs]
  );

  const awaitingConfirmationJobs = useMemo(
    () => jobs.filter((j) => j.status === 'awaiting_customer_confirmation'),
    [jobs]
  );

  const quotePendingJobs = useMemo(
    () => jobs.filter((j) => needsQuoteApproval(j)),
    [jobs]
  );

  const last30Days = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      const dayKey = d.toISOString().split('T')[0];
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const count = jobs.filter((j) => j.created_at && j.created_at.startsWith(dayKey)).length;
      return { dayKey, label, count };
    });
  }, [jobs]);

  const maxDailyJobs = Math.max(...last30Days.map((d) => d.count), 4);

  const verticalBreakdown = useMemo(() => {
    const core = ACTIVE_VERTICAL_SLUGS.map((slug) => {
      const count = jobs.filter(
        (j) => normalizeCategorySlug(j.category_id || j.category) === slug
      ).length;
      return {
        slug,
        name: resolveCategoryDisplayName(slug, categories),
        count,
      };
    });
    const legacyCount = jobs.filter((j) => {
      const slug = normalizeCategorySlug(j.category_id || j.category);
      return !(ACTIVE_VERTICAL_SLUGS as readonly string[]).includes(slug);
    }).length;
    return { core, legacyCount, max: Math.max(...core.map((c) => c.count), legacyCount, 1) };
  }, [categories, jobs]);

  if (loading && jobs.length === 0 && providers.length === 0) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-white border border-[#DDE2D8]" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-white border border-[#DDE2D8]" />
      </div>
    );
  }

  const totalAttentionCount =
    pendingProviders.length +
    metrics.totalOpenExceptionsCount +
    delayedJobs.length +
    awaitingConfirmationJobs.length +
    quotePendingJobs.length;

  return (
    <div className="space-y-6 pb-10">
      {(syncError || feedWarnings.length > 0) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {syncError && <div className="font-bold">{syncError}</div>}
            {feedWarnings.length > 0 && (
              <div className="text-[11px] text-amber-900">
                Partial feed warnings: {feedWarnings.join(' · ')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Priority Exception & Action Queue */}
      <section className="bg-white rounded-2xl border border-[#DDE2D8] overflow-hidden shadow-2xs">
        <div className="px-5 py-4 border-b border-[#E8ECE3] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#F9FAF6]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#183E34] text-white flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#141E1A]">
                Actions Requiring Attention
              </h2>
              <p className="text-xs text-[#52605A]">
                {totalAttentionCount === 0
                  ? 'All queues are clear — no pending verifications, open disputes, or delayed requests.'
                  : `${totalAttentionCount} operational item${totalAttentionCount === 1 ? '' : 's'} surfaced for review.`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('providers')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#D4DBD0] text-[#183E34] hover:bg-[#F1F4EC] cursor-pointer"
            >
              <span>Providers ({pendingProviders.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('exceptions')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#183E34] text-white hover:bg-[#112C25] cursor-pointer"
            >
              <span>Exceptions ({metrics.totalOpenExceptionsCount})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#ECEFE7]">
          {/* Column 1: Pending Provider Vetting */}
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#52605A]">
                Pending Provider Approvals
              </span>
              <span className="font-mono text-xs font-bold text-[#183E34] tabular-nums">
                {pendingProviders.length}
              </span>
            </div>

            {pendingProviders.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#6B7A73] bg-[#F9FAF6] rounded-xl border border-dashed border-[#DDE2D8]">
                No providers waiting for CNIC review.
              </div>
            ) : (
              <div className="space-y-2">
                {pendingProviders.slice(0, 3).map((prov) => (
                  <button
                    key={prov.id}
                    type="button"
                    onClick={() => onSelectProvider(prov.id)}
                    className="w-full text-left p-3 rounded-xl border border-[#DDE2D8] hover:border-[#183E34]/50 bg-[#F9FAF6] hover:bg-white transition-colors cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#141E1A] truncate">
                        {prov.full_name}
                      </div>
                      <div className="text-[11px] text-[#52605A] truncate">
                        {prov.service_categories.join(', ') || 'No category'} · {prov.city_area || 'Area unset'}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <StatusBadge status={prov.status} />
                      <div className="text-[10px] text-[#6B7A73] font-mono mt-1">
                        {formatRelativeAge(prov.created_at)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Column 2: Open Disputes & Issue Reports */}
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#52605A]">
                Open Exceptions & Disputes
              </span>
              <span className="font-mono text-xs font-bold text-rose-700 tabular-nums">
                {openDisputes.length + openIssues.length}
              </span>
            </div>

            {openDisputes.length === 0 && openIssues.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#6B7A73] bg-[#F9FAF6] rounded-xl border border-dashed border-[#DDE2D8]">
                Zero unresolved disputes or issue reports.
              </div>
            ) : (
              <div className="space-y-2">
                {openDisputes.slice(0, 2).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onNavigate('exceptions')}
                    className="w-full text-left p-3 rounded-xl border border-rose-200/80 hover:border-rose-300 bg-rose-50/40 hover:bg-rose-50/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#141E1A] truncate">
                        {d.category}
                      </span>
                      <StatusBadge status={d.status} />
                    </div>
                    <p className="text-[11px] text-[#52605A] line-clamp-1 mt-1">
                      {d.description}
                    </p>
                    <div className="text-[10px] text-[#6B7A73] font-mono mt-1">
                      job_disputes · {d.reporter_role} · {formatRelativeAge(d.created_at)}
                    </div>
                  </button>
                ))}
                {openIssues.slice(0, Math.max(0, 3 - Math.min(2, openDisputes.length))).map((iss) => (
                  <button
                    key={iss.id}
                    type="button"
                    onClick={() => onNavigate('exceptions')}
                    className="w-full text-left p-3 rounded-xl border border-amber-200/80 hover:border-amber-300 bg-amber-50/40 hover:bg-amber-50/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#141E1A] truncate">
                        {iss.category}
                      </span>
                      <StatusBadge status={iss.status} />
                    </div>
                    <p className="text-[11px] text-[#52605A] line-clamp-1 mt-1">
                      {iss.description}
                    </p>
                    <div className="text-[10px] text-[#6B7A73] font-mono mt-1">
                      issue_reports · {iss.reporter_name} · {formatRelativeAge(iss.created_at)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Column 3: Delayed Requests & Customer Confirmation */}
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#52605A]">
                Delayed Jobs & Confirmations
              </span>
              <span className="font-mono text-xs font-bold text-[#183E34] tabular-nums">
                {delayedJobs.length + awaitingConfirmationJobs.length + quotePendingJobs.length}
              </span>
            </div>

            {delayedJobs.length === 0 &&
            awaitingConfirmationJobs.length === 0 &&
            quotePendingJobs.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#6B7A73] bg-[#F9FAF6] rounded-xl border border-dashed border-[#DDE2D8]">
                No delayed dispatches or stalled customer confirmations.
              </div>
            ) : (
              <div className="space-y-2">
                {delayedJobs.slice(0, 2).map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="w-full text-left p-3 rounded-xl border border-amber-200 hover:border-amber-400 bg-amber-50/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#141E1A] truncate">
                        {job.service_title}
                      </span>
                      <StatusBadge status={job.status} />
                    </div>
                    <div className="text-[11px] text-[#52605A] mt-1">
                      {job.city_area || 'Area unset'} · {formatCurrencyPkr(job.budget_rs)} · Delayed{' '}
                      {formatRelativeAge(job.status_updated_at || job.created_at)}
                    </div>
                  </button>
                ))}
                {awaitingConfirmationJobs.slice(0, 2).map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="w-full text-left p-3 rounded-xl border border-violet-200 hover:border-violet-400 bg-violet-50/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#141E1A] truncate">
                        {job.service_title}
                      </span>
                      <StatusBadge status={job.status} />
                    </div>
                    <div className="text-[11px] text-[#52605A] mt-1">
                      Awaiting customer confirmation · {job.customer_name}
                    </div>
                  </button>
                ))}
                {quotePendingJobs.slice(0, 1).map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="w-full text-left p-3 rounded-xl border border-[#DDE2D8] hover:border-[#183E34]/50 bg-[#F9FAF6] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#141E1A] truncate">
                        {job.service_title}
                      </span>
                      <span className="text-[10px] font-bold text-[#183E34] bg-[#E9F3EE] px-2 py-0.5 rounded-full">
                        Quote pending
                      </span>
                    </div>
                    <div className="text-[11px] text-[#52605A] mt-1">
                      Quote {formatCurrencyPkr(job.quoted_repair_price_rs)} awaiting customer approval
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52605A]">
            <span>Provider Availability</span>
            <UserCheck className="w-4 h-4 text-[#183E34]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#141E1A] tabular-nums">
            {metrics.onlineApprovedProviders}{' '}
            <span className="text-sm font-medium text-[#52605A]">
              / {metrics.approvedProviders} online
            </span>
          </div>
          <div className="mt-2 text-[11px] text-[#52605A] flex items-center gap-2">
            <span className="font-semibold text-amber-800">{metrics.pendingProviders} pending</span>
            <span>·</span>
            <span>{metrics.rejectedProviders} rejected</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52605A]">
            <span>Unresolved Service Requests</span>
            <Wrench className="w-4 h-4 text-[#183E34]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#141E1A] tabular-nums">
            {metrics.unresolvedJobsCount}
          </div>
          <div className="mt-2 text-[11px] text-[#52605A] flex items-center gap-2">
            <span>{metrics.jobsByStatus['searching'] || 0} searching</span>
            <span>·</span>
            <span>{metrics.inFieldJobsCount} in field</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52605A]">
            <span>Delayed & Confirmation Queue</span>
            <Clock className="w-4 h-4 text-amber-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#141E1A] tabular-nums">
            {metrics.delayedJobsCount}{' '}
            <span className="text-sm font-medium text-[#52605A]">delayed</span>
          </div>
          <div className="mt-2 text-[11px] text-[#52605A] flex items-center gap-2">
            <span>{metrics.awaitingConfirmationCount} awaiting confirm</span>
            <span>·</span>
            <span>{metrics.pendingQuoteApprovalCount} quotes</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#52605A]">
            <span>Completed & Satisfaction</span>
            <CheckCircle2 className="w-4 h-4 text-[#183E34]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#141E1A] tabular-nums">
            {metrics.completedThisMonth}{' '}
            <span className="text-sm font-medium text-[#52605A]">this month</span>
          </div>
          <div className="mt-2 text-[11px] text-[#52605A] flex items-center gap-2">
            <span>{metrics.completedThisWeek} this week</span>
            <span>·</span>
            <span>
              {metrics.avgRating !== null
                ? `${metrics.avgRating} ★ (${metrics.ratingsCount})`
                : 'No ratings yet'}
            </span>
          </div>
        </div>
      </div>

      {/* Authoritative 8-Stage Lifecycle Strip */}
      <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#52605A]">
            Authoritative Booking Lifecycle ({metrics.totalJobs} total)
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('requests')}
            className="text-xs font-semibold text-[#183E34] hover:underline cursor-pointer"
          >
            Inspect all requests
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {JOB_STATUS_ORDER.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => onNavigate('requests')}
              className="p-3 rounded-xl border border-[#E4E8DF] bg-[#F9FAF6] hover:border-[#183E34]/40 hover:bg-white text-left transition-colors cursor-pointer"
            >
              <div className="text-[11px] font-medium text-[#52605A] truncate">
                {formatJobStatusLabel(status)}
              </div>
              <div className="text-lg font-extrabold text-[#141E1A] font-mono tabular-nums mt-1">
                {metrics.jobsByStatus[status] || 0}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Telemetry Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#141E1A] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#183E34]" />
                <span>Service Requests (Last 30 Days)</span>
              </h3>
              <p className="text-xs text-[#52605A] mt-0.5">
                Live count from <code className="font-mono text-[11px]">jobs.created_at</code>
              </p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-[#52605A] bg-[#F5F6F1] px-2.5 py-1 rounded-lg border border-[#DDE2D8]">
              {jobs.length} recorded
            </span>
          </div>

          <div className="relative pt-4 pb-2">
            <div className="h-48 w-full flex flex-col justify-end">
              <svg viewBox="0 0 600 180" className="w-full h-44 overflow-visible" preserveAspectRatio="none">
                {[0, 45, 90, 135].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    y1={y}
                    x2="600"
                    y2={y}
                    stroke="#ECEFE7"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                ))}
                <defs>
                  <linearGradient id="hqForestArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#183E34" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#183E34" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {(() => {
                  const pts = last30Days.map((d, idx) => ({
                    ...d,
                    x: (idx / (last30Days.length - 1)) * 600,
                    y: 165 - (d.count / maxDailyJobs) * 140,
                  }));
                  const lineD = pts.reduce((acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`, '');
                  const areaD = `${lineD} L 600 170 L 0 170 Z`;
                  return (
                    <>
                      <path d={areaD} fill="url(#hqForestArea)" />
                      <path
                        d={lineD}
                        fill="none"
                        stroke="#183E34"
                        strokeWidth="2.25"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {pts.map((p, i) => (
                        <g key={p.dayKey}>
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={i % 5 === 0 ? 3 : 1.75}
                            fill="#FFFFFF"
                            stroke="#183E34"
                            strokeWidth="2"
                          />
                          <rect
                            x={p.x - 10}
                            y={0}
                            width="20"
                            height="180"
                            fill="transparent"
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredDay({ label: p.label, count: p.count, x: p.x, y: p.y })}
                            onMouseLeave={() => setHoveredDay(null)}
                          />
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>

              {hoveredDay && (
                <div
                  className="absolute pointer-events-none bg-[#141E1A] text-white px-2.5 py-1 rounded-lg text-xs shadow-lg transform -translate-x-1/2 -translate-y-8"
                  style={{ left: `${(hoveredDay.x / 600) * 100}%`, top: `${hoveredDay.y}px` }}
                >
                  <div className="font-bold tabular-nums">{hoveredDay.count} requests</div>
                  <div className="text-[10px] text-[#C5D1CA]">{hoveredDay.label}</div>
                </div>
              )}
            </div>

            <div className="flex justify-between text-[10px] font-mono text-[#6B7A73] pt-2 border-t border-[#ECEFE7]">
              <span>{last30Days[0].label}</span>
              <span>{last30Days[7].label}</span>
              <span>{last30Days[15].label}</span>
              <span>{last30Days[22].label}</span>
              <span>{last30Days[29].label}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#141E1A]">Active Vertical Demand</h3>
            <p className="text-xs text-[#52605A] mt-0.5">
              Four core service verticals (legacy historical preserved)
            </p>

            <div className="mt-4 space-y-3.5">
              {verticalBreakdown.core.map((item) => {
                const pct = Math.round((item.count / verticalBreakdown.max) * 100);
                return (
                  <div key={item.slug} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#141E1A]">{item.name}</span>
                      <span className="font-mono font-bold text-[#183E34] tabular-nums">
                        {item.count}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#EEF1EB] overflow-hidden">
                      <div
                        className="h-2 rounded-full bg-[#183E34] transition-all"
                        style={{ width: `${item.count > 0 ? Math.max(pct, 6) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {verticalBreakdown.legacyCount > 0 && (
                <div className="pt-2 border-t border-[#ECEFE7] flex items-center justify-between text-xs text-[#52605A]">
                  <span className="flex items-center gap-1.5">
                    <FileWarning className="w-3.5 h-3.5 text-[#5C7C6B]" />
                    <span>Historical legacy requests</span>
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {verticalBreakdown.legacyCount}
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('pricing')}
            className="mt-5 w-full py-2 px-3 rounded-xl text-xs font-semibold text-[#183E34] bg-[#F4F7F3] hover:bg-[#E7EFE8] border border-[#D4DFD5] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Configure vertical pricing</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

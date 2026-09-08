import React, { useState } from 'react';
import {
  Users,
  UserCheck,
  Briefcase,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  Sparkles,
  BarChart3,
  Calendar,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { ActiveTab } from '../../types';
import { StatusBadge } from '../common/StatusBadge';

interface DashboardViewProps {
  onNavigate: (tab: ActiveTab) => void;
  onSelectProvider?: (providerId: string) => void;
  onSelectIssue?: (issueId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onSelectProvider,
  onSelectIssue,
}) => {
  const { metrics, providers, jobs, issueReports, categories } = useData();

  // Pending providers needing urgent review
  const pendingProviders = providers.filter((p) => p.status === 'pending');
  // Open issues needing urgent attention
  const openIssues = issueReports.filter((r) => r.status === 'open' || r.status === 'investigating');

  // Generate 30-day jobs timeline data strictly from actual jobs
  const [hoveredPoint, setHoveredPoint] = useState<{ day: string; count: number; x: number; y: number } | null>(null);

  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (29 - i));
    const dayStr = d.toISOString().split('T')[0];
    const shortLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    // Count actual jobs created on this day
    const count = jobs.filter((j) => j.created_at && j.created_at.startsWith(dayStr)).length;
    return { date: dayStr, label: shortLabel, count };
  });

  const maxDailyJobs = Math.max(...last30Days.map((d) => d.count), 5);

  // Jobs by category aggregation strictly from actual jobs
  const categoryCounts = categories.map((cat) => {
    const count = jobs.filter((j) => j.category_id === cat.id || j.category_name?.toLowerCase() === cat.name?.toLowerCase()).length;
    return {
      name: cat.name,
      count,
    };
  }).sort((a, b) => b.count - a.count);

  const maxCatCount = Math.max(...categoryCounts.map((c) => c.count), 1);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Welcome & Needs Attention Alert */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Platform Health & Operations
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time telemetry across HomEase customer bookings, provider onboarding, and quality audits.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold bg-white border border-slate-200 text-slate-700 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-teal-600" />
            <span>Today: {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </span>
        </div>
      </div>

      {/* "Needs Attention" High-Priority Panel */}
      {(metrics.pendingProviders > 0 || metrics.openIssuesCount > 0) && (
        <div className="bg-white rounded-xl border border-amber-200 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-amber-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center">
                <ShieldAlert className="w-4 h-4 text-amber-700" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Operations: Needs Immediate Attention
                </h2>
                <p className="text-xs text-amber-900">
                  {metrics.pendingProviders} pending provider {metrics.pendingProviders === 1 ? 'approval' : 'approvals'} and {metrics.openIssuesCount} active dispute {metrics.openIssuesCount === 1 ? 'ticket' : 'tickets'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('providers')}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100/70 hover:bg-amber-100 rounded-md border border-amber-300 transition-colors cursor-pointer"
              >
                <span>Review Providers ({metrics.pendingProviders})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onNavigate('issues')}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-900 bg-rose-100/70 hover:bg-rose-100 rounded-md border border-rose-300 transition-colors cursor-pointer"
              >
                <span>Handle Disputes ({metrics.openIssuesCount})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Pending approvals teaser */}
            <div className="bg-amber-50/50 rounded-lg p-3 border border-amber-200/60">
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Pending Provider Registrations</span>
                <span className="text-amber-800 text-[11px] font-semibold">{pendingProviders.length} awaiting verification</span>
              </div>
              <div className="space-y-2">
                {pendingProviders.slice(0, 2).map((prov) => (
                  <div
                    key={prov.id}
                    onClick={() => {
                      if (onSelectProvider) onSelectProvider(prov.id);
                      onNavigate('providers');
                    }}
                    className="p-2.5 rounded-md bg-white border border-amber-200/70 flex items-center justify-between hover:border-amber-400 hover:shadow-2xs transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={prov.profile_photo_url}
                        alt={prov.full_name}
                        className="w-8 h-8 rounded-full object-cover border border-slate-200"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">{prov.full_name}</div>
                        <div className="text-[11px] text-slate-500">
                          {prov.category_name} • {prov.city}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900">
                        CNIC Submitted
                      </span>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {new Date(prov.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Open disputes teaser */}
            <div className="bg-rose-50/40 rounded-lg p-3 border border-rose-200/60">
              <div className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Open Dispute Reports</span>
                <span className="text-rose-800 text-[11px] font-semibold">{openIssues.length} unresolved</span>
              </div>
              <div className="space-y-2">
                {openIssues.slice(0, 2).map((iss) => (
                  <div
                    key={iss.id}
                    onClick={() => onNavigate('issues')}
                    className="p-2.5 rounded-md bg-white border border-rose-200/70 flex items-center justify-between hover:border-rose-400 hover:shadow-2xs transition-all cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <span>{iss.category}</span>
                        <span className="text-[10px] uppercase font-bold text-rose-700 bg-rose-50 px-1 py-0.2 rounded border border-rose-200">
                          {iss.reporter_type}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 line-clamp-1 mt-0.5">
                        {iss.description}
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <StatusBadge status={iss.status} size="sm" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Key Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Customers */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Customers
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {metrics.totalCustomers}
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>Verified mobile accounts</span>
            <span className="font-semibold text-teal-700 hover:underline cursor-pointer" onClick={() => onNavigate('customers')}>
              View all
            </span>
          </div>
        </div>

        {/* Total Providers & Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Service Providers
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {metrics.totalProviders}
          </div>
          <div className="mt-1 flex items-center gap-2 text-[11px]">
            <span className="text-amber-700 font-bold">{metrics.pendingProviders} pending</span>
            <span className="text-slate-300">•</span>
            <span className="text-emerald-700 font-bold">{metrics.approvedProviders} active</span>
            <span className="text-slate-300">•</span>
            <span className="text-rose-700 font-bold">{metrics.rejectedProviders} rejected</span>
          </div>
        </div>

        {/* Jobs Total & In Progress */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Platform Jobs
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {metrics.totalJobs}
          </div>
          <div className="mt-1 flex items-center gap-2 text-[11px]">
            <span className="text-indigo-700 font-bold">
              {metrics.jobsByStatus['in_progress'] || 0} in progress
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-amber-700 font-bold">
              {metrics.jobsByStatus['searching'] || 0} searching
            </span>
          </div>
        </div>

        {/* Completed Jobs Week/Month */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Completed Jobs
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-teal-900">
            {metrics.completedThisMonth}
            <span className="text-xs font-normal text-slate-500 ml-1.5">this month</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            <span className="font-bold text-slate-800">{metrics.completedThisWeek}</span> completed this week
          </div>
        </div>
      </div>

      {/* Job Status Breakdown Pill Strip */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
        <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
          Live Jobs by Lifecycle Status
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { key: 'searching', label: 'Searching Provider', color: 'bg-amber-50 border-amber-200 text-amber-900' },
            { key: 'accepted', label: 'Accepted', color: 'bg-blue-50 border-blue-200 text-blue-900' },
            { key: 'in_progress', label: 'In Progress', color: 'bg-indigo-50 border-indigo-200 text-indigo-900' },
            { key: 'awaiting_confirmation', label: 'Awaiting Confirm', color: 'bg-purple-50 border-purple-200 text-purple-900' },
            { key: 'completed', label: 'Completed', color: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
            { key: 'cancelled', label: 'Cancelled', color: 'bg-slate-100 border-slate-200 text-slate-700' },
          ].map((st) => (
            <div
              key={st.key}
              onClick={() => onNavigate('jobs')}
              className={`p-2.5 rounded-lg border flex flex-col justify-between hover:opacity-90 transition-all cursor-pointer ${st.color}`}
            >
              <div className="text-[11px] font-semibold">{st.label}</div>
              <div className="text-lg font-black mt-1">
                {metrics.jobsByStatus[st.key] || 0}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Analytics Visualizers: 1. Line chart (Jobs over time), 2. Bar chart (Jobs by category) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Jobs Over Time - Line Chart (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-teal-700" />
                <span>Job Requests Over Time (Last 30 Days)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily volume of home service requests booked on the platform
              </p>
            </div>
            <span className="text-xs font-semibold px-2 py-1 bg-slate-100 text-slate-600 rounded">
              30 Days
            </span>
          </div>

          {/* Interactive SVG Line Chart */}
          <div className="relative pt-4 pb-2">
            <div className="h-56 w-full flex flex-col justify-end">
              <svg
                viewBox="0 0 600 200"
                className="w-full h-48 overflow-visible"
                preserveAspectRatio="none"
              >
                {/* Horizontal grid lines */}
                {[0, 50, 100, 150].map((y) => (
                  <line
                    key={y}
                    x1="0"
                    y1={y}
                    x2="600"
                    y2={y}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                ))}

                {/* SVG Area gradient */}
                <defs>
                  <linearGradient id="jobsGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0f766e" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#0f766e" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Draw Area Path */}
                {(() => {
                  const points = last30Days.map((d, idx) => {
                    const x = (idx / (last30Days.length - 1)) * 600;
                    const y = 180 - (d.count / maxDailyJobs) * 150;
                    return { x, y, ...d };
                  });

                  const pathD = points.reduce(
                    (acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`,
                    ''
                  );
                  const areaD = `${pathD} L 600 190 L 0 190 Z`;

                  return (
                    <>
                      <path d={areaD} fill="url(#jobsGradient)" />
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#0f766e"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {/* Dots & hover targets */}
                      {points.map((p, idx) => (
                        <g key={idx}>
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={idx % 4 === 0 ? 3.5 : 2}
                            fill="#ffffff"
                            stroke="#0f766e"
                            strokeWidth="2"
                          />
                          <rect
                            x={p.x - 10}
                            y={0}
                            width="20"
                            height="200"
                            fill="transparent"
                            className="cursor-pointer"
                            onMouseEnter={() =>
                              setHoveredPoint({ day: p.label, count: p.count, x: p.x, y: p.y })
                            }
                            onMouseLeave={() => setHoveredPoint(null)}
                          />
                        </g>
                      ))}
                    </>
                  );
                })()}
              </svg>

              {/* Tooltip */}
              {hoveredPoint && (
                <div
                  className="absolute pointer-events-none bg-slate-900 text-white px-2.5 py-1 rounded text-xs shadow-lg transform -translate-x-1/2 -translate-y-8"
                  style={{ left: `${(hoveredPoint.x / 600) * 100}%`, top: `${hoveredPoint.y}px` }}
                >
                  <div className="font-bold">{hoveredPoint.count} Jobs</div>
                  <div className="text-[10px] text-slate-300">{hoveredPoint.day}</div>
                </div>
              )}
            </div>

            {/* X-axis date labels */}
            <div className="flex justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-100">
              <span>{last30Days[0].label}</span>
              <span>{last30Days[7].label}</span>
              <span>{last30Days[15].label}</span>
              <span>{last30Days[22].label}</span>
              <span>{last30Days[29].label}</span>
            </div>
          </div>
        </div>

        {/* Jobs by Category Bar Chart (1 Col) */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-teal-700" />
                  <span>Jobs by Category</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Category demand distribution
                </p>
              </div>
            </div>

            {/* Category horizontal bars */}
            <div className="space-y-3.5">
              {categoryCounts.slice(0, 6).map((cat, idx) => {
                const percentage = Math.round((cat.count / maxCatCount) * 100);
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 truncate max-w-[170px]">
                        {cat.name}
                      </span>
                      <span className="font-bold text-slate-900">{cat.count} jobs</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-teal-700 h-2 rounded-full transition-all"
                        style={{ width: `${Math.max(percentage, 8)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => onNavigate('categories')}
            className="mt-6 w-full py-2 px-3 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg border border-teal-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Manage Service Categories & Pricing</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import {
  LayoutDashboard,
  UserCheck,
  Tag,
  Briefcase,
  Users,
  AlertTriangle,
  Star,
  Palette,
  Database,
  ChevronRight,
} from 'lucide-react';
import { ActiveTab } from '../../types';
import { useData } from '../../context/DataContext';

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange }) => {
  const { metrics } = useData();

  const navItems = [
    {
      id: 'dashboard' as ActiveTab,
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
      color: 'text-slate-600',
    },
    {
      id: 'providers' as ActiveTab,
      label: 'Provider Management',
      icon: UserCheck,
      badge: metrics.pendingProviders > 0 ? metrics.pendingProviders : null,
      badgeColor: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
      highlight: metrics.pendingProviders > 0,
    },
    {
      id: 'categories' as ActiveTab,
      label: 'Category & Pricing',
      icon: Tag,
      badge: null,
    },
    {
      id: 'jobs' as ActiveTab,
      label: 'Job Monitoring',
      icon: Briefcase,
      badge: metrics.stuckJobsCount > 0 ? `${metrics.stuckJobsCount} stuck` : null,
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
    },
    {
      id: 'customers' as ActiveTab,
      label: 'Customer Management',
      icon: Users,
      badge: null,
    },
    {
      id: 'issues' as ActiveTab,
      label: 'Issue Reports',
      icon: AlertTriangle,
      badge: metrics.openIssuesCount > 0 ? metrics.openIssuesCount : null,
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
      highlight: metrics.openIssuesCount > 0,
    },
    {
      id: 'ratings' as ActiveTab,
      label: 'Ratings Overview',
      icon: Star,
      badge: `${metrics.avgRating} ★`,
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    {
      id: 'themes' as ActiveTab,
      label: 'App Themes',
      icon: Palette,
      badge: null,
    },
    {
      id: 'settings' as ActiveTab,
      label: 'Supabase & SQL Setup',
      icon: Database,
      badge: null,
    },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 border-r border-slate-800 select-none">
      {/* Platform Title in Sidebar */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            Ops Console v1.0
          </span>
        </div>
        <p className="text-[11px] text-slate-400 mt-1 font-mono truncate">
          homease-prod.supabase.co
        </p>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-3 pt-2 pb-1.5">
          Main Modules
        </div>

        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                isActive
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? 'text-white' : item.highlight ? 'text-amber-400' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {item.badge !== null && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] rounded-full border ${
                      isActive
                        ? 'bg-white/20 text-white border-white/30'
                        : item.badgeColor || 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-teal-200" />}
              </div>
            </button>
          );
        })}
      </nav>

      {/* Footer stats summary */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/50">
        <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
          <span>Pending Verification</span>
          <span className="font-bold text-amber-400">{metrics.pendingProviders}</span>
        </div>
        <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-amber-500 h-1.5 rounded-full transition-all"
            style={{
              width: `${
                metrics.totalProviders > 0
                  ? Math.min(100, (metrics.pendingProviders / metrics.totalProviders) * 100)
                  : 0
              }%`,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
          <span>Active In-Progress</span>
          <span className="font-bold text-teal-400">
            {metrics.jobsByStatus['in_progress'] || 0}
          </span>
        </div>
      </div>
    </aside>
  );
};

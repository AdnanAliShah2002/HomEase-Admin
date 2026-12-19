import React from 'react';
import {
  Activity,
  Briefcase,
  UserCheck,
  Users,
  ShieldAlert,
  Tag,
  HeartPulse,
  ChevronRight,
  X,
} from 'lucide-react';
import { ActiveTab } from '../../types';
import { useData } from '../../context/DataContext';

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const { metrics, runtimeStatus } = (() => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const data = useData();
    return { metrics: data.metrics, runtimeStatus: null };
  })();
  void runtimeStatus;

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge: string | number | null;
    urgent?: boolean;
  }> = [
    {
      id: 'operations',
      label: 'Operations',
      icon: Activity,
      badge: metrics.delayedJobsCount > 0 ? `${metrics.delayedJobsCount} delayed` : null,
      urgent: metrics.delayedJobsCount > 0,
    },
    {
      id: 'requests',
      label: 'Service requests',
      icon: Briefcase,
      badge: metrics.unresolvedJobsCount > 0 ? metrics.unresolvedJobsCount : null,
    },
    {
      id: 'providers',
      label: 'Providers',
      icon: UserCheck,
      badge: metrics.pendingProviders > 0 ? metrics.pendingProviders : null,
      urgent: metrics.pendingProviders > 0,
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: Users,
      badge: null,
    },
    {
      id: 'exceptions',
      label: 'Exceptions and disputes',
      icon: ShieldAlert,
      badge: metrics.totalOpenExceptionsCount > 0 ? metrics.totalOpenExceptionsCount : null,
      urgent: metrics.totalOpenExceptionsCount > 0,
    },
    {
      id: 'pricing',
      label: 'Pricing',
      icon: Tag,
      badge: null,
    },
    {
      id: 'system_health',
      label: 'System health',
      icon: HeartPulse,
      badge: null,
    },
  ];

  const handleSelect = (tab: ActiveTab) => {
    onTabChange(tab);
    onCloseMobile?.();
  };

  const content = (
    <aside className="w-64 h-full bg-[#142B24] text-[#D8E2DC] flex flex-col shrink-0 border-r border-[#1F3E35] select-none">
      <div className="px-5 py-4 border-b border-[#204238] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#F5F6F1] text-[#183E34] flex items-center justify-center font-extrabold text-base">
            H
          </div>
          <div>
            <div className="text-sm font-bold text-white tracking-tight">HomEase</div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#94B0A2]">
              Operations HQ
            </div>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1 text-[#94B0A2] hover:text-white rounded cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Operations navigation">
        <div className="text-[10px] font-bold uppercase tracking-widest text-[#82A192] px-3 pt-2 pb-1.5">
          Command Views
        </div>

        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#F5F6F1] text-[#141E1A] shadow-xs'
                  : 'text-[#D4DFD8] hover:bg-[#1D3B32] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-[#183E34]'
                      : item.urgent
                      ? 'text-amber-300'
                      : 'text-[#89A899]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>

              <span className="flex items-center gap-1.5 shrink-0 ml-2">
                {item.badge !== null && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] rounded-full font-bold tabular-nums ${
                      isActive
                        ? 'bg-[#183E34] text-white'
                        : item.urgent
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-400/30'
                        : 'bg-[#21443A] text-[#C8D8CF]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-[#5C7C6B]" />}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#204238] bg-[#10241E] space-y-2 text-[11px]">
        <div className="flex items-center justify-between text-[#9BB4A7]">
          <span>Approved online pros</span>
          <span className="font-mono font-bold text-white tabular-nums">
            {metrics.onlineApprovedProviders}/{metrics.approvedProviders}
          </span>
        </div>
        <div className="flex items-center justify-between text-[#9BB4A7]">
          <span>Unresolved requests</span>
          <span className="font-mono font-bold text-white tabular-nums">
            {metrics.unresolvedJobsCount}
          </span>
        </div>
        <div className="flex items-center justify-between text-[#9BB4A7]">
          <span>Awaiting confirmation</span>
          <span className="font-mono font-bold text-amber-300 tabular-nums">
            {metrics.awaitingConfirmationCount}
          </span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full">{content}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#141E1A]/50" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};

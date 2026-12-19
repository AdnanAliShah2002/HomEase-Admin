import React from 'react';
import {
  RefreshCw,
  Shield,
  LogOut,
  Menu,
  Radio,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { ActiveTab } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

interface HeaderProps {
  activeTab: ActiveTab;
  onOpenMobileMenu: () => void;
}

const TAB_TITLES: Record<ActiveTab, { title: string; subtitle: string }> = {
  operations: {
    title: 'Operations Overview',
    subtitle: 'Exception-driven queue across dispatch, provider readiness, and confirmations',
  },
  requests: {
    title: 'Service Requests',
    subtitle: 'Authoritative booking lifecycle, offers, quotations, and field assignment',
  },
  providers: {
    title: 'Providers',
    subtitle: 'Identity vetting, CNIC verification, and active vertical availability',
  },
  customers: {
    title: 'Customers',
    subtitle: 'Verified customer accounts and authoritative booking history',
  },
  exceptions: {
    title: 'Exceptions & Disputes',
    subtitle: 'Unified triage across job_disputes and issue_reports with auditable resolution',
  },
  pricing: {
    title: 'Pricing & Verticals',
    subtitle: 'Four core service verticals, diagnostic fees, and booking modes',
  },
  system_health: {
    title: 'System Health & Governance',
    subtitle: 'AI intake usage, OTP budget utilization, runtime palette, and admin audit trail',
  },
};

export const Header: React.FC<HeaderProps> = ({ activeTab, onOpenMobileMenu }) => {
  const { admin, logout } = useAuth();
  const { refreshing, lastSynced, syncError, isStale, realtimeState, refreshAllData } = useData();
  const heading = TAB_TITLES[activeTab];

  return (
    <header className="h-16 bg-white border-b border-[#DDE2D8] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-[#52605A] hover:bg-[#F5F6F1] border border-[#DDE2D8] cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold text-[#141E1A] tracking-tight truncate">
            {heading.title}
          </h1>
          <p className="text-[11px] text-[#52605A] hidden md:block truncate">
            {heading.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Truthful sync indicator */}
        <div
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
            syncError
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : isStale
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-[#F4F7F3] border-[#D4DFD5] text-[#183E34]'
          }`}
        >
          {syncError ? (
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
          ) : isStale ? (
            <Clock className="w-3.5 h-3.5 text-amber-600" />
          ) : (
            <Radio
              className={`w-3.5 h-3.5 ${
                realtimeState === 'live' ? 'text-emerald-700' : 'text-[#5C7C6B]'
              }`}
            />
          )}
          <span>
            {syncError
              ? 'Sync error'
              : isStale
              ? 'Stale data'
              : realtimeState === 'live'
              ? 'Live sync'
              : 'Polling (30s)'}
          </span>
          <span className="text-[#708078] font-mono tabular-nums">
            {lastSynced ? lastSynced.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'Never'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => refreshAllData()}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#183E34] bg-[#F5F6F1] hover:bg-[#EAECE4] rounded-lg border border-[#D4DBD0] transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">{refreshing ? 'Syncing' : 'Refresh'}</span>
        </button>

        <div className="h-6 w-px bg-[#DDE2D8] hidden sm:block" />

        <div className="flex items-center gap-2.5">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-bold text-[#141E1A] flex items-center justify-end gap-1">
              <span>{admin?.full_name}</span>
              <Shield className="w-3.5 h-3.5 text-[#183E34]" />
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5C7C6B]">
              {admin?.role.replace('_', ' ')}
            </div>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            title="Sign out"
            className="p-2 text-[#52605A] hover:text-rose-700 hover:bg-rose-50 rounded-lg border border-[#DDE2D8] hover:border-rose-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

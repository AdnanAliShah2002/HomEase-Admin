import React from 'react';
import {
  RefreshCw,
  Database,
  Shield,
  LogOut,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

interface HeaderProps {
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSettings }) => {
  const { admin, logout, isDemoMode, switchMode } = useAuth();
  const { refreshing, lastSynced, refreshAllData } = useData();

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-teal-700 text-white flex items-center justify-center font-bold text-lg shadow-sm">
            H
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-tight text-slate-900">
                HomEase
              </span>
              <span className="bg-teal-50 text-teal-800 text-[10px] font-bold px-1.5 py-0.5 rounded border border-teal-200 uppercase tracking-wider">
                Ops Admin
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Internal Verification, Dispatch & Catalog Console
            </p>
          </div>
        </div>

        {/* Live vs Demo pill */}
        <div className="ml-4 hidden md:flex items-center gap-2">
          {isDemoMode ? (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span className="font-semibold">Demo Sandbox Mode</span>
              <button
                onClick={onOpenSettings}
                className="ml-1 text-[11px] text-amber-700 underline font-medium hover:text-amber-900 cursor-pointer"
              >
                Connect Supabase
              </button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
              <Database className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              <span className="font-semibold">Live Supabase Sync</span>
              <button
                onClick={onOpenSettings}
                className="ml-1 text-[11px] text-emerald-700 underline font-medium hover:text-emerald-900 cursor-pointer"
              >
                Config / RLS
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Refresh button */}
        <button
          onClick={() => refreshAllData()}
          disabled={refreshing}
          title={lastSynced ? `Last synced: ${lastSynced.toLocaleTimeString()}` : 'Sync data'}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md border border-slate-200 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-teal-600' : ''}`} />
          <span className="hidden sm:inline">{refreshing ? 'Syncing...' : 'Sync'}</span>
        </button>

        {/* Database & RLS Migration helper button */}
        <button
          onClick={onOpenSettings}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-teal-900 hover:bg-teal-50 rounded-md border border-slate-200 hover:border-teal-200 transition-colors cursor-pointer"
        >
          <Sliders className="w-3.5 h-3.5 text-teal-700" />
          <span className="hidden sm:inline">Supabase & RLS</span>
        </button>

        {/* Admin profile & role */}
        <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block" />

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-semibold text-slate-800 flex items-center justify-end gap-1">
              {admin?.full_name || 'Admin User'}
              <Shield className="w-3.5 h-3.5 text-teal-600 inline" />
            </div>
            <div className="text-[11px] text-slate-500 capitalize">
              {admin?.role?.replace('_', ' ') || 'Admin'}
            </div>
          </div>

          <button
            onClick={() => logout()}
            title="Sign out from Admin Web App"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

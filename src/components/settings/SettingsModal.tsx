import React, { useState } from 'react';
import {
  X,
  Database,
  Copy,
  Check,
  ExternalLink,
  Shield,
  Key,
  AlertCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import {
  REQUIRED_SQL_MIGRATION,
  isSupabaseConfigured,
  getSupabaseClient,
  getStoredSupabaseConfig,
  saveSupabaseConfig,
} from '../../lib/supabase';

interface SettingsModalProps {
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
  const { isDemoMode, switchMode } = useAuth();
  const { refreshAllData } = useData();
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Editable credentials in UI
  const initialConfig = getStoredSupabaseConfig();
  const [urlInput, setUrlInput] = useState(initialConfig.url);
  const [anonKeyInput, setAnonKeyInput] = useState(initialConfig.anonKey);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const handleCopySql = () => {
    navigator.clipboard.writeText(REQUIRED_SQL_MIGRATION);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (urlInput.trim() && anonKeyInput.trim()) {
      saveSupabaseConfig(urlInput.trim(), anonKeyInput.trim());
      switchMode(false); // Switch off Demo Sandbox Mode automatically
      setSaveMessage('Supabase credentials saved. Live Supabase Sync is now active!');
      setTimeout(() => setSaveMessage(null), 3500);
      refreshAllData();
    } else {
      setSaveMessage('Please provide both Project URL and Anon API key.');
      setTimeout(() => setSaveMessage(null), 3000);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);

    // Save inputs first
    saveSupabaseConfig(urlInput.trim(), anonKeyInput.trim());

    if (!urlInput.trim() || !anonKeyInput.trim()) {
      setTestResult({
        success: false,
        message: 'Please enter both your Supabase Project URL and Anon Public Key below.',
      });
      setTesting(false);
      return;
    }

    try {
      const client = getSupabaseClient();
      if (!client) throw new Error('Could not instantiate Supabase client.');
      const { error } = await client.from('service_categories').select('count', { count: 'exact', head: true });
      if (error) {
        setTestResult({
          success: false,
          message: `Connected to Supabase project, but query returned: ${error.message}. Make sure the SQL migration with RLS policies has been executed in your SQL editor.`,
        });
      } else {
        switchMode(false); // Switch off Demo Sandbox Mode upon verified live connection
        setTestResult({
          success: true,
          message: 'Connection verified! Demo Sandbox Mode has been turned off, and live data synchronization is active.',
        });
        refreshAllData();
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: `Connection failed: ${err.message || 'Unknown network error'}.`,
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-teal-400" />
            <div>
              <h2 className="text-sm font-bold">Supabase Backend & SQL Setup</h2>
              <p className="text-[11px] text-slate-400">
                Shared database connection & RLS migration for HomEase
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6 text-xs">
          {/* Active Mode Banner */}
          <div className="p-4 rounded-lg border flex items-center justify-between bg-slate-50 border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">Current Operational Mode:</span>
                {isDemoMode ? (
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold border border-amber-300">
                    Demo Mode (Mock Data)
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold border border-emerald-300">
                    Live Supabase Sync
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {isDemoMode
                  ? 'All actions persist locally in memory and localStorage for immediate operational testing.'
                  : 'Syncing live records directly from your Supabase project shared with the HomEase mobile app.'}
              </p>
            </div>

            <button
              onClick={() => {
                switchMode(!isDemoMode);
                setTestResult(null);
              }}
              className="px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer shadow-xs"
            >
              Switch to {isDemoMode ? 'Live Mode' : 'Demo Mode'}
            </button>
          </div>

          {/* Connection Test Box & Credentials */}
          <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Supabase Project Credentials
              </span>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="px-3 py-1 bg-teal-700 hover:bg-teal-800 text-white rounded text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
                <span>{testing ? 'Testing...' : 'Test Connection'}</span>
              </button>
            </div>

            <form onSubmit={handleSaveCredentials} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Supabase Project URL (e.g. https://xyzcompany.supabase.co)
                </label>
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://your-project.supabase.co"
                  className="w-full text-xs font-mono p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Supabase Anon Public API Key
                </label>
                <input
                  type="password"
                  value={anonKeyInput}
                  onChange={(e) => setAnonKeyInput(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="w-full text-xs font-mono p-2 border border-slate-300 rounded-lg bg-slate-50 focus:bg-white focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                {saveMessage ? (
                  <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> {saveMessage}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400">
                    Values can also be permanently supplied via VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
                  </span>
                )}
                <button
                  type="submit"
                  className="px-3 py-1 text-xs font-bold text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded cursor-pointer"
                >
                  Save Credentials
                </button>
              </div>
            </form>

            {testResult && (
              <div
                className={`p-3 rounded-lg border flex items-start gap-2.5 ${
                  testResult.success
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}
              >
                {testResult.success ? (
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold">
                    {testResult.success ? 'Connected Successfully' : 'Notice'}
                  </div>
                  <div className="text-[11px] leading-relaxed mt-0.5">
                    {testResult.message}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Setup Instructions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">
                Required Supabase SQL Migration
              </span>
              <button
                onClick={handleCopySql}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy SQL Script'}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">
              Per the specifications in <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-800">homease_admin_webapp_spec.md</code>, this script creates the <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-slate-800">admin_users</code> table with RLS security policies that allow only verified administrator accounts to review submissions, inspect signed CNIC documents, approve/reject providers, edit service categories, and manage pricing.
            </p>

            <div className="relative">
              <pre className="p-3.5 bg-slate-950 text-slate-300 rounded-lg font-mono text-[11px] overflow-x-auto max-h-56 leading-relaxed border border-slate-800 select-all">
                {REQUIRED_SQL_MIGRATION}
              </pre>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-100 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

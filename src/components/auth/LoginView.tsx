import React, { useState } from 'react';
import { Lock, Mail, ShieldCheck, AlertCircle, ArrowRight, ServerCrash } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const LoginView: React.FC = () => {
  const { login, runtimeStatus, authError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const displayError = formError || authError;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!runtimeStatus.configured) {
      setFormError('Live Supabase environment variables are missing. Sign-in is locked.');
      return;
    }

    if (!email.trim() || !password) {
      setFormError('Enter both administrator email and password.');
      return;
    }

    setSubmitting(true);
    const result = await login(email, password);
    setSubmitting(false);

    if (!result.success) {
      setFormError(result.error || 'Authentication failed.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F6F1] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 text-[#141E1A]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex items-center justify-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#183E34] text-[#F5F6F1] flex items-center justify-center font-bold text-xl tracking-tight shadow-sm">
            H
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight text-[#141E1A]">
              HomEase Operations HQ
            </div>
            <div className="text-xs text-[#52605A]">
              Authoritative Dispatch, Vetting & Exception Console
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-9 rounded-2xl border border-[#DDE2D8] shadow-xs space-y-5">
          <div className="p-3.5 rounded-xl bg-[#F4F7F3] border border-[#D4DFD5] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#183E34] shrink-0 mt-0.5" />
            <p className="text-xs text-[#253D34] leading-relaxed">
              <span className="font-bold">Fail-Closed Administrator Access: </span>
              Sign in with a verified Supabase Auth account listed as active in{' '}
              <code className="font-mono text-[11px] bg-white px-1 py-0.5 rounded border border-[#D4DFD5]">
                admin_users
              </code>
              .
            </p>
          </div>

          {!runtimeStatus.configured && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5">
              <ServerCrash className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-900 space-y-1">
                <div className="font-bold">Live Configuration Missing</div>
                <p className="leading-relaxed">
                  Operations HQ requires live Supabase configuration and refuses to start in an
                  unauthenticated fallback mode. Missing:{' '}
                  <span className="font-mono font-semibold">
                    {runtimeStatus.missingVars.join(', ')}
                  </span>
                </p>
              </div>
            </div>
          )}

          {displayError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-900 leading-relaxed">{displayError}</div>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="admin-email"
                className="block text-[11px] font-bold text-[#52605A] uppercase tracking-wider mb-1.5"
              >
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#708078] absolute left-3 top-2.5" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={!runtimeStatus.configured || submitting}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ops@homease.pk"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#183E34]/20 focus:border-[#183E34] disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-[11px] font-bold text-[#52605A] uppercase tracking-wider mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#708078] absolute left-3 top-2.5" />
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  disabled={!runtimeStatus.configured || submitting}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#183E34]/20 focus:border-[#183E34] disabled:opacity-50"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!runtimeStatus.configured || submitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-[#183E34] hover:bg-[#112C25] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#183E34] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <span>{submitting ? 'Verifying session...' : 'Sign in to Operations HQ'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          {runtimeStatus.configured && runtimeStatus.urlHost && (
            <div className="pt-3 border-t border-[#ECEFE7] flex items-center justify-between text-[11px] text-[#52605A]">
              <span>Backend target</span>
              <span className="font-mono text-[#183E34]">{runtimeStatus.urlHost}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

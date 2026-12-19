import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AdminRole, AdminUser } from '../types';
import {
  getSupabaseClient,
  getSupabaseRuntimeStatus,
  purgeLegacyLocalStorage,
  SupabaseRuntimeStatus,
} from '../lib/supabase';
import type { SupabaseClient } from '@supabase/supabase-js';

interface AuthContextType {
  admin: AdminUser | null;
  loading: boolean;
  runtimeStatus: SupabaseRuntimeStatus;
  authError: string | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  revalidateSession: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeAdminRole(raw: unknown): AdminRole {
  const val = String(raw ?? 'admin').trim().toLowerCase();
  if (val === 'super_admin' || val === 'admin' || val === 'reviewer') {
    return val;
  }
  return 'reviewer';
}

export async function verifyAdminSession(client: SupabaseClient): Promise<{
  admin: AdminUser | null;
  error: string | null;
}> {
  const { data: userData, error: userErr } = await client.auth.getUser();
  if (userErr || !userData?.user) {
    return { admin: null, error: null };
  }

  const { data: adminRecord, error: adminErr } = await client
    .from('admin_users')
    .select('id, email, full_name, role, is_active, created_at')
    .eq('id', userData.user.id)
    .maybeSingle();

  if (adminErr) {
    await client.auth.signOut().catch(() => {});
    return {
      admin: null,
      error: `Unable to verify administrator record: ${adminErr.message}`,
    };
  }

  if (!adminRecord) {
    await client.auth.signOut().catch(() => {});
    return {
      admin: null,
      error: 'Access Denied: This account is not listed in the active admin_users allowlist.',
    };
  }

  if (adminRecord.is_active !== true) {
    await client.auth.signOut().catch(() => {});
    return {
      admin: null,
      error: 'Access Denied: Your administrator account has been deactivated.',
    };
  }

  return {
    admin: {
      id: adminRecord.id,
      email: userData.user.email || adminRecord.email || '',
      full_name: adminRecord.full_name || 'Operations Admin',
      role: normalizeAdminRole(adminRecord.role),
      is_active: true,
      created_at: adminRecord.created_at,
    },
    error: null,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const runtimeStatus = getSupabaseRuntimeStatus();

  const revalidateSession = useCallback(async (): Promise<boolean> => {
    const client = getSupabaseClient();
    if (!client) {
      setAdmin(null);
      setLoading(false);
      return false;
    }

    try {
      const { data: sessionData, error: sessionErr } = await client.auth.getSession();
      if (sessionErr || !sessionData.session) {
        setAdmin(null);
        setLoading(false);
        return false;
      }

      const result = await verifyAdminSession(client);
      setAdmin(result.admin);
      if (result.error) {
        setAuthError(result.error);
      }
      setLoading(false);
      return Boolean(result.admin);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Session verification failed.';
      setAdmin(null);
      setAuthError(msg);
      setLoading(false);
      return false;
    }
  }, []);

  useEffect(() => {
    purgeLegacyLocalStorage();

    const client = getSupabaseClient();
    if (!client) {
      setAdmin(null);
      setLoading(false);
      return;
    }

    revalidateSession();

    const { data: subscription } = client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setAdmin(null);
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        revalidateSession();
      }
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [revalidateSession]);

  const login = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    setAuthError(null);
    const client = getSupabaseClient();
    if (!client) {
      const errMsg =
        'Supabase live configuration is missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to continue.';
      setAuthError(errMsg);
      return { success: false, error: errMsg };
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { success: false, error: 'Email and password are required.' };
    }

    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data.user) {
        return { success: false, error: error?.message || 'Authentication failed.' };
      }

      const verification = await verifyAdminSession(client);
      if (!verification.admin) {
        const msg = verification.error || 'Access denied: administrator privileges not confirmed.';
        setAuthError(msg);
        setAdmin(null);
        return { success: false, error: msg };
      }

      setAdmin(verification.admin);
      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected authentication error.';
      return { success: false, error: msg };
    }
  };

  const logout = async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut().catch(() => {});
    }
    setAdmin(null);
    setAuthError(null);
    purgeLegacyLocalStorage();
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        runtimeStatus,
        authError,
        login,
        logout,
        revalidateSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

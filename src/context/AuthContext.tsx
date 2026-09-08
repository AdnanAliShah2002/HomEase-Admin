import React, { createContext, useContext, useState, useEffect } from 'react';
import { AdminUser } from '../types';
import { getSupabaseClient, getStoredSupabaseConfig } from '../lib/supabase';
import { INITIAL_ADMINS } from '../lib/mockData';

interface AuthContextType {
  admin: AdminUser | null;
  loading: boolean;
  isDemoMode: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  loginAsDemoAdmin: (role?: 'super_admin' | 'reviewer') => void;
  logout: () => Promise<void>;
  switchMode: (demo: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ADMIN_SESSION_KEY = 'homease_admin_session';
const DEMO_MODE_KEY = 'homease_is_demo_mode';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(DEMO_MODE_KEY);
    if (saved !== null) return saved === 'true';
    const config = getStoredSupabaseConfig();
    return !config.url || !config.anonKey;
  });

  useEffect(() => {
    async function restoreSession() {
      setLoading(true);
      const savedSession = localStorage.getItem(ADMIN_SESSION_KEY);

      if (savedSession) {
        try {
          const parsed = JSON.parse(savedSession);
          setAdmin(parsed);
        } catch (e) {
          localStorage.removeItem(ADMIN_SESSION_KEY);
        }
      }

      // If Supabase client is available and not in demo mode, verify with Supabase Auth
      const client = getSupabaseClient();
      if (client && !isDemoMode) {
        try {
          const { data: { session } } = await client.auth.getSession();
          if (session?.user) {
            // STRICT SPEC REQUIREMENT: admin_users uses only id referencing auth.users(id)
            const { data: adminRecord, error: adminErr } = await client
              .from('admin_users')
              .select('*')
              .eq('id', session.user.id)
              .maybeSingle();

            // Check authorization and active status
            if (adminErr || !adminRecord || adminRecord.is_active === false || adminRecord.is_active === 'false') {
              console.warn('User is authenticated but deactivated or not in admin_users allowlist');
              setAdmin(null);
              localStorage.removeItem(ADMIN_SESSION_KEY);
              await client.auth.signOut().catch(() => {});
            } else {
              const currentAdmin: AdminUser = {
                id: adminRecord.id,
                email: session.user.email || adminRecord.email || '',
                full_name: adminRecord.full_name || 'Admin',
                role: adminRecord.role || 'admin',
                is_active: adminRecord.is_active !== false,
                created_at: adminRecord.created_at || new Date().toISOString(),
              };
              setAdmin(currentAdmin);
              localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(currentAdmin));
            }
          }
        } catch (err) {
          console.error('Error verifying Supabase auth session:', err);
        }
      }

      setLoading(false);
    }

    restoreSession();
  }, [isDemoMode]);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    const client = getSupabaseClient();

    // If Supabase client exists and demo mode is off, attempt live Supabase authentication
    if (client && !isDemoMode) {
      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          return { success: false, error: error.message };
        }

        if (!data.user) {
          return { success: false, error: 'Failed to retrieve authenticated user.' };
        }

        // STRICT SPEC REQUIREMENT: Restrict access to accounts listed in admin_users table (id references auth.users(id))
        const { data: adminRecord, error: adminQueryError } = await client
          .from('admin_users')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle();

        if (adminQueryError || !adminRecord) {
          // Immediately sign out since account is not authorized in admin_users
          await client.auth.signOut();
          return {
            success: false,
            error: 'Access Denied: Your account is not registered in the admin_users allowlist table.',
          };
        }

        // Check if account is active
        if (adminRecord.is_active === false || adminRecord.is_active === 'false') {
          await client.auth.signOut();
          return {
            success: false,
            error: 'Access Denied: Your administrator account has been deactivated (is_active = false). Please contact the platform super admin.',
          };
        }

        const authenticatedAdmin: AdminUser = {
          id: adminRecord.id,
          email: data.user.email || adminRecord.email || cleanEmail,
          full_name: adminRecord.full_name || 'Admin',
          role: adminRecord.role || 'admin',
          is_active: adminRecord.is_active !== false,
          created_at: adminRecord.created_at || new Date().toISOString(),
        };

        setAdmin(authenticatedAdmin);
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(authenticatedAdmin));
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message || 'An unexpected error occurred during login.' };
      }
    }

    // Demo Mode Authentication
    const found = INITIAL_ADMINS.find((a) => a.email.toLowerCase() === cleanEmail);
    if (found) {
      setAdmin(found);
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(found));
      return { success: true };
    }

    // Allow generic demo login if password provided
    if (password.length >= 4) {
      const fallbackAdmin: AdminUser = {
        id: 'demo-admin-id',
        email: cleanEmail,
        full_name: cleanEmail.split('@')[0].toUpperCase() + ' (Admin)',
        role: 'admin',
        created_at: new Date().toISOString(),
      };
      setAdmin(fallbackAdmin);
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(fallbackAdmin));
      return { success: true };
    }

    return {
      success: false,
      error: 'Invalid admin credentials. In demo mode, use admin@homease.com or reviewer@homease.com.',
    };
  };

  const loginAsDemoAdmin = (role: 'super_admin' | 'reviewer' = 'super_admin') => {
    const target = INITIAL_ADMINS.find((a) => a.role === role) || INITIAL_ADMINS[0];
    setAdmin(target);
    setIsDemoMode(true);
    localStorage.setItem(DEMO_MODE_KEY, 'true');
    localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(target));
  };

  const logout = async () => {
    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        await client.auth.signOut();
      } catch (e) {
        console.error('Error signing out from Supabase:', e);
      }
    }
    setAdmin(null);
    localStorage.removeItem(ADMIN_SESSION_KEY);
  };

  const switchMode = (demo: boolean) => {
    setIsDemoMode(demo);
    localStorage.setItem(DEMO_MODE_KEY, String(demo));
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        isDemoMode,
        login,
        loginAsDemoAdmin,
        logout,
        switchMode,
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

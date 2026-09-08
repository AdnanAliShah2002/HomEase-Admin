import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  ServiceProvider,
  ServiceCategory,
  LaundryPricingItem,
  Job,
  Customer,
  IssueReport,
  JobRating,
  AppTheme,
} from '../types';
import {
  INITIAL_PROVIDERS,
  INITIAL_CATEGORIES,
  INITIAL_LAUNDRY_PRICING,
  INITIAL_JOBS,
  INITIAL_CUSTOMERS,
  INITIAL_ISSUE_REPORTS,
  INITIAL_RATINGS,
  INITIAL_THEMES,
} from '../lib/mockData';
import { getSupabaseClient, createPrivateSignedUrl } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface DataContextType {
  providers: ServiceProvider[];
  categories: ServiceCategory[];
  laundryPricing: LaundryPricingItem[];
  jobs: Job[];
  customers: Customer[];
  issueReports: IssueReport[];
  ratings: JobRating[];
  themes: AppTheme[];
  loading: boolean;
  refreshing: boolean;
  lastSynced: Date | null;
  refreshAllData: () => Promise<void>;

  // Provider actions
  approveProvider: (id: string) => Promise<{ success: boolean; error?: string }>;
  rejectProvider: (id: string, reason: string) => Promise<{ success: boolean; error?: string }>;
  fetchSignedCnicUrls: (provider: ServiceProvider) => Promise<{ frontUrl: string | null; backUrl: string | null }>;

  // Category actions
  addCategory: (cat: Omit<ServiceCategory, 'id'>) => Promise<void>;
  updateCategory: (id: string, updates: Partial<ServiceCategory>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  reorderCategory: (id: string, direction: 'up' | 'down') => Promise<void>;
  toggleCategoryActive: (id: string) => Promise<void>;

  // Laundry pricing actions
  addLaundryPricing: (item: Omit<LaundryPricingItem, 'id' | 'updated_at'>) => Promise<void>;
  updateLaundryPricing: (id: string, updates: Partial<LaundryPricingItem>) => Promise<void>;
  deleteLaundryPricing: (id: string) => Promise<void>;

  // Issue reports actions
  resolveIssueReport: (reportId: string, internalNote: string) => Promise<{ success: boolean; error?: string }>;
  updateIssueStatus: (reportId: string, status: 'open' | 'investigating' | 'resolved') => Promise<void>;

  // Theme actions
  setActiveTheme: (themeId: string) => Promise<{ success: boolean; error?: string; warning?: string }>;
  createTheme: (theme: Omit<AppTheme, 'id' | 'created_at' | 'is_active'>) => Promise<{ success: boolean; error?: string; theme?: AppTheme }>;
  deleteTheme: (themeId: string) => Promise<{ success: boolean; error?: string }>;

  // Metrics helper
  metrics: {
    totalCustomers: number;
    totalProviders: number;
    pendingProviders: number;
    approvedProviders: number;
    rejectedProviders: number;
    totalJobs: number;
    jobsByStatus: Record<string, number>;
    completedThisWeek: number;
    completedThisMonth: number;
    openIssuesCount: number;
    avgRating: number;
    stuckJobsCount: number;
  };
}

const DataContext = createContext<DataContextType | undefined>(undefined);

const LOCAL_PROVIDERS_KEY = 'homease_data_providers';
const LOCAL_CATEGORIES_KEY = 'homease_data_categories';
const LOCAL_LAUNDRY_KEY = 'homease_data_laundry';
const LOCAL_JOBS_KEY = 'homease_data_jobs';
const LOCAL_CUSTOMERS_KEY = 'homease_data_customers';
const LOCAL_ISSUES_KEY = 'homease_data_issues';
const LOCAL_RATINGS_KEY = 'homease_data_ratings';
const LOCAL_THEMES_KEY = 'homease_data_themes';

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isDemoMode, admin } = useAuth();
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);

  const [providers, setProviders] = useState<ServiceProvider[]>(() => {
    const saved = localStorage.getItem(LOCAL_PROVIDERS_KEY);
    return saved ? JSON.parse(saved) : INITIAL_PROVIDERS;
  });

  const [categories, setCategories] = useState<ServiceCategory[]>(() => {
    const saved = localStorage.getItem(LOCAL_CATEGORIES_KEY);
    return saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
  });

  const [laundryPricing, setLaundryPricing] = useState<LaundryPricingItem[]>(() => {
    const saved = localStorage.getItem(LOCAL_LAUNDRY_KEY);
    return saved ? JSON.parse(saved) : INITIAL_LAUNDRY_PRICING;
  });

  const [jobs, setJobs] = useState<Job[]>(() => {
    const saved = localStorage.getItem(LOCAL_JOBS_KEY);
    return saved ? JSON.parse(saved) : INITIAL_JOBS;
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem(LOCAL_CUSTOMERS_KEY);
    return saved ? JSON.parse(saved) : INITIAL_CUSTOMERS;
  });

  const [issueReports, setIssueReports] = useState<IssueReport[]>(() => {
    const saved = localStorage.getItem(LOCAL_ISSUES_KEY);
    return saved ? JSON.parse(saved) : INITIAL_ISSUE_REPORTS;
  });

  const [ratings, setRatings] = useState<JobRating[]>(() => {
    const saved = localStorage.getItem(LOCAL_RATINGS_KEY);
    return saved ? JSON.parse(saved) : INITIAL_RATINGS;
  });

  const [themes, setThemes] = useState<AppTheme[]>(() => {
    const saved = localStorage.getItem(LOCAL_THEMES_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Ensure at least one theme is active; if not, set Coral Sunset as active
          const hasActive = parsed.some((t: AppTheme) => t.is_active);
          if (!hasActive) {
            const coral = parsed.find((t: AppTheme) => t.name?.toLowerCase().includes('coral'));
            if (coral) coral.is_active = true;
            else parsed[0].is_active = true;
          }
          return parsed;
        }
      } catch (e) {
        // Fall back to initial themes
      }
    }
    return INITIAL_THEMES;
  });

  // Persist to local storage whenever state changes
  useEffect(() => {
    localStorage.setItem(LOCAL_PROVIDERS_KEY, JSON.stringify(providers));
  }, [providers]);

  useEffect(() => {
    localStorage.setItem(LOCAL_CATEGORIES_KEY, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem(LOCAL_LAUNDRY_KEY, JSON.stringify(laundryPricing));
  }, [laundryPricing]);

  useEffect(() => {
    localStorage.setItem(LOCAL_THEMES_KEY, JSON.stringify(themes));
  }, [themes]);

  useEffect(() => {
    localStorage.setItem(LOCAL_JOBS_KEY, JSON.stringify(jobs));
  }, [jobs]);

  useEffect(() => {
    localStorage.setItem(LOCAL_CUSTOMERS_KEY, JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem(LOCAL_ISSUES_KEY, JSON.stringify(issueReports));
  }, [issueReports]);

  useEffect(() => {
    localStorage.setItem(LOCAL_RATINGS_KEY, JSON.stringify(ratings));
  }, [ratings]);

  // Synchronize with Supabase if live mode is enabled
  const refreshAllData = useCallback(async () => {
    setRefreshing(true);
    const client = getSupabaseClient();

    if (client && !isDemoMode) {
      try {
        // 1. Fetch Categories
        let mappedCategories: ServiceCategory[] = [];
        const { data: dbCategories, error: cErr } = await client
          .from('service_categories')
          .select('*')
          .order('display_order', { ascending: true });

        if (!cErr && dbCategories !== null) {
          mappedCategories = dbCategories.map((c: any) => ({
            ...c,
            price_range_min: Number(c.price_range_min ?? c.min_price ?? 0),
            price_range_max: Number(c.price_range_max ?? c.max_price ?? 0),
            is_active: c.is_active !== false,
          }));
          setCategories(mappedCategories);
        }

        // 2. Fetch Service Providers
        let mappedProviders: ServiceProvider[] = [];
        const { data: dbProviders, error: pErr } = await client
          .from('service_providers')
          .select('*')
          .order('created_at', { ascending: false });

        if (!pErr && dbProviders !== null) {
          mappedProviders = dbProviders.map((p: any) => {
            const matchingCat = mappedCategories.find((c) => c.id === p.category_id);
            return {
              ...p,
              full_name: p.full_name || p.name || 'Service Provider',
              phone: p.phone || p.phone_number || p.mobile || '',
              category_name: p.category_name || matchingCat?.name || 'General Service',
              years_experience: Number(p.years_experience ?? p.experience_years ?? 0),
              payout_method: p.payout_method || 'Bank Transfer',
              payout_account: p.payout_account || '',
              cnic_front_url: p.cnic_front_url || p.cnic_front_path || '',
              cnic_back_url: p.cnic_back_url || p.cnic_back_path || '',
              rating_avg: Number(p.rating_avg ?? p.rating ?? p.avg_rating ?? 5.0),
              total_completed_jobs: Number(p.total_completed_jobs ?? p.completed_jobs ?? p.jobs_count ?? 0),
              skills: Array.isArray(p.skills)
                ? p.skills
                : (p.skills ? String(p.skills).split(',').map((s: string) => s.trim()).filter(Boolean) : []),
            };
          });
          setProviders(mappedProviders);
        }

        // 3. Fetch Customers (from users table with fallback to customers table)
        let rawCustomers: Customer[] = [];
        const { data: dbUsers, error: uErr } = await client
          .from('users')
          .select('*')
          .order('created_at', { ascending: false });

        if (!uErr && dbUsers !== null) {
          rawCustomers = dbUsers.map((u: any) => ({
            id: u.id,
            full_name: u.full_name || u.name || 'Registered Customer',
            phone: u.phone || u.phone_number || u.mobile || '',
            email: u.email || '',
            city: u.city || u.address || 'Rawalpindi',
            created_at: u.created_at || new Date().toISOString(),
            total_jobs_booked: 0,
            total_spent: 0,
          }));
        } else {
          // Check fallback table 'customers'
          const { data: dbCust, error: custErr } = await client
            .from('customers')
            .select('*')
            .order('created_at', { ascending: false });

          if (!custErr && dbCust !== null) {
            rawCustomers = dbCust.map((u: any) => ({
              id: u.id,
              full_name: u.full_name || u.name || 'Registered Customer',
              phone: u.phone || u.phone_number || u.mobile || '',
              email: u.email || '',
              city: u.city || u.address || 'Rawalpindi',
              created_at: u.created_at || new Date().toISOString(),
              total_jobs_booked: Number(u.total_jobs_booked || 0),
              total_spent: Number(u.total_spent || 0),
            }));
          }
        }

        // 4. Fetch Jobs & Job Offers
        let mappedJobs: Job[] = [];
        const { data: dbJobs, error: jErr } = await client
          .from('jobs')
          .select('*, job_offers(*)')
          .order('created_at', { ascending: false });

        if (!jErr && dbJobs !== null) {
          mappedJobs = dbJobs.map((j: any) => {
            const customer = rawCustomers.find((c) => c.id === j.customer_id);
            const provider = mappedProviders.find((p) => p.id === j.provider_id);
            const cat = mappedCategories.find((c) => c.id === j.category_id);
            const finalPrice = j.final_price ?? j.price ?? j.agreed_price ?? j.amount ?? null;
            const customerAskingPrice = j.customer_asking_price ?? j.asking_price ?? null;
            const offers = (j.job_offers || []).map((o: any) => {
              const offerProv = mappedProviders.find((p) => p.id === o.provider_id);
              return {
                ...o,
                provider_name: o.provider_name || offerProv?.full_name || 'Provider',
                provider_phone: o.provider_phone || offerProv?.phone || '',
                provider_rating: Number(o.provider_rating ?? offerProv?.rating_avg ?? 5.0),
                offer_price: Number(o.offer_price ?? o.offered_price ?? o.price ?? o.amount ?? 0),
              };
            });

            return {
              ...j,
              customer_name: j.customer_name || customer?.full_name || 'Customer',
              customer_phone: j.customer_phone || customer?.phone || '',
              provider_name: j.provider_name || provider?.full_name || (j.provider_id ? 'Assigned Provider' : null),
              provider_phone: j.provider_phone || provider?.phone || null,
              category_name: j.category_name || cat?.name || 'General Service',
              city: j.city || customer?.city || 'Rawalpindi',
              customer_asking_price: customerAskingPrice ? Number(customerAskingPrice) : null,
              final_price: finalPrice ? Number(finalPrice) : null,
              offers_count: offers.length,
              offers: offers,
            };
          });
          setJobs(mappedJobs);
        }

        // 5. Enrich customer stats from live jobs
        const enrichedCustomers = rawCustomers.map((c) => {
          const customerJobs = mappedJobs.filter((j) => j.customer_id === c.id);
          const completedJobs = customerJobs.filter((j) => j.status === 'completed');
          const totalSpent = completedJobs.reduce((sum, j) => sum + (Number(j.final_price) || 0), 0);
          return {
            ...c,
            total_jobs_booked: customerJobs.length || c.total_jobs_booked,
            total_spent: totalSpent || c.total_spent,
          };
        });
        setCustomers(enrichedCustomers);

        // 6. Fetch Laundry Pricing
        const { data: dbLaundry, error: lErr } = await client
          .from('laundry_pricing')
          .select('*')
          .order('suit_type', { ascending: true });

        if (!lErr && dbLaundry !== null) {
          setLaundryPricing(
            dbLaundry.map((l: any) => ({
              ...l,
              price: Number(l.price || 0),
              express_price_addon: Number(l.express_price_addon || 0),
              turnaround_hours: Number(l.turnaround_hours || 48),
            }))
          );
        }

        // 7. Fetch Issue Reports
        const { data: dbIssues, error: iErr } = await client
          .from('issue_reports')
          .select('*')
          .order('created_at', { ascending: false });

        if (!iErr && dbIssues !== null) {
          setIssueReports(
            dbIssues.map((i: any) => ({
              ...i,
              reporter_name: i.reporter_name || 'HomEase User',
              reporter_phone: i.reporter_phone || '',
              status: i.status || 'open',
            }))
          );
        }

        // 8. Fetch Ratings
        const { data: dbRatings, error: rErr } = await client
          .from('job_ratings')
          .select('*')
          .order('created_at', { ascending: false });

        if (!rErr && dbRatings !== null) {
          setRatings(
            dbRatings.map((r: any) => {
              const cust = rawCustomers.find((c) => c.id === r.customer_id);
              const prov = mappedProviders.find((p) => p.id === r.provider_id);
              const jb = mappedJobs.find((j) => j.id === r.job_id);

              return {
                ...r,
                rating: Number(r.rating ?? r.score ?? r.stars ?? 5),
                review: r.review || r.comment || r.feedback || '',
                customer_name: r.customer_name || cust?.full_name || 'Verified Customer',
                provider_name: r.provider_name || prov?.full_name || 'Service Provider',
                category: r.category || jb?.category_name || 'Home Service',
              };
            })
          );
        }

        // 9. Fetch App Themes
        const { data: dbThemes, error: thErr } = await client
          .from('app_themes')
          .select('*')
          .order('created_at', { ascending: true });

        if (!thErr && dbThemes !== null && dbThemes.length > 0) {
          // If no theme in the database is marked active, ensure Coral Sunset is the active fallback
          const hasActive = dbThemes.some((t) => t.is_active);
          if (!hasActive) {
            const coralIdx = dbThemes.findIndex((t) => t.name.toLowerCase().includes('coral'));
            const targetIdx = coralIdx >= 0 ? coralIdx : 0;
            const updated = dbThemes.map((t, idx) => ({
              ...t,
              is_active: idx === targetIdx,
            }));
            setThemes(updated);
            // Asynchronously sync active status to DB
            client
              .from('app_themes')
              .update({ is_active: true })
              .eq('id', dbThemes[targetIdx].id)
              .then();
          } else {
            setThemes(dbThemes);
          }
        } else if (!thErr && dbThemes !== null && dbThemes.length === 0) {
          // DB table exists but is currently empty: seed with default themes so mobile app can query active palette
          try {
            await client.from('app_themes').insert([
              {
                name: 'Coral Sunset',
                primary_color: '#DC5F45',
                accent_color: '#2A9D8F',
                background_color: '#FFFBF7',
                text_color: '#292524',
                is_active: true,
              },
              {
                name: 'Modern Indigo',
                primary_color: '#4338CA',
                accent_color: '#FB923C',
                background_color: '#F8FAFC',
                text_color: '#0F172A',
                is_active: false,
              },
            ]);
            const { data: reseeded } = await client
              .from('app_themes')
              .select('*')
              .order('created_at', { ascending: true });
            if (reseeded && reseeded.length > 0) {
              setThemes(reseeded);
            }
          } catch (seedErr) {
            console.warn('Auto-seed app_themes note:', seedErr);
          }
        }

        setLastSynced(new Date());
      } catch (err) {
        console.warn('Live sync warning (falling back to cached data):', err);
      }
    } else {
      setLastSynced(new Date());
    }

    setRefreshing(false);
    setLoading(false);
  }, [isDemoMode]);

  useEffect(() => {
    refreshAllData();
  }, [refreshAllData]);

  // Provider Approval action
  const approveProvider = async (id: string): Promise<{ success: boolean; error?: string }> => {
    const now = new Date().toISOString();
    const client = getSupabaseClient();

    if (client && !isDemoMode) {
      try {
        const { error } = await client
          .from('service_providers')
          .update({
            status: 'approved',
            rejection_reason: null,
            approved_at: now,
          })
          .eq('id', id);

        if (error) {
          return { success: false, error: error.message };
        }
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    // Update local state
    setProviders((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              status: 'approved',
              rejection_reason: null,
              approved_at: now,
            }
          : p
      )
    );

    return { success: true };
  };

  // Provider Rejection action with mandatory rejection reason
  const rejectProvider = async (
    id: string,
    reason: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!reason || reason.trim().length < 5) {
      return { success: false, error: 'A specific rejection reason of at least 5 characters is required.' };
    }

    const now = new Date().toISOString();
    const client = getSupabaseClient();

    if (client && !isDemoMode) {
      try {
        const { error } = await client
          .from('service_providers')
          .update({
            status: 'rejected',
            rejection_reason: reason.trim(),
            rejected_at: now,
          })
          .eq('id', id);

        if (error) {
          return { success: false, error: error.message };
        }
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    // Update local state
    setProviders((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              status: 'rejected',
              rejection_reason: reason.trim(),
              rejected_at: now,
            }
          : p
      )
    );

    return { success: true };
  };

  // Generate signed URLs for private CNIC images
  const fetchSignedCnicUrls = async (
    provider: ServiceProvider
  ): Promise<{ frontUrl: string | null; backUrl: string | null }> => {
    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      // If URLs already present, return them; otherwise if relative paths stored in url columns, sign them
      let front = provider.cnic_front_url || null;
      let back = provider.cnic_back_url || null;

      if (front && !front.startsWith('http')) {
        front = (await createPrivateSignedUrl('provider-documents', front)) ||
                (await createPrivateSignedUrl('verification-docs', front)) || front;
      }
      if (back && !back.startsWith('http')) {
        back = (await createPrivateSignedUrl('provider-documents', back)) ||
               (await createPrivateSignedUrl('verification-docs', back)) || back;
      }

      return {
        frontUrl: front,
        backUrl: back,
      };
    }

    // Return mock URLs in demo mode
    return {
      frontUrl: provider.cnic_front_url || null,
      backUrl: provider.cnic_back_url || null,
    };
  };

  // Category management
  const addCategory = async (cat: Omit<ServiceCategory, 'id'>) => {
    const newId = `cat-${cat.slug || Date.now()}`;
    const newCategory: ServiceCategory = {
      ...cat,
      id: newId,
      display_order: categories.length + 1,
    };

    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        await client.from('service_categories').insert(newCategory);
      } catch (e) {
        console.error('Failed to add category to Supabase:', e);
      }
    }

    setCategories((prev) => [...prev, newCategory]);
  };

  const updateCategory = async (id: string, updates: Partial<ServiceCategory>) => {
    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        await client.from('service_categories').update(updates).eq('id', id);
      } catch (e) {
        console.error('Failed to update category in Supabase:', e);
      }
    }

    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
  };

  const deleteCategory = async (id: string) => {
    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        await client.from('service_categories').delete().eq('id', id);
      } catch (e) {
        console.error('Failed to delete category in Supabase:', e);
      }
    }

    setCategories((prev) => prev.filter((c) => c.id !== id));
  };

  const reorderCategory = async (id: string, direction: 'up' | 'down') => {
    const index = categories.findIndex((c) => c.id === id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === categories.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const reordered = [...categories];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    // Reassign display_order sequentially
    const updated = reordered.map((cat, idx) => ({
      ...cat,
      display_order: idx + 1,
    }));

    setCategories(updated);

    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        await Promise.all(
          updated.map((c) =>
            client
              .from('service_categories')
              .update({ display_order: c.display_order })
              .eq('id', c.id)
          )
        );
      } catch (e) {
        console.error('Failed to update categories order in Supabase:', e);
      }
    }
  };

  const toggleCategoryActive = async (id: string) => {
    const target = categories.find((c) => c.id === id);
    if (!target) return;
    await updateCategory(id, { is_active: !target.is_active });
  };

  // Laundry Pricing CRUD
  const addLaundryPricing = async (item: Omit<LaundryPricingItem, 'id' | 'updated_at'>) => {
    const newItem: LaundryPricingItem = {
      ...item,
      id: `lp-${Date.now()}`,
      updated_at: new Date().toISOString(),
    };

    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        await client.from('laundry_pricing').insert(newItem);
      } catch (e) {
        console.error('Failed to add laundry pricing to Supabase:', e);
      }
    }

    setLaundryPricing((prev) => [...prev, newItem]);
  };

  const updateLaundryPricing = async (id: string, updates: Partial<LaundryPricingItem>) => {
    const timestampedUpdates = {
      ...updates,
      updated_at: new Date().toISOString(),
    };

    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        await client.from('laundry_pricing').update(timestampedUpdates).eq('id', id);
      } catch (e) {
        console.error('Failed to update laundry pricing in Supabase:', e);
      }
    }

    setLaundryPricing((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...timestampedUpdates } : l))
    );
  };

  const deleteLaundryPricing = async (id: string) => {
    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        await client.from('laundry_pricing').delete().eq('id', id);
      } catch (e) {
        console.error('Failed to delete laundry pricing in Supabase:', e);
      }
    }

    setLaundryPricing((prev) => prev.filter((l) => l.id !== id));
  };

  // Issue report resolution
  const resolveIssueReport = async (
    reportId: string,
    internalNote: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!internalNote || internalNote.trim().length < 5) {
      return { success: false, error: 'Please enter an internal note explaining the resolution.' };
    }

    const now = new Date().toISOString();
    const resolverName = admin?.full_name || 'Admin User';

    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        const { error } = await client
          .from('issue_reports')
          .update({
            status: 'resolved',
            internal_note: internalNote.trim(),
            resolved_by: resolverName,
            resolved_at: now,
          })
          .eq('id', reportId);

        if (error) {
          return { success: false, error: error.message };
        }
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    setIssueReports((prev) =>
      prev.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: 'resolved',
              internal_note: internalNote.trim(),
              resolved_by: resolverName,
              resolved_at: now,
            }
          : r
      )
    );

    return { success: true };
  };

  const updateIssueStatus = async (reportId: string, status: 'open' | 'investigating' | 'resolved') => {
    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        await client.from('issue_reports').update({ status }).eq('id', reportId);
      } catch (e) {
        console.error('Failed to update issue status:', e);
      }
    }

    setIssueReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status } : r))
    );
  };

  // Theme management actions: resilient, multi-strategy database synchronization
  const setActiveTheme = async (
    themeId: string
  ): Promise<{ success: boolean; error?: string; warning?: string }> => {
    const targetTheme = themes.find((t) => t.id === themeId);
    if (!targetTheme) {
      return { success: false, error: 'Theme not found in configured palettes' };
    }

    const client = getSupabaseClient();
    let dbWarning: string | undefined = undefined;

    if (client && !isDemoMode) {
      try {
        // Step 1: Deactivate any currently active themes in DB
        // (Enforces database unique constraint on is_active = true)
        const { error: resetErr } = await client
          .from('app_themes')
          .update({ is_active: false })
          .eq('is_active', true);

        if (resetErr) {
          console.warn('Supabase deactivation note:', resetErr.message);
        }

        // Step 2: Activate the chosen theme
        let activatedInDb = false;
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(themeId);

        // Attempt 2A: Update by ID if themeId is a valid UUID
        if (isUuid) {
          const { data: updatedById, error: idErr } = await client
            .from('app_themes')
            .update({ is_active: true })
            .eq('id', themeId)
            .select();

          if (!idErr && updatedById && updatedById.length > 0) {
            activatedInDb = true;
          }
        }

        // Attempt 2B: Update by Name (case-insensitive) if ID update did not match
        if (!activatedInDb && targetTheme.name) {
          const { data: updatedByName, error: nameErr } = await client
            .from('app_themes')
            .update({ is_active: true })
            .ilike('name', targetTheme.name)
            .select();

          if (!nameErr && updatedByName && updatedByName.length > 0) {
            activatedInDb = true;
          }
        }

        // Attempt 2C: If the theme is not yet in the DB table, insert it as active
        if (!activatedInDb) {
          const { data: inserted, error: insErr } = await client
            .from('app_themes')
            .insert({
              name: targetTheme.name,
              primary_color: targetTheme.primary_color,
              accent_color: targetTheme.accent_color,
              background_color: targetTheme.background_color,
              text_color: targetTheme.text_color,
              is_active: true,
            })
            .select();

          if (!insErr && inserted && inserted.length > 0) {
            activatedInDb = true;
          } else if (insErr) {
            console.warn('Supabase theme insertion note:', insErr.message);
            dbWarning = `Local palette applied. Note: ${insErr.message}`;
          }
        }

        // Re-sync all themes from DB so we have fresh state & proper generated UUIDs
        const { data: latestThemes, error: syncErr } = await client
          .from('app_themes')
          .select('*')
          .order('created_at', { ascending: true });

        if (!syncErr && latestThemes && latestThemes.length > 0) {
          setThemes(latestThemes);
          localStorage.setItem(LOCAL_THEMES_KEY, JSON.stringify(latestThemes));
          return { success: true, warning: dbWarning };
        }
      } catch (err: any) {
        console.warn('Database sync encountered an issue, switching locally:', err);
        dbWarning = `Palette switched locally. Note: ${err.message || 'Database could not be updated'}`;
      }
    }

    // Always update local state & localStorage so UI immediately switches without getting stuck
    setThemes((prev) => {
      const updated = prev.map((t) => ({
        ...t,
        is_active: t.id === themeId || t.name.toLowerCase() === targetTheme.name.toLowerCase(),
      }));
      localStorage.setItem(LOCAL_THEMES_KEY, JSON.stringify(updated));
      return updated;
    });

    return { success: true, warning: dbWarning };
  };

  const createTheme = async (
    themeData: Omit<AppTheme, 'id' | 'created_at' | 'is_active'>
  ): Promise<{ success: boolean; error?: string; theme?: AppTheme }> => {
    const client = getSupabaseClient();
    const newTheme: AppTheme = {
      ...themeData,
      id: `theme-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      is_active: false,
      created_at: new Date().toISOString(),
    };

    if (client && !isDemoMode) {
      try {
        const { data, error } = await client
          .from('app_themes')
          .insert({
            name: themeData.name,
            primary_color: themeData.primary_color,
            accent_color: themeData.accent_color,
            background_color: themeData.background_color,
            text_color: themeData.text_color,
            is_active: false,
          })
          .select()
          .single();

        if (error) {
          console.error('Error creating app theme:', error);
          return { success: false, error: error.message };
        }

        if (data) {
          setThemes((prev) => [...prev, data]);
          return { success: true, theme: data };
        }
      } catch (err: any) {
        return { success: false, error: err.message || 'Failed to create theme in database' };
      }
    }

    setThemes((prev) => [...prev, newTheme]);
    return { success: true, theme: newTheme };
  };

  const deleteTheme = async (themeId: string): Promise<{ success: boolean; error?: string }> => {
    const target = themes.find((t) => t.id === themeId);
    if (!target) {
      return { success: false, error: 'Theme not found' };
    }
    if (target.is_active) {
      return { success: false, error: 'Cannot delete the active theme. Activate another theme first.' };
    }

    const client = getSupabaseClient();
    if (client && !isDemoMode) {
      try {
        const { error } = await client.from('app_themes').delete().eq('id', themeId);
        if (error) {
          return { success: false, error: error.message };
        }
      } catch (err: any) {
        return { success: false, error: err.message || 'Failed to delete theme' };
      }
    }

    setThemes((prev) => prev.filter((t) => t.id !== themeId));
    return { success: true };
  };

  // Computed platform metrics
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const completedJobs = jobs.filter((j) => j.status === 'completed');
  const completedThisWeek = completedJobs.filter((j) => {
    const d = j.completed_at ? new Date(j.completed_at) : new Date(j.created_at);
    return d >= startOfWeek;
  }).length;

  const completedThisMonth = completedJobs.filter((j) => {
    const d = j.completed_at ? new Date(j.completed_at) : new Date(j.created_at);
    return d >= startOfMonth;
  }).length;

  const jobsByStatus = jobs.reduce((acc, job) => {
    acc[job.status] = (acc[job.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Stuck jobs: searching for more than 24 hours
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const stuckJobsCount = jobs.filter(
    (j) => j.status === 'searching' && new Date(j.created_at) < twentyFourHoursAgo
  ).length;

  const ratingsSum = ratings.reduce((sum, r) => sum + r.rating, 0);
  const avgRating = ratings.length > 0 ? Number((ratingsSum / ratings.length).toFixed(2)) : 5.0;

  const metrics = {
    totalCustomers: customers.length,
    totalProviders: providers.length,
    pendingProviders: providers.filter((p) => p.status === 'pending').length,
    approvedProviders: providers.filter((p) => p.status === 'approved').length,
    rejectedProviders: providers.filter((p) => p.status === 'rejected').length,
    totalJobs: jobs.length,
    jobsByStatus,
    completedThisWeek,
    completedThisMonth,
    openIssuesCount: issueReports.filter((r) => r.status === 'open' || r.status === 'investigating').length,
    avgRating,
    stuckJobsCount,
  };

  return (
    <DataContext.Provider
      value={{
        providers,
        categories,
        laundryPricing,
        jobs,
        customers,
        issueReports,
        ratings,
        themes,
        loading,
        refreshing,
        lastSynced,
        refreshAllData,
        approveProvider,
        rejectProvider,
        fetchSignedCnicUrls,
        addCategory,
        updateCategory,
        deleteCategory,
        reorderCategory,
        toggleCategoryActive,
        addLaundryPricing,
        updateLaundryPricing,
        deleteLaundryPricing,
        resolveIssueReport,
        updateIssueStatus,
        setActiveTheme,
        createTheme,
        deleteTheme,
        metrics,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};

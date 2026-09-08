export type ProviderStatus = 'pending' | 'approved' | 'rejected';

export type JobStatus = 
  | 'searching' 
  | 'accepted' 
  | 'in_progress' 
  | 'awaiting_confirmation' 
  | 'completed' 
  | 'cancelled';

export type IssueStatus = 'open' | 'investigating' | 'resolved';

export type AdminRole = 'super_admin' | 'admin' | 'reviewer';

export interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active?: boolean;
  created_at: string;
}

export interface ServiceProvider {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  category_id: string;
  category_name: string;
  profile_photo_url: string;
  cnic_number: string;
  cnic_front_url: string;
  cnic_back_url: string;
  dob: string;
  years_experience: number;
  payout_method: string;
  payout_account: string;
  skills: string[];
  bio: string;
  reference_name: string;
  reference_relation: string;
  reference_phone: string;
  status: ProviderStatus;
  rejection_reason?: string | null;
  created_at: string;
  approved_at?: string | null;
  rejected_at?: string | null;
  rating_avg: number;
  total_completed_jobs: number;
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  icon: string;
  pricing_type: 'hourly' | 'fixed' | 'per_unit';
  price_range_min: number;
  price_range_max: number;
  reference_price_text: string;
  is_featured: boolean;
  is_popular: boolean;
  is_active: boolean;
  display_order: number;
}

export interface LaundryPricingItem {
  id: string;
  suit_type: string;
  service_type: 'wash_and_iron' | 'iron_only' | 'dry_clean';
  service_name: string;
  price: number;
  express_price_addon: number;
  turnaround_hours: number;
  updated_at: string;
}

export interface JobOffer {
  id: string;
  job_id: string;
  provider_id: string;
  provider_name: string;
  provider_phone: string;
  provider_rating: number;
  offer_price: number;
  notes: string;
  status: 'submitted' | 'accepted' | 'rejected' | 'withdrawn';
  created_at: string;
}

export interface Job {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  provider_id?: string | null;
  provider_name?: string | null;
  provider_phone?: string | null;
  category_id: string;
  category_name: string;
  title: string;
  description: string;
  address: string;
  city: string;
  status: JobStatus;
  customer_asking_price?: number | null;
  final_price?: number | null;
  created_at: string;
  accepted_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  rating?: number | null;
  offers_count: number;
  offers?: JobOffer[];
}

export interface Customer {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  city: string;
  created_at: string;
  total_jobs_booked: number;
  total_spent: number;
}

export interface IssueReport {
  id: string;
  reporter_type: 'customer' | 'provider';
  reporter_id: string;
  reporter_name: string;
  reporter_phone: string;
  job_id?: string | null;
  category: string;
  description: string;
  status: IssueStatus;
  internal_note?: string | null;
  resolved_by?: string | null;
  created_at: string;
  resolved_at?: string | null;
}

export interface JobRating {
  id: string;
  job_id: string;
  customer_id: string;
  customer_name: string;
  provider_id: string;
  provider_name: string;
  category: string;
  rating: number;
  review: string;
  created_at: string;
}

export interface AppTheme {
  id: string;
  name: string;
  primary_color: string;
  accent_color: string;
  background_color: string;
  text_color: string;
  is_active: boolean;
  created_at: string;
}

export type ActiveTab = 
  | 'dashboard' 
  | 'providers' 
  | 'categories' 
  | 'jobs' 
  | 'customers' 
  | 'issues' 
  | 'ratings'
  | 'themes'
  | 'settings';

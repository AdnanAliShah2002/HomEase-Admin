import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Eye,
  CheckCircle,
  XCircle,
  Phone,
  MapPin,
  Clock,
  Sparkles,
  ArrowUpDown,
  Download,
} from 'lucide-react';
import { ServiceProvider, ProviderStatus } from '../../types';
import { useData } from '../../context/DataContext';
import { StatusBadge } from '../common/StatusBadge';
import { ProviderDetailModal } from './ProviderDetailModal';

interface ProviderManagementViewProps {
  initialSelectedId?: string | null;
}

export const ProviderManagementView: React.FC<ProviderManagementViewProps> = ({
  initialSelectedId,
}) => {
  const { providers, categories, approveProvider } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<ProviderStatus | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'name' | 'jobs'>('date_desc');

  // Active provider detail modal state
  const [activeProvider, setActiveProvider] = useState<ServiceProvider | null>(() => {
    if (initialSelectedId) {
      return providers.find((p) => p.id === initialSelectedId) || null;
    }
    return null;
  });

  // Extract available cities
  const cities = useMemo(() => {
    const list = Array.from(new Set(providers.map((p) => p.city).filter(Boolean)));
    return list.sort();
  }, [providers]);

  // Filtered providers
  const filteredProviders = useMemo(() => {
    return providers.filter((p) => {
      // Status filter
      if (selectedStatus !== 'all' && p.status !== selectedStatus) return false;

      // Category filter
      if (
        selectedCategory !== 'all' &&
        p.category_id !== selectedCategory &&
        p.category_name !== selectedCategory
      ) {
        return false;
      }

      // City filter
      if (selectedCity !== 'all' && p.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = p.full_name.toLowerCase().includes(query);
        const matchesPhone = p.phone.toLowerCase().includes(query);
        const matchesCnic = p.cnic_number.toLowerCase().includes(query);
        const matchesEmail = p.email.toLowerCase().includes(query);
        const matchesCity = p.city.toLowerCase().includes(query);
        if (!matchesName && !matchesPhone && !matchesCnic && !matchesEmail && !matchesCity) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'date_desc') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'date_asc') {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === 'name') {
        return a.full_name.localeCompare(b.full_name);
      }
      if (sortBy === 'jobs') {
        return b.total_completed_jobs - a.total_completed_jobs;
      }
      return 0;
    });
  }, [providers, selectedStatus, selectedCategory, selectedCity, searchQuery, sortBy]);

  const counts = {
    all: providers.length,
    pending: providers.filter((p) => p.status === 'pending').length,
    approved: providers.filter((p) => p.status === 'approved').length,
    rejected: providers.filter((p) => p.status === 'rejected').length,
  };

  return (
    <div className="space-y-5">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Provider Verification & Management</span>
            {counts.pending > 0 && (
              <span className="bg-amber-100 text-amber-900 text-xs px-2 py-0.5 rounded-full border border-amber-300 font-bold animate-pulse">
                {counts.pending} Awaiting Review
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit applicant registration packages, inspect private CNIC documents, approve active dispatch status, or issue reasons for rejection.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">
            Showing <strong className="text-slate-900">{filteredProviders.length}</strong> of {providers.length}
          </span>
        </div>
      </div>

      {/* Filter Tabs (Status) */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {[
          { id: 'all', label: 'All Providers', count: counts.all },
          { id: 'pending', label: 'Pending Verification', count: counts.pending, highlight: true },
          { id: 'approved', label: 'Approved & Active', count: counts.approved },
          { id: 'rejected', label: 'Rejected Applications', count: counts.rejected },
        ].map((tab) => {
          const isActive = selectedStatus === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSelectedStatus(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : tab.highlight && tab.count > 0
                    ? 'bg-amber-100 text-amber-900 border border-amber-200'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter Controls Row */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        {/* Search */}
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by name, phone, CNIC, or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600 placeholder:text-slate-400"
          />
        </div>

        {/* Category filter */}
        <div className="lg:col-span-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full py-1.5 px-3 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600 text-slate-700"
          >
            <option value="all">All Service Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* City filter */}
        <div className="lg:col-span-2">
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="w-full py-1.5 px-3 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600 text-slate-700"
          >
            <option value="all">All Cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        {/* Sort by */}
        <div className="lg:col-span-3">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="w-full py-1.5 px-3 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600 text-slate-700"
          >
            <option value="date_desc">Newest Application First</option>
            <option value="date_asc">Oldest Application First</option>
            <option value="name">Name (Alphabetical)</option>
            <option value="jobs">Most Completed Jobs</option>
          </select>
        </div>
      </div>

      {/* Providers Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4">Provider Details</th>
                <th className="py-3 px-4">Contact & CNIC</th>
                <th className="py-3 px-4">Category & Experience</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Submitted Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProviders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 text-xs">
                    No providers matched your current search and filter settings.
                  </td>
                </tr>
              ) : (
                filteredProviders.map((provider) => {
                  const isPending = provider.status === 'pending';
                  return (
                    <tr
                      key={provider.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isPending ? 'bg-amber-50/20' : ''
                      }`}
                    >
                      {/* Provider name + Avatar */}
                      <td className="py-3 px-4">
                        <div
                          className="flex items-center gap-3 cursor-pointer group"
                          onClick={() => setActiveProvider(provider)}
                        >
                          <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                            <img
                              src={provider.profile_photo_url}
                              alt={provider.full_name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                              {provider.full_name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              ID: {provider.id}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Phone & CNIC */}
                      <td className="py-3 px-4 font-mono">
                        <div className="font-bold text-slate-800 flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {provider.phone}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {provider.cnic_number}
                        </div>
                      </td>

                      {/* Category & Experience */}
                      <td className="py-3 px-4">
                        <span className="font-semibold text-teal-900 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 inline-block text-[11px]">
                          {provider.category_name}
                        </span>
                        <div className="text-[11px] text-slate-500 mt-1">
                          {provider.years_experience} yrs exp • {provider.payout_method}
                        </div>
                      </td>

                      {/* City */}
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {provider.city}
                        </div>
                      </td>

                      {/* Submission Date */}
                      <td className="py-3 px-4 text-slate-600">
                        <div>
                          {new Date(provider.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(provider.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <StatusBadge status={provider.status} size="sm" />
                        {provider.status === 'rejected' && provider.rejection_reason && (
                          <div
                            className="text-[10px] text-rose-600 mt-1 line-clamp-1 max-w-[140px] cursor-help"
                            title={provider.rejection_reason}
                          >
                            "{provider.rejection_reason}"
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setActiveProvider(provider)}
                            title="Inspect Registration & Documents"
                            className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 rounded-md border border-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-500" />
                            <span>Inspect</span>
                          </button>

                          {isPending && (
                            <button
                              onClick={() => approveProvider(provider.id)}
                              title="Instant Approve"
                              className="p-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors cursor-pointer"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail & Verification Modal */}
      {activeProvider && (
        <ProviderDetailModal
          provider={activeProvider}
          onClose={() => setActiveProvider(null)}
        />
      )}
    </div>
  );
};

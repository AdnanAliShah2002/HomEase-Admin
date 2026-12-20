import React, { useState, useMemo } from 'react';
import { Search, Eye, Phone, MapPin, Star } from 'lucide-react';
import { ProviderStatus, ServiceProvider } from '../../types';
import { useData } from '../../context/DataContext';
import {
  ACTIVE_VERTICAL_SLUGS,
  providerMatchesCategory,
  resolveCategoryDisplayName,
} from '../../lib/domain';
import { StatusBadge } from '../common/StatusBadge';
import { ProviderDetailModal } from './ProviderDetailModal';

interface ProviderManagementViewProps {
  initialSelectedId?: string | null;
}

export const ProviderManagementView: React.FC<ProviderManagementViewProps> = ({
  initialSelectedId = null,
}) => {
  const { providers, categories, loading } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<ProviderStatus | 'all'>('all');
  const [selectedVertical, setSelectedVertical] = useState<string>('all');
  const [selectedCityArea, setSelectedCityArea] = useState<string>('all');
  const [onlineFilter, setOnlineFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [activeProviderId, setActiveProviderId] = useState<string | null>(initialSelectedId);

  const activeProvider = useMemo(
    () => (activeProviderId ? providers.find((p) => p.id === activeProviderId) ?? null : null),
    [activeProviderId, providers]
  );

  const cityAreas = useMemo(
    () =>
      Array.from(
        new Set(providers.map((p) => p.city_area || p.service_area).filter(Boolean) as string[])
      ).sort(),
    [providers]
  );

  const filteredProviders = useMemo(() => {
    return providers.filter((p) => {
      if (selectedStatus !== 'all' && p.status !== selectedStatus) return false;
      if (selectedVertical !== 'all' && !providerMatchesCategory(p, selectedVertical)) {
        return false;
      }
      const area = (p.city_area || p.service_area || '').toLowerCase();
      if (selectedCityArea !== 'all' && area !== selectedCityArea.toLowerCase()) {
        return false;
      }
      if (onlineFilter === 'online' && !p.is_online) return false;
      if (onlineFilter === 'offline' && p.is_online) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          p.full_name.toLowerCase().includes(q) ||
          p.phone.toLowerCase().includes(q) ||
          p.cnic_number.toLowerCase().includes(q) ||
          (p.city_area?.toLowerCase().includes(q) ?? false) ||
          (p.business_name?.toLowerCase().includes(q) ?? false);
        if (!hit) return false;
      }
      return true;
    });
  }, [providers, selectedStatus, selectedVertical, selectedCityArea, onlineFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      all: providers.length,
      pending: providers.filter((p) => p.status === 'pending').length,
      approved: providers.filter((p) => p.status === 'approved').length,
      rejected: providers.filter((p) => p.status === 'rejected').length,
      suspended: providers.filter((p) => p.status === 'suspended').length,
    }),
    [providers]
  );

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="text-lg font-bold text-[#141E1A] tracking-tight">
            Providers & Identity Vetting
          </h2>
          {counts.pending > 0 && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
              {counts.pending} awaiting CNIC review
            </span>
          )}
        </div>
        <div className="text-xs text-[#52605A] tabular-nums">
          Showing <strong className="text-[#141E1A]">{filteredProviders.length}</strong> of{' '}
          {providers.length}
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: 'All providers', count: counts.all },
            { id: 'pending', label: 'Pending review', count: counts.pending },
            { id: 'approved', label: 'Approved', count: counts.approved },
            { id: 'rejected', label: 'Rejected', count: counts.rejected },
            { id: 'suspended', label: 'Suspended', count: counts.suspended },
          ] as const
        ).map((tab) => {
          const active = selectedStatus === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedStatus(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                active
                  ? 'bg-[#183E34] text-white'
                  : 'bg-white border border-[#DDE2D8] text-[#52605A] hover:text-[#141E1A]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                  active ? 'bg-white/20 text-white' : 'bg-[#F0F2EC] text-[#141E1A]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#DDE2D8] shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 relative">
          <Search className="w-4 h-4 text-[#708078] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search name, phone, CNIC, business, or area..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#183E34]/20 focus:border-[#183E34]"
          />
        </div>

        <div className="lg:col-span-3">
          <select
            value={selectedVertical}
            onChange={(e) => setSelectedVertical(e.target.value)}
            className="w-full py-1.5 px-3 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl text-[#141E1A]"
          >
            <option value="all">All verticals</option>
            {ACTIVE_VERTICAL_SLUGS.map((slug) => (
              <option key={slug} value={slug}>
                {resolveCategoryDisplayName(slug, categories)}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={selectedCityArea}
            onChange={(e) => setSelectedCityArea(e.target.value)}
            className="w-full py-1.5 px-3 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl text-[#141E1A]"
          >
            <option value="all">All areas</option>
            {cityAreas.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={onlineFilter}
            onChange={(e) => setOnlineFilter(e.target.value as 'all' | 'online' | 'offline')}
            className="w-full py-1.5 px-3 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl text-[#141E1A]"
          >
            <option value="all">Any availability</option>
            <option value="online">Online only</option>
            <option value="offline">Offline only</option>
          </select>
        </div>
      </div>

      {/* Providers Table */}
      <div className="bg-white rounded-2xl border border-[#DDE2D8] shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4">Technician</th>
                <th className="py-3 px-4">Phone & CNIC</th>
                <th className="py-3 px-4">Verticals & Exp</th>
                <th className="py-3 px-4">Area & Availability</th>
                <th className="py-3 px-4">Track Record</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2EA]">
              {loading && providers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#52605A]">
                    Loading provider records...
                  </td>
                </tr>
              ) : filteredProviders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#52605A]">
                    No service providers match your filters.
                  </td>
                </tr>
              ) : (
                filteredProviders.map((provider: ServiceProvider) => (
                  <tr
                    key={provider.id}
                    onClick={() => setActiveProviderId(provider.id)}
                    className={`hover:bg-[#F9FAF6] transition-colors cursor-pointer ${
                      provider.status === 'pending' ? 'bg-amber-50/25' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#141E1A]">{provider.full_name}</div>
                      <div className="font-mono text-[10px] text-[#78867F]">
                        {provider.id.slice(0, 8)}
                        {provider.business_name ? ` · ${provider.business_name}` : ''}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono">
                      <div className="font-semibold text-[#141E1A] flex items-center gap-1">
                        <Phone className="w-3 h-3 text-[#708078]" />
                        <span>{provider.phone || '—'}</span>
                      </div>
                      <div className="text-[11px] text-[#52605A] mt-0.5">
                        {provider.cnic_number || 'CNIC missing'}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {provider.service_categories.length > 0 ? (
                          provider.service_categories.map((cat) => (
                            <span
                              key={cat}
                              className="px-2 py-0.5 rounded bg-[#EEF4F0] text-[#183E34] border border-[#D4DFD5] text-[10px] font-semibold"
                            >
                              {resolveCategoryDisplayName(cat, categories)}
                            </span>
                          ))
                        ) : (
                          <span className="text-[#78867F] italic">None listed</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#52605A] mt-1">
                        {provider.years_of_experience ? `${provider.years_of_experience} exp` : 'Exp unset'} ·{' '}
                        {provider.payout_method || 'Payout unset'}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-[#141E1A] font-medium">
                        <MapPin className="w-3 h-3 text-[#708078]" />
                        <span>{provider.city_area || provider.service_area || '—'}</span>
                      </div>
                      <div className="mt-1">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                            provider.is_online ? 'text-[#183E34]' : 'text-[#78867F]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              provider.is_online ? 'bg-emerald-600' : 'bg-[#A0ABA5]'
                            }`}
                          />
                          {provider.is_online ? 'Online' : 'Offline'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono tabular-nums">
                      <div className="text-[#141E1A] font-semibold">
                        {provider.total_jobs} jobs
                      </div>
                      <div className="text-[11px] text-[#52605A] flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                        <span>{provider.avg_rating !== null ? provider.avg_rating.toFixed(1) : 'No ratings'}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <StatusBadge status={provider.status} />
                      {(provider.status === 'rejected' || provider.status === 'suspended') && provider.rejection_reason && (
                        <div className="text-[10px] text-rose-700 mt-1 line-clamp-1 max-w-[160px]">
                          {provider.rejection_reason}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveProviderId(provider.id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#183E34] bg-[#F4F7F3] hover:bg-[#E7EFE8] border border-[#D4DFD5] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Review</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeProvider && (
        <ProviderDetailModal
          provider={activeProvider}
          onClose={() => setActiveProviderId(null)}
        />
      )}
    </div>
  );
};

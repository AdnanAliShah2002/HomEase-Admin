import React, { useState, useMemo } from 'react';
import { Search, Eye, AlertTriangle, MapPin } from 'lucide-react';
import { BookingType, Job, JobStatus } from '../../types';
import { useData } from '../../context/DataContext';
import {
  ACTIVE_VERTICAL_SLUGS,
  JOB_STATUS_ORDER,
  formatBookingTypeLabel,
  formatCurrencyPkr,
  formatJobStatusLabel,
  formatRelativeAge,
  isJobDelayed,
  needsQuoteApproval,
  normalizeCategorySlug,
  resolveCategoryDisplayName,
} from '../../lib/domain';
import { StatusBadge } from '../common/StatusBadge';
import { JobDetailModal } from './JobDetailModal';

interface JobMonitoringViewProps {
  initialSelectedJob?: Job | null;
}

export const JobMonitoringView: React.FC<JobMonitoringViewProps> = ({
  initialSelectedJob = null,
}) => {
  const { jobs, categories, loading } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<JobStatus | 'all'>('all');
  const [selectedVertical, setSelectedVertical] = useState<string>('all');
  const [selectedBookingType, setSelectedBookingType] = useState<BookingType | 'all'>('all');
  const [selectedCityArea, setSelectedCityArea] = useState<string>('all');
  const [onlyDelayed, setOnlyDelayed] = useState(false);
  const [activeJobId, setActiveJobId] = useState<string | null>(initialSelectedJob?.id ?? null);

  const activeJob = useMemo(
    () => (activeJobId ? jobs.find((j) => j.id === activeJobId) ?? initialSelectedJob ?? null : null),
    [activeJobId, initialSelectedJob, jobs]
  );

  const cityAreas = useMemo(
    () => Array.from(new Set(jobs.map((j) => j.city_area).filter(Boolean))).sort(),
    [jobs]
  );

  const delayedCount = useMemo(() => jobs.filter((j) => isJobDelayed(j)).length, [jobs]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (selectedStatus !== 'all' && job.status !== selectedStatus) return false;
      if (selectedBookingType !== 'all' && job.booking_type !== selectedBookingType) return false;

      if (selectedVertical !== 'all') {
        const jobSlug = normalizeCategorySlug(job.category_id || job.category);
        if (selectedVertical === 'legacy') {
          if ((ACTIVE_VERTICAL_SLUGS as readonly string[]).includes(jobSlug)) return false;
        } else if (jobSlug !== selectedVertical) {
          return false;
        }
      }

      if (
        selectedCityArea !== 'all' &&
        job.city_area.toLowerCase() !== selectedCityArea.toLowerCase()
      ) {
        return false;
      }

      if (onlyDelayed && !isJobDelayed(job)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          job.id.toLowerCase().includes(q) ||
          job.service_title.toLowerCase().includes(q) ||
          job.customer_name.toLowerCase().includes(q) ||
          job.customer_phone.toLowerCase().includes(q) ||
          (job.provider_name?.toLowerCase().includes(q) ?? false) ||
          job.city_area.toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });
  }, [
    jobs,
    onlyDelayed,
    searchQuery,
    selectedBookingType,
    selectedCityArea,
    selectedStatus,
    selectedVertical,
  ]);

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h2 className="text-lg font-bold text-[#141E1A] tracking-tight">
            Service Requests
          </h2>
          {delayedCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{delayedCount} delayed</span>
            </span>
          )}
        </div>
        <div className="text-xs text-[#52605A] font-medium tabular-nums">
          Showing <strong className="text-[#141E1A]">{filteredJobs.length}</strong> of {jobs.length}
        </div>
      </div>

      {/* Authoritative 8-status filter strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedStatus('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            selectedStatus === 'all'
              ? 'bg-[#183E34] text-white'
              : 'bg-white border border-[#DDE2D8] text-[#52605A] hover:text-[#141E1A]'
          }`}
        >
          All ({jobs.length})
        </button>
        {JOB_STATUS_ORDER.map((status) => {
          const count = jobs.filter((j) => j.status === status).length;
          const active = selectedStatus === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setSelectedStatus(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5 ${
                active
                  ? 'bg-[#183E34] text-white'
                  : 'bg-white border border-[#DDE2D8] text-[#52605A] hover:text-[#141E1A]'
              }`}
            >
              <span>{formatJobStatusLabel(status)}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                  active ? 'bg-white/20 text-white' : 'bg-[#F0F2EC] text-[#141E1A]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter Controls */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#DDE2D8] shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-[#708078] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search ID, service title, customer, technician, area..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#183E34]/20 focus:border-[#183E34]"
          />
        </div>

        <div className="lg:col-span-2">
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
            <option value="legacy">Historical legacy</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={selectedBookingType}
            onChange={(e) => setSelectedBookingType(e.target.value as BookingType | 'all')}
            className="w-full py-1.5 px-3 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl text-[#141E1A]"
          >
            <option value="all">All booking modes</option>
            <option value="instant">Instant Fixed</option>
            <option value="diagnostic">Diagnostic Visit</option>
            <option value="custom_quote">Custom Quote</option>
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

        <div className="lg:col-span-2 flex items-center">
          <label className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50/70 text-xs font-semibold text-amber-950 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyDelayed}
              onChange={(e) => setOnlyDelayed(e.target.checked)}
              className="w-3.5 h-3.5 accent-[#183E34]"
            />
            <span>Delayed only</span>
          </label>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#DDE2D8] shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4">Request</th>
                <th className="py-3 px-4">Vertical & Mode</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Technician</th>
                <th className="py-3 px-4">Offers</th>
                <th className="py-3 px-4">Budget / Quote / Agreed</th>
                <th className="py-3 px-4">Lifecycle</th>
                <th className="py-3 px-4">Updated</th>
                <th className="py-3 px-4 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2EA]">
              {loading && jobs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs text-[#52605A]">
                    Loading authoritative service requests...
                  </td>
                </tr>
              ) : filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-xs text-[#52605A]">
                    No service requests match the current filters.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => {
                  const delayed = isJobDelayed(job);
                  const quotePending = needsQuoteApproval(job);
                  return (
                    <tr
                      key={job.id}
                      onClick={() => setActiveJobId(job.id)}
                      className={`hover:bg-[#F9FAF6] transition-colors cursor-pointer ${
                        delayed ? 'bg-amber-50/30' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[10px] font-semibold text-[#183E34] bg-[#EEF4F0] px-1.5 py-0.5 rounded border border-[#D4DFD5]">
                            {job.id.slice(0, 8)}
                          </span>
                          {delayed && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200">
                              DELAYED
                            </span>
                          )}
                          {quotePending && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-100 text-violet-900 border border-violet-200">
                              QUOTE PENDING
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-[#141E1A] mt-1 line-clamp-1 max-w-[220px]">
                          {job.service_title}
                        </div>
                        <div className="text-[11px] text-[#52605A] flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate max-w-[180px]">{job.city_area || '—'}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#141E1A]">
                          {resolveCategoryDisplayName(job.category_id || job.category, categories)}
                        </div>
                        <div className="text-[10px] text-[#5C7C6B] font-semibold mt-0.5">
                          {formatBookingTypeLabel(job.booking_type)}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#141E1A]">{job.customer_name}</div>
                        <div className="font-mono text-[11px] text-[#52605A]">
                          {job.customer_phone || '—'}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        {job.provider_name ? (
                          <>
                            <div className="font-semibold text-[#141E1A]">{job.provider_name}</div>
                            <div className="font-mono text-[11px] text-[#52605A]">
                              {job.provider_phone || '—'}
                            </div>
                          </>
                        ) : (
                          <span className="text-[#78867F] italic">Unassigned</span>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono tabular-nums text-[#141E1A]">
                        {job.offers_count}
                      </td>

                      <td className="py-3 px-4 font-mono tabular-nums space-y-0.5">
                        <div className="text-[11px] text-[#52605A]">
                          Budget: {formatCurrencyPkr(job.budget_rs)}
                        </div>
                        {job.quoted_repair_price_rs ? (
                          <div className="text-[11px] text-violet-900 font-semibold">
                            Quote: {formatCurrencyPkr(job.quoted_repair_price_rs)}
                            {job.quote_approved_at ? ' ✓' : ' (pending)'}
                          </div>
                        ) : null}
                        {job.agreed_price_rs > 0 && (
                          <div className="font-bold text-[#183E34]">
                            Agreed: {formatCurrencyPkr(job.agreed_price_rs)}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <StatusBadge
                          status={job.status}
                          pulse={
                            job.status === 'in_progress' ||
                            job.status === 'on_the_way' ||
                            job.status === 'arrived'
                          }
                        />
                      </td>

                      <td className="py-3 px-4 text-[11px] text-[#52605A] font-mono">
                        {formatRelativeAge(job.status_updated_at || job.created_at)}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveJobId(job.id);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#183E34] bg-[#F4F7F3] hover:bg-[#E7EFE8] border border-[#D4DFD5] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeJob && <JobDetailModal job={activeJob} onClose={() => setActiveJobId(null)} />}
    </div>
  );
};

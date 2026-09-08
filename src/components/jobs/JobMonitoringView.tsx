import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Eye,
  AlertTriangle,
  Briefcase,
  Clock,
  MapPin,
  Phone,
  User,
  CheckCircle2,
} from 'lucide-react';
import { Job, JobStatus } from '../../types';
import { useData } from '../../context/DataContext';
import { StatusBadge } from '../common/StatusBadge';
import { JobDetailModal } from './JobDetailModal';

export const JobMonitoringView: React.FC = () => {
  const { jobs, categories } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<JobStatus | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [onlyStuck, setOnlyStuck] = useState(false);
  const [activeJob, setActiveJob] = useState<Job | null>(null);

  // Available cities
  const cities = useMemo(() => {
    return Array.from(new Set(jobs.map((j) => j.city).filter(Boolean))).sort();
  }, [jobs]);

  // Check 24 hours threshold for stuck searching jobs
  const twentyFourHoursAgo = useMemo(() => {
    return Date.now() - 24 * 60 * 60 * 1000;
  }, []);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      // Status filter
      if (selectedStatus !== 'all' && job.status !== selectedStatus) {
        return false;
      }

      // Category filter
      if (
        selectedCategory !== 'all' &&
        job.category_id !== selectedCategory &&
        job.category_name !== selectedCategory
      ) {
        return false;
      }

      // City filter
      if (selectedCity !== 'all' && job.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }

      // Only stuck filter
      if (onlyStuck) {
        const isStuck =
          job.status === 'searching' &&
          new Date(job.created_at).getTime() < twentyFourHoursAgo;
        if (!isStuck) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesId = job.id.toLowerCase().includes(q);
        const matchesTitle = job.title.toLowerCase().includes(q);
        const matchesCustomer = job.customer_name.toLowerCase().includes(q);
        const matchesProvider = job.provider_name?.toLowerCase().includes(q) || false;
        const matchesCity = job.city.toLowerCase().includes(q);
        if (!matchesId && !matchesTitle && !matchesCustomer && !matchesProvider && !matchesCity) {
          return false;
        }
      }

      return true;
    });
  }, [jobs, selectedStatus, selectedCategory, selectedCity, onlyStuck, searchQuery, twentyFourHoursAgo]);

  const stuckCount = jobs.filter(
    (j) => j.status === 'searching' && new Date(j.created_at).getTime() < twentyFourHoursAgo
  ).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Job Monitoring & Dispatch Telemetry</span>
            {stuckCount > 0 && (
              <span className="bg-rose-100 text-rose-800 text-xs px-2.5 py-0.5 rounded-full border border-rose-300 font-bold flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                {stuckCount} Stuck in Searching
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor real-time customer bookings, provider offers, match latency, and track disputes or stuck requests.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">
            Showing <strong className="text-slate-900">{filteredJobs.length}</strong> of {jobs.length} jobs
          </span>
        </div>
      </div>

      {/* Filter Tabs (Job Status) */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        {[
          { id: 'all', label: 'All Jobs' },
          { id: 'searching', label: 'Searching Provider', badge: jobs.filter((j) => j.status === 'searching').length },
          { id: 'accepted', label: 'Accepted', badge: jobs.filter((j) => j.status === 'accepted').length },
          { id: 'in_progress', label: 'In Progress', badge: jobs.filter((j) => j.status === 'in_progress').length },
          { id: 'awaiting_confirmation', label: 'Awaiting Confirm', badge: jobs.filter((j) => j.status === 'awaiting_confirmation').length },
          { id: 'completed', label: 'Completed', badge: jobs.filter((j) => j.status === 'completed').length },
          { id: 'cancelled', label: 'Cancelled', badge: jobs.filter((j) => j.status === 'cancelled').length },
        ].map((tab) => {
          const isActive = selectedStatus === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSelectedStatus(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                isActive
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Filter Controls Row */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by Job ID, customer, provider..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600 placeholder:text-slate-400"
          />
        </div>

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

        <div className="lg:col-span-3 flex items-center">
          <label className="flex items-center gap-2 text-xs font-semibold text-rose-800 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200 cursor-pointer w-full">
            <input
              type="checkbox"
              checked={onlyStuck}
              onChange={(e) => setOnlyStuck(e.target.checked)}
              className="w-4 h-4 text-rose-600 rounded border-rose-300 focus:ring-rose-500"
            />
            <span>Filter Stuck in Searching (&gt;24h)</span>
          </label>
        </div>
      </div>

      {/* Jobs Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4">Job Reference & Title</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Matched Provider</th>
                <th className="py-3 px-4">Offers</th>
                <th className="py-3 px-4">Customer Asking</th>
                <th className="py-3 px-4">Final Price</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500 text-xs">
                    No jobs found matching your filters.
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => {
                  const isStuck =
                    job.status === 'searching' &&
                    new Date(job.created_at).getTime() < twentyFourHoursAgo;

                  return (
                    <tr
                      key={job.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isStuck ? 'bg-amber-50/30' : ''
                      }`}
                    >
                      {/* Reference & Title */}
                      <td className="py-3 px-4">
                        <div
                          className="cursor-pointer group"
                          onClick={() => setActiveJob(job)}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                              {job.id}
                            </span>
                            {isStuck && (
                              <span className="bg-rose-100 text-rose-800 font-bold text-[9px] px-1 py-0.2 rounded border border-rose-300">
                                STUCK
                              </span>
                            )}
                          </div>
                          <div className="font-bold text-slate-900 group-hover:text-teal-700 transition-colors mt-0.5 line-clamp-1 max-w-[200px]">
                            {job.title}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5" />
                            <span>{job.city}</span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3 px-4 font-semibold text-slate-700 text-[11px]">
                        {job.category_name}
                      </td>

                      {/* Customer */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">
                          {job.customer_name}
                        </div>
                        <div className="font-mono text-[10px] text-slate-500">
                          {job.customer_phone}
                        </div>
                      </td>

                      {/* Matched Provider */}
                      <td className="py-3 px-4">
                        {job.provider_name ? (
                          <div>
                            <div className="font-bold text-slate-900">
                              {job.provider_name}
                            </div>
                            <div className="font-mono text-[10px] text-slate-500">
                              {job.provider_phone}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">
                            None matched yet
                          </span>
                        )}
                      </td>

                      {/* Offers */}
                      <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                        {job.offers_count} {job.offers_count === 1 ? 'quote' : 'quotes'}
                      </td>

                      {/* Customer Asking Price */}
                      <td className="py-3 px-4">
                        {job.customer_asking_price ? (
                          <span className="font-mono text-slate-700 font-medium">
                            PKR {job.customer_asking_price.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">—</span>
                        )}
                      </td>

                      {/* Final Price */}
                      <td className="py-3 px-4">
                        {job.final_price ? (
                          <span className="font-mono font-bold text-teal-900">
                            PKR {job.final_price.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">—</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <StatusBadge status={job.status} size="sm" pulse={job.status === 'in_progress'} />
                      </td>

                      {/* Created Date */}
                      <td className="py-3 px-4 text-slate-600 text-[11px]">
                        <div>
                          {new Date(job.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(job.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setActiveJob(job)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md border border-slate-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                          <span>View Detail</span>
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

      {/* Detail Drawer Modal */}
      {activeJob && (
        <JobDetailModal job={activeJob} onClose={() => setActiveJob(null)} />
      )}
    </div>
  );
};

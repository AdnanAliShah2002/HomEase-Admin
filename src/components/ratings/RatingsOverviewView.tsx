import React, { useState, useMemo } from 'react';
import { Star, Search, Filter, AlertTriangle, MessageSquare, Briefcase, User } from 'lucide-react';
import { JobRating } from '../../types';
import { useData } from '../../context/DataContext';

export const RatingsOverviewView: React.FC = () => {
  const { ratings } = useData();

  const [starFilter, setStarFilter] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Rating distribution calculation
  const stats = useMemo(() => {
    if (ratings.length === 0) return { avg: 0, total: 0, dist: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
    const sum = ratings.reduce((acc, r) => acc + r.rating, 0);
    const avg = sum / ratings.length;
    const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    ratings.forEach((r) => {
      const star = Math.min(5, Math.max(1, Math.round(r.rating)));
      dist[star] = (dist[star] || 0) + 1;
    });
    return { avg: avg.toFixed(1), total: ratings.length, dist };
  }, [ratings]);

  const filteredRatings = useMemo(() => {
    return ratings.filter((r) => {
      if (starFilter !== 'all' && r.rating !== starFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesProvider = r.provider_name.toLowerCase().includes(q);
        const matchesCustomer = r.customer_name.toLowerCase().includes(q);
        const matchesJob = r.job_title?.toLowerCase().includes(q) || false;
        const matchesJobId = r.job_id.toLowerCase().includes(q);
        const matchesReview = r.review?.toLowerCase().includes(q) || false;
        if (!matchesProvider && !matchesCustomer && !matchesJob && !matchesJobId && !matchesReview) {
          return false;
        }
      }

      return true;
    });
  }, [ratings, starFilter, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Customer Feedback & Ratings Overview
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor verified client satisfaction scores, provider review quality, and spot service discrepancies early.
          </p>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Total Reviews: <strong className="text-slate-900">{ratings.length}</strong>
        </div>
      </div>

      {/* Aggregate Score & Distribution Banner */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Overall Average */}
        <div className="md:col-span-4 flex items-center gap-4 border-b md:border-b-0 md:border-r border-slate-200 pb-4 md:pb-0 md:pr-6">
          <div className="w-16 h-16 rounded-xl bg-amber-50 border border-amber-200 flex flex-col items-center justify-center text-amber-900 shrink-0">
            <span className="text-2xl font-black">{stats.avg}</span>
            <span className="text-[10px] text-amber-700 font-bold">out of 5</span>
          </div>
          <div>
            <div className="flex items-center gap-1 text-amber-500">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    s <= Math.round(Number(stats.avg))
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Based on <strong>{stats.total}</strong> authentic post-job reviews
            </p>
          </div>
        </div>

        {/* Breakdown bars */}
        <div className="md:col-span-8 space-y-1.5">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = (stats.dist as any)[stars] || 0;
            const pct = stats.total > 0 ? (count / stats.total) * 100 : 0;
            return (
              <div key={stars} className="flex items-center gap-2 text-xs">
                <span className="w-12 font-medium text-slate-700 flex items-center gap-1">
                  {stars} <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                </span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      stars >= 4 ? 'bg-amber-400' : stars === 3 ? 'bg-amber-300' : 'bg-rose-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono text-[11px] text-slate-500">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Star Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
          {[
            { label: 'All Ratings', value: 'all' },
            { label: '5 Stars', value: 5 },
            { label: '4 Stars', value: 4 },
            { label: '3 Stars', value: 3 },
            { label: '1–2 Stars', value: 2 },
          ].map((tab) => {
            const isActive = starFilter === tab.value;
            return (
              <button
                key={tab.label}
                onClick={() => setStarFilter(tab.value as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search reviews, customer, provider..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
          />
        </div>
      </div>

      {/* Ratings List / Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4">Rating Score</th>
                <th className="py-3 px-4">Job & Category</th>
                <th className="py-3 px-4">Provider Evaluated</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Customer Review Comment</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRatings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 text-xs">
                    No customer ratings found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredRatings.map((rating) => {
                  const isNegative = rating.rating <= 2;
                  return (
                    <tr
                      key={rating.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isNegative ? 'bg-rose-50/20' : ''
                      }`}
                    >
                      {/* Rating Score */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1 text-amber-500 font-bold">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < rating.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-200'
                              }`}
                            />
                          ))}
                          <span className="ml-1 text-slate-900 font-mono text-xs font-extrabold">
                            {rating.rating}.0
                          </span>
                        </div>
                      </td>

                      {/* Job & Category */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 line-clamp-1 max-w-[200px]">
                          {rating.job_title}
                        </div>
                        <div className="font-mono text-[10px] text-teal-800 font-bold mt-0.5">
                          Job: {rating.job_id}
                        </div>
                      </td>

                      {/* Provider */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1">
                          <Briefcase className="w-3 h-3 text-slate-400" />
                          {rating.provider_name}
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-400" />
                          {rating.customer_name}
                        </div>
                      </td>

                      {/* Customer Review Comment */}
                      <td className="py-3 px-4 max-w-sm">
                        {rating.review ? (
                          <p className="text-slate-800 italic leading-relaxed text-[11px]">
                            "{rating.review}"
                          </p>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">
                            No written comment provided
                          </span>
                        )}
                        {isNegative && (
                          <div className="flex items-center gap-1 text-[10px] text-rose-700 font-bold mt-1">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Low Satisfaction Flag</span>
                          </div>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 text-right text-slate-500 font-mono text-[11px]">
                        {new Date(rating.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

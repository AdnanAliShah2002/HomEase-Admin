import React from 'react';
import {
  X,
  Clock,
  User,
  Phone,
  MapPin,
  CheckCircle2,
  DollarSign,
  Star,
  AlertTriangle,
  FileText,
  Briefcase,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { Job } from '../../types';
import { StatusBadge } from '../common/StatusBadge';

interface JobDetailModalProps {
  job: Job;
  onClose: () => void;
}

export const JobDetailModal: React.FC<JobDetailModalProps> = ({ job, onClose }) => {
  // Check if job is stuck in searching
  const isStuck =
    job.status === 'searching' &&
    Date.now() - new Date(job.created_at).getTime() > 24 * 60 * 60 * 1000;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs font-bold text-teal-400 bg-teal-950/80 px-2 py-0.5 rounded border border-teal-800">
                {job.id}
              </span>
              <h2 className="text-sm font-bold tracking-tight">{job.title}</h2>
              <StatusBadge status={job.status} size="sm" />
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {job.category_name} • {job.city}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-5 text-xs">
          {/* Stuck job warning banner */}
          {isStuck && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg flex items-start gap-2.5 text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Stuck Job Warning: </span>
                This request has been in "Searching Provider" status for over 24 hours without any accepted offer. Consider dispatching a concierge call or notifying top providers in {job.city}.
              </div>
            </div>
          )}

          {/* Description & Location */}
          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Job Description & Location
            </span>
            <p className="text-slate-800 leading-relaxed text-xs">
              {job.description}
            </p>
            <div className="pt-2 border-t border-slate-200 flex items-center gap-1.5 text-slate-600 font-medium">
              <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span>{job.address}, {job.city}</span>
            </div>
          </div>

          {/* Customer and Provider Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Customer Details */}
            <div className="bg-white p-4 rounded-lg border border-slate-200">
              <div className="flex items-center gap-1.5 text-slate-500 font-bold uppercase text-[10px] mb-2">
                <User className="w-3.5 h-3.5 text-teal-600" />
                <span>Customer Account</span>
              </div>
              <div className="font-bold text-slate-900 text-sm">
                {job.customer_name}
              </div>
              <div className="font-mono text-slate-600 flex items-center gap-1 mt-1 font-bold">
                <Phone className="w-3 h-3 text-slate-400" />
                {job.customer_phone}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-mono">
                ID: {job.customer_id}
              </div>
            </div>

            {/* Matched Provider Details */}
            <div className="bg-white p-4 rounded-lg border border-slate-200">
              <div className="flex items-center gap-1.5 text-slate-500 font-bold uppercase text-[10px] mb-2">
                <Briefcase className="w-3.5 h-3.5 text-teal-600" />
                <span>Matched Provider</span>
              </div>
              {job.provider_name ? (
                <>
                  <div className="font-bold text-slate-900 text-sm">
                    {job.provider_name}
                  </div>
                  <div className="font-mono text-slate-600 flex items-center gap-1 mt-1 font-bold">
                    <Phone className="w-3 h-3 text-slate-400" />
                    {job.provider_phone || 'Phone on file'}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 font-mono">
                    ID: {job.provider_id}
                  </div>
                </>
              ) : (
                <div className="py-2 text-slate-400 italic">
                  No provider matched yet. Job is open for bidding.
                </div>
              )}
            </div>
          </div>

          {/* Pricing & Agreed Amount */}
          <div className="bg-teal-50/50 p-4 rounded-lg border border-teal-100 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Customer Asking Price
              </span>
              <div className="text-lg font-bold text-slate-800 font-mono mt-0.5">
                {job.customer_asking_price ? `PKR ${job.customer_asking_price.toLocaleString()}` : 'Not Specified'}
              </div>
            </div>
            <div>
              <span className="text-[10px] font-bold text-teal-800 uppercase tracking-wider block">
                Final Agreed Service Price
              </span>
              <div className="text-xl font-extrabold text-teal-950 font-mono mt-0.5">
                {job.final_price ? `PKR ${job.final_price.toLocaleString()}` : 'Awaiting Quote / Acceptance'}
              </div>
            </div>
            {job.rating && (
              <div className="text-left sm:text-right">
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">
                  Customer Rating
                </span>
                <div className="flex items-center sm:justify-end gap-1 mt-0.5 text-amber-600 font-bold text-sm">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  <span>{job.rating} / 5</span>
                </div>
              </div>
            )}
          </div>

          {/* Lifecycle Timestamps */}
          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-2">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Lifecycle Timestamps
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <span className="text-slate-400 block">Created</span>
                <span className="font-mono font-medium text-slate-800">
                  {new Date(job.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Accepted</span>
                <span className="font-mono font-medium text-slate-800">
                  {job.accepted_at ? new Date(job.accepted_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Started</span>
                <span className="font-mono font-medium text-slate-800">
                  {job.started_at ? new Date(job.started_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Completed</span>
                <span className="font-mono font-medium text-slate-800">
                  {job.completed_at ? new Date(job.completed_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Job Offers History Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Submitted Provider Quotes & Offers ({job.offers?.length || 0})
              </span>
              <span className="text-[10px] text-slate-400">table: job_offers</span>
            </div>

            {job.offers && job.offers.length > 0 ? (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[10px] font-bold uppercase">
                    <tr>
                      <th className="py-2 px-3">Provider</th>
                      <th className="py-2 px-3">Offered Price</th>
                      <th className="py-2 px-3">Provider Notes</th>
                      <th className="py-2 px-3">Time</th>
                      <th className="py-2 px-3 text-right">Offer Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {job.offers.map((offer) => (
                      <tr key={offer.id} className="hover:bg-slate-50">
                        <td className="py-2 px-3 font-semibold text-slate-900">
                          {offer.provider_name}
                          <div className="text-[10px] text-slate-400 font-mono">{offer.provider_phone}</div>
                        </td>
                        <td className="py-2 px-3 font-mono font-bold text-teal-900">
                          PKR {offer.offer_price.toLocaleString()}
                        </td>
                        <td className="py-2 px-3 text-slate-600 italic">
                          "{offer.notes}"
                        </td>
                        <td className="py-2 px-3 text-slate-400 font-mono text-[10px]">
                          {new Date(offer.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              offer.status === 'accepted'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {offer.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-4 text-center text-slate-400 border border-dashed border-slate-200 rounded-lg">
                No offers recorded yet in <code className="font-mono text-[10px]">job_offers</code> for this job.
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-100 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

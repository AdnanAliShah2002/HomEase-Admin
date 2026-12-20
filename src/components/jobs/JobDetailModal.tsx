import React from 'react';
import {
  X,
  User,
  Phone,
  MapPin,
  AlertTriangle,
  Briefcase,
  ShieldAlert,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { Job } from '../../types';
import { useData } from '../../context/DataContext';
import {
  formatBookingTypeLabel,
  formatCurrencyPkr,
  isJobDelayed,
  needsQuoteApproval,
  resolveCategoryDisplayName,
} from '../../lib/domain';
import { StatusBadge } from '../common/StatusBadge';

interface JobDetailModalProps {
  job: Job;
  onClose: () => void;
}

export const JobDetailModal: React.FC<JobDetailModalProps> = ({ job, onClose }) => {
  const { categories, jobDisputes, issueReports } = useData();
  const delayed = isJobDelayed(job);
  const quotePending = needsQuoteApproval(job);

  const relatedDisputes = jobDisputes.filter((d) => d.job_id === job.id);
  const relatedIssues = issueReports.filter((i) => i.job_id === job.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141E1A]/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#DDE2D8] w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#183E34] text-white flex items-center justify-between border-b border-[#235246]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[11px] font-bold bg-white/15 px-2 py-0.5 rounded">
                {job.id}
              </span>
              <StatusBadge status={job.status} size="sm" />
              <StatusBadge status={job.booking_type} size="sm" />
            </div>
            <h2 className="text-base font-bold mt-1.5 truncate">{job.service_title}</h2>
            <p className="text-xs text-[#C2D4CB]">
              {resolveCategoryDisplayName(job.category_id || job.category, categories)} ·{' '}
              {job.city_area || 'Area unspecified'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#C2D4CB] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-5 text-xs">
          {delayed && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Delayed Request</div>
                <p className="mt-0.5 leading-relaxed">
                  No lifecycle progression since{' '}
                  {new Date(job.status_updated_at || job.created_at).toLocaleString()}.
                </p>
              </div>
            </div>
          )}

          {quotePending && (
            <div className="p-3.5 rounded-xl bg-violet-50 border border-violet-200 flex items-start gap-2.5 text-violet-950">
              <Clock className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Customer-Controlled Quote Approval Pending</div>
                <p className="mt-0.5 leading-relaxed">
                  Assigned technician submitted a repair quotation of{' '}
                  <strong className="font-mono">
                    {formatCurrencyPkr(job.quoted_repair_price_rs)}
                  </strong>
                  . Per HomEase policy, only the customer can authorize this quote via{' '}
                  <code className="font-mono text-[11px]">approve_job_quote_atomic</code>.
                </p>
              </div>
            </div>
          )}

          {/* Description & Address */}
          <div className="bg-[#F9FAF6] p-4 rounded-xl border border-[#DDE2D8] space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#52605A]">
                Service Scope & Location
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {job.dispatch_mode && (
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#E9F3EE] border border-[#BFD6CA] text-[#183E34]">
                    {job.dispatch_mode.replace(/_/g, ' ')}
                  </span>
                )}
                {job.is_safety_sensitive && (
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-rose-100 border border-rose-200 text-rose-900">
                    Safety-sensitive
                  </span>
                )}
                {job.urgency && (
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-white border border-[#DDE2D8] text-[#183E34]">
                    Urgency: {job.urgency}
                  </span>
                )}
              </div>
            </div>
            <p className="text-[#141E1A] leading-relaxed">
              {job.description || 'No problem description provided.'}
            </p>
            {job.prior_service_context && (
              <div className="text-[11px] bg-white p-2 rounded-lg border border-[#DDE2D8] text-[#183E34]">
                <strong>Prior Memory Context:</strong> {job.prior_service_context}
              </div>
            )}
            <div className="pt-2 border-t border-[#E4E8DF] grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#52605A]">
              <div className="flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#183E34] shrink-0 mt-0.5" />
                <span>
                  {job.full_address || 'Address missing'}
                  {job.city_area ? `, ${job.city_area}` : ''}
                </span>
              </div>
              <div className="space-y-0.5 sm:text-right">
                {job.asset_name && (
                  <div>
                    Asset: <strong className="text-[#141E1A]">{job.asset_name}</strong>
                  </div>
                )}
                {job.preferred_schedule && (
                  <div>
                    Schedule: <strong className="text-[#141E1A]">{job.preferred_schedule}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Participants */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-xl border border-[#DDE2D8]">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#52605A] mb-2">
                <User className="w-3.5 h-3.5 text-[#183E34]" />
                <span>Customer</span>
              </div>
              <div className="text-sm font-bold text-[#141E1A]">{job.customer_name}</div>
              <div className="font-mono text-[#52605A] flex items-center gap-1 mt-1">
                <Phone className="w-3 h-3" />
                <span>{job.customer_phone || '—'}</span>
              </div>
              <div className="font-mono text-[10px] text-[#78867F] mt-1">
                {job.customer_id || 'No customer UUID'}
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-[#DDE2D8]">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#52605A] mb-2">
                <Briefcase className="w-3.5 h-3.5 text-[#183E34]" />
                <span>Assigned Technician</span>
              </div>
              {job.provider_id ? (
                <>
                  <div className="text-sm font-bold text-[#141E1A]">
                    {job.provider_name || 'Assigned provider'}
                  </div>
                  <div className="font-mono text-[#52605A] flex items-center gap-1 mt-1">
                    <Phone className="w-3 h-3" />
                    <span>{job.provider_phone || '—'}</span>
                  </div>
                  <div className="font-mono text-[10px] text-[#78867F] mt-1">
                    {job.provider_id}
                  </div>
                </>
              ) : (
                <div className="py-2 text-[#78867F] italic">
                  No technician assigned yet.
                </div>
              )}
            </div>
          </div>

          {/* Authoritative Pricing & Quotation Block */}
          <div className="bg-[#F4F7F3] p-4 rounded-xl border border-[#D4DFD5] grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#52605A] block">
                Booking Mode
              </span>
              <span className="font-bold text-[#141E1A] mt-0.5 block">
                {formatBookingTypeLabel(job.booking_type)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#52605A] block">
                Customer Budget
              </span>
              <span className="font-mono font-bold text-[#141E1A] mt-0.5 block tabular-nums">
                {formatCurrencyPkr(job.budget_rs)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#52605A] block">
                Diagnostic / Quote
              </span>
              <span className="font-mono font-bold text-[#141E1A] mt-0.5 block tabular-nums">
                {job.quoted_repair_price_rs
                  ? `${formatCurrencyPkr(job.quoted_repair_price_rs)} (${
                      job.quote_approved_at ? 'Approved' : 'Pending'
                    })`
                  : job.diagnostic_fee_rs > 0
                  ? `Visit ${formatCurrencyPkr(job.diagnostic_fee_rs)}`
                  : '—'}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#183E34] block">
                Agreed Price
              </span>
              <span className="font-mono font-extrabold text-[#183E34] text-sm mt-0.5 block tabular-nums">
                {job.agreed_price_rs > 0 ? formatCurrencyPkr(job.agreed_price_rs) : '—'}
              </span>
            </div>
          </div>

          {job.quote_approved_at && (
            <div className="flex items-center gap-2 text-[11px] text-[#183E34] font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                Customer approved repair quote on{' '}
                {new Date(job.quote_approved_at).toLocaleString()}
              </span>
            </div>
          )}

          {job.status === 'cancelled' && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
              <div className="font-bold text-rose-900">
                Cancelled by {job.cancelled_by || 'unknown'}
                {job.cancelled_at ? ` · ${new Date(job.cancelled_at).toLocaleString()}` : ''}
              </div>
              <div className="text-rose-800">
                Reason: {job.cancellation_reason || 'No cancellation reason recorded'}
              </div>
            </div>
          )}

          {/* Timestamps */}
          <div className="bg-[#F9FAF6] p-4 rounded-xl border border-[#DDE2D8] grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
            <div>
              <span className="text-[#52605A] block">Created</span>
              <span className="font-mono font-semibold text-[#141E1A]">
                {new Date(job.created_at).toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-[#52605A] block">Last Status Update</span>
              <span className="font-mono font-semibold text-[#141E1A]">
                {job.status_updated_at ? new Date(job.status_updated_at).toLocaleString() : '—'}
              </span>
            </div>
            <div>
              <span className="text-[#52605A] block">Completed</span>
              <span className="font-mono font-semibold text-[#141E1A]">
                {job.completed_at ? new Date(job.completed_at).toLocaleString() : '—'}
              </span>
            </div>
          </div>

          {/* Job Offers */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#52605A]">
                Provider Offers ({job.offers.length})
              </span>
              <span className="font-mono text-[10px] text-[#78867F]">job_offers</span>
            </div>

            {job.offers.length === 0 ? (
              <div className="py-5 text-center text-[#6B7A73] border border-dashed border-[#DDE2D8] rounded-xl">
                No provider offers submitted for this request.
              </div>
            ) : (
              <div className="border border-[#DDE2D8] rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] text-[10px] font-bold uppercase">
                    <tr>
                      <th className="py-2 px-3">Provider</th>
                      <th className="py-2 px-3">Offer</th>
                      <th className="py-2 px-3">Counter</th>
                      <th className="py-2 px-3">Note</th>
                      <th className="py-2 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFF2EA]">
                    {job.offers.map((offer) => (
                      <tr key={offer.id}>
                        <td className="py-2 px-3">
                          <div className="font-semibold text-[#141E1A]">{offer.provider_name}</div>
                          <div className="font-mono text-[10px] text-[#52605A]">
                            {offer.provider_phone}
                          </div>
                        </td>
                        <td className="py-2 px-3 font-mono font-bold text-[#183E34]">
                          {formatCurrencyPkr(offer.offer_price_rs)}
                        </td>
                        <td className="py-2 px-3 font-mono text-[#52605A]">
                          {offer.counter_price_rs ? formatCurrencyPkr(offer.counter_price_rs) : '—'}
                        </td>
                        <td className="py-2 px-3 text-[#52605A] italic">
                          {offer.offer_note || '—'}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <StatusBadge status={offer.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Linked Exceptions */}
          {(relatedDisputes.length > 0 || relatedIssues.length > 0) && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-800">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Linked Exceptions ({relatedDisputes.length + relatedIssues.length})</span>
              </div>
              <div className="space-y-2">
                {relatedDisputes.map((d) => (
                  <div key={d.id} className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-rose-950">
                        {d.category} <span className="font-mono text-[10px]">(job_disputes)</span>
                      </div>
                      <p className="text-rose-900 mt-0.5">{d.description}</p>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>
                ))}
                {relatedIssues.map((i) => (
                  <div key={i.id} className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3">
                    <div>
                      <div className="font-bold text-amber-950">
                        {i.category} <span className="font-mono text-[10px]">(issue_reports)</span>
                      </div>
                      <p className="text-amber-900 mt-0.5">{i.description}</p>
                    </div>
                    <StatusBadge status={i.status} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-[#F9FAF6] border-t border-[#E4E8DF] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#141E1A] bg-white border border-[#CFD6C8] rounded-xl hover:bg-[#F5F6F1] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

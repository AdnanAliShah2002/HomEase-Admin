import React from 'react';
import { X, Phone, MapPin } from 'lucide-react';
import { Customer, Job } from '../../types';
import { useData } from '../../context/DataContext';
import {
  formatBookingTypeLabel,
  formatCurrencyPkr,
  resolveCategoryDisplayName,
} from '../../lib/domain';
import { StatusBadge } from '../common/StatusBadge';

interface CustomerHistoryModalProps {
  customer: Customer;
  onClose: () => void;
  onSelectJob?: (job: Job) => void;
}

export const CustomerHistoryModal: React.FC<CustomerHistoryModalProps> = ({
  customer,
  onClose,
  onSelectJob,
}) => {
  const { jobs, categories } = useData();
  const customerJobs = jobs.filter((j) => j.customer_id === customer.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141E1A]/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#DDE2D8] w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-[#183E34] text-white flex items-center justify-between border-b border-[#235246]">
          <div>
            <h2 className="text-base font-bold">{customer.full_name}</h2>
            <p className="text-[11px] font-mono text-[#C2D4CB] mt-0.5">
              {customer.id} · Joined {new Date(customer.created_at).toLocaleDateString()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#C2D4CB] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 bg-[#F9FAF6] border-b border-[#E4E8DF] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[11px] text-[#52605A] block">Phone</span>
            <span className="font-mono font-bold text-[#141E1A] flex items-center gap-1 mt-0.5">
              <Phone className="w-3 h-3 text-[#708078]" />
              {customer.phone || '—'}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#52605A] block">City</span>
            <span className="font-medium text-[#141E1A] flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-[#708078]" />
              {customer.city || '—'}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#52605A] block">Notification Channel</span>
            <span className="font-medium text-[#141E1A] block mt-0.5">
              {customer.notification_preference || '—'}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#52605A] block">Completed Spend</span>
            <span className="font-mono font-extrabold text-[#183E34] block mt-0.5 tabular-nums">
              {formatCurrencyPkr(customer.total_spent_rs)}
            </span>
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#52605A]">
              Authoritative Booking History ({customerJobs.length})
            </span>
            <span className="text-[11px] font-mono text-[#78867F]">jobs.customer_id</span>
          </div>

          {customerJobs.length === 0 ? (
            <div className="py-10 text-center text-[#6B7A73] border border-dashed border-[#DDE2D8] rounded-xl">
              No bookings recorded for this customer.
            </div>
          ) : (
            <div className="border border-[#DDE2D8] rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] text-[10px] font-bold uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Service Request</th>
                    <th className="py-2.5 px-3">Vertical & Mode</th>
                    <th className="py-2.5 px-3">Technician</th>
                    <th className="py-2.5 px-3">Agreed</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFF2EA]">
                  {customerJobs.map((job) => (
                    <tr
                      key={job.id}
                      onClick={() => onSelectJob?.(job)}
                      className={onSelectJob ? 'hover:bg-[#F9FAF6] cursor-pointer' : ''}
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-mono text-[10px] text-[#183E34] font-semibold">
                          {job.id.slice(0, 8)}
                        </div>
                        <div className="font-bold text-[#141E1A] line-clamp-1">
                          {job.service_title}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-[#141E1A] font-medium">
                          {resolveCategoryDisplayName(job.category_id || job.category, categories)}
                        </div>
                        <div className="text-[10px] text-[#5C7C6B]">
                          {formatBookingTypeLabel(job.booking_type)}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[#141E1A]">
                        {job.provider_name || <span className="text-[#78867F] italic">—</span>}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#183E34] tabular-nums">
                        {job.agreed_price_rs > 0 ? formatCurrencyPkr(job.agreed_price_rs) : '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusBadge status={job.status} />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[11px] text-[#52605A]">
                        {new Date(job.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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

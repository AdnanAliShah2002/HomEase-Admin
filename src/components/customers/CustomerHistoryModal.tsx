import React from 'react';
import { X, User, Phone, Mail, MapPin, Calendar, DollarSign, Briefcase } from 'lucide-react';
import { Customer, Job } from '../../types';
import { useData } from '../../context/DataContext';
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
  const { jobs } = useData();

  // Find all jobs booked by this customer
  const customerJobs = jobs.filter(
    (j) => j.customer_id === customer.id || j.customer_name === customer.full_name
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-teal-600 text-white flex items-center justify-center font-bold text-base">
              {customer.full_name.charAt(0)}
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">{customer.full_name}</h2>
              <p className="text-xs text-slate-400 font-mono">
                Customer ID: {customer.id} • Registered: {new Date(customer.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Customer Summary Bar */}
        <div className="p-5 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-slate-500 block text-[11px]">Contact Phone</span>
            <span className="font-bold text-slate-900 flex items-center gap-1 mt-0.5">
              <Phone className="w-3 h-3 text-slate-400" />
              {customer.phone}
            </span>
          </div>

          <div>
            <span className="text-slate-500 block text-[11px]">Email Address</span>
            <span className="font-medium text-slate-800 truncate block mt-0.5">
              {customer.email}
            </span>
          </div>

          <div>
            <span className="text-slate-500 block text-[11px]">City / Region</span>
            <span className="font-medium text-slate-800 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-slate-400" />
              {customer.city}
            </span>
          </div>

          <div>
            <span className="text-slate-500 block text-[11px]">Total Platform Spend</span>
            <span className="font-extrabold text-teal-900 font-mono text-sm block mt-0.5">
              PKR {customer.total_spent.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Booking History Table */}
        <div className="flex-1 p-6 overflow-y-auto space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Booking & Dispute Investigation History ({customerJobs.length})
            </span>
            <span className="text-[11px] text-slate-400">
              Cross-checked with jobs table
            </span>
          </div>

          {customerJobs.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
              No previous bookings recorded for this customer account.
            </div>
          ) : (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold">
                  <tr>
                    <th className="py-2.5 px-3">Job ID & Title</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Matched Provider</th>
                    <th className="py-2.5 px-3">Final Price</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customerJobs.map((job) => (
                    <tr key={job.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        <div className="font-mono text-[10px] text-teal-700 font-bold">{job.id}</div>
                        <div className="line-clamp-1">{job.title}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {job.category_name}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 font-medium">
                        {job.provider_name || <span className="text-slate-400 italic">None</span>}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-teal-900">
                        {job.final_price ? `PKR ${job.final_price.toLocaleString()}` : '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusBadge status={job.status} size="sm" />
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                        {new Date(job.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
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

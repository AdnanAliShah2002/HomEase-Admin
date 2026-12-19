import React, { useState, useMemo } from 'react';
import { Search, MapPin, Phone, Eye, CheckCircle2 } from 'lucide-react';
import { Customer, Job } from '../../types';
import { useData } from '../../context/DataContext';
import { formatCurrencyPkr } from '../../lib/domain';
import { CustomerHistoryModal } from './CustomerHistoryModal';

interface CustomerManagementViewProps {
  onSelectJob?: (job: Job) => void;
}

export const CustomerManagementView: React.FC<CustomerManagementViewProps> = ({
  onSelectJob,
}) => {
  const { customers, loading } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);

  const cities = useMemo(
    () =>
      Array.from(new Set(customers.map((c) => c.city).filter(Boolean) as string[])).sort(),
    [customers]
  );

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (selectedCity !== 'all' && (c.city || '').toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          c.full_name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          (c.city?.toLowerCase().includes(q) ?? false) ||
          c.id.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [customers, selectedCity, searchQuery]);

  return (
    <div className="space-y-5 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#141E1A] tracking-tight">Customers</h2>
          <p className="text-xs text-[#52605A]">
            Filtered strictly to <code className="font-mono text-[11px]">users.role = 'customer'</code>
          </p>
        </div>
        <div className="text-xs text-[#52605A] tabular-nums">
          Total customers: <strong className="text-[#141E1A]">{customers.length}</strong>
        </div>
      </div>

      <div className="bg-white p-3.5 rounded-2xl border border-[#DDE2D8] shadow-2xs grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-8 relative">
          <Search className="w-4 h-4 text-[#708078] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search customer name, phone, city, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#183E34]/20 focus:border-[#183E34]"
          />
        </div>

        <div className="sm:col-span-4">
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="w-full py-1.5 px-3 text-xs bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl text-[#141E1A]"
          >
            <option value="all">All cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#DDE2D8] shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Phone & Channel</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4">Bookings</th>
                <th className="py-3 px-4">Completed Spend</th>
                <th className="py-3 px-4 text-right">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2EA]">
              {loading && customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#52605A]">
                    Loading customer accounts...
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#52605A]">
                    No customer records match your filter.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    onClick={() => setActiveCustomer(customer)}
                    className="hover:bg-[#F9FAF6] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#141E1A] flex items-center gap-1.5">
                        <span>{customer.full_name}</span>
                        {customer.is_verified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#183E34]" />
                        )}
                      </div>
                      <div className="font-mono text-[10px] text-[#78867F]">
                        {customer.id.slice(0, 8)}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono">
                      <div className="font-semibold text-[#141E1A] flex items-center gap-1">
                        <Phone className="w-3 h-3 text-[#708078]" />
                        <span>{customer.phone || '—'}</span>
                      </div>
                      <div className="text-[10px] text-[#52605A] font-sans mt-0.5">
                        Notify: {customer.notification_preference || '—'}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-[#141E1A]">
                        <MapPin className="w-3 h-3 text-[#708078]" />
                        <span>{customer.city || '—'}</span>
                      </span>
                    </td>

                    <td className="py-3 px-4 text-[11px] font-mono text-[#52605A]">
                      {new Date(customer.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>

                    <td className="py-3 px-4 font-mono font-bold text-[#141E1A] tabular-nums">
                      {customer.total_jobs_booked}
                    </td>

                    <td className="py-3 px-4 font-mono font-bold text-[#183E34] tabular-nums">
                      {formatCurrencyPkr(customer.total_spent_rs)}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveCustomer(customer);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#183E34] bg-[#F4F7F3] hover:bg-[#E7EFE8] border border-[#D4DFD5] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Bookings</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeCustomer && (
        <CustomerHistoryModal
          customer={activeCustomer}
          onClose={() => setActiveCustomer(null)}
          onSelectJob={(job) => {
            setActiveCustomer(null);
            onSelectJob?.(job);
          }}
        />
      )}
    </div>
  );
};

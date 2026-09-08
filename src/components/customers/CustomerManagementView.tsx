import React, { useState, useMemo } from 'react';
import { Search, MapPin, Phone, Mail, Calendar, Eye, Users } from 'lucide-react';
import { Customer } from '../../types';
import { useData } from '../../context/DataContext';
import { CustomerHistoryModal } from './CustomerHistoryModal';

export const CustomerManagementView: React.FC = () => {
  const { customers } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);

  // Available cities
  const cities = useMemo(() => {
    return Array.from(new Set(customers.map((c) => c.city).filter(Boolean))).sort();
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (selectedCity !== 'all' && c.city.toLowerCase() !== selectedCity.toLowerCase()) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = c.full_name.toLowerCase().includes(q);
        const matchesPhone = c.phone.toLowerCase().includes(q);
        const matchesEmail = c.email.toLowerCase().includes(q);
        const matchesCity = c.city.toLowerCase().includes(q);
        if (!matchesName && !matchesPhone && !matchesEmail && !matchesCity) {
          return false;
        }
      }

      return true;
    });
  }, [customers, selectedCity, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Customer Accounts
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View-only customer directory for dispute resolution, booking investigation, and customer lifetime value audit.
          </p>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Total Customers: <strong className="text-slate-900">{customers.length}</strong>
        </div>
      </div>

      {/* Filter Row */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search customers by name, mobile phone, email, or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600 placeholder:text-slate-400"
          />
        </div>

        <div className="lg:col-span-4">
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="w-full py-1.5 px-3 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600 text-slate-700"
          >
            <option value="all">All Customer Cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-4">Mobile Phone</th>
                <th className="py-3 px-4">Email Address</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Registration Date</th>
                <th className="py-3 px-4">Total Bookings</th>
                <th className="py-3 px-4">Total Spent</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 text-xs">
                    No customers found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Name */}
                    <td className="py-3 px-4">
                      <div
                        className="font-bold text-slate-900 cursor-pointer hover:text-teal-700 transition-colors"
                        onClick={() => setActiveCustomer(customer)}
                      >
                        {customer.full_name}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {customer.id}
                      </div>
                    </td>

                    {/* Phone */}
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {customer.phone}
                      </span>
                    </td>

                    {/* Email */}
                    <td className="py-3 px-4 text-slate-600">
                      {customer.email}
                    </td>

                    {/* City */}
                    <td className="py-3 px-4">
                      <span className="flex items-center gap-1 font-medium text-slate-700">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {customer.city}
                      </span>
                    </td>

                    {/* Registration Date */}
                    <td className="py-3 px-4 text-slate-600 text-[11px]">
                      {new Date(customer.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>

                    {/* Total Bookings */}
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {customer.total_jobs_booked}
                    </td>

                    {/* Total Spent */}
                    <td className="py-3 px-4 font-mono font-extrabold text-teal-900">
                      PKR {customer.total_spent.toLocaleString()}
                    </td>

                    {/* Action */}
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setActiveCustomer(customer)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md border border-slate-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        <span>Job History</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Job History Modal */}
      {activeCustomer && (
        <CustomerHistoryModal
          customer={activeCustomer}
          onClose={() => setActiveCustomer(null)}
        />
      )}
    </div>
  );
};

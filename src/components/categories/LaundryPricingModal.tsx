import React, { useState } from 'react';
import { X } from 'lucide-react';
import { LaundryPricingItem } from '../../types';

interface LaundryPricingModalProps {
  item?: LaundryPricingItem | null;
  onSave: (data: Omit<LaundryPricingItem, 'id' | 'updated_at'>) => Promise<void>;
  onClose: () => void;
}

export const LaundryPricingModal: React.FC<LaundryPricingModalProps> = ({
  item,
  onSave,
  onClose,
}) => {
  const [suitType, setSuitType] = useState(item?.suit_type || '');
  const [serviceType, setServiceType] = useState<LaundryPricingItem['service_type']>(
    item?.service_type || 'wash_and_iron'
  );
  const [serviceName, setServiceName] = useState(item?.service_name || 'Wash & Iron');
  const [price, setPrice] = useState<number>(item?.price || 250);
  const [expressAddon, setExpressAddon] = useState<number>(item?.express_price_addon || 100);
  const [turnaroundHours, setTurnaroundHours] = useState<number>(item?.turnaround_hours || 24);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suitType.trim()) return;

    setSaving(true);
    await onSave({
      suit_type: suitType.trim(),
      service_type: serviceType,
      service_name: serviceName.trim(),
      price: Number(price),
      express_price_addon: Number(expressAddon),
      turnaround_hours: Number(turnaroundHours),
    });
    setSaving(false);
    onClose();
  };

  const handleServiceTypeChange = (st: LaundryPricingItem['service_type']) => {
    setServiceType(st);
    if (st === 'wash_and_iron') setServiceName('Wash & Iron');
    else if (st === 'iron_only') setServiceName('Steam Iron Only');
    else if (st === 'dry_clean') setServiceName('Dry Clean & Press');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <h2 className="text-sm font-bold">
            {item ? 'Edit Laundry Rate' : 'Add Laundry Suit Price'}
          </h2>
          <button onClick={onClose} className="p-1 rounded text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Garment / Suit Type
            </label>
            <input
              type="text"
              required
              value={suitType}
              onChange={(e) => setSuitType(e.target.value)}
              placeholder="e.g. 2-Piece Shalwar Kameez, Sherwani, Blanket"
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Service Type
            </label>
            <select
              value={serviceType}
              onChange={(e) => handleServiceTypeChange(e.target.value as any)}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
            >
              <option value="wash_and_iron">Wash & Iron</option>
              <option value="iron_only">Steam Iron Only</option>
              <option value="dry_clean">Dry Clean & Press</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
              Service Display Label
            </label>
            <input
              type="text"
              required
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Standard Price (PKR)
              </label>
              <input
                type="number"
                required
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600 font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Express Addon (PKR)
              </label>
              <input
                type="number"
                required
                value={expressAddon}
                onChange={(e) => setExpressAddon(Number(e.target.value))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Turnaround Time (Hours)
              </label>
              <input
                type="number"
                required
                value={turnaroundHours}
                onChange={(e) => setTurnaroundHours(Number(e.target.value))}
                className="w-full text-xs p-2.5 border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg shadow-xs cursor-pointer"
            >
              {saving ? 'Saving...' : item ? 'Save Rate' : 'Add Suit Rate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

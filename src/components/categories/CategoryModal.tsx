import React, { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { BookingType, ServiceCategory } from '../../types';
import { CategoryUpsertInput } from '../../context/DataContext';

interface CategoryModalProps {
  category?: ServiceCategory | null;
  nextOrder: number;
  onSave: (input: CategoryUpsertInput) => Promise<{ success: boolean; error?: string }>;
  onClose: () => void;
}

export const CategoryModal: React.FC<CategoryModalProps> = ({
  category,
  nextOrder,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(category?.name || '');
  const [displayNameEn, setDisplayNameEn] = useState(
    category?.display_name_en || category?.name || ''
  );
  const [displayNameUr, setDisplayNameUr] = useState(category?.display_name_ur || '');
  const [slug, setSlug] = useState(category?.slug || '');
  const [icon, setIcon] = useState(category?.icon || 'Wrench');
  const [pricingType, setPricingType] = useState<'hourly' | 'fixed' | 'per_unit'>(
    category?.pricing_type || 'fixed'
  );
  const [bookingType, setBookingType] = useState<BookingType>(
    category?.default_booking_type || 'custom_quote'
  );
  const [diagnosticFee, setDiagnosticFee] = useState<number>(
    category?.default_diagnostic_fee_rs ?? 300
  );
  const [priceMin, setPriceMin] = useState<number>(category?.price_min_rs ?? 300);
  const [priceMax, setPriceMax] = useState<number>(category?.price_max_rs ?? 2000);
  const [referenceText, setReferenceText] = useState(
    category?.reference_price_text || 'Rs 300 - 2,000'
  );
  const [isFeatured, setIsFeatured] = useState(category?.is_featured ?? true);
  const [isPopular, setIsPopular] = useState(category?.is_popular ?? true);
  const [isActive, setIsActive] = useState(category?.is_active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !slug.trim()) {
      setError('Name and slug are required.');
      return;
    }
    if (priceMax < priceMin) {
      setError('Maximum price must be greater than or equal to minimum price.');
      return;
    }

    setSaving(true);
    const res = await onSave({
      id: category?.id ?? null,
      slug: slug.trim().toLowerCase(),
      name: name.trim(),
      display_name_en: displayNameEn.trim() || name.trim(),
      display_name_ur: displayNameUr.trim() || null,
      icon: icon.trim() || 'Wrench',
      pricing_type: pricingType,
      default_booking_type: bookingType,
      default_diagnostic_fee_rs: Math.max(0, Number(diagnosticFee) || 0),
      price_min_rs: Math.max(0, Number(priceMin) || 0),
      price_max_rs: Math.max(0, Number(priceMax) || 0),
      reference_price_text: referenceText.trim(),
      is_featured: isFeatured,
      is_popular: isPopular,
      is_active: isActive,
      display_order: category?.sort_order ?? nextOrder,
    });
    setSaving(false);

    if (res.success) {
      onClose();
    } else {
      setError(res.error || 'Failed to save category.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141E1A]/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#DDE2D8] w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 bg-[#183E34] text-white flex items-center justify-between border-b border-[#235246]">
          <h2 className="text-sm font-bold">
            {category ? `Edit Vertical (${category.slug})` : 'New Service Category (UUID)'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#C2D4CB] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#52605A] mb-1">
                Name (EN)
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setDisplayNameEn(e.target.value);
                  if (!category) {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '_'));
                  }
                }}
                className="w-full p-2 bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#52605A] mb-1">
                Urdu Label
              </label>
              <input
                type="text"
                value={displayNameUr}
                onChange={(e) => setDisplayNameUr(e.target.value)}
                className="w-full p-2 bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#52605A] mb-1">
                Canonical Slug
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full p-2 font-mono bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#52605A] mb-1">
                Icon Token
              </label>
              <input
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-full p-2 font-mono bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#52605A] mb-1">
                Default Booking Mode
              </label>
              <select
                value={bookingType}
                onChange={(e) => setBookingType(e.target.value as BookingType)}
                className="w-full p-2 bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl"
              >
                <option value="instant">Instant Fixed</option>
                <option value="diagnostic">Diagnostic Visit</option>
                <option value="custom_quote">Custom Quote</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#52605A] mb-1">
                Pricing Type
              </label>
              <select
                value={pricingType}
                onChange={(e) =>
                  setPricingType(e.target.value as 'hourly' | 'fixed' | 'per_unit')
                }
                className="w-full p-2 bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl"
              >
                <option value="fixed">Fixed</option>
                <option value="per_unit">Per Unit</option>
                <option value="hourly">Hourly</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#52605A] mb-1">
                Min Price (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={priceMin}
                onChange={(e) => setPriceMin(Number(e.target.value))}
                className="w-full p-2 font-mono bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#52605A] mb-1">
                Max Price (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={priceMax}
                onChange={(e) => setPriceMax(Number(e.target.value))}
                className="w-full p-2 font-mono bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#52605A] mb-1">
                Diagnostic Fee (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={diagnosticFee}
                onChange={(e) => setDiagnosticFee(Number(e.target.value))}
                className="w-full p-2 font-mono bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#52605A] mb-1">
                Reference Label
              </label>
              <input
                type="text"
                required
                value={referenceText}
                onChange={(e) => setReferenceText(e.target.value)}
                className="w-full p-2 bg-[#F9FAF6] border border-[#CFD6C8] rounded-xl"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#E4E8DF] grid grid-cols-3 gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-[#183E34]"
              />
              <span>Featured</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPopular}
                onChange={(e) => setIsPopular(e.target.checked)}
                className="accent-[#183E34]"
              />
              <span>Popular</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#183E34]"
              />
              <span>Active</span>
            </label>
          </div>

          <div className="pt-3 border-t border-[#E4E8DF] flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#141E1A] bg-white border border-[#CFD6C8] rounded-xl hover:bg-[#F5F6F1] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-bold text-white bg-[#183E34] hover:bg-[#112C25] disabled:opacity-50 rounded-xl cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

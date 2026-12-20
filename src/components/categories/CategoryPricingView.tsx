import React, { useState, useMemo } from 'react';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Edit2,
  AlertTriangle,
  Archive,
  Lock,
} from 'lucide-react';
import { ServiceCategory } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import {
  canManageCatalogAndThemes,
  formatBookingTypeLabel,
  formatCurrencyPkr,
  isActiveVerticalSlug,
} from '../../lib/domain';
import { StatusBadge } from '../common/StatusBadge';
import { CategoryModal } from './CategoryModal';

export const CategoryPricingView: React.FC = () => {
  const { admin } = useAuth();
  const { categories, upsertCategory, toggleCategoryActive, reorderCategories, loading } =
    useData();

  const canEdit = canManageCatalogAndThemes(admin?.role);
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    category?: ServiceCategory | null;
  }>({ isOpen: false, category: null });
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { coreCategories, legacyCategories } = useMemo(() => {
    const core = categories.filter((c) => isActiveVerticalSlug(c.slug));
    const legacy = categories.filter((c) => !isActiveVerticalSlug(c.slug));
    return { coreCategories: core, legacyCategories: legacy };
  }, [categories]);

  const handleMove = async (id: string, direction: 'up' | 'down') => {
    if (!canEdit) return;
    setActionError(null);
    const idx = coreCategories.findIndex((c) => c.id === id);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= coreCategories.length) return;

    const reorderedCore = [...coreCategories];
    const [moved] = reorderedCore.splice(idx, 1);
    reorderedCore.splice(swapIdx, 0, moved);

    const orderedIds = [...reorderedCore, ...legacyCategories].map((c) => c.id);
    setBusyId(id);
    const res = await reorderCategories(orderedIds);
    setBusyId(null);
    if (!res.success) {
      setActionError(res.error || 'Failed to reorder categories.');
    }
  };

  const handleToggle = async (cat: ServiceCategory) => {
    if (!canEdit) return;
    setActionError(null);
    setBusyId(cat.id);
    const res = await toggleCategoryActive(cat.id, !cat.is_active);
    setBusyId(null);
    if (!res.success) {
      setActionError(res.error || 'Failed to update category status.');
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#141E1A] tracking-tight">
            Pricing & Service Verticals
          </h2>
          <p className="text-xs text-[#52605A]">
            Reconciled against mobile <code className="font-mono">service_categories</code> (UUID
            keys, booking modes, diagnostic fees, and PKR bounds).
          </p>
        </div>

        {canEdit ? (
          <button
            type="button"
            onClick={() => setModalState({ isOpen: true, category: null })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#183E34] hover:bg-[#112C25] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#F0F2EC] text-[#52605A] border border-[#DDE2D8]">
            <Lock className="w-3.5 h-3.5" />
            <span>Read-only for reviewer role</span>
          </span>
        )}
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
          <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
          <span>{actionError}</span>
        </div>
      )}

      {/* 4 Active Core Verticals */}
      <div className="bg-white rounded-2xl border border-[#DDE2D8] shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F9FAF6] border-b border-[#E4E8DF] flex items-center justify-between">
          <span className="text-xs font-bold text-[#141E1A]">
            Core Verticals ({coreCategories.length})
          </span>
          <span className="text-[11px] text-[#52605A]">
            Plumbing · Electrical · AC Repair · Appliance Repair
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] uppercase text-[10px] font-bold tracking-wider">
                <th className="py-3 px-4 w-20 text-center">Order</th>
                <th className="py-3 px-4">Vertical & Slug</th>
                <th className="py-3 px-4">Default Mode</th>
                <th className="py-3 px-4">Diagnostic Fee</th>
                <th className="py-3 px-4">Price Bounds (PKR)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFF2EA]">
              {loading && coreCategories.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#52605A]">
                    Loading pricing catalog...
                  </td>
                </tr>
              ) : coreCategories.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#52605A]">
                    No core verticals returned from <code className="font-mono">service_categories</code>.
                  </td>
                </tr>
              ) : (
                coreCategories.map((cat, idx) => (
                  <tr key={cat.id} className="hover:bg-[#F9FAF6]">
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1">
                        <span className="font-mono font-bold text-[#141E1A] w-5">
                          {cat.sort_order}
                        </span>
                        {canEdit && (
                          <div className="flex flex-col">
                            <button
                              type="button"
                              disabled={idx === 0 || busyId === cat.id}
                              onClick={() => handleMove(cat.id, 'up')}
                              className="p-0.5 text-[#52605A] hover:text-[#183E34] disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === coreCategories.length - 1 || busyId === cat.id}
                              onClick={() => handleMove(cat.id, 'down')}
                              className="p-0.5 text-[#52605A] hover:text-[#183E34] disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-[#141E1A]">
                        {cat.display_name_en || cat.name}
                      </div>
                      <div className="text-[11px] text-[#52605A] flex items-center gap-2 mt-0.5">
                        <span className="font-mono">{cat.slug}</span>
                        {cat.display_name_ur && <span>· {cat.display_name_ur}</span>}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <StatusBadge status={cat.default_booking_type} />
                      <div className="text-[10px] text-[#52605A] mt-1 uppercase font-mono">
                        {cat.pricing_type}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono font-semibold text-[#141E1A] tabular-nums">
                      {cat.default_diagnostic_fee_rs > 0
                        ? formatCurrencyPkr(cat.default_diagnostic_fee_rs)
                        : '—'}
                    </td>

                    <td className="py-3 px-4 font-mono tabular-nums">
                      <div className="font-bold text-[#183E34]">
                        {cat.reference_price_text ||
                          `${formatCurrencyPkr(cat.price_min_rs)} – ${formatCurrencyPkr(
                            cat.price_max_rs
                          )}`}
                      </div>
                      <div className="text-[10px] text-[#52605A]">
                        Min {cat.price_min_rs.toLocaleString()} · Max {cat.price_max_rs.toLocaleString()}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <button
                        type="button"
                        disabled={!canEdit || busyId === cat.id}
                        onClick={() => handleToggle(cat)}
                        className="cursor-pointer disabled:cursor-default"
                      >
                        <StatusBadge status={cat.is_active ? 'active' : 'inactive'} />
                      </button>
                    </td>

                    <td className="py-3 px-4 text-right">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => setModalState({ isOpen: true, category: cat })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#183E34] bg-[#F4F7F3] hover:bg-[#E7EFE8] border border-[#D4DFD5] cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historical Legacy Categories (Preserved, Non-Active) */}
      {legacyCategories.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#DDE2D8] shadow-2xs overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F9FAF6] border-b border-[#E4E8DF] flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-[#52605A]">
              <Archive className="w-4 h-4" />
              <span>Historical Legacy Categories ({legacyCategories.length})</span>
            </div>
            <span className="text-[11px] text-[#78867F]">
              Preserved for historical booking lookup; excluded from active dispatch
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F9FAF6] text-[#52605A] border-b border-[#E4E8DF] uppercase text-[10px] font-bold tracking-wider">
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Default Mode</th>
                  <th className="py-2.5 px-4">Price Bounds</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFF2EA]">
                {legacyCategories.map((cat) => (
                  <tr key={cat.id} className="text-[#52605A]">
                    <td className="py-2.5 px-4">
                      <span className="font-semibold text-[#141E1A]">{cat.name}</span>{' '}
                      <span className="font-mono text-[10px]">({cat.slug})</span>
                    </td>
                    <td className="py-2.5 px-4">
                      {formatBookingTypeLabel(cat.default_booking_type)}
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">
                      {cat.reference_price_text}
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        disabled={!canEdit || busyId === cat.id}
                        onClick={() => handleToggle(cat)}
                        className="cursor-pointer disabled:cursor-default"
                      >
                        <StatusBadge status={cat.is_active ? 'active' : 'inactive'} />
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => setModalState({ isOpen: true, category: cat })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#183E34] bg-[#F4F7F3] hover:bg-[#E7EFE8] border border-[#D4DFD5] cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalState.isOpen && (
        <CategoryModal
          category={modalState.category}
          nextOrder={categories.length + 1}
          onSave={upsertCategory}
          onClose={() => setModalState({ isOpen: false, category: null })}
        />
      )}
    </div>
  );
};

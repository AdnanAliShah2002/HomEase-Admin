import React, { useState } from 'react';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Shirt,
  Sparkles,
  Star,
  Search,
  Tag,
  Clock,
  Layers,
} from 'lucide-react';
import { ServiceCategory, LaundryPricingItem } from '../../types';
import { useData } from '../../context/DataContext';
import { StatusBadge } from '../common/StatusBadge';
import { CategoryModal } from './CategoryModal';
import { LaundryPricingModal } from './LaundryPricingModal';

export const CategoryPricingView: React.FC = () => {
  const {
    categories,
    laundryPricing,
    addCategory,
    updateCategory,
    deleteCategory,
    reorderCategory,
    toggleCategoryActive,
    addLaundryPricing,
    updateLaundryPricing,
    deleteLaundryPricing,
  } = useData();

  const [activeSubTab, setActiveSubTab] = useState<'categories' | 'laundry'>('categories');
  const [categoryModalData, setCategoryModalData] = useState<{
    isOpen: boolean;
    category?: ServiceCategory | null;
  }>({ isOpen: false, category: null });

  const [laundryModalData, setLaundryModalData] = useState<{
    isOpen: boolean;
    item?: LaundryPricingItem | null;
  }>({ isOpen: false, item: null });

  const [searchQuery, setSearchQuery] = useState('');

  // Filtered categories
  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Filtered laundry items
  const filteredLaundry = laundryPricing.filter((l) =>
    l.suit_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
    l.service_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Category & Pricing Catalog
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure consumer-facing trade verticals, price range anchors, and the specialized per-suit laundry rate card.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeSubTab === 'categories' ? (
            <button
              onClick={() => setCategoryModalData({ isOpen: true, category: null })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Category</span>
            </button>
          ) : (
            <button
              onClick={() => setLaundryModalData({ isOpen: true, item: null })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Suit Pricing Tier</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-tabs switch */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setActiveSubTab('categories');
              setSearchQuery('');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'categories'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Service Categories ({categories.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveSubTab('laundry');
              setSearchQuery('');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeSubTab === 'laundry'
                ? 'bg-teal-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Shirt className="w-4 h-4" />
            <span>Laundry Pricing Table ({laundryPricing.length})</span>
          </button>
        </div>

        {/* Quick Search */}
        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            placeholder={`Search ${activeSubTab === 'categories' ? 'categories...' : 'suits & laundry...'}`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-teal-600 focus:border-teal-600"
          />
        </div>
      </div>

      {/* View 1: Service Categories Table */}
      {activeSubTab === 'categories' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold tracking-wider">
                  <th className="py-3 px-4 w-16 text-center">Order</th>
                  <th className="py-3 px-4">Category Name</th>
                  <th className="py-3 px-4">Pricing Model</th>
                  <th className="py-3 px-4">App Reference Price Text</th>
                  <th className="py-3 px-4">Badges & Placement</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCategories.map((cat, index) => (
                  <tr key={cat.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Order & Reorder arrows */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <span className="font-mono font-bold text-slate-700 w-4">
                          {cat.display_order}
                        </span>
                        <div className="flex flex-col">
                          <button
                            onClick={() => reorderCategory(cat.id, 'up')}
                            disabled={index === 0}
                            title="Move Up"
                            className="p-0.5 text-slate-400 hover:text-teal-700 disabled:opacity-20 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => reorderCategory(cat.id, 'down')}
                            disabled={index === filteredCategories.length - 1}
                            title="Move Down"
                            className="p-0.5 text-slate-400 hover:text-teal-700 disabled:opacity-20 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* Name & Slug */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 text-sm">{cat.name}</div>
                      <div className="font-mono text-[10px] text-slate-500">
                        slug: {cat.slug}
                      </div>
                    </td>

                    {/* Pricing Type */}
                    <td className="py-3 px-4 capitalize font-medium text-slate-700">
                      <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200 text-[11px]">
                        {cat.pricing_type.replace('_', ' ')}
                      </span>
                    </td>

                    {/* Reference Price Label */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-teal-900">
                        {cat.reference_price_text}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Range: PKR {cat.price_range_min.toLocaleString()} – {cat.price_range_max.toLocaleString()}
                      </div>
                    </td>

                    {/* Badges: Featured & Popular */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {cat.is_featured && (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold px-1.5 py-0.5 rounded">
                            <Sparkles className="w-3 h-3 text-amber-600" /> Featured
                          </span>
                        )}
                        {cat.is_popular && (
                          <span className="inline-flex items-center gap-1 bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-bold px-1.5 py-0.5 rounded">
                            <Star className="w-3 h-3 text-teal-600" /> Popular
                          </span>
                        )}
                        {!cat.is_featured && !cat.is_popular && (
                          <span className="text-slate-400 text-[11px]">Standard</span>
                        )}
                      </div>
                    </td>

                    {/* Active toggle */}
                    <td className="py-3 px-4">
                      <button
                        onClick={() => toggleCategoryActive(cat.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                          cat.is_active
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            cat.is_active ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                        <span>{cat.is_active ? 'Active' : 'Disabled'}</span>
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setCategoryModalData({ isOpen: true, category: cat })}
                          title="Edit Category"
                          className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Delete category "${cat.name}"?`)) {
                              deleteCategory(cat.id);
                            }
                          }}
                          title="Delete Category"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View 2: Laundry Pricing Table */}
      {activeSubTab === 'laundry' && (
        <div className="space-y-4">
          <div className="bg-teal-50 border border-teal-200 p-3.5 rounded-xl flex items-start gap-3">
            <Shirt className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
            <div className="text-xs text-teal-900 leading-relaxed">
              <span className="font-bold">Dedicated Laundry Rate Card: </span>
              In Pakistan, laundry is priced per suit (e.g. Shalwar Kameez, 3-Piece Men's Suit, Sherwani) by specific service (Wash & Iron, Steam Iron Only, Dry Clean). This table is consumed directly by the mobile app's laundry itemizer.
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold tracking-wider">
                    <th className="py-3 px-4">Garment / Suit Type</th>
                    <th className="py-3 px-4">Service Tier</th>
                    <th className="py-3 px-4">Base Price (PKR)</th>
                    <th className="py-3 px-4">Express Surcharge</th>
                    <th className="py-3 px-4">Turnaround Time</th>
                    <th className="py-3 px-4">Last Updated</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLaundry.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900 text-sm">
                        {item.suit_type}
                      </td>

                      <td className="py-3 px-4">
                        <span className="bg-slate-100 text-slate-800 font-semibold px-2 py-0.5 rounded border border-slate-200 text-[11px]">
                          {item.service_name}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="text-base font-extrabold text-teal-900 font-mono">
                          PKR {item.price.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-500 block">per suit</span>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-amber-900 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[11px] font-mono">
                          + PKR {item.express_price_addon}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-700 font-medium">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {item.turnaround_hours} Hours
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-500 text-[11px]">
                        {new Date(item.updated_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setLaundryModalData({ isOpen: true, item })}
                            title="Edit Laundry Price"
                            className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm(`Delete pricing for "${item.suit_type} - ${item.service_name}"?`)) {
                                deleteLaundryPricing(item.id);
                              }
                            }}
                            title="Delete Item"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Category CRUD Modal */}
      {categoryModalData.isOpen && (
        <CategoryModal
          category={categoryModalData.category}
          onSave={async (data) => {
            if (categoryModalData.category) {
              await updateCategory(categoryModalData.category.id, data);
            } else {
              await addCategory(data);
            }
          }}
          onClose={() => setCategoryModalData({ isOpen: false, category: null })}
        />
      )}

      {/* Laundry Pricing CRUD Modal */}
      {laundryModalData.isOpen && (
        <LaundryPricingModal
          item={laundryModalData.item}
          onSave={async (data) => {
            if (laundryModalData.item) {
              await updateLaundryPricing(laundryModalData.item.id, data);
            } else {
              await addLaundryPricing(data);
            }
          }}
          onClose={() => setLaundryModalData({ isOpen: false, item: null })}
        />
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  Plus,
  Sparkles,
  Check,
  AlertCircle,
  Paintbrush,
  RotateCcw,
} from 'lucide-react';
import { AppTheme } from '../../types';

interface AddThemeFormProps {
  onDraftChange: (draft: {
    name: string;
    primary_color: string;
    accent_color: string;
    background_color: string;
    text_color: string;
  }) => void;
  onSubmit: (theme: Omit<AppTheme, 'id' | 'created_at' | 'is_active'>) => Promise<{ success: boolean; error?: string }>;
  onCancel?: () => void;
}

const PRESET_SUGGESTIONS = [
  {
    name: 'Emerald Clean',
    primary: '#059669',
    accent: '#F59E0B',
    background: '#F0FDF4',
    text: '#064E3B',
  },
  {
    name: 'Nordic Slate',
    primary: '#2563EB',
    accent: '#10B981',
    background: '#F8FAFC',
    text: '#0F172A',
  },
  {
    name: 'Royal Violet',
    primary: '#7C3AED',
    accent: '#F43F5E',
    background: '#FAF5FF',
    text: '#2E1065',
  },
  {
    name: 'Warm Terracotta',
    primary: '#C2410C',
    accent: '#0D9488',
    background: '#FFF7ED',
    text: '#431407',
  },
];

const isValidHex = (hex: string): boolean => /^#[0-9A-Fa-f]{6}$/.test(hex);

export const AddThemeForm: React.FC<AddThemeFormProps> = ({
  onDraftChange,
  onSubmit,
  onCancel,
}) => {
  const [name, setName] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#2563EB');
  const [accentColor, setAccentColor] = useState('#F59E0B');
  const [backgroundColor, setBackgroundColor] = useState('#F8FAFC');
  const [textColor, setTextColor] = useState('#0F172A');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Notify parent of draft updates whenever values change
  const updateForm = (
    updated: Partial<{
      name: string;
      primary: string;
      accent: string;
      background: string;
      text: string;
    }>
  ) => {
    const nextName = updated.name !== undefined ? updated.name : name;
    const nextPrimary = updated.primary !== undefined ? updated.primary : primaryColor;
    const nextAccent = updated.accent !== undefined ? updated.accent : accentColor;
    const nextBg = updated.background !== undefined ? updated.background : backgroundColor;
    const nextText = updated.text !== undefined ? updated.text : textColor;

    if (updated.name !== undefined) setName(updated.name);
    if (updated.primary !== undefined) setPrimaryColor(updated.primary);
    if (updated.accent !== undefined) setAccentColor(updated.accent);
    if (updated.background !== undefined) setBackgroundColor(updated.background);
    if (updated.text !== undefined) setTextColor(updated.text);

    onDraftChange({
      name: nextName || 'New Palette Draft',
      primary_color: nextPrimary,
      accent_color: nextAccent,
      background_color: nextBg,
      text_color: nextText,
    });
  };

  const applyPreset = (preset: typeof PRESET_SUGGESTIONS[0]) => {
    setName(preset.name);
    setPrimaryColor(preset.primary);
    setAccentColor(preset.accent);
    setBackgroundColor(preset.background);
    setTextColor(preset.text);

    onDraftChange({
      name: preset.name,
      primary_color: preset.primary,
      accent_color: preset.accent,
      background_color: preset.background,
      text_color: preset.text,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage('Please provide a unique theme name (e.g. "Emerald Clean").');
      return;
    }

    if (!isValidHex(primaryColor)) {
      setErrorMessage('Primary color must be a valid 6-character hex code (e.g. #4338CA).');
      return;
    }
    if (!isValidHex(accentColor)) {
      setErrorMessage('Accent color must be a valid 6-character hex code (e.g. #FB923C).');
      return;
    }
    if (!isValidHex(backgroundColor)) {
      setErrorMessage('Background color must be a valid 6-character hex code (e.g. #F8FAFC).');
      return;
    }
    if (!isValidHex(textColor)) {
      setErrorMessage('Text color must be a valid 6-character hex code (e.g. #0F172A).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmit({
        name: name.trim(),
        primary_color: primaryColor.toUpperCase(),
        accent_color: accentColor.toUpperCase(),
        background_color: backgroundColor.toUpperCase(),
        text_color: textColor.toUpperCase(),
      });

      if (!res.success) {
        setErrorMessage(res.error || 'Failed to save new theme');
      } else {
        // Reset form
        setName('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
            <Paintbrush className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Add New Palette</h4>
            <p className="text-xs text-slate-500">
              Live updates the mobile simulator on the right
            </p>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Preset Inspiration Chips */}
      <div>
        <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-500" />
          <span>Quick Preset Inspiration</span>
        </label>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_SUGGESTIONS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => applyPreset(preset)}
              className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200/80"
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: preset.primary }}
              />
              <span>{preset.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Theme Name */}
      <div>
        <label className="block text-xs font-bold text-slate-800 mb-1">
          Theme Name <span className="text-rose-500">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => updateForm({ name: e.target.value })}
          placeholder="e.g. Modern Minimalist, Arctic Blue"
          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-teal-600"
          required
        />
      </div>

      {/* 4 Color Pickers Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {/* Primary Color */}
        <div className="p-3 border border-slate-200 rounded-lg bg-slate-50/50 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">Primary Color</span>
            <span className="text-[10px] text-slate-500">CTA & Headers</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={isValidHex(primaryColor) ? primaryColor : '#000000'}
              onChange={(e) => updateForm({ primary: e.target.value })}
              className="w-8 h-8 rounded border border-slate-300 cursor-pointer p-0.5 bg-white"
            />
            <input
              type="text"
              value={primaryColor}
              onChange={(e) => updateForm({ primary: e.target.value })}
              placeholder="#4338CA"
              maxLength={7}
              className="flex-1 px-2.5 py-1.5 font-mono text-xs border border-slate-300 rounded-md uppercase"
            />
          </div>
        </div>

        {/* Accent Color */}
        <div className="p-3 border border-slate-200 rounded-lg bg-slate-50/50 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">Accent Color</span>
            <span className="text-[10px] text-slate-500">Badges & Highlights</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={isValidHex(accentColor) ? accentColor : '#000000'}
              onChange={(e) => updateForm({ accent: e.target.value })}
              className="w-8 h-8 rounded border border-slate-300 cursor-pointer p-0.5 bg-white"
            />
            <input
              type="text"
              value={accentColor}
              onChange={(e) => updateForm({ accent: e.target.value })}
              placeholder="#FB923C"
              maxLength={7}
              className="flex-1 px-2.5 py-1.5 font-mono text-xs border border-slate-300 rounded-md uppercase"
            />
          </div>
        </div>

        {/* Background Color */}
        <div className="p-3 border border-slate-200 rounded-lg bg-slate-50/50 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">Background Color</span>
            <span className="text-[10px] text-slate-500">App Canvas</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={isValidHex(backgroundColor) ? backgroundColor : '#FFFFFF'}
              onChange={(e) => updateForm({ background: e.target.value })}
              className="w-8 h-8 rounded border border-slate-300 cursor-pointer p-0.5 bg-white"
            />
            <input
              type="text"
              value={backgroundColor}
              onChange={(e) => updateForm({ background: e.target.value })}
              placeholder="#F8FAFC"
              maxLength={7}
              className="flex-1 px-2.5 py-1.5 font-mono text-xs border border-slate-300 rounded-md uppercase"
            />
          </div>
        </div>

        {/* Text Color */}
        <div className="p-3 border border-slate-200 rounded-lg bg-slate-50/50 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900">Text Color</span>
            <span className="text-[10px] text-slate-500">Headings & Body</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={isValidHex(textColor) ? textColor : '#000000'}
              onChange={(e) => updateForm({ text: e.target.value })}
              className="w-8 h-8 rounded border border-slate-300 cursor-pointer p-0.5 bg-white"
            />
            <input
              type="text"
              value={textColor}
              onChange={(e) => updateForm({ text: e.target.value })}
              placeholder="#0F172A"
              maxLength={7}
              className="flex-1 px-2.5 py-1.5 font-mono text-xs border border-slate-300 rounded-md uppercase"
            />
          </div>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 active:bg-teal-900 rounded-lg shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          {submitting ? (
            <>
              <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              <span>Saving to Supabase...</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>Create Palette</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};

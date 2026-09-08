import React, { useState } from 'react';
import {
  Check,
  Eye,
  Trash2,
  Copy,
  Sparkles,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { AppTheme } from '../../types';

interface ThemeCardProps {
  theme: AppTheme;
  isPreviewing: boolean;
  onPreview: (theme: AppTheme) => void;
  onSetActive: (themeId: string) => Promise<void>;
  onDelete?: (themeId: string) => Promise<void>;
}

export const ThemeCard: React.FC<ThemeCardProps> = ({
  theme,
  isPreviewing,
  onPreview,
  onSetActive,
  onDelete,
}) => {
  const [activating, setActivating] = useState(false);
  const [copiedColor, setCopiedColor] = useState<string | null>(null);

  const handleCopy = (colorName: string, hex: string) => {
    navigator.clipboard?.writeText(hex);
    setCopiedColor(colorName);
    setTimeout(() => setCopiedColor(null), 2000);
  };

  const handleActivate = async () => {
    if (theme.is_active || activating) return;
    setActivating(true);
    try {
      await onSetActive(theme.id);
    } finally {
      setActivating(false);
    }
  };

  return (
    <div
      onClick={() => onPreview(theme)}
      className={`relative bg-white rounded-xl border transition-all duration-200 p-5 cursor-pointer ${
        theme.is_active
          ? 'border-teal-600 ring-2 ring-teal-500/20 shadow-md'
          : isPreviewing
          ? 'border-indigo-400 ring-1 ring-indigo-300 shadow-sm'
          : 'border-slate-200 hover:border-slate-300 shadow-xs'
      }`}
    >
      {/* Header: Title and Active Status Badge */}
      <div className="flex items-start justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="font-bold text-slate-900 text-base">{theme.name}</h4>
            {theme.name.toLowerCase().includes('coral') && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                Default Fallback
              </span>
            )}
            {theme.is_active && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                Active on Mobile
              </span>
            )}
            {isPreviewing && !theme.is_active && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200">
                <Eye className="w-3 h-3 text-indigo-600" />
                Previewing in Simulator
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Configured palette • ID: <span className="font-mono text-[10px]">{theme.id.slice(0, 12)}...</span>
          </p>
        </div>

        {/* Delete button (only if not active and onDelete provided) */}
        {onDelete && !theme.is_active && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(theme.id);
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            title="Delete palette"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Swatches Grid */}
      <div className="space-y-3 mb-5" onClick={(e) => e.stopPropagation()}>
        <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
          Palette Tokens
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Primary */}
          <div
            onClick={() => handleCopy('primary', theme.primary_color)}
            className="group p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 transition-colors cursor-pointer flex flex-col items-center text-center relative"
          >
            <div
              className="w-9 h-9 rounded-full shadow-xs ring-2 ring-white mb-2 flex items-center justify-center transition-transform group-hover:scale-105"
              style={{ backgroundColor: theme.primary_color }}
            >
              {copiedColor === 'primary' && <Check className="w-4 h-4 text-white" />}
            </div>
            <span className="text-[11px] font-bold text-slate-900">Primary</span>
            <span className="text-[10px] font-mono text-slate-700 tracking-tight">
              {theme.primary_color}
            </span>
          </div>

          {/* Accent */}
          <div
            onClick={() => handleCopy('accent', theme.accent_color)}
            className="group p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 transition-colors cursor-pointer flex flex-col items-center text-center relative"
          >
            <div
              className="w-9 h-9 rounded-full shadow-xs ring-2 ring-white mb-2 flex items-center justify-center transition-transform group-hover:scale-105"
              style={{ backgroundColor: theme.accent_color }}
            >
              {copiedColor === 'accent' && <Check className="w-4 h-4 text-white" />}
            </div>
            <span className="text-[11px] font-bold text-slate-900">Accent</span>
            <span className="text-[10px] font-mono text-slate-700 tracking-tight">
              {theme.accent_color}
            </span>
          </div>

          {/* Background */}
          <div
            onClick={() => handleCopy('background', theme.background_color)}
            className="group p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 transition-colors cursor-pointer flex flex-col items-center text-center relative"
          >
            <div
              className="w-9 h-9 rounded-full shadow-xs ring-2 ring-slate-300 mb-2 flex items-center justify-center transition-transform group-hover:scale-105 border border-slate-200"
              style={{ backgroundColor: theme.background_color }}
            >
              {copiedColor === 'background' && <Check className="w-4 h-4 text-slate-700" />}
            </div>
            <span className="text-[11px] font-bold text-slate-900">Background</span>
            <span className="text-[10px] font-mono text-slate-700 tracking-tight">
              {theme.background_color}
            </span>
          </div>

          {/* Text */}
          <div
            onClick={() => handleCopy('text', theme.text_color)}
            className="group p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100/70 transition-colors cursor-pointer flex flex-col items-center text-center relative"
          >
            <div
              className="w-9 h-9 rounded-full shadow-xs ring-2 ring-white mb-2 flex items-center justify-center transition-transform group-hover:scale-105"
              style={{ backgroundColor: theme.text_color }}
            >
              {copiedColor === 'text' && <Check className="w-4 h-4 text-white" />}
            </div>
            <span className="text-[11px] font-bold text-slate-900">Text</span>
            <span className="text-[10px] font-mono text-slate-700 tracking-tight">
              {theme.text_color}
            </span>
          </div>
        </div>

        {copiedColor && (
          <div className="text-[10px] text-teal-700 font-semibold text-center animate-fade-in">
            Copied {copiedColor} hex code to clipboard!
          </div>
        )}
      </div>

      {/* Mini Color Strip / Bar */}
      <div className="h-2 w-full rounded-full overflow-hidden flex shadow-2xs mb-5">
        <div style={{ backgroundColor: theme.primary_color }} className="w-2/5 h-full" title="Primary" />
        <div style={{ backgroundColor: theme.accent_color }} className="w-1/4 h-full" title="Accent" />
        <div style={{ backgroundColor: theme.background_color }} className="w-1/5 h-full border-y border-slate-200" title="Background" />
        <div style={{ backgroundColor: theme.text_color }} className="w-3/20 h-full" title="Text" />
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 pt-2 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={() => onPreview(theme)}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            isPreviewing
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{isPreviewing ? 'Live in Simulator' : 'Preview on Mobile'}</span>
        </button>

        {theme.is_active ? (
          <button
            disabled
            className="py-2 px-4 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center justify-center gap-1.5 opacity-90 cursor-default"
          >
            <Check className="w-3.5 h-3.5 text-emerald-800" />
            <span>Currently Active</span>
          </button>
        ) : (
          <button
            onClick={handleActivate}
            disabled={activating}
            className="py-2 px-4 rounded-lg text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 active:bg-teal-900 transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {activating ? (
              <>
                <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                <span>Applying...</span>
              </>
            ) : (
              <>
                <span>Set as Active</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

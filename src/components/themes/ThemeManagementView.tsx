import React, { useState, useEffect } from 'react';
import {
  Palette,
  Plus,
  Sparkles,
  Smartphone,
  Eye,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sliders,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { AppTheme } from '../../types';
import { useData } from '../../context/DataContext';
import { ThemeCard } from './ThemeCard';
import { AddThemeForm } from './AddThemeForm';
import { MobileAppPreview } from './MobileAppPreview';
import { MobileArchitectureNotice } from './MobileArchitectureNotice';

export const ThemeManagementView: React.FC = () => {
  const { themes, setActiveTheme, createTheme, deleteTheme, refreshing, refreshAllData } = useData();

  // Find currently active theme with Coral Sunset as default fallback
  const activeTheme =
    themes.find((t) => t.is_active) ||
    themes.find((t) => t.name.toLowerCase().includes('coral')) ||
    themes[0] || {
      id: 'theme-002-coral',
      name: 'Coral Sunset',
      primary_color: '#DC5F45',
      accent_color: '#2A9D8F',
      background_color: '#FFFBF7',
      text_color: '#292524',
      is_active: true,
      created_at: new Date().toISOString(),
    };

  // Preview target: either one of the saved themes, or a live draft from the "Add Theme" form
  const [selectedThemeId, setSelectedThemeId] = useState<string>(activeTheme.id);
  const [isDraftMode, setIsDraftMode] = useState<boolean>(false);
  const [isAddFormOpen, setIsAddFormOpen] = useState<boolean>(false);

  // Synchronize selectedThemeId when activeTheme changes or themes load
  useEffect(() => {
    if (activeTheme?.id && (!selectedThemeId || !themes.some((t) => t.id === selectedThemeId))) {
      setSelectedThemeId(activeTheme.id);
    }
  }, [activeTheme?.id, themes, selectedThemeId]);

  // Draft state updated in real-time by the AddThemeForm
  const [draftTheme, setDraftTheme] = useState({
    name: 'Custom Palette Draft',
    primary_color: '#2563EB',
    accent_color: '#F59E0B',
    background_color: '#F8FAFC',
    text_color: '#0F172A',
  });

  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Handle setting a theme as active
  const handleSetActive = async (themeId: string) => {
    const target = themes.find((t) => t.id === themeId);
    const res = await setActiveTheme(themeId);
    if (res.success) {
      showNotification(
        'success',
        `"${target?.name || 'Theme'}" is now the active mobile palette! Changes broadcast to clients.`
      );
      setSelectedThemeId(themeId);
      setIsDraftMode(false);
    } else {
      showNotification('error', res.error || 'Failed to activate theme.');
    }
  };

  // Handle creating a new theme
  const handleCreateTheme = async (
    themeData: Omit<AppTheme, 'id' | 'created_at' | 'is_active'>
  ) => {
    const res = await createTheme(themeData);
    if (res.success && res.theme) {
      showNotification(
        'success',
        `Palette "${res.theme.name}" created successfully! You can preview or set it active.`
      );
      setSelectedThemeId(res.theme.id);
      setIsDraftMode(false);
      setIsAddFormOpen(false);
      return { success: true };
    }
    return { success: false, error: res.error || 'Failed to save theme' };
  };

  // Handle deleting a theme
  const handleDeleteTheme = async (themeId: string) => {
    const target = themes.find((t) => t.id === themeId);
    if (!target) return;
    if (confirm(`Are you sure you want to delete "${target.name}"?`)) {
      const res = await deleteTheme(themeId);
      if (res.success) {
        showNotification('success', `Theme "${target.name}" removed.`);
        if (selectedThemeId === themeId) {
          setSelectedThemeId(activeTheme.id);
          setIsDraftMode(false);
        }
      } else {
        showNotification('error', res.error || 'Failed to delete theme.');
      }
    }
  };

  // Preview theme resolver: either the real-time draft, or the selected saved theme
  const previewTheme = isDraftMode
    ? draftTheme
    : themes.find((t) => t.id === selectedThemeId) || activeTheme;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shadow-xs">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-slate-900">
                  Theme Management
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                  Active: {activeTheme.name}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Configure runtime color palettes for the HomEase mobile customer app without requiring a new APK release.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => refreshAllData()}
            disabled={refreshing}
            className="px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
            title="Refresh from Supabase"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-teal-700' : ''}`} />
            <span>Sync</span>
          </button>

          <button
            onClick={() => {
              setIsAddFormOpen(!isAddFormOpen);
              if (!isAddFormOpen) {
                setIsDraftMode(true);
              } else {
                setIsDraftMode(false);
              }
            }}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ${
              isAddFormOpen
                ? 'bg-slate-800 text-white'
                : 'bg-teal-700 hover:bg-teal-800 text-white'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{isAddFormOpen ? 'Close Builder' : 'Add New Theme'}</span>
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs font-medium shadow-sm animate-fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
              : 'bg-rose-50 text-rose-900 border-rose-300'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Scoped Mobile Architectural Advisory */}
      <MobileArchitectureNotice />

      {/* Main Grid: Left side theme manager & builder, right side sticky mobile simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Theme Cards & Add Theme Form (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Add New Theme Form (Collapsible or open) */}
          {isAddFormOpen && (
            <div className="animate-fade-in">
              <AddThemeForm
                onDraftChange={(draft) => {
                  setDraftTheme(draft);
                  setIsDraftMode(true);
                }}
                onSubmit={handleCreateTheme}
                onCancel={() => {
                  setIsAddFormOpen(false);
                  setIsDraftMode(false);
                }}
              />
            </div>
          )}

          {/* Theme Cards List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Configured Palettes ({themes.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Select a theme to inspect in the live mobile simulator or deploy as the active runtime palette.
                </p>
              </div>

              {isDraftMode && (
                <button
                  onClick={() => setIsDraftMode(false)}
                  className="text-xs text-indigo-700 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview Saved Theme</span>
                </button>
              )}
            </div>

            {/* Quick Palette Switcher Bar */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800">Quick Palette Switch:</span>
                <span className="text-[11px] text-slate-500 hidden sm:inline">Tap to switch runtime active theme immediately</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {themes.map((t) => {
                  const isCurrentActive = t.is_active;
                  return (
                    <button
                      key={t.id}
                      onClick={() => handleSetActive(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                        isCurrentActive
                          ? 'bg-emerald-700 text-white shadow-xs ring-1 ring-emerald-800'
                          : 'bg-white border border-slate-200 hover:bg-slate-100 hover:border-slate-300 text-slate-800'
                      }`}
                      title={`Switch active palette to ${t.name}`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full ring-1 ring-black/15 shrink-0 shadow-2xs"
                        style={{ backgroundColor: t.primary_color }}
                      />
                      <span>{t.name}</span>
                      {isCurrentActive ? (
                        <span className="text-[10px] bg-emerald-800 text-emerald-100 px-1.5 py-0.5 rounded font-bold">
                          Active
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium">
                          Switch
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {themes.map((theme) => (
                <ThemeCard
                  key={theme.id}
                  theme={theme}
                  isPreviewing={!isDraftMode && selectedThemeId === theme.id}
                  onPreview={(t) => {
                    setSelectedThemeId(t.id);
                    setIsDraftMode(false);
                  }}
                  onSetActive={handleSetActive}
                  onDelete={handleDeleteTheme}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Live Mobile App Simulator (5 cols) */}
        <div className="lg:col-span-5 sticky top-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-teal-700" />
                <span className="text-xs font-bold text-slate-900">
                  Live Mobile Simulator
                </span>
              </div>
              <span className="text-[10px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded font-mono">
                {isDraftMode ? 'DRAFT LIVE PREVIEW' : 'REALTIME PALETTE'}
              </span>
            </div>

            {/* Interactive Mobile Device Simulator */}
            <MobileAppPreview theme={previewTheme} isDraft={isDraftMode} />

            {/* Explainer beneath the phone */}
            <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] text-slate-600 w-full space-y-1">
              <div className="font-semibold text-slate-800 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-teal-700" />
                <span>Zero-Recompile Palette Switching</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                When "Set as Active" is clicked, Supabase updates <code className="font-mono text-[10px] bg-white px-1 py-0.5 rounded border border-slate-200">is_active = true</code>. 
                Next time client apps launch or query the backend, they seamlessly render these four hex colors across all views.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

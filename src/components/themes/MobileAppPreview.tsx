import React, { useState } from 'react';
import {
  Wifi,
  Battery,
  Signal,
  Search,
  Bell,
  MapPin,
  Star,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Home,
  Clock,
  MessageSquare,
  User,
  Sparkles,
  Wrench,
  Droplets,
  Zap,
} from 'lucide-react';
import { AppTheme } from '../../types';

interface MobileAppPreviewProps {
  theme: {
    name: string;
    primary_color: string;
    accent_color: string;
    background_color: string;
    text_color: string;
  };
  isDraft?: boolean;
}

// Utility to test contrast ratio against WCAG AA
function getLuminance(hex: string): number {
  const cleanHex = hex.replace('#', '');
  if (cleanHex.length !== 6) return 0.5;
  const rgb = [
    parseInt(cleanHex.substring(0, 2), 16) / 255,
    parseInt(cleanHex.substring(2, 4), 16) / 255,
    parseInt(cleanHex.substring(4, 6), 16) / 255,
  ].map((val) => {
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function getContrastRatio(hex1: string, hex2: string): number {
  try {
    const l1 = getLuminance(hex1);
    const l2 = getLuminance(hex2);
    const brightest = Math.max(l1, l2);
    const darkest = Math.min(l1, l2);
    return (brightest + 0.05) / (darkest + 0.05);
  } catch {
    return 4.5;
  }
}

export const MobileAppPreview: React.FC<MobileAppPreviewProps> = ({ theme, isDraft = false }) => {
  const [activeScreen, setActiveScreen] = useState<'home' | 'booking' | 'confirmation'>('home');

  const primary = theme.primary_color || '#DC5F45';
  const accent = theme.accent_color || '#2A9D8F';
  const background = theme.background_color || '#FFFBF7';
  const text = theme.text_color || '#292524';

  // Contrast check
  const textBgContrast = getContrastRatio(text, background);
  const primaryBgContrast = getContrastRatio(primary, background);
  const passesWcag = textBgContrast >= 4.5;

  return (
    <div className="flex flex-col items-center">
      {/* Screen Selector Controls */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-200/80 rounded-lg mb-3 text-xs">
        <button
          onClick={() => setActiveScreen('home')}
          className={`px-3 py-1 rounded-md font-medium transition-all ${
            activeScreen === 'home'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Home Feed
        </button>
        <button
          onClick={() => setActiveScreen('booking')}
          className={`px-3 py-1 rounded-md font-medium transition-all ${
            activeScreen === 'booking'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Service Detail
        </button>
        <button
          onClick={() => setActiveScreen('confirmation')}
          className={`px-3 py-1 rounded-md font-medium transition-all ${
            activeScreen === 'confirmation'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Offer Quote
        </button>
      </div>

      {/* Device Frame */}
      <div className="relative w-[320px] h-[640px] bg-slate-950 rounded-[44px] p-3 shadow-2xl ring-1 ring-slate-800 flex flex-col justify-between select-none">
        {/* Notch / Speaker bar */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-5 bg-slate-950 rounded-b-2xl z-30 flex items-center justify-center">
          <div className="w-12 h-1 bg-slate-800 rounded-full" />
        </div>

        {/* Screen Bezel Container */}
        <div
          className="relative w-full h-full rounded-[34px] overflow-hidden flex flex-col transition-colors duration-300"
          style={{ backgroundColor: background, color: text }}
        >
          {/* Status Bar */}
          <div className="px-5 pt-2 pb-1.5 flex items-center justify-between text-[11px] font-semibold opacity-75 z-20">
            <span>09:41</span>
            <div className="flex items-center gap-1.5">
              <Signal className="w-3 h-3" />
              <Wifi className="w-3 h-3" />
              <Battery className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* SCREEN 1: Home Feed */}
          {activeScreen === 'home' && (
            <div className="flex-1 overflow-y-auto px-4 pb-14 space-y-3.5">
              {/* Header */}
              <div className="flex items-center justify-between pt-1">
                <div>
                  <div className="flex items-center gap-1 text-[10px] font-medium opacity-70">
                    <MapPin className="w-3 h-3" style={{ color: primary }} />
                    <span>DHA Phase 5, Lahore</span>
                  </div>
                  <h3 className="font-bold text-base tracking-tight leading-tight">
                    HomEase Services
                  </h3>
                </div>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center relative shadow-xs"
                  style={{ backgroundColor: `${primary}15` }}
                >
                  <Bell className="w-4 h-4" style={{ color: primary }} />
                  <span
                    className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                    style={{ backgroundColor: accent }}
                  />
                </div>
              </div>

              {/* Search Box */}
              <div
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs shadow-xs border"
                style={{
                  backgroundColor: `${primary}08`,
                  borderColor: `${primary}20`,
                }}
              >
                <Search className="w-3.5 h-3.5 opacity-50" />
                <span className="opacity-60 text-[11px]">Search AC, plumbing, cleaning...</span>
              </div>

              {/* Featured Promo Hero */}
              <div
                className="p-3.5 rounded-2xl text-white shadow-md relative overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${primary} 0%, ${primary}dd 70%, ${accent} 100%)`,
                }}
              >
                <div className="relative z-10 space-y-1">
                  <div
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0.25)' }}
                  >
                    <Sparkles className="w-2.5 h-2.5" />
                    <span>Seasonal Specials</span>
                  </div>
                  <h4 className="text-sm font-extrabold leading-tight">
                    AC Master Servicing
                  </h4>
                  <p className="text-[11px] opacity-90">
                    Get up to 20% off verified AC repair providers today.
                  </p>
                  <button
                    className="mt-1 px-3 py-1 rounded-lg text-[11px] font-bold shadow-xs cursor-pointer"
                    style={{ backgroundColor: accent, color: '#FFFFFF' }}
                  >
                    Explore Quotes
                  </button>
                </div>
              </div>

              {/* Quick Categories Row */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold">Top Categories</span>
                  <span className="text-[10px] font-semibold" style={{ color: primary }}>
                    View All
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { label: 'AC Service', icon: Droplets },
                    { label: 'Plumbing', icon: Wrench },
                    { label: 'Electrician', icon: Zap },
                    { label: 'Cleaning', icon: Sparkles },
                  ].map((cat, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shadow-xs"
                        style={{
                          backgroundColor: i === 0 ? primary : `${primary}12`,
                          color: i === 0 ? '#FFFFFF' : primary,
                        }}
                      >
                        <cat.icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-medium leading-tight">{cat.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Popular Service Card */}
              <div
                className="p-3 rounded-xl border shadow-xs space-y-2"
                style={{
                  backgroundColor: `${text}05`,
                  borderColor: `${text}15`,
                }}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span
                      className="px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wide uppercase"
                      style={{ backgroundColor: `${accent}25`, color: accent }}
                    >
                      Top Rated
                    </span>
                    <h5 className="font-bold text-xs mt-1">Split AC Deep Cleaning</h5>
                    <p className="text-[10px] opacity-70">Chemical coil wash + drain flush</p>
                  </div>
                  <div className="flex items-center gap-0.5 text-[10px] font-bold" style={{ color: accent }}>
                    <Star className="w-3 h-3 fill-current" />
                    <span>4.9</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: `${text}10` }}>
                  <div>
                    <span className="text-[9px] opacity-60 block">Customer Asking</span>
                    <span className="text-xs font-bold" style={{ color: primary }}>
                      PKR 2,500
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveScreen('booking')}
                    className="px-3 py-1 rounded-lg text-[11px] font-bold text-white shadow-xs cursor-pointer"
                    style={{ backgroundColor: primary }}
                  >
                    Book Now
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SCREEN 2: Service Detail */}
          {activeScreen === 'booking' && (
            <div className="flex-1 overflow-y-auto px-4 pb-14 space-y-3.5">
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => setActiveScreen('home')}
                  className="text-xs font-semibold px-2 py-1 rounded-md"
                  style={{ backgroundColor: `${primary}15`, color: primary }}
                >
                  ← Back
                </button>
                <h3 className="font-bold text-sm truncate">AC Master Servicing</h3>
              </div>

              <div
                className="p-3.5 rounded-2xl text-white shadow-md"
                style={{ backgroundColor: primary }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold tracking-wider uppercase opacity-80">
                    HomEase Verified
                  </span>
                  <div
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                    style={{ backgroundColor: accent, color: '#FFFFFF' }}
                  >
                    Guaranteed Safe
                  </div>
                </div>
                <h4 className="text-sm font-bold mt-1">Direct Counter-Offer Flow</h4>
                <p className="text-[11px] opacity-90 mt-0.5">
                  Propose your asking price. Verified technicians will submit competitive offers.
                </p>
              </div>

              <div
                className="p-3 rounded-xl border space-y-2"
                style={{ backgroundColor: `${text}05`, borderColor: `${text}15` }}
              >
                <div className="text-xs font-bold">Your Service Request</div>
                <div className="flex items-center justify-between text-xs">
                  <span className="opacity-70">Category</span>
                  <span className="font-semibold">AC Repair & Maintenance</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="opacity-70">Customer Asking Price</span>
                  <span className="font-bold font-mono" style={{ color: primary }}>
                    PKR 3,000
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="opacity-70">Service Schedule</span>
                  <span className="font-medium flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Tomorrow, 10:00 AM
                  </span>
                </div>
              </div>

              <button
                onClick={() => setActiveScreen('confirmation')}
                className="w-full py-2.5 rounded-xl font-bold text-xs text-white shadow-sm cursor-pointer"
                style={{ backgroundColor: primary }}
              >
                Submit Request with Palette
              </button>
            </div>
          )}

          {/* SCREEN 3: Offer Quote Confirmation */}
          {activeScreen === 'confirmation' && (
            <div className="flex-1 overflow-y-auto px-4 pb-14 flex flex-col justify-center items-center text-center space-y-3">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center shadow-md"
                style={{ backgroundColor: `${primary}20` }}
              >
                <CheckCircle2 className="w-8 h-8" style={{ color: primary }} />
              </div>
              <div>
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                  style={{ backgroundColor: `${accent}25`, color: accent }}
                >
                  Offer Accepted
                </span>
                <h3 className="font-extrabold text-base mt-1">Technician Assigned!</h3>
                <p className="text-[11px] opacity-75 max-w-[220px] mx-auto mt-0.5">
                  Muhammad Tariq agreed to your price and is en route.
                </p>
              </div>

              <div
                className="w-full p-3 rounded-xl border text-left space-y-1.5 text-xs"
                style={{ backgroundColor: `${text}05`, borderColor: `${text}15` }}
              >
                <div className="flex justify-between">
                  <span className="opacity-70">Agreed Price</span>
                  <span className="font-bold font-mono" style={{ color: primary }}>
                    PKR 2,800
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="opacity-70">Provider Rating</span>
                  <span className="font-semibold flex items-center gap-0.5" style={{ color: accent }}>
                    <Star className="w-3 h-3 fill-current" /> 4.9 (84 jobs)
                  </span>
                </div>
              </div>

              <button
                onClick={() => setActiveScreen('home')}
                className="w-full py-2 rounded-xl font-bold text-xs text-white shadow-xs cursor-pointer"
                style={{ backgroundColor: primary }}
              >
                Back to Feed
              </button>
            </div>
          )}

          {/* Bottom App Navigation Bar */}
          <div
            className="absolute bottom-0 left-0 right-0 h-13 px-4 flex items-center justify-around border-t z-20 backdrop-blur-xs"
            style={{
              backgroundColor: `${background}fa`,
              borderColor: `${text}12`,
            }}
          >
            {[
              { label: 'Home', icon: Home, active: activeScreen === 'home' },
              { label: 'Orders', icon: Clock, active: activeScreen === 'booking' },
              { label: 'Chat', icon: MessageSquare, active: false },
              { label: 'Profile', icon: User, active: false },
            ].map((tab, idx) => (
              <button
                key={idx}
                onClick={() => {
                  if (tab.label === 'Home') setActiveScreen('home');
                  if (tab.label === 'Orders') setActiveScreen('booking');
                }}
                className="flex flex-col items-center gap-0.5 text-[9px] font-medium"
                style={{
                  color: tab.active ? primary : `${text}70`,
                }}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Device Home Indicator Bar */}
        <div className="w-24 h-1 bg-slate-700 rounded-full mx-auto mt-2" />
      </div>

      {/* Theme Info & Contrast Badge */}
      <div className="mt-3 flex items-center gap-2">
        <span className="text-[11px] font-semibold text-slate-700">
          {isDraft ? 'Draft Preview:' : 'Theme:'} <span className="font-bold text-slate-900">{theme.name}</span>
        </span>
        <span
          className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
            passesWcag
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-amber-50 text-amber-800 border-amber-300'
          }`}
          title={`Contrast ratio: ${textBgContrast.toFixed(2)}:1`}
        >
          {passesWcag ? `✓ WCAG AA (${textBgContrast.toFixed(1)}:1)` : `Low Contrast (${textBgContrast.toFixed(1)}:1)`}
        </span>
      </div>
    </div>
  );
};

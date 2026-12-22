import React from 'react';
import {
  Smartphone,
  ShieldCheck,
  Trash2,
  Download,
  Wrench,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  ArrowLeft,
  Mic,
  PhoneCall,
  Lock,
} from 'lucide-react';

export type PublicRoute = '/download' | '/privacy' | '/delete-account';

interface PublicPagesProps {
  route: PublicRoute;
  onNavigate: (path: PublicRoute | '/') => void;
}

const APP_LINKS = {
  androidApkReleaseUrl:
    'https://e236oigzmi0sc16b.public.blob.vercel-storage.com/releases/HomEase-v1.0-release.apk',
  androidApkDebugUrl:
    'https://e236oigzmi0sc16b.public.blob.vercel-storage.com/releases/HomEase-v1.0-debug-exhibition.apk',
  googlePlayUrl: '', // Populate with https://play.google.com/store/apps/details?id=com.fyntryx.homease once Play Console enrollment completes
  iosTestFlightUrl: '', // Populate with https://testflight.apple.com/join/... once Apple Developer Program enrollment completes
};

const VERTICALS = [
  { name: 'Plumbing & Water', desc: 'Leaks, geysers, motors & drainage' },
  { name: 'Electrical & Power', desc: 'Breakers, UPS, wiring & fixtures' },
  { name: 'AC & Climate', desc: 'Split AC servicing, gas & cooling' },
  { name: 'Appliance Repair', desc: 'Fridges, washing machines & ovens' },
];

export const PublicPages: React.FC<PublicPagesProps> = ({ route, onNavigate }) => {
  const go = (path: PublicRoute | '/') => (e: React.MouseEvent) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#192A24] flex flex-col">
      <header className="border-b border-[#DDE2D8] bg-[#FAF9F5]/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="/download"
            onClick={go('/download')}
            className="flex items-center gap-2.5 text-[#153C30] font-bold tracking-tight"
          >
            <span className="w-9 h-9 rounded-xl bg-[#153C30] text-[#FAF9F5] flex items-center justify-center font-extrabold text-base">
              H
            </span>
            <span className="text-lg">HomEase</span>
            <span className="hidden sm:inline text-xs font-medium text-[#52605A] ml-1">
              Understand · Resolve · Remember
            </span>
          </a>

          <nav className="flex items-center gap-2 sm:gap-4 text-xs font-semibold">
            <a
              href="/download"
              onClick={go('/download')}
              className={`px-3 py-1.5 rounded-full transition-colors ${
                route === '/download'
                  ? 'bg-[#153C30] text-white'
                  : 'text-[#52605A] hover:text-[#153C30]'
              }`}
            >
              Download
            </a>
            <a
              href="/privacy"
              onClick={go('/privacy')}
              className={`px-3 py-1.5 rounded-full transition-colors ${
                route === '/privacy'
                  ? 'bg-[#153C30] text-white'
                  : 'text-[#52605A] hover:text-[#153C30]'
              }`}
            >
              Privacy
            </a>
            <a
              href="/delete-account"
              onClick={go('/delete-account')}
              className={`px-3 py-1.5 rounded-full transition-colors ${
                route === '/delete-account'
                  ? 'bg-[#153C30] text-white'
                  : 'text-[#52605A] hover:text-[#153C30]'
              }`}
            >
              Account Deletion
            </a>
            <a
              href="/"
              onClick={go('/')}
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DDE2D8] text-[#52605A] hover:text-[#153C30]"
            >
              Ops HQ
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        {route === '/download' && (
          <>
            <section className="rounded-3xl bg-[#153C30] text-[#FAF9F5] p-8 sm:p-10 shadow-sm relative overflow-hidden">
              <div className="max-w-2xl space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#FF9368] text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  AI-First Home Services Orchestration
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                  Describe the home problem in English, Urdu, or Roman Urdu. HomEase handles the rest.
                </h1>
                <p className="text-sm sm:text-base text-[#D7E2DC] leading-relaxed">
                  From voice intake and deterministic competitive offers to live technician arrival,
                  in-app Agora calling, and My Home repair memory — built for households and skilled specialists across Pakistan.
                </p>

                <div className="pt-2 flex flex-wrap gap-3">
                  <a
                    href={APP_LINKS.androidApkReleaseUrl}
                    download="HomEase-v1.0-release.apk"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FF9368] text-[#153C30] font-bold text-sm hover:opacity-95 transition-opacity"
                  >
                    <Download className="w-4 h-4" />
                    Download Android APK (v1.0 Signed Release · 151 MB)
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <a
                    href={APP_LINKS.androidApkDebugUrl}
                    download="HomEase-v1.0-debug-exhibition.apk"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/15 text-white font-semibold text-xs border border-white/25 hover:bg-white/20 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-[#FF9368]" />
                    Exhibition Upgrade APK (Debug Keystore · 160 MB)
                  </a>

                  {APP_LINKS.googlePlayUrl ? (
                    <a
                      href={APP_LINKS.googlePlayUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#153C30] font-bold text-sm"
                    >
                      Get it on Google Play
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 text-white/90 text-xs font-semibold border border-white/15">
                      <Smartphone className="w-4 h-4 text-[#FF9368]" />
                      Google Play · Pending Developer Verification
                    </span>
                  )}

                  {APP_LINKS.iosTestFlightUrl ? (
                    <a
                      href={APP_LINKS.iosTestFlightUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#153C30] font-bold text-sm"
                    >
                      Join iOS TestFlight
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 text-white/90 text-xs font-semibold border border-white/15">
                      <Smartphone className="w-4 h-4 text-[#FF9368]" />
                      iOS TestFlight · Pending Paid Apple Enrollment
                    </span>
                  )}
                </div>
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {VERTICALS.map((v) => (
                <div
                  key={v.name}
                  className="bg-white rounded-2xl border border-[#DDE2D8] p-5 flex items-start gap-3.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EEF3EF] text-[#153C30] flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-sm text-[#192A24]">{v.name}</h2>
                    <p className="text-xs text-[#52605A] mt-0.5">{v.desc}</p>
                  </div>
                </div>
              ))}
            </section>

            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 space-y-2">
                <Mic className="w-5 h-5 text-[#153C30]" />
                <h3 className="font-bold text-sm">Bilingual Voice Concierge</h3>
                <p className="text-xs text-[#52605A] leading-relaxed">
                  Speak naturally in English or Urdu. Structured Level-3 confirmations protect budgets and schedules.
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 space-y-2">
                <PhoneCall className="w-5 h-5 text-[#153C30]" />
                <h3 className="font-bold text-sm">Private In-App Calling</h3>
                <p className="text-xs text-[#52605A] leading-relaxed">
                  Participant-isolated Agora RTC voice calls and chat stay active strictly during confirmed visits.
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-[#DDE2D8] p-5 space-y-2">
                <Lock className="w-5 h-5 text-[#153C30]" />
                <h3 className="font-bold text-sm">Verified Technicians</h3>
                <p className="text-xs text-[#52605A] leading-relaxed">
                  Providers undergo CNIC identity vetting in Operations HQ before bidding or accepting work.
                </p>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-[#DDE2D8] p-6 space-y-3">
              <h2 className="font-bold text-base text-[#153C30]">
                Exhibition Device Installation Guide
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#52605A] leading-relaxed">
                <div className="p-4 rounded-xl bg-[#FAF9F5] border border-[#E5E8E1] space-y-1.5">
                  <div className="font-bold text-[#192A24]">Android (`com.fyntryx.homease`)</div>
                  <p>1. Tap <strong>Download Android APK (v1.0 Signed Release)</strong> above — direct HTTPS download, no login required.</p>
                  <p>2. Open the downloaded <code className="text-[#153C30]">HomEase-v1.0-release.apk</code> on your Android phone (allow browser/Files APK install if prompted), or via USB: <code className="text-[#153C30]">adb install -r HomEase-v1.0-release.apk</code>.</p>
                  <p>3. Use the Exhibition Upgrade APK only if replacing an earlier debug-signed install without uninstalling first.</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF9F5] border border-[#E5E8E1] space-y-1.5">
                  <div className="font-bold text-[#192A24]">iOS (`com.fyntryx.homease.ios`)</div>
                  <p>1. Connect iPhone via USB to Mac running Xcode and select the connected device.</p>
                  <p>2. Build & run scheme <code className="text-[#153C30]">HomEase</code> (Personal Team installs stay valid for 7 days).</p>
                  <p>3. On iPhone, trust the developer profile under Settings → General → VPN & Device Management.</p>
                </div>
              </div>
            </section>
          </>
        )}

        {route === '/privacy' && (
          <section className="bg-white rounded-3xl border border-[#DDE2D8] p-7 sm:p-9 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF3EF] text-[#153C30] flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#192A24]">HomEase Privacy Disclosures</h1>
                <p className="text-xs text-[#52605A]">Effective Date: December 22, 2026 · Package ID: com.fyntryx.homease / com.fyntryx.homease.ios</p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-[#35453E] leading-relaxed">
              <div>
                <h2 className="font-bold text-[#153C30] mb-1">1. Information We Collect</h2>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                  <li><strong>Account & Phone Identity:</strong> Pakistani mobile number in E.164 format for WhatsApp OTP verification, display name, and role (Customer or Provider).</li>
                  <li><strong>Service & Location Data:</strong> City area, service address, and device GPS coordinates used to match nearby approved providers within a 40 km ceiling. Unassigned providers only see approximate city area, never your full street address or phone number.</li>
                  <li><strong>Provider Vetting (Technicians Only):</strong> CNIC number, date of birth, payout preferences, and private front/back CNIC and profile photographs stored in access-controlled private storage restricted to authorized administrators.</li>
                  <li><strong>Microphone & Speech Recognition (Optional):</strong> Audio is captured only when you tap the Voice Concierge microphone or start an in-app Agora voice call between assigned call participants. Raw voice audio is not retained as recordings on HomEase servers.</li>
                  <li><strong>Device Push Tokens:</strong> Firebase Cloud Messaging (FCM) tokens on Android solely for booking alerts, offers, and chat messages.</li>
                </ul>
              </div>

              <div>
                <h2 className="font-bold text-[#153C30] mb-1">2. AI Processing & Data Minimization</h2>
                <p className="text-xs sm:text-sm">
                  When using HomEase Concierge or Provider Copilot, problem descriptions and relevant service history are processed server-side to structure booking drafts and recommendations. Identity documents (CNIC), payout numbers, and private street details are excluded from AI prompts.
                </p>
              </div>

              <div>
                <h2 className="font-bold text-[#153C30] mb-1">3. Third-Party Processors & Zero Ad Tracking</h2>
                <p className="text-xs sm:text-sm">
                  HomEase does not sell personal data and does not use third-party advertising SDKs or cross-app tracking (IDFA / Advertising ID). Operational processors include Supabase (database & auth), OTP.com / Meta Cloud API (OTP delivery), Anthropic Claude (AI intake), Agora (participant-scoped audio calling), and Firebase Cloud Messaging (push notifications).
                </p>
              </div>

              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href="/delete-account"
                  onClick={go('/delete-account')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#153C30] underline"
                >
                  View Account Deletion Instructions →
                </a>
                <a
                  href="/download"
                  onClick={go('/download')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52605A]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Download Page
                </a>
              </div>
            </div>
          </section>
        )}

        {route === '/delete-account' && (
          <section className="bg-white rounded-3xl border border-[#DDE2D8] p-7 sm:p-9 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FDF1EC] text-[#B44A2B] flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#192A24]">Delete Your HomEase Account</h1>
                <p className="text-xs text-[#52605A]">In-App Self-Service Deletion & Data Retention Policy</p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-[#35453E] leading-relaxed">
              <div className="p-4 rounded-2xl bg-[#F4F7F3] border border-[#D4DFD5] space-y-2">
                <h2 className="font-bold text-[#153C30] flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4" /> Immediate In-App Deletion (Android & iOS)
                </h2>
                <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm">
                  <li>Open the <strong>HomEase</strong> app on Android or iPhone while signed in.</li>
                  <li>Go to the <strong>Profile</strong> tab (Customers) or <strong>Account</strong> tab (Providers).</li>
                  <li>Scroll to the bottom and tap <strong>Delete Account Permanently</strong>, then confirm.</li>
                </ol>
              </div>

              <div>
                <h2 className="font-bold text-[#153C30] mb-1">What Data Is Permanently Deleted vs. Retained</h2>
                <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                  <li><strong>Deleted Immediately:</strong> Your authentication identity, phone number, profile, saved addresses, device notification tokens, AI conversations/drafts, provider location records, pending offers, and private verification documents in storage.</li>
                  <li><strong>Anonymized Marketplace Records:</strong> Completed historical jobs retain non-identifying category/price audit records with your name, phone number, address, and GPS coordinates scrubbed.</li>
                  <li><strong>Active Visit Safeguard:</strong> Accounts with accepted, en-route, or in-progress bookings must complete or cancel those bookings before deletion can proceed.</li>
                </ul>
              </div>

              <div className="text-xs text-[#52605A]">
                Unable to access the mobile app? Contact HomEase Support at <span className="font-mono text-[#192A24]">privacy@fyntryx.org</span> from your registered details for verified manual removal within 7 days.
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-[#DDE2D8] py-6 text-center text-xs text-[#52605A]">
        HomEase by Fyntryx · Android <span className="font-mono">com.fyntryx.homease</span> · iOS <span className="font-mono">com.fyntryx.homease.ios</span>
      </footer>
    </div>
  );
};

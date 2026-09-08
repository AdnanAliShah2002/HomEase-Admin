import React, { useState } from 'react';
import {
  Smartphone,
  AlertTriangle,
  Code2,
  Copy,
  Check,
  ExternalLink,
  Layers,
  RefreshCw,
  Database,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export const MobileArchitectureNotice: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedSection(key);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const KOTLIN_ARCHITECTURE_SNIPPET = `// 1. Data Model for App Theme & Default Fallback (Coral Sunset)
@Serializable
data class MobileAppTheme(
    val id: String,
    val name: String,
    @SerialName("primary_color") val primaryColor: String,
    @SerialName("accent_color") val accentColor: String,
    @SerialName("background_color") val backgroundColor: String,
    @SerialName("text_color") val textColor: String,
    @SerialName("is_active") val isActive: Boolean = true
)

// Default app theme & offline fallback is Coral Sunset
val DEFAULT_FALLBACK_THEME = MobileAppTheme(
    id = "theme-coral-sunset",
    name = "Coral Sunset",
    primaryColor = "#DC5F45",
    accentColor = "#2A9D8F",
    backgroundColor = "#FFFBF7",
    textColor = "#292524",
    isActive = true
)

// 2. Fetch Active Theme from Supabase on App Launch
suspend fun fetchActiveTheme(supabaseClient: SupabaseClient): MobileAppTheme? {
    return try {
        val theme = supabaseClient.from("app_themes")
            .select { filter { eq("is_active", true) } }
            .decodeSingleOrNull<MobileAppTheme>()
            
        // Cache to local Jetpack DataStore / SharedPreferences for offline fallback
        theme?.let { localThemeDataStore.saveTheme(it) }
        theme
    } catch (e: Exception) {
        // Fallback to locally cached theme when offline
        localThemeDataStore.getCachedTheme() ?: DEFAULT_FALLBACK_THEME
    }
}

// 3. Compose Dynamic Runtime Theme Wrapper
@Composable
fun HomEaseDynamicTheme(
    activeTheme: MobileAppTheme = rememberActiveThemeState(),
    content: @Composable () -> Unit
) {
    val colorScheme = lightColorScheme(
        primary = Color(android.graphics.Color.parseColor(activeTheme.primaryColor)),
        secondary = Color(android.graphics.Color.parseColor(activeTheme.accentColor)),
        background = Color(android.graphics.Color.parseColor(activeTheme.backgroundColor)),
        onBackground = Color(android.graphics.Color.parseColor(activeTheme.textColor))
    )
    MaterialTheme(colorScheme = colorScheme, content = content)
}`;

  return (
    <div className="bg-amber-50/70 border border-amber-300/80 rounded-xl p-5 text-slate-800 shadow-xs">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0 shadow-2xs border border-amber-200">
            <Smartphone className="w-5 h-5 text-amber-800" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200 text-amber-950 uppercase tracking-wide">
                Architectural Advisory
              </span>
              <h4 className="font-bold text-slate-900 text-sm">
                Mobile App Implementation Notice (Separate Scoped Task)
              </h4>
            </div>
            <p className="text-xs text-slate-700 mt-1 max-w-3xl leading-relaxed">
              The HomEase Android Kotlin codebase currently uses hardcoded color constants in the UI layer. 
              Enabling dynamic palette switching from this dashboard requires introducing a runtime theme provider 
              layer in Kotlin rather than referencing static constants. This should be treated as its own scoped 
              engineering task for the Android app repository.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-1 text-xs font-bold text-amber-900 hover:text-amber-950 px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 transition-colors cursor-pointer shrink-0"
        >
          <span>{isExpanded ? 'Hide Specs' : 'View Mobile Specs'}</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Expanded Technical Specifications */}
      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-amber-200/80 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-white/80 rounded-lg border border-amber-200 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center font-bold text-[11px]">
                  1
                </span>
                <span>Runtime State Layer</span>
              </div>
              <p className="text-slate-600 text-[11px] leading-normal">
                Replace static XML / Kotlin color declarations with a reactive Jetpack Compose <code className="font-mono text-[10px] bg-amber-100 px-1 py-0.5 rounded">MaterialTheme</code> state or ViewModel theme provider.
              </p>
            </div>

            <div className="p-3 bg-white/80 rounded-lg border border-amber-200 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center font-bold text-[11px]">
                  2
                </span>
                <span>Launch-Time Query</span>
              </div>
              <p className="text-slate-600 text-[11px] leading-normal">
                Query Supabase <code className="font-mono text-[10px] bg-amber-100 px-1 py-0.5 rounded">app_themes where is_active = true</code> during app startup / home screen resume.
              </p>
            </div>

            <div className="p-3 bg-white/80 rounded-lg border border-amber-200 space-y-1">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-amber-200 text-amber-900 flex items-center justify-center font-bold text-[11px]">
                  3
                </span>
                <span>Offline Fallback Cache</span>
              </div>
              <p className="text-slate-600 text-[11px] leading-normal">
                Store the last-fetched theme in Jetpack DataStore / Room cache so user screens render instantly when opened offline without white flashes.
              </p>
            </div>
          </div>

          {/* Kotlin Code Snippet */}
          <div className="relative rounded-lg overflow-hidden bg-slate-900 text-slate-200 text-xs font-mono">
            <div className="flex items-center justify-between px-4 py-2 bg-slate-950 border-b border-slate-800 text-[11px] text-slate-400">
              <div className="flex items-center gap-2">
                <Code2 className="w-3.5 h-3.5 text-teal-400" />
                <span>Kotlin / Jetpack Compose Theme Integration Blueprint</span>
              </div>
              <button
                onClick={() => handleCopy('kotlin', KOTLIN_ARCHITECTURE_SNIPPET)}
                className="flex items-center gap-1 text-slate-300 hover:text-white transition-colors cursor-pointer text-[10px]"
              >
                {copiedSection === 'kotlin' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Snippet</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 overflow-x-auto text-[11px] leading-relaxed">
              <code>{KOTLIN_ARCHITECTURE_SNIPPET}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

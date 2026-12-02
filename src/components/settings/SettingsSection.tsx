import React, { useState, useEffect } from 'react';
import { 
  Store, Save, RefreshCw, Download, Upload, ShieldCheck, Trash2,
  CheckCircle2, Monitor, MessageCircle, Image as ImageIcon, FileText,
  ArrowLeft, ChevronRight, Settings, Sparkles, Key, Eye, EyeOff
} from 'lucide-react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useThemeStore, APP_THEMES } from '../../store/useThemeStore';
import { ShopProfileSchema } from '../../utils/validation';
import { PwaInstallModal } from '../common/PwaInstallModal';
import { WINDOWS_EXE_URL } from '../../utils/constants';
import { usePwaInstall } from '../../utils/usePwaInstall';

interface SettingsSectionProps {
  onToast: (type: 'success' | 'error' | 'info', title: string, desc?: string) => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({ onToast }) => {
  const { 
    shopProfile, isLoading,
    loadSettings, saveShopProfile, exportBackupJSON, importBackupJSON, clearAllDemoData
  } = useSettingsStore();
  const { theme: activeTheme, setTheme } = useThemeStore();

  const [activeTab, setActiveTab] = useState<'shop' | 'backup' | null>(null);
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(() => 
    typeof window !== 'undefined' ? localStorage.getItem('webrajya_last_backup_date') : null
  );

  // Local form states
  const [profileForm, setProfileForm] = useState(shopProfile);
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const { hasNativePrompt, isInstalled, isStandalone, isIos, promptInstall } = usePwaInstall();
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [installModalTab, setInstallModalTab] = useState<'windows' | 'pwa'>('windows');
  const isInsideElectron = typeof window !== 'undefined' && !!window.electronAPI?.isElectron;

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isDirty) {
      setProfileForm(shopProfile);
    }
  }, [shopProfile, isDirty]);

  const handleProfileChange = (field: keyof typeof profileForm, value: string) => {
    const next = { ...profileForm, [field]: value };
    setProfileForm(next);
    setIsDirty(true);
    setSaveStatus('saving');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

    saveTimeoutRef.current = setTimeout(async () => {
      await saveShopProfile(next);
      setIsDirty(false);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2500);
    }, 350);
  };

  const handleProfileBlur = async () => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    setSaveStatus('saving');
    await saveShopProfile(profileForm);
    setIsDirty(false);
    setSaveStatus('saved');
    setTimeout(() => setSaveStatus('idle'), 2500);
  };

  const handleSaveShopProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    const result = ShopProfileSchema.safeParse(profileForm);
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.issues.forEach((err) => {
        if (err.path[0]) errors[err.path[0].toString()] = err.message;
      });
      setProfileErrors(errors);
      const firstError = result.error.issues[0]?.message || 'Please check required fields';
      onToast('error', 'Validation Notice', firstError);
      return;
    }
    setProfileErrors({});
    setSaveStatus('saving');
    await saveShopProfile(profileForm);
    setIsDirty(false);
    setSaveStatus('saved');
    onToast('success', 'Shop Profile Saved', 'Updated invoice header and shop details');
    setTimeout(() => setSaveStatus('idle'), 2500);
  };

  const handleDownloadBackup = async () => {
    const jsonStr = await exportBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WebRajya_Backup_${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    const nowIso = new Date().toISOString();
    if (typeof window !== 'undefined') {
      localStorage.setItem('webrajya_last_backup_date', nowIso);
      setLastBackupTime(nowIso);
    }
    onToast('success', 'Backup Exported', 'Downloaded full JSON database backup file.');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const res = await importBackupJSON(content);
      if (res.success) {
        onToast('success', 'Database Restored!', res.message);
      } else {
        onToast('error', 'Import Failed', res.message);
      }
    };
    reader.readAsText(file);
  };

  const handleClearDemoData = async () => {
    if (confirm('Are you sure you want to delete all local data and reset local cache? This will clear local records and resync cleanly.')) {
      await clearAllDemoData();
      onToast('success', 'Local Data Cleared & Reset', 'Clean state ready.');
    }
  };

  const renderOfficialAppsBanner = () => (
    isInsideElectron ? (
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#1E3A8A] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm border border-blue-900/40">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white p-1 shrink-0 overflow-hidden shadow-xs">
            <img src="/logo.png" alt="WebRajya Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-600 px-2 py-0.5 rounded text-white flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                Windows Desktop App Active
              </span>
              <span className="text-xs font-black text-white">WebRajya Native Edition</span>
            </div>
            <p className="text-[11px] text-blue-100/80 mt-0.5">
              Running with native Windows print spooler access & 0-click silent printing.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/brochure.html"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/20 flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Open Printable A4 Product Brochure"
          >
            <FileText className="w-3.5 h-3.5 text-blue-200" />
            <span>Sales Brochure</span>
          </a>
          <span className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-bold text-blue-200 border border-white/15">
            Desktop Client v1.0.0
          </span>
        </div>
      </div>
    ) : (
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#123B70] to-[#1E3A8A] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm border border-blue-900/40">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white p-1 shrink-0 overflow-hidden shadow-xs">
            <img src="/logo.png" alt="WebRajya Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider bg-[#2563EB] px-2 py-0.5 rounded text-white">
                Official Apps
              </span>
              <span className="text-xs font-black text-white">Get WebRajya for Windows & Mobile</span>
            </div>
            <p className="text-[11px] text-blue-100/80 mt-0.5">
              Download Windows .exe for 0-click silent printing, or install Chrome PWA on mobile/tablet.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full sm:w-auto">
          <a
            href="/brochure.html"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border border-white/20 transition-all cursor-pointer"
            title="Open Printable A4 Product Brochure"
          >
            <FileText className="w-4 h-4 text-blue-200" />
            <span>Sales Brochure</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setInstallModalTab(typeof navigator !== 'undefined' && /win/i.test(navigator.userAgent) ? 'windows' : 'pwa');
              setIsInstallModalOpen(true);
            }}
            className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-xs transition-colors shrink-0 cursor-pointer active:scale-95"
          >
            <Download className="w-4 h-4 text-emerald-200" />
            <span>{isInstalled || isStandalone ? 'App Ready • Open Info' : 'Download / Install App'}</span>
          </button>
        </div>
      </div>
    )
  );

  const settingCategories = [
    {
      id: 'shop' as const,
      title: 'Institute Profile & Header',
      subtitle: 'Institute name, address, contact phone, logo, bank/UPI details & receipt header',
      icon: <Store className="w-5 h-5 text-[#2563EB]" />,
      iconBg: 'bg-blue-50 text-[#2563EB] border-blue-200',
      meta: shopProfile.shopName || 'Configured'
    },
    {
      id: 'backup' as const,
      title: 'Data Backup & Restore',
      subtitle: 'Export JSON v2.0 database backup, restore records & Supabase cloud sync',
      icon: <Download className="w-5 h-5 text-[#7C3AED]" />,
      iconBg: 'bg-purple-50 text-[#7C3AED] border-purple-200',
      meta: 'Backup v2.0'
    }
  ];

  return (
    <div className="max-w-4xl md:max-w-6xl lg:max-w-7xl mx-auto space-y-4 font-sans text-[#172B4D] pb-24 md:pb-6">
      {/* CASE 1: Main Settings Hub Menu (activeTab === null) */}
      {activeTab === null && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Header Card */}
          <div className="bg-white border border-[#D8E1EC] rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#2563EB]/10 to-[#1E3A8A]/15 border border-[#2563EB]/25 flex items-center justify-center text-[#2563EB] shadow-2xs shrink-0">
                  <Store className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-black text-[#172B4D] tracking-tight">
                    Settings & Configuration
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                    Configure institute profile, UPI payment ID, and database backup
                  </p>
                </div>
              </div>

              {/* Desktop Quick Status Bar (hidden on mobile) */}
              <div className="hidden md:flex items-center gap-2 shrink-0">
                <div className="px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center gap-2 text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-[#64748B] font-medium">Receipts:</span>
                  <span className="font-bold text-[#172B4D]">WhatsApp Digital</span>
                </div>
              </div>
            </div>
          </div>

          {/* Theme Colour Picker */}
          <div className="bg-white border border-[#D8E1EC] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#172B4D]">App Theme Colours</h3>
                <p className="text-[11px] text-[#64748B]">
                  Choose a colour theme for your tuition register
                </p>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-stone-100 text-stone-700">
                {activeTheme.name}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
              {APP_THEMES.map((t) => {
                const selected = activeTheme.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTheme(t.id);
                      onToast('success', 'Theme Updated', `Switched to ${t.name}`);
                    }}
                    className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-stone-900 shadow-sm bg-stone-50'
                        : 'border-stone-200 hover:border-stone-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-2">
                      <span
                        className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: t.primary }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: t.accent }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border border-black/10 shrink-0"
                        style={{ backgroundColor: t.bg }}
                      />
                    </div>
                    <div className="text-[11px] font-bold text-stone-800 truncate">{t.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ========================================================================= */}
          {/* MOBILE 1-COLUMN LIST (Original UX: untouched for mobile screens)         */}
          {/* ========================================================================= */}
          <div className="space-y-2.5 md:hidden">
            {settingCategories.map((cat) => (
              <div
                key={cat.id}
                onClick={() => {
                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                    try { navigator.vibrate(15); } catch (_) {}
                  }
                  setActiveTab(cat.id);
                }}
                className="p-4 bg-white hover:bg-[#F8FAFC] border border-[#D8E1EC] hover:border-[#2563EB]/40 rounded-2xl cursor-pointer transition-all shadow-2xs hover:shadow-xs active:scale-[0.99] flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${cat.iconBg} group-hover:scale-105 transition-transform`}>
                    {cat.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-[#172B4D] group-hover:text-[#2563EB] transition-colors truncate">
                        {cat.title}
                      </h3>
                      {cat.meta && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1] shrink-0 hidden sm:inline-block">
                          {cat.meta}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed line-clamp-1">
                      {cat.subtitle}
                    </p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-[#94A3B8] group-hover:text-[#2563EB] group-hover:translate-x-1 transition-all shrink-0">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </div>
            ))}
          </div>

          {/* ========================================================================= */}
          {/* DESKTOP 3-COLUMN DASHBOARD GRID (Clean, spacious, computer-friendly)      */}
          {/* ========================================================================= */}
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-4.5">
            {settingCategories.map((cat) => (
              <div
                key={cat.id}
                onClick={() => {
                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                    try { navigator.vibrate(15); } catch (_) {}
                  }
                  setActiveTab(cat.id);
                }}
                className="p-5 bg-white hover:bg-[#F8FAFC] border border-[#D8E1EC] hover:border-[#2563EB]/40 rounded-2xl cursor-pointer transition-all shadow-xs hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between gap-4 group"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${cat.iconBg} group-hover:scale-105 transition-transform`}>
                      {cat.icon}
                    </div>
                    {cat.meta && (
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1] shrink-0 group-hover:bg-[#EFF6FF] group-hover:text-[#2563EB] group-hover:border-[#BFDBFE] transition-colors">
                        {cat.meta}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-[#172B4D] group-hover:text-[#2563EB] transition-colors">
                    {cat.title}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                    {cat.subtitle}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs font-bold text-[#2563EB]">
                  <span className="group-hover:underline">Configure Settings</span>
                  <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] group-hover:bg-[#2563EB] text-[#2563EB] group-hover:text-white flex items-center justify-center transition-all group-hover:translate-x-0.5">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Official Apps Card at bottom of Hub */}
          <div className="pt-1">
            {renderOfficialAppsBanner()}
          </div>
        </div>
      )}

      {/* CASE 2: Active Sub-Setting Detail (activeTab !== null) */}
      {activeTab !== null && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Top Sticky Navigation Bar with Back Button */}
          <div className="flex items-center justify-between bg-white border border-[#D8E1EC] rounded-2xl px-4 py-3 shadow-xs sticky top-0 z-20">
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                  try { navigator.vibrate(15); } catch (_) {}
                }
                setActiveTab(null);
              }}
              className="flex items-center gap-2 px-3.5 py-1.5 bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2563EB] rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Settings</span>
            </button>

            {/* Desktop-only Quick Category Switcher (hidden on mobile) */}
            <div className="hidden md:flex items-center gap-1 bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0]">
              {settingCategories.map((cat) => {
                const isActive = activeTab === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveTab(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#2563EB] shadow-xs border border-[#CBD5E1]'
                        : 'text-[#64748B] hover:text-[#172B4D] hover:bg-white/60'
                    }`}
                  >
                    <span className="scale-90">{cat.icon}</span>
                    <span>{cat.title.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-[#172B4D] uppercase tracking-wider flex items-center gap-1.5">
                {activeTab === 'shop' && <><Store className="w-4 h-4 text-[#2563EB]" /> Institute Profile</>}
                {activeTab === 'backup' && <><Download className="w-4 h-4 text-[#7C3AED]" /> Backup & Restore</>}
              </span>
            </div>
          </div>

          {/* Form Container */}
          <div className="bg-white border border-[#D8E1EC] rounded-2xl p-4 sm:p-6 text-xs shadow-xs">
        {activeTab === 'shop' && (
          <form onSubmit={handleSaveShopProfile} className="max-w-3xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#D8E1EC] pb-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#172B4D] uppercase tracking-wider">
                  Retail Shop Details & Invoice Header
                </h3>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Fields marked with <strong className="text-red-600 font-extrabold">* (Compulsory)</strong> in red must be filled. All others are optional.
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {saveStatus === 'saving' && (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-[#2563EB] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-0.5 rounded-full animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]"></span>
                    Saving...
                  </span>
                )}
                {saveStatus === 'saved' && (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] px-2.5 py-0.5 rounded-full transition-all">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                    Auto-saved
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div className="col-span-1 sm:col-span-2">
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  Shop Name <span className="text-red-600 font-black text-sm">*</span> <span className="text-red-600 text-[10px] font-extrabold uppercase tracking-wider">(Compulsory)</span>
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.shopName}
                  onChange={(e) => handleProfileChange('shopName', e.target.value)}
                  onBlur={handleProfileBlur}
                  placeholder="e.g. WebRajya Retail Store"
                  className={`w-full px-3 py-2 bg-white rounded-lg text-[#172B4D] focus:outline-none font-bold text-sm border transition-colors ${
                    !profileForm.shopName.trim()
                      ? 'border-red-400 focus:border-red-600 focus:ring-1 focus:ring-red-400 bg-red-50/15'
                      : 'border-[#D8E1EC] focus:border-[#2563EB]'
                  }`}
                />
                {profileErrors.shopName && <p className="text-[#B91C1C] text-[11px] font-mono mt-0.5 font-bold">{profileErrors.shopName}</p>}
              </div>

              <div className="col-span-1 sm:col-span-2">
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  Tagline / Subheading <span className="text-[#64748B] text-[11px] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={profileForm.tagline}
                  onChange={(e) => handleProfileChange('tagline', e.target.value)}
                  onBlur={handleProfileBlur}
                  placeholder="e.g. Mens Clothing & Retail Store"
                  className="w-full px-3 py-2 bg-white border border-[#D8E1EC] rounded-lg text-[#172B4D] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="col-span-1 sm:col-span-2">
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  Address <span className="text-red-600 font-black text-sm">*</span> <span className="text-red-600 text-[10px] font-extrabold uppercase tracking-wider">(Compulsory)</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={profileForm.address}
                  onChange={(e) => handleProfileChange('address', e.target.value)}
                  onBlur={handleProfileBlur}
                  placeholder="Shop No., Market / Street, City, State - PIN"
                  className={`w-full px-3 py-2 bg-white rounded-lg text-[#172B4D] focus:outline-none border transition-colors ${
                    !profileForm.address.trim()
                      ? 'border-red-400 focus:border-red-600 focus:ring-1 focus:ring-red-400 bg-red-50/15'
                      : 'border-[#D8E1EC] focus:border-[#2563EB]'
                  }`}
                />
                {profileErrors.address && <p className="text-[#B91C1C] text-[11px] font-mono mt-0.5 font-bold">{profileErrors.address}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  Phone Number <span className="text-red-600 font-black text-sm">*</span> <span className="text-red-600 text-[10px] font-extrabold uppercase tracking-wider">(Compulsory)</span>
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.phone}
                  onChange={(e) => handleProfileChange('phone', e.target.value)}
                  onBlur={handleProfileBlur}
                  placeholder="e.g. 9425174721 or +91 94251 74721"
                  className={`w-full px-3 py-2 bg-white rounded-lg text-[#172B4D] focus:outline-none font-mono border transition-colors ${
                    !profileForm.phone.trim()
                      ? 'border-red-400 focus:border-red-600 focus:ring-1 focus:ring-red-400 bg-red-50/15'
                      : 'border-[#D8E1EC] focus:border-[#2563EB]'
                  }`}
                />
                {profileErrors.phone && <p className="text-[#B91C1C] text-[11px] font-mono mt-0.5 font-bold">{profileErrors.phone}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  GSTIN (15 Digits) <span className="text-[#64748B] text-[11px] font-normal">(Optional for Non-GST)</span>
                </label>
                <input
                  type="text"
                  value={profileForm.gstin}
                  onChange={(e) => handleProfileChange('gstin', e.target.value.toUpperCase())}
                  onBlur={handleProfileBlur}
                  placeholder="e.g. 23AAAAA0000A1Z5 (Leave blank if non-GST)"
                  className="w-full px-3 py-2 bg-white border border-[#D8E1EC] rounded-lg text-[#172B4D] focus:outline-none focus:border-[#2563EB] uppercase font-bold text-[#B45309] font-mono"
                />
                {profileErrors.gstin && <p className="text-[#B91C1C] text-[11px] font-mono mt-0.5 font-bold">{profileErrors.gstin}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  State / Union Territory <span className="text-[#64748B] text-[11px] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={profileForm.state || ''}
                  onChange={(e) => handleProfileChange('state', e.target.value)}
                  onBlur={handleProfileBlur}
                  placeholder="e.g. Madhya Pradesh (23)"
                  className="w-full px-3 py-2 bg-white border border-[#D8E1EC] rounded-lg text-[#172B4D] focus:outline-none focus:border-[#2563EB]"
                />
                {profileErrors.state && <p className="text-[#B91C1C] text-[11px] font-mono mt-0.5 font-bold">{profileErrors.state}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  Pincode <span className="text-[#64748B] text-[11px] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={profileForm.pincode || ''}
                  onChange={(e) => handleProfileChange('pincode', e.target.value)}
                  onBlur={handleProfileBlur}
                  placeholder="e.g. 480661"
                  className="w-full px-3 py-2 bg-white border border-[#D8E1EC] rounded-lg text-[#172B4D] focus:outline-none focus:border-[#2563EB] font-mono"
                />
                {profileErrors.pincode && <p className="text-[#B91C1C] text-[11px] font-mono mt-0.5 font-bold">{profileErrors.pincode}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  Invoice Number Prefix <span className="text-red-600 font-black text-sm">*</span> <span className="text-red-600 text-[10px] font-extrabold uppercase tracking-wider">(Compulsory)</span>
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.invoicePrefix}
                  onChange={(e) => handleProfileChange('invoicePrefix', e.target.value)}
                  onBlur={handleProfileBlur}
                  placeholder="e.g. CTC- or INV-"
                  className={`w-full px-3 py-2 bg-white rounded-lg text-[#172B4D] focus:outline-none font-mono border transition-colors ${
                    !profileForm.invoicePrefix.trim()
                      ? 'border-red-400 focus:border-red-600 focus:ring-1 focus:ring-red-400 bg-red-50/15'
                      : 'border-[#D8E1EC] focus:border-[#2563EB]'
                  }`}
                />
                {profileErrors.invoicePrefix && <p className="text-[#B91C1C] text-[11px] font-mono mt-0.5 font-bold">{profileErrors.invoicePrefix}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  UPI Payment ID (for Invoice QR) <span className="text-[#64748B] text-[11px] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={profileForm.upiId}
                  onChange={(e) => handleProfileChange('upiId', e.target.value)}
                  onBlur={handleProfileBlur}
                  className="w-full px-3 py-2 bg-white border border-[#D8E1EC] rounded-lg text-[#172B4D] focus:outline-none focus:border-[#2563EB] font-mono"
                  placeholder="e.g. yourshop@upi or 9876543210@paytm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  Bank Name <span className="text-[#64748B] text-[11px] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={profileForm.bankName}
                  onChange={(e) => handleProfileChange('bankName', e.target.value)}
                  onBlur={handleProfileBlur}
                  placeholder="e.g. State Bank of India"
                  className="w-full px-3 py-2 bg-white border border-[#D8E1EC] rounded-lg text-[#172B4D] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  Bank Account Number <span className="text-[#64748B] text-[11px] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={profileForm.accountNo}
                  onChange={(e) => handleProfileChange('accountNo', e.target.value)}
                  onBlur={handleProfileBlur}
                  placeholder="e.g. 34567890123"
                  className="w-full px-3 py-2 bg-white border border-[#D8E1EC] rounded-lg text-[#172B4D] focus:outline-none focus:border-[#2563EB] font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#172B4D] mb-1">
                  IFSC Code <span className="text-[#64748B] text-[11px] font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={profileForm.ifscCode || ''}
                  onChange={(e) => handleProfileChange('ifscCode', e.target.value.toUpperCase())}
                  onBlur={handleProfileBlur}
                  className="w-full px-3 py-2 bg-white border border-[#D8E1EC] rounded-lg text-[#172B4D] focus:outline-none focus:border-[#2563EB] font-mono uppercase"
                  placeholder="e.g. SBIN0001234"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#D8E1EC] flex items-center justify-between">
              <button
                type="submit"
                className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Save className="w-4 h-4" /> Save Shop Profile
              </button>
              <span className="text-[11px] text-[#64748B]">
                Changes auto-save automatically as you type
              </span>
            </div>
          </form>
        )}

        {activeTab === 'backup' && (
          <div className="max-w-2xl space-y-6">
            <h3 className="text-sm font-extrabold text-[#172B4D] uppercase tracking-wider border-b border-[#D8E1EC] pb-2">
              Database Backup & JSON Data Management
            </h3>

            {/* Last Backup Status Indicator */}
            <div className="flex items-center justify-between p-3.5 bg-white border border-[#D8E1EC] rounded-xl shadow-xs">
              <div className="flex items-center gap-3">
                <ShieldCheck className={`w-5 h-5 shrink-0 ${lastBackupTime ? 'text-[#15803D]' : 'text-amber-500'}`} />
                <div>
                  <div className="text-xs font-bold text-[#172B4D]">
                    {lastBackupTime 
                      ? `Last Backup: ${new Date(lastBackupTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`
                      : 'No backup downloaded yet'}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {lastBackupTime ? 'Your local IndexedDB data was safely saved to disk.' : 'Recommended: Take a manual JSON backup every 7 days.'}
                  </div>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-md text-[10px] font-black shrink-0 ${lastBackupTime ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                {lastBackupTime ? 'Active Protection' : 'Backup Needed'}
              </span>
            </div>

            <div className="p-4 bg-[#F5F9FF] border border-[#D8E1EC] rounded-xl space-y-3">
              <div className="font-bold text-[#172B4D]">Export Complete JSON Database Backup</div>
              <p className="text-[11px] text-[#64748B]">Download all local products, invoices, stock movements, and settings into a single JSON file for safe offline keeping.</p>
              <button
                onClick={handleDownloadBackup}
                className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Download className="w-4 h-4" /> Download Backup (.json)
              </button>
            </div>

            <div className="p-4 bg-[#F5F9FF] border border-[#D8E1EC] rounded-xl space-y-3">
              <div className="font-bold text-[#172B4D]">Restore Database from Backup JSON</div>
              <p className="text-[11px] text-[#64748B]">Upload a previously exported WebRajya JSON backup file to restore product catalog and sales history.</p>
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-[#F5F9FF] text-[#172B4D] border border-[#D8E1EC] rounded-lg text-xs font-bold cursor-pointer shadow-xs">
                <Upload className="w-4 h-4 text-[#15803D]" /> Select Backup JSON File
                <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            <div className="p-4 bg-[#EFF6FF] border border-[#BFDBFE] rounded-xl space-y-3">
              <div className="font-bold text-[#1E40AF]">Reset Local Cache & Re-Sync with Cloud</div>
              <p className="text-[11px] text-[#1E40AF]/80">If another phone or computer shows different stock or products, tap here to wipe local temporary cache and re-download clean master data from Supabase.</p>
              <button
                type="button"
                onClick={handleClearDemoData}
                className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" /> Reset Local Cache & Force Cloud Sync
              </button>
            </div>

            <div className="p-4 bg-[#FEE2E2] border border-[#FCA5A5] rounded-xl space-y-3">
              <div className="font-bold text-[#B91C1C]">Purge All Local Demo Data</div>
              <p className="text-[11px] text-[#B91C1C]/80">Permanently wipe all local products, invoices, stock records, and customers from this device and reload a clean state.</p>
              <button
                type="button"
                onClick={handleClearDemoData}
                className="px-4 py-2 bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Trash2 className="w-4 h-4" /> Delete All Local Data
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Secondary Bottom Return Button */}
      <div className="flex justify-start pt-1">
        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setActiveTab(null);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#F8FAFC] border border-[#D8E1EC] text-[#475569] hover:text-[#172B4D] rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Settings Menu</span>
        </button>
      </div>
    </div>
  )}

  {/* PWA / Windows App Installation Modal */}
      <PwaInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        onInstall={promptInstall}
        hasNativePrompt={hasNativePrompt}
        isInstalled={isInstalled}
        isIos={isIos}
        initialTab={installModalTab}
      />

    </div>
  );
};


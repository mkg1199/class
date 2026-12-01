import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { 
  Users, Receipt, Settings, Headphones, LogOut, Download, Monitor,
  ShieldCheck, X, LayoutGrid, ChevronDown, Maximize2, Minimize2,
  BookOpen, Award, ShieldAlert, Calendar
} from 'lucide-react';
import { ToastContainer, ToastMessage } from './components/common/Toast';
import { usePwaInstall } from './utils/usePwaInstall';
import { useAuthStore } from './store/useAuthStore';
import { useSettingsStore } from './store/useSettingsStore';
import { initializeRealtimeLiveSync } from './lib/realtimeSync';
import { useStudentStore } from './store/useStudentStore';
import { useFeeStore } from './store/useFeeStore';
import { useExamStore } from './store/useExamStore';

import { LoginPage } from './components/auth/LoginPage';
import { MobileMoreDrawer } from './components/coaching/MobileMoreDrawer';

// Coaching Class Modules
const FeeCounterSection = lazy(() => import('./components/coaching/FeeCounterSection').then(m => ({ default: m.FeeCounterSection })));
const StudentsSection = lazy(() => import('./components/coaching/StudentsSection').then(m => ({ default: m.StudentsSection })));
const BatchGroupsSection = lazy(() => import('./components/coaching/BatchGroupsSection').then(m => ({ default: m.BatchGroupsSection })));
const AttendanceSection = lazy(() => import('./components/coaching/AttendanceSection').then(m => ({ default: m.AttendanceSection })));
const DefaultersSection = lazy(() => import('./components/coaching/DefaultersSection').then(m => ({ default: m.DefaultersSection })));
const ExamsMarksSection = lazy(() => import('./components/coaching/ExamsMarksSection').then(m => ({ default: m.ExamsMarksSection })));

const SettingsSection = lazy(() => import('./components/settings/SettingsSection').then(m => ({ default: m.SettingsSection })));
const SupportModal = lazy(() => import('./components/common/SupportModal').then(m => ({ default: m.SupportModal })));
const PwaInstallModal = lazy(() => import('./components/common/PwaInstallModal').then(m => ({ default: m.PwaInstallModal })));
const MultiDeviceSyncModal = lazy(() => import('./components/common/MultiDeviceSyncModal').then(m => ({ default: m.MultiDeviceSyncModal })));

export type MainSection =
  | 'fee_counter'
  | 'students'
  | 'batch_groups'
  | 'attendance'
  | 'defaulters'
  | 'exams'
  | 'settings';

const VALID_SECTIONS: MainSection[] = [
  'fee_counter',
  'students',
  'batch_groups',
  'attendance',
  'defaulters',
  'exams',
  'settings'
];

function getInitialSection(): MainSection {
  if (typeof window !== 'undefined') {
    if (window.location.hash) {
      const hash = window.location.hash.replace('#', '') as MainSection;
      if (VALID_SECTIONS.includes(hash)) return hash;
    }
    try {
      window.history.replaceState(null, '', window.location.pathname + '#fee_counter');
    } catch (_) {}
  }
  return 'fee_counter';
}

export function App() {
  const { isAuthenticated, logout } = useAuthStore();

  // Invoicing is the main default page whenever opening the app
  const [activeSection, setActiveSection] = useState<MainSection>(getInitialSection);
  const [selectedFeeStudentId, setSelectedFeeStudentId] = useState<string | null>(null);

  const navigateToFeeCounter = (studentId: string) => {
    setSelectedFeeStudentId(studentId);
    setActiveSection('fee_counter');
  };

  useEffect(() => {
    window.location.hash = activeSection;
  }, [activeSection]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as MainSection;
      if (VALID_SECTIONS.includes(hash)) {
        setActiveSection(hash);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const { shopProfile, loadSettings } = useSettingsStore();
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);

  // Fullscreen state with bi-directional event synchronization
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isDocFullscreen = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isDocFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!isFullscreen) {
        const docEl = document.documentElement as any;
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen();
        } else if (docEl.msRequestFullscreen) {
          await docEl.msRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      }
    } catch (err) {
      console.warn('Fullscreen toggle failed or blocked by browser permissions:', err);
    }
  };

  const isSyncingRef = useRef(false);

  useEffect(() => {
    // Initial data load on mount (Coaching Class ERP)
    (async () => {
      await useStudentStore.getState().loadStudents();
      await useFeeStore.getState().loadFeeData();
      await useExamStore.getState().loadExamsAndScores();
    })();
    loadSettings();
    initializeRealtimeLiveSync();

    // Event-driven & adaptive background synchronization with Mutex
    const runSilentSync = async () => {
      if (isSyncingRef.current || (typeof document !== 'undefined' && document.visibilityState !== 'visible')) {
        return;
      }
      isSyncingRef.current = true;
      try {
        await Promise.allSettled([
          loadSettings()
        ]);
      } catch (_) {
        // Silent background suppression
      } finally {
        isSyncingRef.current = false;
      }
    };

    const heartbeatInterval = setInterval(runSilentSync, 60000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runSilentSync();
      }
    };

    window.addEventListener('online', runSilentSync);
    window.addEventListener('focus', handleVisibilityChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(heartbeatInterval);
      window.removeEventListener('online', runSilentSync);
      window.removeEventListener('focus', handleVisibilityChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [loadSettings]);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isSupportOpen, setIsSupportOpen] = useState(false);

  const { 
    hasNativePrompt, isInstalled, isStandalone, isIos, promptInstall 
  } = usePwaInstall();
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [installModalTab, setInstallModalTab] = useState<'windows' | 'pwa'>('windows');
  const isInsideElectron = typeof window !== 'undefined' && !!window.electronAPI?.isElectron;

  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(event.target as Node)) {
        setIsToolsMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsToolsMenuOpen(false);
      }
    };
    if (isToolsMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isToolsMenuOpen]);

  const [showBackupAlert, setShowBackupAlert] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (sessionStorage.getItem('webrajya_backup_banner_dismissed') === 'true') return false;
    const lastBackup = localStorage.getItem('webrajya_last_backup_date');
    if (!lastBackup) return true;
    const lastTime = new Date(lastBackup).getTime();
    const diffDays = (Date.now() - lastTime) / (1000 * 60 * 60 * 24);
    return diffDays >= 7;
  });

  const addToast = (type: 'success' | 'error' | 'info', title: string, description?: string) => {
    const id = 'toast_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => {
      // Avoid stacking duplicate toast messages
      const isDuplicate = prev.some(t => t.title === title && t.description === description);
      if (isDuplicate) return prev;
      // Keep maximum 3 visible toasts on screen
      const trimmed = prev.length >= 3 ? prev.slice(-2) : prev;
      return [...trimmed, { id, type, title, description }];
    });
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const navItems: { id: MainSection; label: string; icon: React.ReactNode }[] = [
    { id: 'fee_counter', label: 'Fee Counter', icon: <Receipt className="w-3.5 h-3.5 text-current shrink-0" /> },
    { id: 'students', label: 'Students', icon: <Users className="w-3.5 h-3.5 text-current shrink-0" /> },
    { id: 'batch_groups', label: 'Batch Folders', icon: <BookOpen className="w-3.5 h-3.5 text-current shrink-0" /> },
    { id: 'attendance', label: 'Attendance', icon: <Calendar className="w-3.5 h-3.5 text-current shrink-0" /> },
    { id: 'defaulters', label: 'Fee Defaulters', icon: <ShieldAlert className="w-3.5 h-3.5 text-current shrink-0" /> },
    { id: 'exams', label: 'Exams & Marks', icon: <Award className="w-3.5 h-3.5 text-current shrink-0" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-3.5 h-3.5 text-current shrink-0" /> },
  ];

  // Render Login Page if user is not authenticated
  if (!isAuthenticated) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center font-bold text-[#14213D]">Loading WebRajya Tuition ERP...</div>}>
        <LoginPage onOpenSupport={() => setIsSupportOpen(true)} />
        {isSupportOpen && <SupportModal isOpen={isSupportOpen} onClose={() => setIsSupportOpen(false)} />}
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1C1917] flex flex-col md:flex-row font-sans antialiased">
      {/* SECTION 3: Modern Desktop Left Sidebar (Oxford Navy #14213D) */}
      <aside className="no-print hidden md:flex flex-col w-60 lg:w-64 bg-[#14213D] text-white shrink-0 border-r border-[#0A1220] h-screen sticky top-0 z-40 p-3.5 justify-between select-none">
        {/* Top: Brand Identity */}
        <div>
          <div className="flex items-center gap-2.5 px-2 py-2 border-b border-white/10 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#C88A35]/20 text-[#E0A96D] flex items-center justify-center font-black text-lg border border-[#C88A35]/40 shrink-0 shadow-xs">
              🎓
            </div>
            <div className="flex flex-col min-w-0">
              <h1 className="text-xs lg:text-sm font-black tracking-wide uppercase leading-tight truncate">
                <span className="text-white">WEBRAJYA</span> <span className="text-[#C88A35]">TUITION</span>
              </h1>
              <span className="text-[10px] lg:text-[11px] text-[#C88A35]/85 font-medium truncate">
                ERP & Fee Manager
              </span>
            </div>
          </div>

          {/* Navigation Menu Links */}
          <nav className="mt-4 flex flex-col gap-1.5">
            <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-white/40">
              Navigation
            </div>
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`h-10 px-3 rounded-xl text-xs lg:text-sm font-semibold flex items-center justify-between transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#C88A35] text-[#14213D] shadow-sm font-black'
                      : 'text-white/80 hover:bg-white/10 hover:text-white font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={isActive ? 'text-[#14213D]' : 'text-[#E0A96D]'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom: Tools Dropdown & Actions */}
        <div className="pt-3 border-t border-white/10 flex flex-col gap-2 shrink-0">
          {/* Quick Tools Popup Trigger */}
          <div className="relative" ref={toolsMenuRef}>
            <button
              type="button"
              onClick={() => setIsToolsMenuOpen((prev) => !prev)}
              className={`w-full h-9 text-xs font-bold px-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer active:scale-95 ${
                isToolsMenuOpen
                  ? 'bg-[#1D4ED8] text-white border-blue-300 ring-2 ring-white/20 shadow-md'
                  : 'bg-white/10 hover:bg-white/15 text-white/95 border-white/15'
              }`}
              title="Tools (Install App, CA Reports, Cash Register, Support)"
              aria-expanded={isToolsMenuOpen}
              aria-haspopup="true"
            >
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-3.5 h-3.5 text-[#E0A96D] shrink-0" />
                <span className="tracking-wide">Quick Tools</span>
              </div>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white/70 shrink-0 transition-transform duration-200 ${
                  isToolsMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* Dropdown Menu Popup - Displays upwards above the button */}
            {isToolsMenuOpen && (
              <div 
                className="absolute left-0 bottom-full mb-2 w-72 sm:w-80 bg-white rounded-xl shadow-2xl border border-slate-200 p-1.5 text-slate-800 z-50 animate-in fade-in zoom-in-95 duration-150"
                role="menu"
              >
                <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                    Quick Tools & Services
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-stone-100 text-stone-700 border border-stone-200">
                    2 Tools
                  </span>
                </div>

                <div className="py-1 space-y-1">
                  {/* 1. App Download / Install */}
                  {!isInsideElectron ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setInstallModalTab(typeof navigator !== 'undefined' && /win/i.test(navigator.userAgent) ? 'windows' : 'pwa');
                        setIsInstallModalOpen(true);
                        setIsToolsMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-3 p-2 rounded-lg text-left hover:bg-emerald-50 border border-transparent hover:border-emerald-200 transition-all group cursor-pointer"
                    >
                      <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                        <Download className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-xs text-slate-800 group-hover:text-emerald-950">
                            {isInstalled || isStandalone ? 'App Ready' : 'Download / Install App'}
                          </span>
                          <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            {isInstalled || isStandalone ? 'Ready' : 'PC & Mobile'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          Windows desktop .exe & Mobile PWA
                        </p>
                      </div>
                    </button>
                  ) : (
                    <div className="w-full flex items-center gap-3 p-2 rounded-lg text-left bg-emerald-50/70 border border-emerald-200/80">
                      <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                        <Monitor className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-emerald-950">Windows App Active</span>
                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-200 text-emerald-900 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                            v1.0
                          </span>
                        </div>
                        <p className="text-[11px] text-emerald-700 truncate mt-0.5">Desktop Edition Installed</p>
                      </div>
                    </div>
                  )}

                  {/* 2. Support */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsSupportOpen(true);
                      setIsToolsMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 p-2 rounded-lg text-left hover:bg-red-50 border border-transparent hover:border-red-200 transition-all group cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-red-100 text-red-600 border border-red-200 flex items-center justify-center shrink-0 group-hover:bg-red-600 group-hover:text-white transition-colors">
                      <Headphones className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-xs text-slate-800 group-hover:text-red-950">
                          Support
                        </span>
                        <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-red-100 text-red-800">
                          Helpline
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        Call / WhatsApp: 9630013483
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Fullscreen & Logout */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleFullscreen}
              className="flex-1 h-9 bg-white/10 hover:bg-white/15 text-white/90 hover:text-white font-bold text-xs px-2 rounded-xl border border-white/15 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
              title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              )}
              <span className="truncate">{isFullscreen ? 'Exit' : 'Full Screen'}</span>
            </button>

            <button
              onClick={() => logout()}
              className="h-9 px-2.5 bg-red-500/20 hover:bg-red-500/30 text-red-200 hover:text-white font-bold text-xs rounded-xl border border-red-500/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95"
              title="Logout of WebRajya Tuition"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area (To the right of the desktop sidebar) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Mobile Top Header (Visible on mobile only) */}
        <header className="md:hidden no-print bg-[#14213D] text-white shrink-0 border-b border-[#0A1220] px-3.5 py-2.5 flex items-center justify-between sticky top-0 z-40 safe-area-pt shadow-xs">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#C88A35]/20 text-[#E0A96D] flex items-center justify-center font-black text-xs border border-[#C88A35]/40 shrink-0">
              🎓
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-black tracking-wide uppercase leading-tight">
                <span className="text-white">WEBRAJYA</span> <span className="text-[#C88A35]">TUITION</span>
              </span>
              <span className="text-[10px] text-[#C88A35]/80 font-medium leading-none">
                ERP & Fee Manager
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsMobileMoreOpen(true)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 active:scale-95 transition-all cursor-pointer"
              title="More Options"
            >
              <LayoutGrid className="w-4 h-4 text-[#E0A96D]" />
            </button>
            <button
              onClick={() => logout()}
              className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 active:scale-95 transition-all cursor-pointer"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 7-Day Safety Net Automated Backup Reminder */}
        {showBackupAlert && (
          <div className="no-print bg-gradient-to-r from-amber-600 to-amber-700 text-white px-3 sm:px-4 py-2 text-xs flex items-center justify-between shadow-sm shrink-0 border-b border-amber-800">
            <div className="flex items-center gap-2 min-w-0 pr-2">
              <ShieldCheck className="w-4 h-4 text-amber-200 shrink-0" />
              <span className="truncate">
                <strong>Database Safety Reminder:</strong> No offline backup taken in the last 7 days. Download your JSON backup to protect sales and stock records.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  setActiveSection('settings');
                  setShowBackupAlert(false);
                }}
                className="px-2.5 py-1 bg-white hover:bg-amber-50 text-amber-900 rounded-md font-black text-[11px] shadow-2xs transition-colors cursor-pointer"
              >
                Backup Now
              </button>
              <button
                onClick={() => {
                  sessionStorage.setItem('webrajya_backup_banner_dismissed', 'true');
                  setShowBackupAlert(false);
                }}
                className="p-1 hover:bg-white/20 rounded transition-colors text-white/90 cursor-pointer"
                title="Dismiss for this session"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Main Workspace Area */}
        <main className="no-print flex-1 p-2 pb-28 md:p-4 md:pb-6 w-full mx-auto overflow-x-hidden">
        <Suspense fallback={
          <div className="flex items-center justify-center min-h-[350px] text-xs font-bold text-[#64748B]">
            <div className="w-5 h-5 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin mr-2" />
            Loading workspace...
          </div>
        }>
          {activeSection === 'fee_counter' && <FeeCounterSection initialStudentId={selectedFeeStudentId} />}
          {activeSection === 'students' && <StudentsSection onNavigateToFeeCounter={navigateToFeeCounter} />}
          {activeSection === 'batch_groups' && <BatchGroupsSection />}
          {activeSection === 'attendance' && <AttendanceSection />}
          {activeSection === 'defaulters' && <DefaultersSection onNavigateToFeeCounter={navigateToFeeCounter} />}
          {activeSection === 'exams' && <ExamsMarksSection />}
          {activeSection === 'settings' && <SettingsSection onToast={addToast} />}
        </Suspense>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar - Exactly 4 Focused Options */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0F2942] text-white border-t border-[#0A1D30] flex items-center justify-around py-2 px-3 shadow-2xl safe-area-pb">
        <button
          onClick={() => setActiveSection('fee_counter')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-bold transition-all flex-1 active:scale-95 cursor-pointer ${
            activeSection === 'fee_counter'
              ? 'bg-[#C88A35] text-[#14213D] shadow-xs font-black'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Receipt className="w-5 h-5 mb-0.5" />
          <span>Fee Counter</span>
        </button>

        <button
          onClick={() => setActiveSection('students')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-bold transition-all flex-1 active:scale-95 cursor-pointer ${
            activeSection === 'students'
              ? 'bg-[#C88A35] text-[#14213D] shadow-xs font-black'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Users className="w-5 h-5 mb-0.5" />
          <span>Students</span>
        </button>

        <button
          onClick={() => setActiveSection('attendance')}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-bold transition-all flex-1 active:scale-95 cursor-pointer ${
            activeSection === 'attendance'
              ? 'bg-[#C88A35] text-[#14213D] shadow-xs font-black'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Calendar className="w-5 h-5 mb-0.5" />
          <span>Attendance</span>
        </button>

        <button
          onClick={() => setIsMobileMoreOpen(true)}
          className={`flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-[10px] font-bold transition-all flex-1 active:scale-95 cursor-pointer ${
            ['batch_groups', 'defaulters', 'exams', 'settings'].includes(activeSection)
              ? 'bg-[#C88A35] text-[#14213D] shadow-xs font-black'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <LayoutGrid className="w-5 h-5 mb-0.5" />
          <span>More</span>
        </button>
      </nav>

      {/* Slide-up Hub Drawer for Mobile */}
      <MobileMoreDrawer
        isOpen={isMobileMoreOpen}
        onClose={() => setIsMobileMoreOpen(false)}
        onSelectSection={(sec) => setActiveSection(sec)}
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        instituteName={shopProfile.shopName}
      />
      </div>

      {/* Modals rendered on-demand inside Suspense */}
      <Suspense fallback={null}>
        {/* Support Contact Modal */}
        {isSupportOpen && <SupportModal isOpen={isSupportOpen} onClose={() => setIsSupportOpen(false)} />}

        {/* PWA / Windows Install Modal (Laptop, Tablet & Mobile) */}
        {isInstallModalOpen && (
          <PwaInstallModal
            isOpen={isInstallModalOpen}
            onClose={() => setIsInstallModalOpen(false)}
            onInstall={promptInstall}
            hasNativePrompt={hasNativePrompt}
            isInstalled={isInstalled}
            isIos={isIos}
            initialTab={installModalTab}
          />
        )}

        {/* Multi-Device Live Sync Status & Diagnostic Modal */}
        {isSyncModalOpen && (
          <MultiDeviceSyncModal
            isOpen={isSyncModalOpen}
            onClose={() => setIsSyncModalOpen(false)}
            onNavigateToSettings={() => setActiveSection('settings')}
          />
        )}
      </Suspense>

      {/* Toast Notification Container */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

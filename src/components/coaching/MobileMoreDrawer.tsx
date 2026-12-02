import React from 'react';
import {
  X,
  BookOpen,
  Award,
  ShieldAlert,
  Settings,
  DollarSign,
  Cloud,
  ChevronRight,
  Sparkles,
  PhoneCall,
  HelpCircle
} from 'lucide-react';
import { MainSection } from '../../App';

interface MobileMoreDrawerProps {
  isOpen?: boolean;
  onClose?: () => void;
  onSelectSection: (section: MainSection) => void;
  onOpenSyncModal: () => void;
  onOpenCashRegister?: () => void;
  instituteName?: string;
}

export function MobileMoreDrawer({
  onSelectSection,
  onOpenSyncModal,
  instituteName
}: MobileMoreDrawerProps) {
  const handleSelect = (section: MainSection) => {
    onSelectSection(section);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Dedicated Page Header */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Institute Menu & Hub</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {instituteName && !instituteName.toLowerCase().includes('retail')
              ? instituteName
              : 'WebRajya Tuition'}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-5">

        {/* Section 1: Academic Operations */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block px-1">
            Academic Operations
          </span>
          <button
            onClick={() => handleSelect('batch_groups')}
            className="w-full p-3.5 bg-[#FAF9F5] hover:bg-[#F2EDE4] border border-[#E5E1DA] rounded-2xl text-left transition-all active:scale-97 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#14213D] text-[#C88A35] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-xs text-[#1C1917] block">My Batches (1–4)</span>
                <span className="text-[10px] text-stone-500">Group students into Batch 1, 2, 3, 4</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-stone-400" />
          </button>

          <button
            onClick={() => handleSelect('defaulters')}
            className="w-full p-3.5 bg-[#FAF9F5] hover:bg-[#F2EDE4] border border-[#E5E1DA] rounded-2xl text-left transition-all active:scale-97 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#14213D] text-[#C88A35] flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-xs text-[#1C1917] block">Pending Fees</span>
                <span className="text-[10px] text-stone-500">See unpaid fees & send WhatsApp reminders</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-stone-400" />
          </button>

          <button
            onClick={() => handleSelect('exams')}
            className="w-full p-3.5 bg-[#FAF9F5] hover:bg-[#F2EDE4] border border-[#E5E1DA] rounded-2xl text-left transition-all active:scale-97 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#14213D] text-[#C88A35] flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-xs text-[#1C1917] block">Tests & Marks</span>
                <span className="text-[10px] text-stone-500">Enter test marks & share on WhatsApp</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-stone-400" />
          </button>
        </div>

        {/* Section 2: Institute Profile & Settings */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block px-1">
            Settings & System
          </span>
          <div className="space-y-2">
            <button
              onClick={() => handleSelect('settings')}
              className="w-full p-3 bg-[#FAF9F5] hover:bg-[#F2EDE4] border border-[#E5E1DA] rounded-2xl text-left transition-all active:scale-98 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#14213D] text-[#C88A35] flex items-center justify-center shrink-0">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-xs text-[#1C1917] block">Institute Settings</span>
                  <span className="text-[10px] text-stone-500">Logo, Header, Receipt Style & Backup</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-400" />
            </button>

            <button
              onClick={() => {
                onOpenSyncModal();
              }}
              className="w-full p-3 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-2xl text-left transition-all active:scale-98 flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#14213D]/10 text-[#14213D] flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-xs text-[#14213D] block">Cloud Sync & Multi-Device</span>
                  <span className="text-[10px] text-stone-600">Sync with phone & receptionist PC</span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#14213D]" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

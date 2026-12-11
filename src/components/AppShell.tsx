import React, { useState } from 'react';
import {
  Award,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Settings,
  Trophy,
  UploadCloud,
  X,
} from 'lucide-react';
import type { AppSection, AuthUser } from '../types';

interface AppShellProps {
  user: AuthUser;
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Upload Certificates', icon: UploadCloud },
  { id: 'library', label: 'Certificate Library', icon: Library },
  { id: 'rankings', label: 'Rankings', icon: Trophy },
  { id: 'platforms', label: 'Platforms', icon: FolderKanban },
  { id: 'exports', label: 'Export Center', icon: FileSpreadsheet },
  { id: 'account', label: 'Account', icon: Settings },
];

const SECTION_TITLES: Record<AppSection, string> = {
  dashboard: 'Dashboard Overview',
  upload: 'Upload & Classify Certificates',
  library: 'Certificate Library',
  rankings: 'Difficulty-Based Rankings',
  platforms: 'Learning Platforms',
  exports: 'Excel & CSV Export Center',
  account: 'Account & Security',
};

export function AppShell({ user, activeSection, onNavigate, onLogout, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (section: AppSection) => {
    onNavigate(section);
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#071426] text-[#F8FAFC] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-[264px] shrink-0 bg-[#0B1F3A] border-r border-[#1E3A5F] flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-[#1E3A5F] flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-3 text-left focus:outline-none"
          >
            <img
              src="/assets/image/CertiTrack_AI_Certificate_c1fc3a8f.jpg"
              alt="CertiTrack AI logo"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-[#1E3A5F]"
            />
            <span className="font-bold text-lg tracking-tight text-[#F8FAFC] whitespace-nowrap">
              CertiTrack AI
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-[0_0_16px_rgba(37,99,235,0.3)]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#102A4C]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#22D3EE]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1E3A5F]">
          <div className="px-2 pb-3">
            <p className="text-sm font-semibold text-[#F8FAFC] truncate">{user.full_name}</p>
            <p className="text-xs text-[#94A3B8] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-[#1E3A5F] bg-[#102A4C] hover:bg-[#071426] text-sm font-medium text-[#F8FAFC] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 text-[#94A3B8]" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 px-4 sm:px-8 border-b border-[#1E3A5F] bg-[#0B1F3A]/85 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-[#1E3A5F] bg-[#102A4C] text-[#F8FAFC]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#94A3B8] whitespace-nowrap">CertiTrack AI</span>
              <span className="hidden sm:inline text-[#1E3A5F]">/</span>
              <h1 className="text-base sm:text-lg font-bold text-[#F8FAFC] truncate">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          <div className="shrink-0">
            {activeSection !== 'upload' ? (
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shadow-[0_0_16px_rgba(37,99,235,0.3)]"
              >
                <UploadCloud className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Upload Certificates</span>
                <span className="sm:hidden">Upload</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="px-4 py-2 rounded-xl bg-[#102A4C] hover:bg-[#071426] border border-[#1E3A5F] text-[#F8FAFC] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Award className="w-4 h-4 text-[#22D3EE]" />
                View Library
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  ChevronDown,
  Contrast,
  Menu,
  Moon,
  PhoneCall,
  RefreshCw,
  Sun,
  Type,
  X,
  HelpCircle,
} from 'lucide-react';
import { useApp, type AppPage } from '../../context/AppContext';
import { t } from '../../lib/i18n';
import type { Language } from '../../types';

export function Navbar() {
  const {
    page,
    navigate,
    language,
    setLanguage,
    darkMode,
    setDarkMode,
    highContrast,
    setHighContrast,
    largeText,
    setLargeText,
    seniorMode,
    setSeniorMode,
    surgeMode,
    appointments,
    setAboutModalOpen,
    setMapsHelpOpen,
    resetDemoData,
    gmpQuotaExceeded,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);

  const upcomingCount = appointments.filter((a) => a.status === 'upcoming').length;

  const navItems: Array<{ id: AppPage; label: string }> = [
    { id: 'home', label: t(language, 'navHome') },
    { id: 'finder', label: t(language, 'navFinder') },
    { id: 'guide', label: t(language, 'navGuide') },
    {
      id: 'appointments',
      label: upcomingCount ? `${t(language, 'navAppointments')} (${upcomingCount})` : t(language, 'navAppointments'),
    },
    { id: 'dashboard', label: t(language, 'navDashboard') },
  ];

  const moreItems: Array<{ id: AppPage; label: string }> = [
    { id: 'directory', label: t(language, 'navDirectory') },
    { id: 'welfare', label: t(language, 'navWelfare') },
    { id: 'records', label: t(language, 'navRecords') },
    { id: 'donors', label: t(language, 'navDonors') },
    { id: 'wellness', label: t(language, 'navWellness') },
  ];

  return (
    <header className="sticky top-0 z-40 no-print">
      {gmpQuotaExceeded && (
        <div className="bg-warning text-on-dark px-4 py-2 text-xs font-medium flex items-center justify-between gap-3">
          <span>Using OpenStreetMap fallback while Google Maps daily limit resets.</span>
          <button
            type="button"
            onClick={() => setMapsHelpOpen(true)}
            className="underline font-semibold shrink-0 cursor-pointer"
          >
            Learn more
          </button>
        </div>
      )}

      {surgeMode && (
        <div className="bg-warning-light text-warning border-b border-warning/30 px-4 py-1.5 text-xs font-semibold text-center">
          Busy City Mode Active (Shift+D to turn off) — Sample hospital wait times and bed usage are higher.
        </div>
      )}

      <nav className="bg-nav text-nav-text border-b border-nav-border" aria-label="Primary navigation">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Clean single-line brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-care via-emerald-600 to-info flex items-center justify-center text-on-dark shrink-0 shadow-sm ring-1 ring-white/20">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 20.6C11.7 20.4 4 15.4 4 9.7C4 6.8 6.3 4.5 9.1 4.5C10.7 4.5 11.6 5.3 12 6.1C12.4 5.3 13.3 4.5 14.9 4.5C17.7 4.5 20 6.8 20 9.7C20 15.4 12.3 20.4 12 20.6ZM11 8.3H13V10.3H15V12.3H13V14.3H11V12.3H9V10.3H11V8.3Z"
                />
              </svg>
            </span>
            <span className="inline-flex items-baseline gap-1.5 font-display font-bold text-lg tracking-tight text-on-dark">
              <span>CareConnect</span>
              <span className="font-sans text-xs font-medium tracking-wide text-nav-muted">
                Pune
              </span>
            </span>
          </button>

          {/* Zone 2: 5 clean single-line text links + More */}
          <div className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-2 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    active
                      ? 'text-on-dark font-semibold border-care-bright'
                      : 'text-nav-text/80 hover:text-on-dark border-transparent font-medium'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            <div className="relative group">
              <button
                type="button"
                className={`flex items-center gap-1 py-2 text-sm whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  moreItems.some((m) => m.id === page)
                    ? 'text-on-dark font-semibold border-care-bright'
                    : 'text-nav-text/80 hover:text-on-dark border-transparent font-medium'
                }`}
              >
                <span>More</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <div className="hidden group-hover:block absolute right-0 top-full pt-1 w-52 z-50">
                <div className="bg-surface text-body rounded-xl border border-borderSoft shadow-xl p-1.5 space-y-0.5">
                  {moreItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                        page === item.id ? 'bg-care-light text-care font-semibold' : 'hover:bg-pageAlt text-strong'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                  <hr className="border-borderSoft my-1" />
                  <button
                    type="button"
                    onClick={() => setAboutModalOpen(true)}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs hover:bg-pageAlt text-muted cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>About Data & Sources</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resetDemoData()}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs hover:bg-pageAlt text-muted cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t(language, 'resetDemo')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Zone 3: Language, Theme, and 1 Primary Emergency Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center bg-nav-hover border border-nav-border rounded-lg p-0.5 text-xs font-semibold">
              {(['en', 'hi', 'mr'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2 py-1 rounded-md cursor-pointer transition-colors ${
                    language === lang ? 'bg-care text-on-dark' : 'text-nav-muted hover:text-on-dark'
                  }`}
                >
                  {lang === 'en' ? 'EN' : lang === 'hi' ? 'हि' : 'म'}
                </button>
              ))}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setA11yOpen((v) => !v)}
                aria-label="Reading & display settings"
                className="p-2 rounded-lg bg-nav-hover border border-nav-border text-nav-text hover:border-care-bright cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              {a11yOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-surface text-body rounded-xl border border-borderSoft shadow-xl p-3 space-y-1.5 z-50">
                  <div className="text-xs font-bold text-strong pb-1">Reading Comfort</div>
                  <button
                    type="button"
                    onClick={() => setDarkMode(!darkMode)}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-pageAlt text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2"><Moon className="w-3.5 h-3.5" /> Dark Screen</span>
                    <span className="font-semibold text-care">{darkMode ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHighContrast(!highContrast)}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-pageAlt text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2"><Contrast className="w-3.5 h-3.5" /> High Contrast</span>
                    <span className="font-semibold text-care">{highContrast ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLargeText(!largeText)}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-pageAlt text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2"><Type className="w-3.5 h-3.5" /> Larger Text</span>
                    <span className="font-semibold text-care">{largeText ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeniorMode(!seniorMode)}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-pageAlt text-xs cursor-pointer"
                  >
                    <span>Senior-Friendly Mode</span>
                    <span className="font-semibold text-care">{seniorMode ? 'ON' : 'OFF'}</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate('emergency')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emergency hover:bg-emergency-dark text-on-dark text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>{t(language, 'navEmergency')}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="lg:hidden p-2 rounded-lg bg-nav-hover border border-nav-border text-nav-text cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-nav-border bg-nav px-4 py-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-nav-muted">Language</span>
              <div className="flex items-center gap-1">
                {(['en', 'hi', 'mr'] as Language[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      language === lang ? 'bg-care text-on-dark' : 'bg-nav-hover text-nav-muted'
                    }`}
                  >
                    {lang.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {[...navItems, ...moreItems].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(item.id);
                    setMobileOpen(false);
                  }}
                  className={`text-left px-3 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                    page === item.id ? 'bg-care text-on-dark' : 'bg-nav-hover text-nav-text'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}

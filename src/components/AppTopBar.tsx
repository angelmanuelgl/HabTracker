import { useEffect, useRef, useState } from 'react';
import { DAY_NAMES } from '../utils/datesAndTime';
import { supabase } from '../utils/supabase';
import habTraLogo from '../assets/icon.svg';
import './AppTopBar.css';

export type AppTheme = 'light-default' | 'dark-default' | 'soft-dark';

interface AppTopBarProps {
  theme: AppTheme;
  onThemeChange: (theme: AppTheme) => void;
  weekStartsOn: number;
  onWeekStartsOnChange: (day: number) => void;
  timezone: string;
  onTimezoneChange: (timezone: string) => void;
  selectedMode: 'rolling' | number;
  availableYears: number[];
  onPeriodChange: (mode: 'rolling' | number) => void;
  onSortHabits: () => void;
}

const FALLBACK_TIMEZONES = [
  'UTC',
  'America/Mexico_City',
  'America/Cancun',
  'America/Tijuana',
  'America/Los_Angeles',
  'America/New_York',
  'America/Bogota',
  'America/Lima',
  'America/Santiago',
  'America/Argentina/Buenos_Aires',
  'Europe/London',
  'Europe/Madrid',
  'Europe/Paris',
  'Asia/Tokyo',
];

function getTimezoneOptions(currentTimezone: string): string[] {
  const supported = typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : FALLBACK_TIMEZONES;
  return [...new Set([currentTimezone, ...supported].filter(Boolean))];
}

interface AccountInfo {
  name: string;
  email: string;
  avatarUrl: string | null;
}

export function AppTopBar({ theme, onThemeChange, weekStartsOn, onWeekStartsOnChange, timezone, onTimezoneChange, selectedMode, availableYears, onPeriodChange, onSortHabits }: AppTopBarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [account, setAccount] = useState<AccountInfo>({ name: 'Personal account', email: '', avatarUrl: null });
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadAccount() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !isMounted) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name, username, avatar_url')
        .eq('id', user.id)
        .maybeSingle();

      if (!isMounted) return;
      const metadata = user.user_metadata ?? {};
      const name = profile?.display_name || profile?.username || metadata.full_name || metadata.name || user.email?.split('@')[0] || 'Personal account';
      const avatarUrl = profile?.avatar_url || metadata.avatar_url || metadata.picture || null;
      setAccount({ name: String(name), email: user.email ?? '', avatarUrl: typeof avatarUrl === 'string' ? avatarUrl : null });
    }

    void loadAccount();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (event.target instanceof Node && !accountMenuRef.current?.contains(event.target)) {
        setIsMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsMenuOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const timezoneOptions = getTimezoneOptions(timezone);

  function handlePeriodChange(value: string) {
    onPeriodChange(value === 'rolling' ? 'rolling' : Number(value));
  }

  async function switchAccount() {
    sessionStorage.setItem('habtra:choose-google-account', 'true');
    await supabase.auth.signOut();
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  return (
    <header className="app-topbar">
      <div className="topbar-leading-group">
        <div className="app-topbar-brand">
          <img className="app-topbar-logo" src={habTraLogo} alt="" />
          <span>HabTra</span>
        </div>
        <nav className="team-tabs" aria-label="Team spaces">
          <button type="button" className="team-tab team-tab-active" aria-current="page">Personal</button>
          <button type="button" className="team-tab team-tab-create" disabled title="Próximamente">＋ Create team</button>
        </nav>
      </div>

      <div className="account-menu-anchor" ref={accountMenuRef}>
        <button
          type="button"
          className="profile-avatar-button"
          aria-label="Abrir menú de perfil y preferencias"
          aria-expanded={isMenuOpen}
          aria-controls="profile-preferences-menu"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          {account.avatarUrl
            ? <img className="profile-avatar-image" src={account.avatarUrl} alt="" />
            : <span className="profile-avatar-fallback">{account.name.slice(0, 1).toUpperCase()}</span>}
        </button>

        {isMenuOpen && (
          <section className="profile-preferences-menu" id="profile-preferences-menu" aria-label="Profile menu">
            <div className="profile-summary">
              <div className="profile-identity">
                <strong>{account.name}</strong>
                <span>{account.email}</span>
              </div>
              <button type="button" className="switch-account-button" onClick={switchAccount} aria-label="Cambiar usuario" title="Cambiar usuario">
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M4.5 3.5 2 6l2.5 2.5M2.5 6h8a3 3 0 0 1 3 3v.5M11.5 12.5 14 10l-2.5-2.5M13.5 10h-8a3 3 0 0 1-3-3v-.5" />
                </svg>
              </button>
            </div>

            <div className="profile-menu-divider" />

            <fieldset className="profile-setting-group">
              <legend>Theme</legend>
              <label><input type="radio" name="app-theme" value="light-default" checked={theme === 'light-default'} onChange={() => onThemeChange('light-default')} /> Light Default</label>
              <label><input type="radio" name="app-theme" value="dark-default" checked={theme === 'dark-default'} onChange={() => onThemeChange('dark-default')} /> Dark Default</label>
              <label><input type="radio" name="app-theme" value="soft-dark" checked={theme === 'soft-dark'} onChange={() => onThemeChange('soft-dark')} /> Soft Dark</label>
            </fieldset>

            <label className="profile-menu-select">
              <span>Week starts on</span>
              <select value={weekStartsOn} onChange={(event) => onWeekStartsOnChange(Number(event.target.value))}>
                {DAY_NAMES.map((day, index) => <option key={day} value={index}>{day}</option>)}
              </select>
            </label>

            <label className="profile-menu-select">
              <span>Time zone</span>
              <select value={timezone} onChange={(event) => onTimezoneChange(event.target.value)}>
                {timezoneOptions.map((zone) => <option key={zone} value={zone}>{zone.replaceAll('_', ' ')}</option>)}
              </select>
            </label>

            <label className="profile-menu-select">
              <span>Year view</span>
              <select value={selectedMode} onChange={(event) => handlePeriodChange(event.target.value)}>
                <option value="rolling">Last Rolling Year</option>
                {availableYears.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </label>

            <button type="button" className="profile-signout-button" onClick={() => { setIsMenuOpen(false); onSortHabits(); }}>Sort habits · Ordenar hábitos</button>
            <div className="profile-menu-divider" />
            <button type="button" className="profile-signout-button" onClick={signOut}>Sign out</button>
          </section>
        )}
      </div>
    </header>
  );
}

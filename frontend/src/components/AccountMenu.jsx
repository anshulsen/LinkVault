import { useClerk, useUser } from '@clerk/react';
import { useEffect, useRef, useState } from 'react';
import { useThemePreference } from './ThemeProvider.jsx';

const themeOptions = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

function getInitials(user) {
  const name = user?.fullName || user?.firstName || user?.primaryEmailAddress?.emailAddress || 'Account';
  return name.trim().split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

export default function AccountMenu() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const { preference, setPreference } = useThemePreference();
  const [open, setOpen] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const menuRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const name = user?.fullName || user?.firstName || 'Your account';
  const email = user?.primaryEmailAddress?.emailAddress || '';

  const handleSignOut = async () => {
    setSignOutError('');
    try {
      await signOut();
    } catch {
      setSignOutError('Could not sign out. Please try again.');
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label="Open account menu"
        aria-expanded={open}
        aria-controls="account-menu-panel"
        className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-line bg-accent-soft text-sm font-semibold text-accent transition-colors hover:border-accent/30 hover:bg-accent/10 focus-visible:ring-4 focus-visible:ring-accent/15"
      >
        {user?.imageUrl ? (
          <img src={user.imageUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <span aria-hidden="true">{getInitials(user)}</span>
        )}
      </button>

      {open && (
        <section
          id="account-menu-panel"
          aria-label="Account and preferences"
          className="absolute right-0 top-full z-50 mt-2 w-[min(19rem,calc(100vw-2rem))] rounded-card border border-line bg-surface p-4 text-ink shadow-dialog"
        >
          <div className="flex min-w-0 items-center gap-3 border-b border-line pb-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent-soft text-sm font-semibold text-accent">
              {user?.imageUrl ? (
                <img src={user.imageUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span aria-hidden="true">{getInitials(user)}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{isLoaded ? name : 'Loading account…'}</p>
              {email && <p className="mt-0.5 truncate text-xs text-muted">{email}</p>}
            </div>
          </div>

          <fieldset className="mt-4 border-0 p-0">
            <legend className="section-label mb-2">Appearance</legend>
            <div className="grid grid-cols-3 gap-1 rounded-control bg-surface-soft p-1">
              {themeOptions.map((option) => (
                <label key={option.value} className="cursor-pointer">
                  <input
                    type="radio"
                    name="theme-preference"
                    value={option.value}
                    checked={preference === option.value}
                    onChange={() => setPreference(option.value)}
                    className="peer sr-only"
                  />
                  <span className="flex min-h-9 items-center justify-center rounded-[6px] px-2 text-xs font-medium text-muted-strong transition-colors peer-checked:bg-surface peer-checked:text-ink peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-accent/30">
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {signOutError && <p role="alert" className="mt-3 text-xs text-danger">{signOutError}</p>}
          <button type="button" onClick={handleSignOut} className="button-secondary mt-4 w-full justify-center">
            Sign out
          </button>
        </section>
      )}
    </div>
  );
}

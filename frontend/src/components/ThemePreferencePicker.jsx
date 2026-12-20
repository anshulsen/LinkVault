import { useThemePreference } from './ThemeProvider.jsx';

const themeOptions = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export default function ThemePreferencePicker() {
  const { preference, setPreference } = useThemePreference();

  return (
    <fieldset className="border-0 p-0">
      <legend className="sr-only">Color theme</legend>
      <div aria-label="Theme preference" className="inline-grid grid-cols-3 gap-1 rounded-control border border-line bg-surface p-1" role="group">
        {themeOptions.map(({ value, label }) => (
          <label key={value} className="cursor-pointer">
            <input
              checked={preference === value}
              className="peer sr-only"
              name="linkvault-theme-preference"
              onChange={() => setPreference(value)}
              type="radio"
              value={value}
            />
            <span className="flex min-h-9 items-center justify-center rounded-[6px] px-3 text-xs font-medium text-muted-strong transition-colors peer-checked:bg-accent-soft peer-checked:text-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/30">
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

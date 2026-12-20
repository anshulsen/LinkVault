import Icon from './Icon.jsx';
import { useThemePreference } from './ThemeProvider.jsx';

const DOWNLOAD_URL = 'https://github.com/anshulsen/LinkVault/releases/download/browser-extension-v1.0.0/linkvault-chrome-extension-v1.0.0.zip';
const themeOptions = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const features = [
  {
    icon: 'bookmark',
    title: 'Save in a click',
    description: 'Capture the page you are on, or paste a link to save for later.',
  },
  {
    icon: 'folder',
    title: 'Keep links organized',
    description: 'Choose Inbox or one of your LinkVault collections as you save.',
  },
  {
    icon: 'check',
    title: 'Skip duplicates',
    description: 'LinkVault spots a link you already saved and lets you open it.',
  },
  {
    icon: 'library',
    title: 'Fits your browser',
    description: 'Use the popup or the right-click menu, with Light, Dark, or System themes.',
  },
];

const installSteps = [
  'Download the extension ZIP using the button above.',
  'Extract the ZIP file to a folder you can find again.',
  'In Chrome, enter chrome://extensions in the address bar and press Enter.',
  'Turn on Developer mode using the switch near the top-right of the page.',
  'Click Load unpacked.',
  'Choose the extracted LinkVault folder that contains manifest.json.',
];

function ThemePreferencePicker() {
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
              name="extension-page-theme"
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

export default function BrowserExtensionPage() {
  const { preference } = useThemePreference();

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-canvas text-ink">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[32rem] bg-gradient-to-b from-accent/10 via-accent/5 to-transparent" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-5 sm:px-7 sm:pb-20 sm:pt-7 lg:px-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <a aria-label="LinkVault home" className="flex items-center gap-3 rounded-control text-ink focus-visible:ring-4 focus-visible:ring-accent/20" href="/">
            <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-control bg-accent text-white shadow-sm">
              <Icon name="bookmark" size={19} strokeWidth={1.9} />
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-[-0.02em]">LinkVault</span>
              <span className="mt-0.5 block text-xs text-muted">Your personal library</span>
            </span>
          </a>
          <div className="flex items-center gap-3">
            <a className="hidden text-sm font-medium text-muted-strong underline-offset-4 hover:text-ink hover:underline sm:inline-flex" href="/">
              Back to your library
            </a>
            <ThemePreferencePicker />
          </div>
        </header>

        <section className="grid items-center gap-10 pb-14 pt-14 sm:pb-20 sm:pt-20 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:pb-24 lg:pt-24">
          <div className="max-w-2xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
              LINKVAULT FOR CHROME
            </div>
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-[-0.05em] text-ink sm:text-5xl lg:text-[3.65rem]">
              Keep the good finds.
              <span className="mt-1 block text-accent">One click away.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-muted sm:text-lg sm:leading-8">
              Save useful pages to your LinkVault library as you browse. Pick a collection, avoid duplicates, and get back to what matters.
            </p>
            <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <a className="button-primary min-h-12 px-5 text-sm" href={DOWNLOAD_URL}>
                <Icon name="external" size={17} />
                Download for Chrome
              </a>
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-xs font-medium text-muted-strong">
                <span className="rounded-full bg-surface-soft px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted">Coming Soon</span>
                Chrome Web Store
              </span>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted">Version 1.0.0 · Manual installation takes about a minute.</p>
          </div>

          <div className="relative mx-auto w-full max-w-[590px]">
            <div aria-hidden="true" className="absolute -inset-5 rounded-[2rem] bg-accent/10 blur-2xl sm:-inset-8" />
            <figure className="relative overflow-hidden rounded-card border border-line bg-surface p-2 shadow-dialog sm:p-3">
              <img
                alt="LinkVault Chrome extension popup in Light theme, with the current-page preview and saving controls."
                className="block h-auto w-full rounded-control border border-line"
                src="/extension-previews/popup-light.png"
              />
              <figcaption className="flex items-center justify-between gap-3 px-2 pb-1 pt-3 text-xs text-muted">
                <span>Save from the page you are browsing</span>
                <span className="font-medium text-muted-strong">Light theme</span>
              </figcaption>
            </figure>
            <figure className="relative ml-auto mt-4 w-[78%] overflow-hidden rounded-card border border-line bg-surface p-2 shadow-dialog sm:mt-5 sm:p-3">
              <img
                alt="LinkVault Chrome extension popup in Dark theme, with its page-saving controls."
                className="block h-auto w-full rounded-control border border-line"
                src="/extension-previews/popup-dark.png"
              />
              <figcaption className="flex items-center justify-between gap-3 px-2 pb-1 pt-3 text-xs text-muted">
                <span>Easy on the eyes, day or night</span>
                <span className="font-medium text-muted-strong">Dark theme</span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section aria-labelledby="extension-features-title" className="border-y border-line py-10 sm:py-12">
          <div className="mb-6 max-w-xl">
            <p className="section-label">Made for everyday browsing</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-3xl" id="extension-features-title">Your library, right where you need it</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon, title, description }) => (
              <article className="rounded-card border border-line bg-surface p-5 sm:p-6" key={title}>
                <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-control bg-accent-soft text-accent">
                  <Icon name={icon} size={19} />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="install-title" className="grid gap-8 py-12 sm:py-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <p className="section-label">A simple one-time setup</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-ink sm:text-3xl" id="install-title">Install it yourself</h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-muted">The extension is distributed as a ZIP while Chrome Web Store listing is being prepared. Follow these steps to add it to Chrome.</p>
            <div className="mt-6 rounded-card border border-accent/20 bg-accent-soft/60 p-4">
              <p className="text-sm font-semibold text-ink">Your theme, your choice</p>
              <p className="mt-1 text-sm leading-6 text-muted">Choose Light or Dark, or select System to follow your browser and operating-system appearance.</p>
              <p className="mt-2 text-xs font-medium text-accent">Current website preference: {themeOptions.find((option) => option.value === preference)?.label}</p>
            </div>
          </div>
          <ol className="space-y-3">
            {installSteps.map((step, index) => (
              <li className="flex gap-4 rounded-card border border-line bg-surface p-4 sm:p-5" key={step}>
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">{index + 1}</span>
                <p className="pt-1 text-sm leading-6 text-muted-strong">
                  {index === 2 ? <><span>Open </span><code className="rounded bg-surface-soft px-1.5 py-1 font-mono text-xs text-ink">chrome://extensions</code><span> in Chrome.</span></> : step}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <footer className="flex flex-col justify-between gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center">
          <span>LinkVault · A home for the things you want to come back to.</span>
          <a className="inline-flex items-center gap-1.5 font-medium text-muted-strong hover:text-accent" href="https://github.com/anshulsen/LinkVault/releases" rel="noreferrer" target="_blank">
            Release notes on GitHub <Icon name="external" size={14} />
          </a>
        </footer>
      </div>
    </main>
  );
}

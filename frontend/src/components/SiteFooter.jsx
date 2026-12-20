export default function SiteFooter({ className = '', children }) {
  return (
    <footer className={`flex flex-col justify-between gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center ${className}`}>
      <span>LinkVault · A home for the things you want to come back to.</span>
      <nav aria-label="Site links" className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <a className="font-medium text-muted-strong underline-offset-4 hover:text-accent hover:underline" href="/privacy">Privacy</a>
        <a className="font-medium text-muted-strong underline-offset-4 hover:text-accent hover:underline" href="/terms">Terms</a>
        {children}
      </nav>
    </footer>
  );
}

import { useEffect } from 'react';
import Icon from './Icon.jsx';
import SiteFooter from './SiteFooter.jsx';
import ThemePreferencePicker from './ThemePreferencePicker.jsx';

const sectionClass = 'space-y-3';
const headingClass = 'text-lg font-semibold tracking-[-0.02em] text-ink';
const paragraphClass = 'text-sm leading-7 text-muted-strong';
const linkClass = 'font-medium text-accent underline underline-offset-2 hover:text-accent-hover';

function LegalSection({ title, children }) {
  return (
    <section className={sectionClass}>
      <h2 className={headingClass}>{title}</h2>
      {children}
    </section>
  );
}

function PrivacyPolicy() {
  return (
    <>
      <LegalSection title="Information LinkVault processes">
        <p className={paragraphClass}>
          Clerk handles sign-in and session information. The website may show the name and primary email
          available from your Clerk account. The API uses your signed-in Clerk account identifier to
          associate your library with you; your sign-in credentials are handled by Clerk.
        </p>
        <p className={paragraphClass}>
          When you save or edit a bookmark, LinkVault processes its URL, any title or description you
          provide, and its collection, tags, and favorite setting. The database may also store page
          metadata such as the site name, generated title or description, and preview image URL.
        </p>
      </LegalSection>

      <LegalSection title="When information is collected">
        <p className={paragraphClass}>
          The signed-in website loads your library when you use it. The browser extension reads the
          active page title and URL to show a preview when you open it, and loads your collections while
          you use the popup. It sends the selected URL and collection choice to LinkVault only when you
          choose to save. The extension does not crawl tabs or collect browsing history.
        </p>
        <p className={paragraphClass}>
          When a bookmark is created or its URL is changed, the backend may request that page to extract
          its title, description, site name, and preview image. This request is made by LinkVault's
          backend to the website you chose to save; the destination site may receive ordinary request
          information from the backend.
        </p>
      </LegalSection>

      <LegalSection title="Local storage and service providers">
        <p className={paragraphClass}>
          The website stores your theme preference and sidebar width in your browser. The extension stores
          its theme preference, last-selected collection, and a duplicate-notification target in browser
          storage. Clerk may use browser storage or cookies to maintain your sign-in session.
        </p>
        <p className={paragraphClass}>
          LinkVault's website is hosted by Vercel, its API runs on Microsoft Azure, and bookmark data is
          stored in Supabase-hosted PostgreSQL. Clerk provides authentication. These providers process
          information as needed to provide their services and are subject to their own privacy terms.
          When you open a saved link, the destination website's own privacy practices apply.
        </p>
      </LegalSection>

      <LegalSection title="Your controls, deletion, and retention">
        <p className={paragraphClass}>
          You can delete individual bookmarks in the website. Deleting a collection keeps its bookmarks
          and moves them to Inbox. The current app does not offer account-wide deletion, and LinkVault
          does not publish a fixed data-retention period or a timeframe for deletion from provider
          systems.
        </p>
        <p className={paragraphClass}>
          You can sign out through the app. For an account or privacy request, contact the maintainer
          using the link below and ask for a private follow-up. Do not put account details, saved URLs,
          session tokens, or other personal information in a public issue.
        </p>
      </LegalSection>

      <LegalSection title="Security and contact">
        <p className={paragraphClass}>
          The website sends API requests over HTTPS and uses Clerk session tokens; the backend scopes
          library records to the authenticated account. No online service can guarantee absolute
          security. For general privacy questions, use the{' '}
          <a className={linkClass} href="https://github.com/anshulsen/LinkVault/issues">LinkVault project issue tracker</a>.
          GitHub issues are public, so do not include private information.
        </p>
        <p className={paragraphClass}>
          A dedicated private security-reporting contact has not been confirmed. Do not post vulnerability
          details in a public issue; a private reporting route must be confirmed before public launch.
        </p>
      </LegalSection>
    </>
  );
}

function TermsOfService() {
  return (
    <>
      <LegalSection title="Use LinkVault responsibly">
        <p className={paragraphClass}>
          Use LinkVault only for lawful purposes. Do not use it to break into accounts or systems, disrupt
          the service, send malicious content, or violate another person's rights. We may restrict access
          when needed to protect users or the service, respond to legal requirements, or address misuse.
        </p>
      </LegalSection>

      <LegalSection title="Your account and saved content">
        <p className={paragraphClass}>
          You are responsible for activity through your account and for keeping access to your Clerk
          account secure. Contact the maintainer if you believe someone has accessed your account.
        </p>
        <p className={paragraphClass}>
          You keep ownership of bookmarks and other content you submit. You are responsible for having
          the right to save and use it. You give LinkVault permission to store, organize, display, and
          process that content only as needed to operate the service, including retrieving page metadata
          when you save or change a bookmark URL. LinkVault does not own the pages you link to.
        </p>
      </LegalSection>

      <LegalSection title="Availability and limitations">
        <p className={paragraphClass}>
          LinkVault is provided as available. We do not promise uninterrupted service, permanent access
          to saved websites, or complete page metadata. Features and availability may change. Keep your
          own copy of anything you cannot afford to lose.
        </p>
        <p className={paragraphClass}>
          To the extent permitted by applicable law, LinkVault is provided without warranties and is not
          liable for indirect or consequential losses arising from use of the service. Nothing in these
          terms limits liability that applicable law does not allow us to limit.
        </p>
      </LegalSection>

      <LegalSection title="Ending access and contact">
        <p className={paragraphClass}>
          You may stop using LinkVault and sign out at any time. We may suspend or end access for misuse,
          security reasons, legal requirements, or if the service is discontinued. The app currently has
          no account-wide deletion control; see the <a className={linkClass} href="/privacy">Privacy Policy</a> for
          the available data controls.
        </p>
        <p className={paragraphClass}>
          For questions about these terms, contact the maintainer through the{' '}
          <a className={linkClass} href="https://github.com/anshulsen/LinkVault/issues">LinkVault project issue tracker</a>.
          Do not post passwords, saved URLs, or other private account information in a public issue.
        </p>
      </LegalSection>
    </>
  );
}

export default function LegalPage({ page }) {
  const isPrivacy = page === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms of Service';

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${title} | LinkVault`;
    return () => {
      document.title = previousTitle;
    };
  }, [title]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-7 sm:py-7 lg:px-10">
        <a aria-label="LinkVault home" className="flex items-center gap-3 rounded-control text-ink focus-visible:ring-4 focus-visible:ring-accent/20" href="/">
          <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-control bg-accent text-white shadow-sm">
            <Icon name="bookmark" size={19} strokeWidth={1.9} />
          </span>
          <span>
            <span className="block text-sm font-semibold tracking-[-0.02em]">LinkVault</span>
            <span className="mt-0.5 block text-xs text-muted">Your personal library</span>
          </span>
        </a>
        <ThemePreferencePicker />
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-12 pt-7 sm:px-7 sm:pt-10">
        <p className="section-label">LinkVault policies</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm text-muted">Last updated December 20, 2026</p>
        <div className="mt-8 space-y-8 rounded-card border border-line bg-surface p-5 shadow-card sm:p-8">
          {isPrivacy ? <PrivacyPolicy /> : <TermsOfService />}
        </div>
      </main>

      <SiteFooter className="mx-auto mb-6 w-full max-w-7xl px-4 sm:px-7 lg:px-10" />
    </div>
  );
}

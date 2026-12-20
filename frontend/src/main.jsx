import React from 'react';
import { ClerkProvider } from '@clerk/react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ThemeProvider from './components/ThemeProvider.jsx';
import './index.css';

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const proxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {publishableKey ? (
      <ClerkProvider
        publishableKey={publishableKey}
        proxyUrl={proxyUrl || undefined}
        signInUrl="/?auth=sign-in"
        signUpUrl="/?auth=sign-up"
      >
        <ThemeProvider>
          <App />
        </ThemeProvider>
      </ClerkProvider>
    ) : (
      <main className="mx-auto max-w-xl px-6 py-20 text-center text-ink" role="alert">
        Configure VITE_CLERK_PUBLISHABLE_KEY to start LinkVault.
      </main>
    )}
  </React.StrictMode>,
);

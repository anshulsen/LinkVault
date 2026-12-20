import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  createRoot: vi.fn(),
  render: vi.fn(),
}));

vi.mock('react-dom/client', () => ({ createRoot: mocks.createRoot }));
vi.mock('@clerk/react', () => ({ ClerkProvider: 'clerk-provider' }));
vi.mock('./App.jsx', () => ({ default: () => null }));

const PRODUCTION_PROXY_URL = 'https://linkvault-beta-tawny.vercel.app/__clerk';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.clearAllMocks();
});

describe('ClerkProvider production proxy configuration', () => {
  it('passes VITE_CLERK_PROXY_URL to ClerkProvider', async () => {
    vi.stubEnv('VITE_CLERK_PUBLISHABLE_KEY', 'pk_live_test_publishable');
    vi.stubEnv('VITE_CLERK_PROXY_URL', PRODUCTION_PROXY_URL);
    mocks.createRoot.mockReturnValue({ render: mocks.render });

    await import('./main.jsx');

    const appTree = mocks.render.mock.calls[0][0];
    const clerkProvider = appTree.props.children;
    expect(clerkProvider.type).toBe('clerk-provider');
    expect(clerkProvider.props.publishableKey).toBe('pk_live_test_publishable');
    expect(clerkProvider.props.proxyUrl).toBe(PRODUCTION_PROXY_URL);
    expect(clerkProvider.props.signInUrl).toBe('/?auth=sign-in');
    expect(clerkProvider.props.signUpUrl).toBe('/?auth=sign-up');
  });
});

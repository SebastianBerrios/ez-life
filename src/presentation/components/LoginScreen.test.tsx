import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, afterEach } from 'vitest';
import LoginScreen from './LoginScreen';
import { getSupabaseBrowserClient } from '../../infrastructure/supabase/client';

// Mock Supabase client
vi.mock('../../infrastructure/supabase/client', () => {
  const signInWithOAuth = vi.fn();
  return {
    getSupabaseBrowserClient: vi.fn(() => ({
      auth: { signInWithOAuth },
    })),
  };
});

function setNavigatorOnLine(value: boolean) {
  Object.defineProperty(navigator, 'onLine', {
    configurable: true,
    writable: true,
    value,
  });
}

describe('LoginScreen', () => {
  afterEach(() => {
    setNavigatorOnLine(true);
    vi.clearAllMocks();
  });

  it('should call signInWithOAuth with google provider and /app redirectTo when Google button is clicked', async () => {
    const user = userEvent.setup();
    render(<LoginScreen />);

    const googleButton = screen.getByRole('button', { name: /google/i });
    await user.click(googleButton);

    const supabase = getSupabaseBrowserClient();
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: expect.stringMatching(/\/app$/) },
    });
  });

  it('should call signInWithOAuth with github provider and /app redirectTo when GitHub button is clicked', async () => {
    const user = userEvent.setup();
    render(<LoginScreen />);

    const githubButton = screen.getByRole('button', { name: /github/i });
    await user.click(githubButton);

    const supabase = getSupabaseBrowserClient();
    expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'github',
      options: { redirectTo: expect.stringMatching(/\/app$/) },
    });
  });

  it('does not call signInWithOAuth and shows a message when offline', async () => {
    setNavigatorOnLine(false);
    const user = userEvent.setup();
    render(<LoginScreen />);

    const googleButton = screen.getByRole('button', { name: /google/i });
    await user.click(googleButton);

    const supabase = getSupabaseBrowserClient();
    expect(supabase.auth.signInWithOAuth).not.toHaveBeenCalled();
    expect(
      screen.getByText(/se requiere conexión a internet para iniciar sesión/i)
    ).toBeInTheDocument();
  });

  it('shows the provider error message when signInWithOAuth resolves with an error', async () => {
    setNavigatorOnLine(true);
    const user = userEvent.setup();
    const supabase = getSupabaseBrowserClient();
    vi.mocked(supabase.auth.signInWithOAuth).mockResolvedValueOnce({
      data: { provider: 'google', url: null },
      error: { message: 'OAuth provider unavailable' },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);

    render(<LoginScreen />);

    const googleButton = screen.getByRole('button', { name: /google/i });
    await user.click(googleButton);

    expect(await screen.findByText('OAuth provider unavailable')).toBeInTheDocument();
  });
});

describe('LoginScreen — layout and legal links (spec 016)', () => {
  it('shows the brand as the page heading, both providers, back-to-home link and real legal links', () => {
    render(<LoginScreen />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ez·life');
    const panel = screen.getByRole('region', { name: 'Iniciar sesión' });
    expect(panel).toContainElement(screen.getByRole('button', { name: /google/i }));
    expect(panel).toContainElement(screen.getByRole('button', { name: /github/i }));

    expect(screen.getByRole('link', { name: /términos de servicio/i })).toHaveAttribute('href', '/terminos');
    expect(screen.getByRole('link', { name: /política de privacidad/i })).toHaveAttribute('href', '/privacidad');
    expect(screen.getAllByRole('link', { name: /volver al inicio/i })[0]).toHaveAttribute('href', '/');
  });

  it('announces a sign-in error as an alert', async () => {
    setNavigatorOnLine(false);
    const user = userEvent.setup();
    render(<LoginScreen />);
    await user.click(screen.getByRole('button', { name: /google/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/se requiere conexión a internet/i);
    setNavigatorOnLine(true);
  });

  it('shows loading state on the selected provider and disables both buttons while OAuth is pending, recovering on error', async () => {
    setNavigatorOnLine(true);
    const user = userEvent.setup();
    const supabase = getSupabaseBrowserClient();
    let resolveAuth!: (value: { data: { provider: 'google'; url: null }; error: { message: string } | null }) => void;
    vi.mocked(supabase.auth.signInWithOAuth).mockImplementationOnce(
      () => new Promise(resolve => { resolveAuth = resolve; }) as never,
    );

    render(<LoginScreen />);
    const googleBtn = screen.getByRole('button', { name: /google/i });
    const githubBtn = screen.getByRole('button', { name: /github/i });

    await user.click(googleBtn);
    expect(googleBtn).toBeDisabled();
    expect(googleBtn).toHaveAttribute('aria-busy', 'true');
    expect(githubBtn).toBeDisabled();

    resolveAuth({ data: { provider: 'google', url: null }, error: { message: 'Falló OAuth' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Falló OAuth');
    await waitFor(() => expect(googleBtn).toBeEnabled());
    expect(githubBtn).toBeEnabled();
    expect(googleBtn).not.toHaveAttribute('aria-busy');
  });
});

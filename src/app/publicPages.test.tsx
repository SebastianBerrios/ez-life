import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LandingPage from './page';
import PrivacyPage from './privacidad/page';
import TermsPage from './terminos/page';

vi.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: 'light', setTheme: vi.fn() }),
}));

beforeEach(() => {
  localStorage.clear();
});

describe('public landing and legal pages (spec 016)', () => {
  it('renders the public landing page with hero, honest example preview, FAQs, legal links and JSON-LD', () => {
    const { container } = render(<LandingPage />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/incluso sin internet/i);
    expect(screen.getByText(/vista de ejemplo · resumen/i)).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /empezar gratis/i })[0]).toHaveAttribute('href', '/app');
    expect(screen.getAllByRole('link', { name: /privacidad/i }).some(el => el.getAttribute('href') === '/privacidad')).toBe(true);
    expect(screen.getAllByRole('link', { name: /términos/i }).some(el => el.getAttribute('href') === '/terminos')).toBe(true);

    const ldScript = container.querySelector('script[type="application/ld+json"]');
    expect(ldScript).not.toBeNull();
    const parsed = JSON.parse(ldScript!.textContent ?? '[]') as Array<{ '@type': string }>;
    expect(parsed.map(item => item['@type'])).toEqual(['SoftwareApplication', 'FAQPage']);
  });

  it('switches the landing CTA to "Abrir mi app" when a local account already exists', async () => {
    localStorage.setItem('ezlife.activeAccount.v1', JSON.stringify({ id: 'u-local' }));
    render(<LandingPage />);

    const appLinks = await screen.findAllByRole('link', { name: /abrir mi app/i });
    expect(appLinks.length).toBeGreaterThanOrEqual(1);
    expect(appLinks[0]).toHaveAttribute('href', '/app');
  });

  it('renders /privacidad and /terminos with main landmarks and navigation back to /', () => {
    const { unmount } = render(<PrivacyPage />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Política de privacidad');
    expect(screen.getByText(/Ley N° 29733/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /volver al inicio/i })).toHaveAttribute('href', '/');
    unmount();

    render(<TermsPage />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Términos de servicio');
    expect(screen.getByRole('link', { name: /volver al inicio/i })).toHaveAttribute('href', '/');
  });
});

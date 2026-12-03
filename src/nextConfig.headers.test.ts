import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import nextConfig, { buildSecurityHeaders } from '../next.config.mjs';
import manifest from './app/manifest';
import robots from './app/robots';
import sitemap from './app/sitemap';

function productionFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return productionFiles(path);
    if (entry.name.includes('.test.')) return [];
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

describe('security headers, PWA manifest and native UX guards (spec 015)', () => {
  it('disables X-Powered-By and configures all 6 security headers globally', async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    const rules = await nextConfig.headers();
    expect(rules).toHaveLength(1);
    expect(rules[0].source).toBe('/(.*)');

    const map = Object.fromEntries(rules[0].headers.map((h: { key: string; value: string }) => [h.key, h.value]));
    expect(map['X-Frame-Options']).toBe('DENY');
    expect(map['X-Content-Type-Options']).toBe('nosniff');
    expect(map['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(map['Strict-Transport-Security']).toContain('max-age=63072000');
    expect(map['Permissions-Policy']).toContain('camera=()');
    expect(map['Content-Security-Policy']).toContain("default-src 'self'");
    expect(map['Content-Security-Policy']).toContain("frame-ancestors 'none'");
    expect(map['Content-Security-Policy']).toContain("object-src 'none'");
  });

  it('includes Supabase origin in connect-src and enables upgrade-insecure-requests only on HTTPS sites', () => {
    const localProd = Object.fromEntries(
      buildSecurityHeaders({
        NODE_ENV: 'production',
        NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
        NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
      }).map((h: { key: string; value: string }) => [h.key, h.value]),
    );
    expect(localProd['Content-Security-Policy']).toContain('https://demo.supabase.co');
    expect(localProd['Content-Security-Policy']).toContain('wss://demo.supabase.co');
    expect(localProd['Content-Security-Policy']).toContain("worker-src 'self' blob:");
    expect(localProd['Content-Security-Policy']).toContain("'wasm-unsafe-eval'");
    expect(localProd['Content-Security-Policy']).not.toContain('upgrade-insecure-requests');
    expect(localProd['Content-Security-Policy']).not.toContain("'unsafe-eval'");

    const httpsProd = Object.fromEntries(
      buildSecurityHeaders({
        NODE_ENV: 'production',
        NEXT_PUBLIC_SITE_URL: 'https://ez-life.pe',
      }).map((h: { key: string; value: string }) => [h.key, h.value]),
    );
    expect(httpsProd['Content-Security-Policy']).toContain('upgrade-insecure-requests');
  });

  it('exposes a valid standalone PWA manifest pointing to /app with icons and shortcuts', () => {
    const data = manifest();
    expect(data.short_name).toBe('ez-life');
    expect(data.start_url).toBe('/app');
    expect(data.display).toBe('standalone');
    expect(data.background_color).toBe('#F8FAF8');
    expect(data.theme_color).toBe('#F8FAF8');
    expect(data.icons?.some(icon => icon.sizes === '192x192')).toBe(true);
    expect(data.icons?.some(icon => icon.sizes === '512x512' && icon.purpose === 'maskable')).toBe(true);
    expect((data.shortcuts ?? []).length).toBeGreaterThanOrEqual(2);
    expect(data.shortcuts?.every(s => s.url.startsWith('/app'))).toBe(true);
    expect(data.share_target?.action).toBe('/share-target');
    expect(data.share_target?.method).toBe('POST');
    expect(data.share_target?.params.files?.[0]?.name).toBe('receipt');
  });

  it('configures robots.txt and sitemap.xml for public pages while excluding /app (spec 016)', () => {
    const robotsConfig = robots();
    const rules = Array.isArray(robotsConfig.rules) ? robotsConfig.rules : [robotsConfig.rules];
    expect(rules[0].disallow).toEqual(expect.arrayContaining(['/app', '/api/']));
    expect(robotsConfig.sitemap).toMatch(/\/sitemap\.xml$/);

    const urls = sitemap().map(entry => entry.url);
    expect(urls.some(url => url.endsWith('/'))).toBe(true);
    expect(urls.some(url => url.endsWith('/privacidad'))).toBe(true);
    expect(urls.some(url => url.endsWith('/terminos'))).toBe(true);
    expect(urls.some(url => url.endsWith('/app'))).toBe(false);
  });

  it('keeps production code free of blocking alert()/confirm() and framer-motion (SC-002)', () => {
    const hits: string[] = [];
    for (const file of productionFiles(join(process.cwd(), 'src'))) {
      const rel = file.slice(process.cwd().length + 1);
      readFileSync(file, 'utf8').split(/\r?\n/).forEach((line, index) => {
        if (/\b(?:window\.)?(?:alert|confirm)\s*\(/.test(line)) {
          hits.push(`${rel}:${index + 1} -> blocking dialog (${line.trim()})`);
        }
        if (/framer-motion/.test(line)) {
          hits.push(`${rel}:${index + 1} -> framer-motion (${line.trim()})`);
        }
      });
    }
    expect(hits).toEqual([]);
  });
});

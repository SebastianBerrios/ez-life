'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, ShieldCheck, WifiOff } from 'lucide-react';
import { getSupabaseBrowserClient } from '../../infrastructure/supabase/client';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { Button } from '@/components/ui/button';
import { Panel } from '@/components/ui/panel';
import { BrandMark } from '@/components/BrandMark';
import { LandingReveal } from '@/components/motion/LandingReveal';

// Google brand SVG (official multicolor mark). Third-party brand colors are the one place hex is allowed.
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.859-3.048.859-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
      <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335"/>
    </svg>
  );
}

// GitHub brand SVG (official mark)
function GitHubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.373 0 12c0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.298 24 12c0-6.627-5.373-12-12-12Z"/>
    </svg>
  );
}

const GUARANTEES = [
  {
    icon: WifiOff,
    title: 'Funciona sin internet',
    detail: 'Registra gastos, hábitos y tareas aunque estés sin señal; se sincroniza al volver.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacidad por defecto',
    detail: 'Sin anuncios ni venta de datos. Espacios compartidos solo con invitación explícita.',
  },
  {
    icon: Download,
    title: 'Tus datos son tuyos',
    detail: 'Exporta tu historial en CSV o PDF cuando quieras y borra los datos locales si lo necesitas.',
  },
];

export default function LoginScreen() {
  const isOnline = useOnlineStatus();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittingProvider, setSubmittingProvider] = useState<'google' | 'github' | null>(null);

  const handleLogin = async (provider: 'google' | 'github') => {
    if (submittingProvider) return;
    if (!isOnline) {
      setErrorMessage('Se requiere conexión a internet para iniciar sesión por primera vez.');
      return;
    }

    setErrorMessage(null);
    setSubmittingProvider(provider);
    try {
      const supabase = getSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/app`;
      const result = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      });
      if (result?.error) {
        setErrorMessage(result.error.message);
        setSubmittingProvider(null);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'No se pudo iniciar sesión. Intenta de nuevo.');
      setSubmittingProvider(null);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-8 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 size-[540px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl dark:bg-primary/[0.07]"
      />
      <div className="relative grid w-full max-w-4xl items-center gap-8 lg:grid-cols-2 lg:gap-10">
        {/* Contextual preview & guarantees (visible on desktop; subtle summary on mobile) */}
        <LandingReveal className="hidden flex-col gap-6 lg:flex">
          <section aria-label="Qué incluye ez-life" className="flex flex-col gap-6">
            <Link
              href="/"
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Volver al inicio
            </Link>

            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <BrandMark animated />
                <span className="font-heading text-headline-md text-foreground">
                  ez<span className="text-primary-ink">·</span>life
                </span>
              </div>
              <p className="font-heading text-headline-lg leading-tight text-foreground">
                Tu dinero, tus hábitos y tus metas en calma.
              </p>
              <p className="text-body-lg text-muted-foreground">
                Ordena tu mes con la regla 50/30/20, controla tus cuentas y comparte gastos con tu familia sin hojas de cálculo.
              </p>
            </div>

            <Panel className="gap-3 p-5" aria-label="Vista de ejemplo del resumen">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Vista de ejemplo · Resumen</span>
                <span className="rounded-full bg-pill-savings px-2.5 py-0.5 text-xs font-semibold text-pill-savings-foreground">
                  50/30/20
                </span>
              </div>
              <p className="font-heading text-3xl font-semibold tabular-nums text-foreground">S/ 2,450.00</p>
              <p className="text-xs text-muted-foreground">Entró S/ 4,200.00 · Salió S/ 1,750.00</p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="rounded-full bg-pill-needs px-3 py-1 text-xs font-semibold text-pill-needs-foreground">
                  Necesidades · 48%
                </span>
                <span className="rounded-full bg-pill-wants px-3 py-1 text-xs font-semibold text-pill-wants-foreground">
                  Deseos · 24%
                </span>
                <span className="rounded-full bg-pill-savings px-3 py-1 text-xs font-semibold text-pill-savings-foreground">
                  Ahorro · 28%
                </span>
              </div>
            </Panel>

            <ul className="space-y-3">
              {GUARANTEES.map(({ icon: Icon, title, detail }) => (
                <li key={title} className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-success">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{title}</p>
                    <p className="text-xs text-muted-foreground">{detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </LandingReveal>

        {/* Auth card */}
        <LandingReveal delay={0.08} className="mx-auto w-full max-w-sm space-y-6">
          <div className="flex justify-center lg:hidden">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Volver al inicio
            </Link>
          </div>

          <header className="space-y-2 text-center">
            <div className="flex justify-center lg:hidden">
              <BrandMark animated className="size-11" />
            </div>
            <h1 className="font-heading text-display-hero-mobile tracking-tight text-foreground">
              ez<span className="text-primary-ink">·</span>life
            </h1>
            <p className="text-sm font-medium text-muted-foreground">Finanzas, hábitos y metas</p>
            <p className="text-body-lg text-muted-foreground">Tus finanzas, sin complicaciones.</p>
          </header>

          <Panel aria-label="Iniciar sesión" className="gap-3 p-6">
            <p className="text-center text-xs font-medium text-muted-foreground">Continuar con</p>

            <Button
              type="button"
              variant="outline"
              size="lg"
              loading={submittingProvider === 'google'}
              disabled={submittingProvider !== null}
              onClick={() => handleLogin('google')}
              className="w-full gap-3 text-base"
            >
              {submittingProvider !== 'google' && <GoogleIcon />}
              Google
            </Button>

            <Button
              type="button"
              variant="outline"
              size="lg"
              loading={submittingProvider === 'github'}
              disabled={submittingProvider !== null}
              onClick={() => handleLogin('github')}
              className="w-full gap-3 text-base"
            >
              {submittingProvider !== 'github' && <GitHubIcon />}
              GitHub
            </Button>

            <p className="pt-1 text-center text-xs text-muted-foreground">
              Sin contraseñas extra. Tu cuenta se guarda en este dispositivo para usarla sin conexión.
            </p>

            {errorMessage && (
              <p role="alert" className="text-center text-body-md text-destructive">{errorMessage}</p>
            )}
          </Panel>

          <p className="text-center text-body-sm text-muted-foreground">
            Al continuar, aceptas los{' '}
            <Link
              href="/terminos"
              className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
            >
              términos de servicio
            </Link>{' '}
            y la{' '}
            <Link
              href="/privacidad"
              className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
            >
              política de privacidad
            </Link>
            .
          </p>
        </LandingReveal>
      </div>
    </main>
  );
}

import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';

export const metadata: Metadata = {
  title: 'Términos de servicio',
  description: 'Condiciones de uso de ez-life para la gestión personal y familiar de finanzas, hábitos y metas.',
  alternates: {
    canonical: '/terminos',
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 md:px-6">
          <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 rounded-full pr-2">
            <BrandMark />
            <span className="font-heading text-headline-md font-semibold text-foreground">
              ez<span className="text-primary">·</span>life
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Volver al inicio
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-4 py-10 md:px-6 md:py-14">
        <header className="space-y-2">
          <h1 className="font-heading text-display-hero-mobile text-foreground md:text-headline-lg">
            Términos de servicio
          </h1>
          <p className="text-sm text-muted-foreground">Última actualización: 27 de noviembre de 2026</p>
        </header>

        <div className="space-y-6 rounded-card bg-card p-6 text-body-md leading-relaxed text-muted-foreground shadow-card md:p-8">
          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">1. Aceptación y naturaleza del servicio</h2>
            <p>
              Al acceder y usar <strong className="font-medium text-foreground">ez-life</strong>, aceptas estos términos de servicio. ez-life es una herramienta digital de apoyo para registrar y organizar tus finanzas personales y familiares, hábitos, tareas y metas.
            </p>
            <p>
              ez-life <strong className="font-medium text-foreground">no constituye asesoría financiera, contable, legal ni tributaria profesional</strong>. Todas las decisiones económicas y la exactitud de los montos que registras son responsabilidad exclusiva del usuario.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">2. Cuenta y acceso</h2>
            <p>
              El acceso inicial se realiza mediante autenticación OAuth (Google o GitHub). Eres responsable de mantener segura la cuenta de tu proveedor y de utilizar la opción de borrado local si abres la aplicación en un dispositivo compartido.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">3. Uso aceptable</h2>
            <p>
              Te comprometes a utilizar la plataforma únicamente para fines lícitos y a no intentar acceder a cuentas ajenas, eludir controles de seguridad, interferir con la sincronización ni automatizar tráfico abusivo contra el servicio.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">4. Operación offline y disponibilidad</h2>
            <p>
              Aunque ez-life está diseñada para operar sin conexión en tu navegador, recomendamos exportar copias periódicas de tu historial (CSV o PDF) y mantener sincronizada tu cuenta cuando dispongas de internet. El servicio se ofrece tal cual y según disponibilidad.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">5. Privacidad y ley aplicable</h2>
            <p>
              El tratamiento de tus datos se rige por nuestra{' '}
              <Link href="/privacidad" className="underline underline-offset-4 hover:text-foreground">
                Política de privacidad
              </Link>
              . Estos términos se interpretan conforme a las leyes de la República del Perú.
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <Link href="/privacidad" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground">
            Ver política de privacidad
          </Link>
          <Link href="/app" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground">
            Ir a la app
          </Link>
        </footer>
      </main>
    </div>
  );
}

import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';

export const metadata: Metadata = {
  title: 'Política de privacidad',
  description: 'Cómo ez-life protege tus datos personales y financieros en tu dispositivo y en la nube, conforme a la Ley N° 29733 del Perú.',
  alternates: {
    canonical: '/privacidad',
  },
};

export default function PrivacyPage() {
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
            Política de privacidad
          </h1>
          <p className="text-sm text-muted-foreground">Última actualización: 27 de noviembre de 2026</p>
        </header>

        <div className="space-y-6 rounded-card bg-card p-6 text-body-md leading-relaxed text-muted-foreground shadow-card md:p-8">
          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">1. Compromiso y marco legal</h2>
            <p>
              En <strong className="font-medium text-foreground">ez-life</strong> protegemos tu privacidad y tratamos tus datos personales conforme a la Ley N° 29733 (Ley de Protección de Datos Personales del Perú) y su reglamento. Esta política explica qué información recopilamos, cómo la guardamos y qué control tienes sobre ella.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">2. Datos que recopilamos</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="font-medium text-foreground">Datos de cuenta:</strong> correo electrónico, nombre y foto de perfil provistos por tu proveedor OAuth (Google o GitHub) al iniciar sesión.
              </li>
              <li>
                <strong className="font-medium text-foreground">Datos que tú registras:</strong> movimientos de ingresos, egresos y transferencias, cuentas de pago, categorías, presupuestos 50/30/20, préstamos, deudas, hábitos, tareas, metas y movimientos en espacios compartidos donde aceptes participar.
              </li>
              <li>
                <strong className="font-medium text-foreground">Preferencias del dispositivo:</strong> tema visual, estado del modo discreto y selección de cuenta local almacenados en tu navegador.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">3. Almacenamiento offline-first y sincronización</h2>
            <p>
              ez-life guarda tus datos primero en la base local IndexedDB de tu navegador para funcionar sin conexión a internet. Cuando hay conectividad y una sesión válida, los cambios se sincronizan mediante conexión cifrada (TLS) con nuestra base de datos en Supabase, protegida por políticas de aislamiento por fila (Row Level Security) para que solo tú —o los miembros invitados de un espacio compartido— puedan acceder a tus registros.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">4. Uso de la información y terceros</h2>
            <p>
              Utilizamos tu información exclusivamente para operar las funciones de ez-life. No vendemos tus datos personales, no los compartimos con corredores de datos ni los usamos para publicidad de terceros. Solo interactuamos con proveedores esenciales de infraestructura (autenticación OAuth con Google/GitHub y base de datos en la nube con Supabase).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">5. Tus derechos (ARCO), portabilidad y borrado local</h2>
            <p>
              Puedes ejercer en cualquier momento tus derechos de acceso, rectificación, cancelación y oposición sobre tus datos personales:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Exporta tu historial de movimientos en formato CSV o PDF directamente desde <strong className="font-medium text-foreground">Ajustes → Datos y exportación</strong>.</li>
              <li>Elimina todos los datos almacenados en un dispositivo compartido desde <strong className="font-medium text-foreground">Ajustes → Perfil → Cerrar sesión y borrar datos locales</strong>.</li>
              <li>Edita o elimina cualquier registro financiero, hábito, tarea o meta desde la propia aplicación.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-headline-sm text-foreground">6. Seguridad y cambios</h2>
            <p>
              Aplicamos medidas técnicas de protección en tránsito y en el navegador (encabezados de seguridad HTTP estrictos, aislamiento de sesiones y consentimiento explícito para membresías compartidas). Si actualizamos esta política de forma relevante, actualizaremos la fecha visible en esta página.
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <Link href="/terminos" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground">
            Ver términos de servicio
          </Link>
          <Link href="/app" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground">
            Ir a la app
          </Link>
        </footer>
      </main>
    </div>
  );
}

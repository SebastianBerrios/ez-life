import React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Download,
  EyeOff,
  PieChart,
  ShieldCheck,
  Users,
  WifiOff,
} from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { LandingSessionCta } from '@/components/LandingSessionCta';
import { LandingReveal } from '@/components/motion/LandingReveal';
import { ThemeToggle } from '@/presentation/components/ThemeToggle';

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')
).replace(/\/$/, '');

const STEPS = [
  {
    number: '01',
    title: 'Configura tu mes en 2 minutos',
    description: 'Define tus cuentas (débito, crédito, efectivo o ahorros), tus ingresos esperados y tu regla 50/30/20.',
  },
  {
    number: '02',
    title: 'Registra en segundos, con o sin internet',
    description: 'Anota gastos, ingresos, transferencias, hábitos y tareas desde el botón central. Todo se guarda al instante en tu dispositivo.',
  },
  {
    number: '03',
    title: 'Decide con claridad y sin abrumarte',
    description: 'Mira cuánto llevas en Necesidades, Deseos y Ahorro en frases simples, sin hojas de cálculo ni tablas interminables.',
  },
];

const FEATURES = [
  {
    icon: WifiOff,
    title: '100% offline-first',
    description: 'Tus registros viven en tu dispositivo (IndexedDB) y se sincronizan automáticamente al recuperar conexión.',
  },
  {
    icon: PieChart,
    title: 'Regla 50/30/20 automática',
    description: 'Cada gasto actualiza tu presupuesto mensual en Necesidades, Deseos y Ahorro con alertas al superar el 80%.',
  },
  {
    icon: Users,
    title: 'Espacio compartido familiar',
    description: 'Divide gastos con tu pareja o familia mediante invitación explícita y entiende en una frase quién debe a quién.',
  },
  {
    icon: CreditCard,
    title: 'Préstamos en cuotas y tarjetas',
    description: 'Sigue cuotas restantes, abonos a capital, fechas de pago y deudas informales sin mezclar saldos.',
  },
  {
    icon: CheckCircle2,
    title: 'Hábitos, tareas y metas',
    description: 'Acompaña tu orden financiero con tu foco diario, rachas semanales con comodines y metas de ahorro.',
  },
  {
    icon: Download,
    title: 'Modo discreto y exportación libre',
    description: 'Oculta tus montos en público con un toque y descarga tu historial completo en CSV o PDF cuando quieras.',
  },
];

const FAQS = [
  {
    question: '¿ez-life realmente funciona sin conexión a internet?',
    answer: 'Sí. Solo necesitas internet la primera vez para iniciar sesión con Google o GitHub. Después puedes abrir la app, registrar movimientos, marcar hábitos y consultar tu balance completamente sin conexión; los cambios se sincronizan al reconectarte.',
  },
  {
    question: '¿Puedo instalar ez-life en mi celular como una app?',
    answer: 'Sí. ez-life es una Progressive Web App (PWA): desde Chrome o Safari puedes agregarla a tu pantalla de inicio y usarla a pantalla completa con accesos directos y navegación pensada para una sola mano.',
  },
  {
    question: '¿Qué pasa con mi privacidad y mis datos financieros?',
    answer: 'No mostramos anuncios ni vendemos tu información. Tus datos se guardan en tu dispositivo y se sincronizan de forma cifrada con tu cuenta. Además puedes exportarlos en CSV/PDF o borrar los datos locales del dispositivo en cualquier momento.',
  },
  {
    question: '¿Cómo funciona el espacio compartido con pareja o familia?',
    answer: 'Creas un espacio y compartes un código de invitación temporal. Nadie puede ver ni editar un espacio sin aceptar explícitamente una invitación. Los saldos se calculan automáticamente en frases claras.',
  },
  {
    question: '¿Por qué los pagos de préstamos y las deudas informales se manejan distinto?',
    answer: 'Las cuotas de préstamos bancarios generan un egreso real en tu balance y en tu regla 50/30/20 cada vez que las pagas. Las liquidaciones de deudas informales entre personas llevan su propio control contable sin distorsionar tus gastos mensuales.',
  },
  {
    question: '¿Tiene costo usar ez-life?',
    answer: 'Puedes empezar y usar ez-life gratis hoy mismo, sin contratos ni tarjeta de crédito.',
  },
];

function buildStructuredData() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'ez-life',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web, Android, iOS',
      inLanguage: 'es-PE',
      url: `${siteUrl}/`,
      description: 'Aplicación web offline-first de finanzas personales y familiares, regla 50/30/20, espacio compartido, préstamos, hábitos y metas.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'PEN',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.map(item => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    },
  ];
}

export default function LandingPage() {
  const jsonLd = JSON.stringify(buildStructuredData()).replace(/</g, '\\u003c');

  return (
    <div className="min-h-screen bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 md:px-6">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-full pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandMark animated />
            <span className="font-heading text-headline-md font-semibold tracking-tight text-foreground">
              ez<span className="text-primary-ink">·</span>life
            </span>
          </Link>

          <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
            <a href="#como-funciona" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground">
              Cómo funciona
            </a>
            <a href="#funciones" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground">
              Funciones
            </a>
            <a href="#privacidad" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground">
              Privacidad
            </a>
            <a href="#preguntas" className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground">
              Preguntas
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <Link
              href="/app"
              className="hidden min-h-11 items-center rounded-full px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-2 sm:inline-flex"
            >
              Iniciar sesión
            </Link>
            <LandingSessionCta variant="nav" />
          </div>
        </div>
      </header>

      <main className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-36 left-1/2 size-[620px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl dark:bg-primary/[0.06]"
        />
        {/* Hero */}
        <section className="relative mx-auto grid max-w-5xl items-center gap-10 px-4 pt-12 pb-16 md:grid-cols-12 md:px-6 md:pt-20 md:pb-24">
          <LandingReveal className="space-y-6 md:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-pill-savings px-3.5 py-1.5 text-xs font-semibold text-pill-savings-foreground">
              <WifiOff className="size-3.5" aria-hidden="true" />
              Finanzas personales y familiares · Offline-first
            </span>

            <h1 className="font-heading text-display-hero-mobile leading-[1.08] tracking-tight text-foreground md:text-5xl">
              Tus finanzas, hábitos y metas, incluso sin internet.
            </h1>

            <p className="max-w-xl text-body-lg text-muted-foreground">
              Controla tus ingresos, gastos, cuentas, préstamos y regla 50/30/20 en una app serena, rápida y sin ruido. Hecha para el día a día en soles (S/) y pensada para funcionar aunque te quedes sin señal.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <LandingSessionCta variant="primary" />
              <a
                href="#como-funciona"
                className="inline-flex h-12 min-h-11 items-center justify-center rounded-full border border-border bg-card px-6 text-base font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Ver cómo funciona
              </a>
            </div>
          </LandingReveal>

          {/* Honest illustrative preview card */}
          <LandingReveal delay={0.08} className="md:col-span-5">
            <div
              aria-label="Vista de ejemplo del resumen de ez-life"
              className="space-y-4 rounded-card border border-border/80 bg-card p-6 shadow-card dark:border-border"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">Vista de ejemplo · Resumen</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-foreground">
                  <EyeOff className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  Modo discreto
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Balance del mes</p>
                <p className="font-heading text-4xl font-semibold tabular-nums text-foreground">S/ 2,450.00</p>
                <p className="text-xs text-muted-foreground">Entró S/ 4,200.00 · Salió S/ 1,750.00</p>
              </div>

              <div className="space-y-2.5 rounded-2xl bg-surface-2/60 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">Regla 50/30/20</span>
                  <span className="text-xs text-muted-foreground">42% usado</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-pill-needs px-3 py-1 text-xs font-semibold text-pill-needs-foreground">
                    Necesidades · S/ 1,080
                  </span>
                  <span className="rounded-full bg-pill-wants px-3 py-1 text-xs font-semibold text-pill-wants-foreground">
                    Deseos · S/ 420
                  </span>
                  <span className="rounded-full bg-pill-savings px-3 py-1 text-xs font-semibold text-pill-savings-foreground">
                    Ahorro · S/ 250
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-surface-2/60 p-3">
                  <p className="text-xs text-muted-foreground">Espacio familiar</p>
                  <p className="mt-0.5 text-sm font-medium text-success">Ana te debe S/ 45</p>
                </div>
                <div className="rounded-2xl bg-surface-2/60 p-3">
                  <p className="text-xs text-muted-foreground">Meta principal</p>
                  <p className="mt-0.5 text-sm font-medium text-foreground">Fondo · 68%</p>
                </div>
              </div>
            </div>
          </LandingReveal>
        </section>

        {/* How it works */}
        <section id="como-funciona" className="border-t border-border/60 bg-surface-2/40 py-16 md:py-20">
          <div className="mx-auto max-w-5xl space-y-10 px-4 md:px-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-sm font-medium text-success">Cómo funciona</p>
              <h2 className="font-heading text-headline-lg-mobile text-foreground md:text-headline-lg">
                Claridad financiera en tres pasos simples
              </h2>
              <p className="text-body-md text-muted-foreground">
                Sin configuraciones eternas ni gráficos que nadie lee. Abres, anotas y sabes exactamente cómo va tu mes.
              </p>
            </div>

            <ol className="grid gap-4 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.number} className="h-full">
                  <LandingReveal delay={index * 0.05} className="flex h-full flex-col gap-3 rounded-card border border-border/80 bg-card p-6 shadow-card transition-all duration-200 hover:border-border-strong dark:border-border">
                    <span className="inline-flex size-10 items-center justify-center rounded-full bg-pill-savings font-heading text-sm font-semibold text-pill-savings-foreground">
                      {step.number}
                    </span>
                    <h3 className="font-heading text-headline-sm text-foreground">{step.title}</h3>
                    <p className="text-body-md text-muted-foreground">{step.description}</p>
                  </LandingReveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Features */}
        <section id="funciones" className="mx-auto max-w-5xl space-y-10 px-4 py-16 md:px-6 md:py-20">
          <div className="max-w-2xl space-y-2">
            <p className="text-sm font-medium text-success">Todo lo que incluye</p>
            <h2 className="font-heading text-headline-lg-mobile text-foreground md:text-headline-lg">
              Diseñada para tu dinero real y tus hábitos diarios
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }, index) => (
              <LandingReveal key={title} delay={(index % 3) * 0.04} className="h-full">
                <article className="flex h-full flex-col gap-3 rounded-card border border-border/80 bg-card p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-border-strong dark:border-border">
                  <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-full bg-surface-2 text-success">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="font-heading text-headline-sm text-foreground">{title}</h3>
                  <p className="text-body-md text-muted-foreground">{description}</p>
                </article>
              </LandingReveal>
            ))}
          </div>
        </section>

        {/* Privacy & Trust */}
        <section id="privacidad" className="mx-auto max-w-5xl px-4 pb-16 md:px-6 md:pb-20">
          <LandingReveal>
            <div className="rounded-card border border-border/80 bg-card p-6 shadow-card dark:border-border md:p-10">
            <div className="grid items-center gap-6 md:grid-cols-12">
              <div className="space-y-3 md:col-span-8">
                <span className="inline-flex items-center gap-2 rounded-full bg-pill-needs px-3 py-1 text-xs font-semibold text-pill-needs-foreground">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Privacidad y control total
                </span>
                <h2 className="font-heading text-headline-lg-mobile text-foreground md:text-headline-lg">
                  Tu información financiera es solo tuya
                </h2>
                <p className="text-body-md text-muted-foreground">
                  Tus datos se almacenan primero en tu dispositivo y se sincronizan con reglas estrictas por usuario. No vendemos tu información, no mostramos publicidad y puedes exportar tu historial o limpiar tus datos locales del dispositivo en cualquier momento.
                </p>
              </div>
              <div className="flex flex-col gap-2.5 md:col-span-4 md:items-end">
                <Link
                  href="/privacidad"
                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-surface-2 px-5 text-sm font-medium text-foreground transition-colors hover:bg-surface-3"
                >
                  Leer política de privacidad
                </Link>
                <Link
                  href="/terminos"
                  className="inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  Ver términos de servicio
                </Link>
              </div>
            </div>
            </div>
          </LandingReveal>
        </section>

        {/* FAQ */}
        <section id="preguntas" className="border-t border-border/60 bg-surface-2/40 py-16 md:py-20">
          <div className="mx-auto max-w-3xl space-y-8 px-4 md:px-6">
            <div className="space-y-2 text-center">
              <p className="text-sm font-medium text-success">Preguntas frecuentes</p>
              <h2 className="font-heading text-headline-lg-mobile text-foreground md:text-headline-lg">
                Resolvemos tus dudas antes de empezar
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map(item => (
                <details key={item.question} className="group rounded-card border border-border/80 bg-card px-5 py-2 shadow-card dark:border-border">
                  <summary className="flex min-h-11 list-none items-center justify-between gap-4 py-2 font-heading text-base font-medium text-foreground [&::-webkit-details-marker]:hidden">
                    <span>{item.question}</span>
                    <ChevronDown
                      className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="pb-4 pt-1 text-body-md text-muted-foreground">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-3xl px-4 py-16 text-center md:px-6 md:py-20">
          <LandingReveal>
            <div className="space-y-5 rounded-card border border-border/80 bg-card p-8 shadow-card dark:border-border md:p-12">
              <h2 className="font-heading text-headline-lg-mobile text-foreground md:text-headline-lg">
                Empieza a ordenar tu mes hoy mismo
              </h2>
              <p className="mx-auto max-w-lg text-body-md text-muted-foreground">
                Entra con tu cuenta de Google o GitHub, configura tus cuentas en 2 minutos y lleva el control de tu dinero incluso sin señal.
              </p>
              <div className="flex justify-center pt-1">
                <LandingSessionCta variant="primary" />
              </div>
            </div>
          </LandingReveal>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/60 bg-background">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row md:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark className="size-7 rounded-lg" />
            <span className="font-heading font-semibold text-foreground">ez·life</span>
            <span aria-hidden="true">·</span>
            <span>Finanzas, hábitos y metas</span>
          </div>

          <nav aria-label="Enlaces legales y acceso" className="flex flex-wrap items-center justify-center gap-2">
            <Link href="/app" className="inline-flex min-h-11 items-center rounded-full px-3 hover:bg-surface-2 hover:text-foreground">
              Abrir app
            </Link>
            <Link href="/privacidad" className="inline-flex min-h-11 items-center rounded-full px-3 hover:bg-surface-2 hover:text-foreground">
              Privacidad
            </Link>
            <Link href="/terminos" className="inline-flex min-h-11 items-center rounded-full px-3 hover:bg-surface-2 hover:text-foreground">
              Términos
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

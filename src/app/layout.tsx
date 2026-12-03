import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { OfflineRegistration } from '@/components/offline-registration';

// Figtree (variable, self-hosted OFL) unified across headings, figures and body copy.
const figtree = localFont({
  src: "./fonts/Figtree-Variable.woff2",
  variable: "--font-figtree",
  weight: "300 900",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ez-life · Tus finanzas, hábitos y metas",
    template: "%s · ez-life",
  },
  description: "Controla tus finanzas personales y familiares con la regla 50/30/20, espacio compartido, préstamos, hábitos y metas, incluso sin conexión a internet.",
  keywords: [
    "finanzas personales Perú",
    "control de gastos",
    "regla 50 30 20",
    "presupuesto familiar",
    "app de finanzas offline",
    "hábitos y metas",
  ],
  alternates: {
    canonical: "/",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ez-life",
  },
  openGraph: {
    title: "ez-life · Tus finanzas, sin complicaciones",
    description: "Regla 50/30/20, cuentas, espacio compartido familiar, préstamos, hábitos y metas — 100% offline-first.",
    siteName: "ez-life",
    locale: "es_PE",
    type: "website",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "ez-life · Tus finanzas, sin complicaciones",
    description: "Regla 50/30/20, cuentas, espacio compartido familiar, préstamos, hábitos y metas — 100% offline-first.",
  },
};

// `viewportFit: "cover"` makes `env(safe-area-inset-bottom)` real on notched devices.
// Theme colors match mineral white (light) and forest graphite (dark).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAF8" },
    { media: "(prefers-color-scheme: dark)", color: "#101512" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={cn("font-sans", figtree.variable)}
    >
      <body className={cn("antialiased min-h-screen bg-background font-sans", figtree.variable)}>
        <OfflineRegistration />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <MotionProvider>
            {children}
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getLocalAccount } from '@/infrastructure/auth/localAccount';
import { cn } from '@/lib/utils';

interface Props {
  variant?: 'primary' | 'nav';
  defaultLabel?: string;
  signedInLabel?: string;
  className?: string;
}

/**
 * Lightweight client island for the public landing page (`/`):
 * 1) Forwards legacy OAuth callbacks (`?code=` or `#access_token=`) directly to `/app`.
 * 2) Detects an existing local session (without importing Dexie or Supabase) to swap
 *    "Empezar gratis" for "Abrir mi app".
 */
export function LandingSessionCta({
  variant = 'primary',
  defaultLabel = 'Empezar gratis',
  signedInLabel = 'Abrir mi app',
  className,
}: Props) {
  const [hasAccount, setHasAccount] = useState(false);

  useEffect(() => {
    const search = window.location.search;
    const hash = window.location.hash;
    const params = new URLSearchParams(search);
    if (params.has('code') || params.has('token_hash') || hash.includes('access_token=')) {
      window.location.replace(`/app${search}${hash}`);
      return;
    }
    setHasAccount(Boolean(getLocalAccount()));
  }, []);

  const label = hasAccount ? signedInLabel : defaultLabel;

  return (
    <Link
      href="/app"
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        variant === 'primary' ? 'h-12 px-6 text-base' : 'h-11 px-4 text-sm',
        className,
      )}
    >
      {label}
      <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}

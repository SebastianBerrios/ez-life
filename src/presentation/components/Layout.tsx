'use client';

import React from 'react';
import Navigation from './BottomNav';
import AppTopbar from './AppTopbar';
import MobileHeader from './MobileHeader';
import type { NavigateOptions } from '../../core/use-cases/paletteCommand';

interface Props {
  children: React.ReactNode;
  gamificationEnabled?: boolean;
  currentRoute: string;
  onNavigate: (route: string, options?: NavigateOptions) => void;
  onPrefetchRoute?: (route: string) => void;
  onNewMovement?: () => void;
  syncing?: boolean;
  avatarUrl?: string;
  accountName?: string;
  accountEmail?: string;
  onLogout?: () => void;
  onOpenNotifications?: () => void;
  /** Opens the ⌘K palette (topbar search field, mobile header icon). */
  onOpenSearch?: () => void;
  hasUnreadNotifications?: boolean;
  /** First day of the month shown by the shared month selector. */
  refDate: Date;
  /** Moves the shared month by `delta` months (negative = earlier). */
  onShiftMonth: (delta: number) => void;
}

export default function Layout({
  gamificationEnabled,
  children,
  currentRoute,
  onNavigate,
  onPrefetchRoute,
  onNewMovement,
  syncing = false,
  avatarUrl,
  accountName,
  accountEmail,
  onLogout,
  onOpenNotifications,
  onOpenSearch,
  hasUnreadNotifications,
  refDate,
  onShiftMonth,
}: Props) {
  return (
    <div className="min-h-screen bg-background">
      {syncing && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 bg-primary/80 motion-safe:animate-pulse">
          <span className="sr-only" role="status" aria-live="polite">Sincronizando cambios…</span>
        </div>
      )}
      <Navigation
        gamificationEnabled={gamificationEnabled}
        currentRoute={currentRoute}
        onNavigate={onNavigate}
        onPrefetchRoute={onPrefetchRoute}
        onNewMovement={onNewMovement}
        syncing={syncing}
        avatarUrl={avatarUrl}
        accountName={accountName}
        accountEmail={accountEmail}
        onLogout={onLogout}
      />

      <div className="lg:ml-60">
        <AppTopbar
          currentRoute={currentRoute}
          refDate={refDate}
          onShiftMonth={onShiftMonth}
          avatarUrl={avatarUrl}
          hasUnreadNotifications={hasUnreadNotifications}
          onOpenNotifications={onOpenNotifications}
          onOpenSearch={onOpenSearch}
        />
        <main className="mx-auto w-full max-w-[720px] px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:px-6 lg:pb-10 lg:pt-6">
          <MobileHeader
            currentRoute={currentRoute}
            refDate={refDate}
            onShiftMonth={onShiftMonth}
            avatarUrl={avatarUrl}
            hasUnreadNotifications={hasUnreadNotifications}
            onOpenNotifications={onOpenNotifications}
            onOpenSearch={onOpenSearch}
          />
          {children}
        </main>
      </div>
    </div>
  );
}

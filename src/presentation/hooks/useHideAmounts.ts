import { useCallback, useEffect, useState } from 'react';

export const HIDE_AMOUNTS_STORAGE_KEY = 'ez-life:hide-amounts';

type Listener = (hidden: boolean) => void;
const listeners = new Set<Listener>();

function readStored(): boolean {
  try {
    return window.localStorage.getItem(HIDE_AMOUNTS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function broadcast(next: boolean) {
  listeners.forEach(listener => listener(next));
}

export function clearHideAmountsPreference(): void {
  try {
    window.localStorage.removeItem(HIDE_AMOUNTS_STORAGE_KEY);
  } catch {
    // Storage may be unavailable.
  }
  broadcast(false);
}

/**
 * "Ocultar montos" (discreet mode across Resumen, Finanzas and Espacio Compartido).
 * Visible by default; persists per device in localStorage and synchronizes live across
 * all mounted views via an in-memory subscriber set + window `storage` events.
 */
export function useHideAmounts(): { hidden: boolean; toggle: () => void } {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setHidden(readStored());
    const onChange: Listener = (next) => setHidden(next);
    listeners.add(onChange);
    const onStorage = (event: StorageEvent) => {
      if (event.key === HIDE_AMOUNTS_STORAGE_KEY) {
        setHidden(event.newValue === '1');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const toggle = useCallback(() => {
    setHidden(current => {
      const next = !current;
      try {
        window.localStorage.setItem(HIDE_AMOUNTS_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Persistence is a convenience only.
      }
      broadcast(next);
      return next;
    });
  }, []);

  return { hidden, toggle };
}

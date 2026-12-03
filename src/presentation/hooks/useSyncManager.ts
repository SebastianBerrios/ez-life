import { useEffect, useCallback, useState } from 'react';
import { sessionSync } from '../../infrastructure/sync/CustomSyncLayer';
import { getIsSyncing, onSyncStateChange } from '../../infrastructure/sync/syncEvents';

export function useSyncManager() {
  const [syncing, setSyncing] = useState(() => getIsSyncing());

  // Exposed so callers that need to know a sync cycle actually finished
  // (e.g. deciding whether a device needs onboarding) can await it, sharing
  // the same CustomSyncLayer instance/in-flight cycle as the background jobs
  // below instead of racing a separate one.
  const syncNow = useCallback(() => sessionSync.sync(), []);

  useEffect(() => onSyncStateChange(setSyncing), []);

  useEffect(() => {
    // Trigger sync on mount
    syncNow();

    // Trigger sync when network comes online
    const handleOnline = () => {
      syncNow();
    };

    window.addEventListener('online', handleOnline);

    // Optional: Polling every 5 minutes if online
    const interval = setInterval(() => {
      if (navigator.onLine) {
        syncNow();
      }
    }, 5 * 60 * 1000);

    return () => {
      window.removeEventListener('online', handleOnline);
      clearInterval(interval);
    };
  }, [syncNow]);

  return { syncNow, syncing };
}

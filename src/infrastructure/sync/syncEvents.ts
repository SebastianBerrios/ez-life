// Minimal pub-sub so presentation components can react when CustomSyncLayer
// pulls new data into Dexie, without polling or a new dependency. Reads that
// only ran once on mount (Dashboard, lists) would otherwise never notice data
// that arrived later from another device.
type Listener = () => void;
type SyncStateListener = (syncing: boolean) => void;

const listeners = new Set<Listener>();
const stateListeners = new Set<SyncStateListener>();
let isSyncing = false;

export function onSyncCompleted(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function onSyncStateChange(listener: SyncStateListener): () => void {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}

export function getIsSyncing(): boolean {
  return isSyncing;
}

export function emitSyncStarted(): void {
  if (isSyncing) return;
  isSyncing = true;
  stateListeners.forEach(listener => listener(true));
}

export function emitSyncCompleted(): void {
  if (isSyncing) {
    isSyncing = false;
    stateListeners.forEach(listener => listener(false));
  }
  listeners.forEach(listener => listener());
}

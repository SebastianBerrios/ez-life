import { db } from '../db/db';
import { forgetLocalAccount } from './localAccount';

const HIDE_AMOUNTS_KEY = 'ez-life:hide-amounts';

/**
 * Deletes all locally persisted IndexedDB data and device-local preferences,
 * then re-opens a fresh empty database so a subsequent login works cleanly.
 */
export async function wipeLocalDeviceData(): Promise<void> {
  forgetLocalAccount();
  try {
    localStorage.removeItem(HIDE_AMOUNTS_KEY);
  } catch {
    // Ignore storage restriction.
  }
  await db.delete();
  await db.open();
}

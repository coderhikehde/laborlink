import { openDB } from 'idb';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const DB_NAME    = 'laborlink-offline';
const STORE_NAME = 'pending_attendance';

async function getDB() {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    },
  });
}

export async function saveAttendanceOffline(data) {
  const db = await getDB();
  await db.add(STORE_NAME, {
    ...data,
    deviceTimestamp: new Date().toISOString(),
    synced: false,
  });
  console.log('📦 Saved offline:', data);
}

export async function getPendingAttendance() {
  const db      = await getDB();
  const all     = await db.getAll(STORE_NAME);
  return all.filter((r) => !r.synced);
}

export async function markSynced(id) {
  const db     = await getDB();
  const record = await db.get(STORE_NAME, id);
  if (record) {
    record.synced   = true;
    record.syncedAt = new Date().toISOString();
    await db.put(STORE_NAME, record);
  }
}

export async function syncPendingAttendance() {
  const pending = await getPendingAttendance();
  let synced = 0;
  let failed = 0;

  for (const record of pending) {
    try {
      await axios.post(`${API}/api/attendance/qr-scan`, {
        qrData:      record.qrData,
        workerPhone: record.workerPhone,
        workerGPS:   record.workerGPS,
        deviceTimestamp: record.deviceTimestamp,
      });
      await markSynced(record.id);
      synced++;
      console.log(`✅ Synced record ${record.id}`);
    } catch (err) {
      failed++;
      console.warn(`❌ Failed to sync record ${record.id}:`, err.message);
    }
  }

  console.log(`Sync complete: ${synced} synced, ${failed} failed`);
  return { synced, failed };
}

export function setupAutoSync() {
  window.addEventListener('online', () => {
    console.log('🌐 Back online — syncing pending attendance...');
    syncPendingAttendance();
  });
}

import { useState, useEffect, useCallback } from 'react';
import { saveAttendanceOffline, syncPendingAttendance, getPendingAttendance } from '../services/offlineSync';

export default function useOffline() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const refreshPending = useCallback(async () => {
    try {
      const records = await getPendingAttendance();
      setPendingCount(records.length);
    } catch {
      setPendingCount(0);
    }
  }, []);

  const saveOffline = useCallback(async (data) => {
    await saveAttendanceOffline(data);
    await refreshPending();
  }, [refreshPending]);

  const syncNow = useCallback(async () => {
    if (!isOnline || syncing) return null;
    setSyncing(true);
    try {
      const result = await syncPendingAttendance();
      await refreshPending();
      return result;
    } finally {
      setSyncing(false);
    }
  }, [isOnline, syncing, refreshPending]);

  useEffect(() => {
    refreshPending();
    const handleOnline = () => { setIsOnline(true); syncNow(); };
    const handleOffline = () => { setIsOnline(false); refreshPending(); };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const interval = setInterval(refreshPending, 30000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  return { isOnline, pendingCount, syncing, saveOffline, syncNow };
}

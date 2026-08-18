import { useEffect, useState } from 'react';
import { getPendingAttendance, syncPendingAttendance } from '../services/offlineSync';

export default function SyncStatus() {
  const [online,  setOnline]  = useState(navigator.onLine);
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);

  async function checkPending() {
    const records = await getPendingAttendance();
    setPending(records.length);
  }

  async function handleSync() {
    setSyncing(true);
    await syncPendingAttendance();
    await checkPending();
    setSyncing(false);
  }

  useEffect(() => {
    checkPending();

    const onOnline  = () => { setOnline(true);  handleSync(); };
    const onOffline = () => { setOnline(false); checkPending(); };

    window.addEventListener('online',  onOnline);
    window.addEventListener('offline', onOffline);

    const interval = setInterval(checkPending, 30000);

    return () => {
      window.removeEventListener('online',  onOnline);
      window.removeEventListener('offline', onOffline);
      clearInterval(interval);
    };
  }, []);

  if (syncing) {
    return (
      <div className="flex items-center gap-2 text-xs bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
        <svg className="animate-spin h-3 w-3 text-blue-600" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
        </svg>
        <span className="text-blue-700">Syncing...</span>
      </div>
    );
  }

  if (!online) {
    return (
      <div className="flex items-center gap-2 text-xs bg-yellow-50 border border-yellow-200 px-3 py-1 rounded-full">
        <span>🟡</span>
        <span className="text-yellow-700">
          Offline {pending > 0 ? `— ${pending} queued` : ''}
        </span>
      </div>
    );
  }

  if (pending > 0) {
    return (
      <button onClick={handleSync}
        className="flex items-center gap-2 text-xs bg-orange-50 border border-orange-200 px-3 py-1 rounded-full hover:bg-orange-100">
        <span>🔄</span>
        <span className="text-orange-700">{pending} pending — tap to sync</span>
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 text-xs bg-green-50 border border-green-200 px-3 py-1 rounded-full">
      <span>🟢</span>
      <span className="text-green-700">Online — Synced</span>
    </div>
  );
}

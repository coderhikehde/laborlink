import { useState } from 'react';
import { useWorker } from '../context/WorkerContext';

export default function SOSButton() {
  const { worker } = useWorker();
  const [confirming, setConfirming] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSOS = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/sos/trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workerId: worker?.workerId,
          triggerMethod: 'app_button'
        })
      });
      setSent(true);
      setConfirming(false);
      setTimeout(() => setSent(false), 5000);
    } catch (err) {
      console.error('SOS error:', err);
    }
  };

  if (sent) {
    return (
      <div className="fixed bottom-24 right-4 z-50 bg-red-600 text-white px-4 py-3 rounded-xl shadow-lg text-sm font-bold">
        ✅ Madad aa rahi hai!
      </div>
    );
  }

  if (confirming) {
    return (
      <div className="fixed bottom-24 right-4 z-50 bg-white border-2 border-red-600 rounded-xl shadow-lg p-4 w-64">
        <p className="text-sm font-bold text-red-600 mb-3">
          SOS bhejein? Emergency ke liye hi use karein.
        </p>
        <div className="flex gap-2">
          <button
            onClick={handleSOS}
            className="flex-1 bg-red-600 text-white py-2 rounded-lg text-sm font-bold"
          >
            Haan, Emergency
          </button>
          <button
            onClick={() => setConfirming(false)}
            className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg text-sm"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={handleSOS}
      className="fixed bottom-24 right-4 z-50 w-14 h-14 bg-red-600 text-white rounded-full shadow-lg flex items-center justify-center text-xs font-bold animate-pulse"
    >
      SOS
    </button>
  );
}

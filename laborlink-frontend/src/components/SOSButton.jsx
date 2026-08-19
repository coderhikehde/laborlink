import { useState, useEffect, useRef } from 'react';
import { useWorker } from '../context/WorkerContext';
import { sosAPI } from '../services/api';

export default function SOSButton() {
  const { worker } = useWorker();
  const [step, setStep] = useState('idle');
  const [secondsAgo, setSecondsAgo] = useState(0);
  const [error, setError] = useState('');
  const [silentMode, setSilentMode] = useState(false);
  const timerRef = useRef(null);

  const isNightTime = (() => {
    const h = new Date().getHours();
    return h >= 20 || h < 5;
  })();

  const isFemale = worker?.gender === 'female';

  useEffect(() => {
    if (step !== 'sent') return;
    timerRef.current = setInterval(() => setSecondsAgo(s => s + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [step]);

  async function handleConfirm(silent = false) {
    setStep('sending');
    setError('');
    setSilentMode(silent);
    try {
      let workerGPS = null;
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
        );
        workerGPS = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      } catch { console.log('GPS unavailable'); }

      await sosAPI.trigger({
        workerId: worker?.workerId || 'LL-KA-BLR-000001',
        workerGPS,
        triggerMethod: silent ? 'silent_button' : 'manual_button',
        silent: silent,
      });

      setStep('sent');
      setSecondsAgo(0);
    } catch (err) {
      setError('SOS bhejne mein dikkat hui. Dobara try karein.');
      setStep('confirm');
    }
  }

  // Sent State
  if (step === 'sent') {
    return (
      <div className="fixed inset-0 bg-red-900 bg-opacity-95 z-[9999] flex flex-col items-center justify-center p-6">
        <div className="text-6xl mb-4 animate-bounce">🚨</div>
        <h1 className="text-3xl font-bold text-white mb-2">
          {silentMode ? 'Silent SOS Sent!' : 'Madad Aa Rahi Hai!'}
        </h1>
        <p className="text-red-200 text-center mb-6">
          {silentMode
            ? 'Silently notifying emergency contacts & police. Screen dikhai mat dena.'
            : 'Emergency contacts ko SMS bheja gaya hai'}
        </p>

        <div className="bg-red-800 rounded-2xl p-5 w-full max-w-sm text-center mb-6">
          <p className="text-red-300 text-sm mb-1">Help notified</p>
          <p className="text-4xl font-bold text-white">{secondsAgo}s ago</p>
        </div>

        <div className="space-y-2 w-full max-w-sm">
          {[
            { icon: '✅', text: 'Emergency contacts ko SMS bheja' },
            { icon: '📞', text: 'Supervisor ko alert bheja' },
            { icon: '📍', text: 'Aapki location share ki gayi' },
            { icon: '📋', text: 'Permanent legal record bana' },
            ...(!silentMode ? [] : [{ icon: '👮', text: 'Police ko silent alert gaya' }]),
          ].map((item, i) => (
            <div key={i} className="bg-red-800 rounded-xl p-3 flex items-center gap-3">
              <span className="text-xl">{item.icon}</span>
              <p className="text-white text-sm">{item.text}</p>
            </div>
          ))}
        </div>

        <p className="text-red-300 text-sm mt-6 text-center">
          {silentMode
            ? 'Screen ko normal rakhein. Madad aa rahi hai.'
            : 'Jahaan hain waheen rahiye. Madad raste mein hai.'}
        </p>

        <button onClick={() => { setStep('idle'); setSilentMode(false); }}
          className="mt-6 text-red-400 text-sm underline">
          Wapas jaiye
        </button>
      </div>
    );
  }

  return (
    <>
      {/* SOS Button */}
      {step === 'idle' && (
        <button
          onClick={() => setStep('confirm')}
          className="fixed bottom-24 right-4 z-[9999] w-16 h-16 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-2xl flex flex-col items-center justify-center transition active:scale-95"
          style={{ boxShadow: '0 0 0 4px rgba(239,68,68,0.3), 0 8px 32px rgba(239,68,68,0.5)' }}
        >
          <span className="text-xl">🆘</span>
          <span className="text-xs font-bold leading-none">SOS</span>
        </button>
      )}

      {/* Confirmation Modal */}
      {(step === 'confirm' || step === 'sending') && (
        <div className="fixed inset-0 bg-black bg-opacity-80 z-[9999] flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl overflow-hidden w-full max-w-sm shadow-2xl">
            <div className="bg-red-600 p-6 text-center">
              <div className="text-5xl mb-2">🚨</div>
              <h2 className="text-2xl font-bold text-white">SOS Emergency</h2>
            </div>

            <div className="p-6">
              {step === 'sending' ? (
                <div className="text-center py-4">
                  <div className="text-4xl mb-3 animate-spin">⏳</div>
                  <p className="font-semibold text-gray-700">SOS bheja ja raha hai...</p>
                  <p className="text-sm text-gray-500 mt-1">GPS location le raha hai</p>
                </div>
              ) : (
                <>
                  <p className="text-center text-gray-700 font-medium mb-2">SOS bhejein?</p>
                  <p className="text-center text-sm text-gray-500 mb-4">⚠️ Emergency ke liye hi use karein</p>

                  {isNightTime && isFemale && (
                    <div className="bg-pink-50 border border-pink-200 rounded-xl p-3 mb-4 text-center">
                      <p className="text-sm font-semibold text-pink-700">🌙 Women Safety Mode</p>
                      <p className="text-xs text-pink-500">Raat 8 baje ke baad silent SOS available hai</p>
                    </div>
                  )}

                  {error && (
                    <div className="bg-red-50 text-red-600 text-sm rounded-xl p-3 mb-4 text-center">{error}</div>
                  )}

                  <div className="space-y-2">
                    <button onClick={() => handleConfirm(false)}
                      className="w-full bg-red-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-red-700 transition active:scale-95">
                      🚨 Haan, Emergency Hai
                    </button>

                    {isNightTime && isFemale && (
                      <button onClick={() => handleConfirm(true)}
                        className="w-full bg-pink-600 text-white py-3 rounded-2xl font-bold hover:bg-pink-700 transition">
                        🤫 Silent SOS (No sound, screen stays normal)
                      </button>
                    )}

                    <button onClick={() => { setStep('idle'); setError(''); }}
                      className="w-full bg-gray-100 text-gray-700 py-3 rounded-2xl font-bold hover:bg-gray-200 transition">
                      ✕ Nahin, Cancel
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

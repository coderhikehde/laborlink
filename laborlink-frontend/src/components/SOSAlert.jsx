import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:5000';

// Play beep using Web Audio API
function playAlertSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(880, ctx.currentTime);

    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 1.5);

    // Repeat 3 times
    setTimeout(() => {
      const o2 = ctx.createOscillator();
      o2.connect(gainNode);
      o2.type = 'square';
      o2.frequency.setValueAtTime(1100, ctx.currentTime);
      o2.start(ctx.currentTime);
      o2.stop(ctx.currentTime + 0.5);
    }, 600);

  } catch (err) {
    console.log('Audio not available:', err);
  }
}

export default function SOSAlert() {
  const [alert, setAlert] = useState(null);
  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    let socket;
    try {
      socket = io(SOCKET_URL, { reconnection: false, timeout: 3000 });
      socket.on('sos:alert', (data) => {
        console.log('🚨 SOS ALERT RECEIVED:', data);
        setAlert(data);
        setSecondsAgo(0);
        playAlertSound();
      });
      socket.on('connect_error', () => {});
    } catch {}
    return () => { try { socket?.disconnect(); } catch {} };
  }, []);

  // Count up
  useEffect(() => {
    if (!alert) return;
    const interval = setInterval(() => setSecondsAgo(s => s + 1), 1000);
    return () => clearInterval(interval);
  }, [alert]);

  if (!alert) return null;

  return (
    // Full screen overlay — cannot dismiss by clicking outside
    <div className="fixed inset-0 bg-red-900 z-[99999] flex flex-col items-center justify-center p-6">
      {/* Pulsing ring */}
      <div className="relative mb-6">
        <div className="w-32 h-32 bg-red-600 rounded-full flex items-center justify-center animate-ping absolute inset-0 opacity-30" />
        <div className="w-32 h-32 bg-red-600 rounded-full flex items-center justify-center relative">
          <span className="text-5xl">🚨</span>
        </div>
      </div>

      <h1 className="text-4xl font-bold text-white mb-2 text-center">SOS ALERT!</h1>
      <p className="text-red-200 text-lg mb-6 text-center">
        Emergency triggered {secondsAgo}s ago
      </p>

      {/* Alert Details */}
      <div className="bg-red-800 rounded-2xl p-5 w-full max-w-sm mb-6 space-y-3">
        <div className="flex justify-between">
          <span className="text-red-300 text-sm">Worker</span>
          <span className="text-white font-bold">{alert.workerName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-red-300 text-sm">Site</span>
          <span className="text-white font-bold">{alert.siteName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-red-300 text-sm">Time</span>
          <span className="text-white font-bold">{alert.timestamp}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-red-300 text-sm">Method</span>
          <span className="text-white font-bold">{alert.triggerMethod}</span>
        </div>
      </div>

      {/* Maps Link */}
      {alert.mapsLink && (
        <a
          href={alert.mapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full max-w-sm bg-white text-red-700 py-3 rounded-2xl font-bold text-center mb-4 hover:bg-red-50 transition block"
        >
          📍 Google Maps pe Dekho
        </a>
      )}

      {/* Acknowledge — MUST click this to dismiss */}
      <button
        onClick={() => setAlert(null)}
        className="w-full max-w-sm bg-red-600 border-2 border-white text-white py-4 rounded-2xl font-bold text-lg hover:bg-red-700 transition"
      >
        ✅ Acknowledge — Madad Bhej Raha Hoon
      </button>

      <p className="text-red-400 text-xs mt-4 text-center">
        Yeh alert bahar click karne se band nahi hoga
      </p>
    </div>
  );
}

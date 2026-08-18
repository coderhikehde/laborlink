import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function QRScanner({ workerPhone, onSuccess }) {
  const videoRef  = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef  = useRef(null);

  const [status,  setStatus]  = useState('idle');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setStatus('scanning');
      scanFrame();
    } catch (err) {
      setStatus('error');
      setMessage('Camera access denied. Please allow camera permission.');
    }
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
  }

  function scanFrame() {
    timerRef.current = setInterval(() => {
      if (!videoRef.current || !canvasRef.current) return;
      const video  = videoRef.current;
      const canvas = canvasRef.current;
      const ctx    = canvas.getContext('2d');

      if (video.readyState !== video.HAVE_ENOUGH_DATA) return;

      canvas.width  = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);

      if (code) {
        clearInterval(timerRef.current);
        if (navigator.vibrate) navigator.vibrate(200);
        handleQRFound(code.data);
      }
    }, 100); // 10 frames per second
  }

  async function handleQRFound(qrData) {
    setStatus('found');
    setLoading(true);

    try {
      // Get GPS
      let workerGPS = { lat: null, lng: null };
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
        );
        workerGPS = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      } catch {
        console.warn('GPS unavailable');
      }

      const { data } = await axios.post(`${API}/api/attendance/qr-scan`, {
        qrData,
        workerPhone,
        workerGPS,
      });

      if (data.success) {
        setStatus('success');
        setMessage(data.message || 'Haaziri darj ho gayi!');

        // Speak the time aloud
        if (window.speechSynthesis) {
          const time = new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit', minute: '2-digit', hour12: false
          });
          const utterance = new SpeechSynthesisUtterance(
            `Haaziri darj ho gayi. ${time} baje.`
          );
          utterance.lang = 'hi-IN';
          window.speechSynthesis.speak(utterance);
        }

        if (onSuccess) onSuccess(data.attendanceRecord);
      } else {
        setStatus('error');
        setMessage(data.message || 'QR scan failed');
      }
    } catch (err) {
      // Offline — save locally
      const { saveAttendanceOffline } = await import('../services/offlineSync');
      await saveAttendanceOffline({ qrData, workerPhone, timestamp: new Date() });
      setStatus('offline');
      setMessage('Saved locally. Will sync when signal returns.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  return (
    <div className="flex flex-col items-center">

      {status === 'scanning' && (
        <div className="relative w-full max-w-sm">
          <video ref={videoRef} className="w-full rounded-xl" playsInline muted />
          <canvas ref={canvasRef} className="hidden" />
          <div className="absolute inset-0 border-4 border-blue-500 rounded-xl pointer-events-none animate-pulse" />
          <p className="text-center text-gray-500 text-sm mt-2">
            QR code ke saamne camera rakho
          </p>
        </div>
      )}

      {status === 'found' && loading && (
        <div className="text-center p-8">
          <svg className="animate-spin h-10 w-10 text-blue-600 mx-auto mb-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
          </svg>
          <p className="text-gray-600">Processing...</p>
        </div>
      )}

      {status === 'success' && (
        <div className="text-center p-8">
          <div className="text-6xl mb-4">✅</div>
          <h2 className="text-2xl font-bold text-green-700 mb-2">Haaziri Darj!</h2>
          <p className="text-gray-600">{message}</p>
          <p className="text-gray-400 text-sm mt-2">
            {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </p>
          <button onClick={() => { setStatus('scanning'); startCamera(); }}
            className="mt-6 bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold">
            Scan Again
          </button>
        </div>
      )}

      {status === 'offline' && (
        <div className="text-center p-8">
          <div className="text-5xl mb-4">🟡</div>
          <h2 className="text-xl font-bold text-yellow-700 mb-2">Saved Locally</h2>
          <p className="text-gray-600 text-sm">{message}</p>
          <button onClick={() => { setStatus('scanning'); startCamera(); }}
            className="mt-6 bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold">
            Scan Again
          </button>
        </div>
      )}

      {status === 'error' && (
        <div className="text-center p-8">
          <div className="text-5xl mb-4">❌</div>
          <h2 className="text-xl font-bold text-red-700 mb-2">Error</h2>
          <p className="text-gray-600 text-sm">{message}</p>
          <button onClick={() => { setStatus('scanning'); startCamera(); }}
            className="mt-6 bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold">
            Try Again
          </button>
        </div>
      )}
    </div>
  );
}

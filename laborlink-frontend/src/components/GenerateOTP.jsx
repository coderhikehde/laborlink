import { useState, useEffect } from 'react';
import { supervisorAPI } from '../services/api';

export default function GenerateOTP({ siteId, contractorId }) {
  const [otp, setOtp] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!expiresAt) return;
    const interval = setInterval(() => {
      const left = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) { setOtp(''); setExpiresAt(null); }
    }, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  async function generate() {
    setLoading(true);
    setError('');
    try {
      const res = await supervisorAPI.generateOTP({ siteId, contractorId });
      setOtp(res.data.otp || res.data.code || '');
      setExpiresAt(res.data.expiresAt);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate OTP');
    } finally {
      setLoading(false);
    }
  }

  async function copyOTP() {
    try {
      await navigator.clipboard.writeText(otp);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const el = document.createElement('textarea');
      el.value = otp;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="bg-white rounded-2xl shadow-md p-5">
      <h3 className="font-bold text-gray-800 mb-1">🔑 Generate OTP</h3>
      <p className="text-xs text-gray-500 mb-4">
        Workers ko attendance ke liye dikhao
      </p>

      {!otp ? (
        <button
          onClick={generate}
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50"
        >
          {loading ? '⏳ Generating...' : '🔑 Generate Today\'s OTP'}
        </button>
      ) : (
        <div className="text-center">
          <div className="bg-gray-50 rounded-2xl p-6 mb-3">
            <p className="text-sm text-gray-500 mb-2">Today's Attendance OTP</p>
            <p className="text-5xl font-mono font-bold text-blue-700 tracking-[0.3em]">{otp}</p>
          </div>

          <div className="flex items-center justify-center gap-1 text-sm text-gray-500 mb-4">
            <span>⏱ Expires in</span>
            <span className="font-mono font-bold text-orange-600">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </span>
          </div>

          <div className="flex gap-2">
            <button
              onClick={copyOTP}
              className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-200 transition"
            >
              {copied ? '✅ Copied!' : '📋 Copy'}
            </button>
            <button
              onClick={generate}
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 transition disabled:opacity-50"
            >
              🔄 New OTP
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-3 bg-red-50 text-red-600 text-sm rounded-xl p-3 text-center">
          {error}
        </div>
      )}
    </div>
  );
}

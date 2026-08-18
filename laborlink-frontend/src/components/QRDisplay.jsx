import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function QRDisplay({ siteId }) {
  const [qrData,    setQrData]    = useState(null);
  const [siteName,  setSiteName]  = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [fullScreen,setFullScreen]= useState(false);

  async function fetchQR() {
    try {
      setLoading(true);
      setError('');
      const { data } = await axios.get(`${API}/api/sites/${siteId}/qr`);
      setQrData(data.qrData);
      setSiteName(data.siteName);
      setExpiresAt(data.expiresAt);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load QR code');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchQR();

    // Auto refresh at midnight
    const now      = new Date();
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const msUntilMidnight = midnight - now;

    const timer = setTimeout(() => {
      fetchQR();
    }, msUntilMidnight);

    return () => clearTimeout(timer);
  }, [siteId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-2" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
          </svg>
          <p className="text-gray-500 text-sm">Loading QR...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
        <p className="text-red-600 text-sm">{error}</p>
        <button onClick={fetchQR}
          className="mt-2 text-blue-600 text-sm underline">
          Retry
        </button>
      </div>
    );
  }

  const QRContent = () => (
    <div className="flex flex-col items-center">
      <p className="font-bold text-gray-800 text-lg mb-1">{siteName}</p>
      <p className="text-gray-500 text-sm mb-4">
        {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
      </p>
      {qrData && (
        <QRCodeSVG
          value={qrData}
          size={fullScreen ? 350 : 250}
          bgColor="#ffffff"
          fgColor="#1d4ed8"
          level="H"
        />
      )}
      <p className="text-gray-400 text-xs mt-4">
        Valid until midnight
      </p>
      {expiresAt && (
        <p className="text-gray-400 text-xs">
          Expires: {new Date(expiresAt).toLocaleTimeString('en-IN')}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white z-50 flex flex-col items-center justify-center">
        <QRContent />
        <button
          onClick={() => setFullScreen(false)}
          className="mt-8 bg-red-500 text-white px-6 py-3 rounded-xl font-semibold">
          Exit Full Screen
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-md p-6 text-center">
      <QRContent />
      <button
        onClick={() => setFullScreen(true)}
        className="mt-4 w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition">
        📺 Full Screen (for workers to scan)
      </button>
      <button
        onClick={fetchQR}
        className="mt-2 w-full border border-gray-300 text-gray-600 py-2 rounded-xl text-sm hover:bg-gray-50 transition">
        🔄 Refresh QR
      </button>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const WORKER_ID = 'LL-KA-BLR-000001';
const WORKER_PHONE = '9653177137';

const MENU_ITEMS = [
  {
    id: 'wages',
    icon: '📋',
    label: 'Kaam ka Hisaab',
    sublabel: 'Earnings & wage history',
    color: 'bg-blue-500',
    action: 'navigate',
    path: '/app/wages',
  },
  {
    id: 'bocw',
    icon: '🏗️',
    label: 'BOCW Status',
    sublabel: 'Benefits & progress',
    color: 'bg-green-500',
    action: 'navigate',
    path: '/app/benefits',
  },
  {
    id: 'dispute',
    icon: '⚠️',
    label: 'Vivad Darj Karein',
    sublabel: 'Raise a wage dispute',
    color: 'bg-orange-500',
    action: 'navigate',
    path: '/app/dispute',
  },
  {
    id: 'advance',
    icon: '💰',
    label: 'Advance Maangein',
    sublabel: 'Request wage advance',
    color: 'bg-purple-500',
    action: 'navigate',
    path: '/app/advance',
  },
  {
    id: 'sos',
    icon: '🚨',
    label: 'SOS Emergency',
    sublabel: 'Immediate help',
    color: 'bg-red-600',
    action: 'sos',
  },
  {
    id: 'callback',
    icon: '📞',
    label: 'Agent se Baat Karein',
    sublabel: '30 min mein callback',
    color: 'bg-teal-500',
    action: 'callback',
  },
];

export default function Helpline() {
  const navigate = useNavigate();
  const [showCallback, setShowCallback] = useState(false);
  const [showSOS, setShowSOS] = useState(false);
  const [callbackDone, setCallbackDone] = useState(false);
  const [SOSDone, setSOSDone] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleCallback() {
    setLoading(true);
    try {
      await axios.post(`${API}/helpline/callback-request`, {
        workerId: WORKER_ID,
        phone: WORKER_PHONE,
        language: 'hindi',
      });
      setCallbackDone(true);
    } catch (err) {
      alert('Request fail hua. Dobara try karein.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSOS() {
    setLoading(true);
    try {
      await axios.post(`${API}/sos/trigger`, {
        workerId: WORKER_ID,
        triggerMethod: 'manual_button',
      });
      setSOSDone(true);
    } catch (err) {
      alert('SOS fail hua. Dobara try karein.');
    } finally {
      setLoading(false);
    }
  }

  function handleAction(item) {
    if (item.action === 'navigate') {
      navigate(item.path);
    } else if (item.action === 'sos') {
      setShowSOS(true);
    } else if (item.action === 'callback') {
      setShowCallback(true);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-6 text-white">
        <button onClick={() => navigate(-1)} className="text-white opacity-80 mb-3 block">
          ← Wapas
        </button>
        <h1 className="text-2xl font-bold">🎧 LaborLink Helpline</h1>
        <p className="text-orange-100 text-sm mt-1">
          Aapki madad ke liye hum hamesha yahan hain
        </p>
        <div className="mt-3 bg-white bg-opacity-20 rounded-xl p-3">
          <p className="text-sm font-medium">📞 Toll Free: 1800-XXX-XXXX</p>
          <p className="text-xs opacity-80">SMS: 56767 | 24x7 Available</p>
        </div>
      </div>

      <div className="p-4 max-w-md mx-auto">
        {/* IVR Menu */}
        <p className="text-sm font-bold text-gray-500 mb-3 uppercase tracking-wide">
          Kya chahiye aapko?
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6">
          {MENU_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => handleAction(item)}
              className={`${item.color} text-white rounded-2xl p-4 text-left shadow-md hover:opacity-90 transition active:scale-95`}
            >
              <div className="text-3xl mb-2">{item.icon}</div>
              <p className="font-bold text-sm leading-tight">{item.label}</p>
              <p className="text-xs opacity-80 mt-1">{item.sublabel}</p>
            </button>
          ))}
        </div>

        {/* SMS Commands */}
        <div className="bg-white rounded-2xl shadow p-4 mb-4">
          <h3 className="font-bold text-gray-800 mb-3">📱 SMS Commands (56767)</h3>
          <div className="space-y-2">
            {[
              { cmd: 'VIVAD [ID]',  desc: 'Vivad darj karein' },
              { cmd: 'STATUS [ID]', desc: 'Vivad status jaanein' },
              { cmd: 'SKILL',       desc: 'Free training info' },
              { cmd: 'STOP',        desc: 'SMS band karein' },
              { cmd: '1',           desc: 'Haan / Accept' },
              { cmd: '2',           desc: 'Nahin / Decline / SOS' },
            ].map(({ cmd, desc }) => (
              <div key={cmd} className="flex items-center gap-3">
                <span className="bg-gray-100 text-gray-700 text-xs font-mono px-2 py-1 rounded font-bold min-w-[100px]">
                  {cmd}
                </span>
                <span className="text-sm text-gray-600">{desc}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Callback Modal */}
      {showCallback && (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-end">
          <div className="bg-white w-full rounded-t-3xl p-6">
            <div className="flex justify-center mb-4">
              <div className="w-10 h-1 bg-gray-300 rounded-full" />
            </div>

            {callbackDone ? (
              <div className="text-center py-6">
                <div className="text-5xl mb-3">✅</div>
                <h2 className="text-xl font-bold text-gray-800 mb-2">
                  Request Darj Ho Gayi!
                </h2>
                <p className="text-gray-500 mb-2">
                  30 minute mein agent call karega
                </p>
                <p className="text-sm text-gray-400">
                  Phone paas rakhiye
                </p>
                <button
                  onClick={() => { setShowCallback(false); setCallbackDone(false); }}
                  className="mt-6 bg-orange-500 text-white px-8 py-3 rounded-2xl font-bold"
                >
                  Theek Hai
                </button>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-5xl mb-3">📞</div>
                <h2 className="text-xl font-bold text-gray-800 mb-2">
                  Agent se Baat Karein
                </h2>
                <p className="text-gray-500 mb-6">
                  30 minute mein callback milegi
                </p>
                <div className="bg-orange-50 rounded-2xl p-4 mb-6 text-left space-y-2 text-sm text-orange-700">
                  <p>✅ Hindi mein baat kar sakte hain</p>
                  <p>✅ Bilkul free hai</p>
                  <p>✅ Koi bhi sawaal pooch sakte hain</p>
                </div>
                <button
                  onClick={handleCallback}
                  disabled={loading}
                  className="w-full bg-teal-500 text-white py-4 rounded-2xl font-bold text-lg disabled:opacity-50"
                >
                  {loading ? '⏳ Request ho rahi hai...' : '📞 Callback Request Karein'}
                </button>
                <button
                  onClick={() => setShowCallback(false)}
                  className="mt-3 w-full text-gray-400 py-2"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SOS Modal */}
      {showSOS && (
        <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl overflow-hidden w-full max-w-sm">
            <div className="bg-red-600 p-6 text-center">
              <div className="text-5xl mb-2">🚨</div>
              <h2 className="text-2xl font-bold text-white">SOS Emergency</h2>
            </div>
            <div className="p-6">
              {SOSDone ? (
                <div className="text-center">
                  <div className="text-4xl mb-3">✅</div>
                  <p className="font-bold text-gray-800 mb-2">Madad Aa Rahi Hai!</p>
                  <p className="text-sm text-gray-500 mb-4">
                    Emergency contacts ko alert bheja gaya
                  </p>
                  <button
                    onClick={() => { setShowSOS(false); setSOSDone(false); }}
                    className="bg-gray-100 text-gray-700 px-6 py-2 rounded-xl"
                  >
                    Wapas
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-center text-gray-600 mb-6">
                    ⚠️ Emergency ke liye hi use karein
                  </p>
                  <button
                    onClick={handleSOS}
                    disabled={loading}
                    className="w-full bg-red-600 text-white py-4 rounded-2xl font-bold text-lg mb-3 disabled:opacity-50"
                  >
                    {loading ? '⏳ Bhej raha hai...' : '🚨 Haan, Emergency Hai'}
                  </button>
                  <button
                    onClick={() => setShowSOS(false)}
                    className="w-full bg-gray-100 text-gray-700 py-3 rounded-2xl font-bold"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

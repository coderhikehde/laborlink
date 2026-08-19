import { useState } from 'react';
import { useWorker } from '../context/WorkerContext';

const EMERGENCY_CONTACTS = [
  { label: 'Police', number: '100', icon: '👮' },
  { label: 'Ambulance', number: '108', icon: '🚑' },
  { label: 'Fire', number: '101', icon: '🚒' },
  { label: 'Labor Helpline', number: '1800-XXX-XXXX', icon: '📞' },
  { label: 'BOCW Board', number: '1800-XXX-XXXX', icon: '🏛️' },
];

const WORKER_RIGHTS = [
  'Minimum wage protection under BOCW Act',
  'Free medical treatment at government hospitals',
  'Accident insurance up to ₹2,00,000',
  'Children scholarship (₹3,000/year)',
  'Tool allowance (₹2,000)',
  'Paid leave and rest day benefits',
  'Safe working conditions',
  'Protection against wrongful dismissal',
];

const SMS_COMMANDS = [
  { keyword: 'STATUS', desc: 'Apna wage aur attendance check karo' },
  { keyword: 'VIVAD', desc: 'Wage dispute file karo' },
  { keyword: 'SKILL mason', desc: 'Apna skill update karo' },
  { keyword: 'STOP', desc: 'SMS band karo' },
];

export default function Helpline() {
  const { worker } = useWorker();
  const [showRights, setShowRights] = useState(false);

  function callNumber(num) {
    window.location.href = `tel:${num.replace(/[^0-9+]/g, '')}`;
  }

  return (
    <div className="px-4 pt-4 pb-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">📞 Helpline</h1>

      {/* Emergency */}
      <div className="bg-red-50 rounded-2xl p-4 border border-red-200 mb-4">
        <h3 className="font-bold text-red-800 mb-3">🆘 Emergency Contacts</h3>
        <div className="grid grid-cols-2 gap-2">
          {EMERGENCY_CONTACTS.map((c, i) => (
            <button key={i} onClick={() => callNumber(c.number)}
              className="bg-white rounded-xl p-3 flex items-center gap-2 hover:shadow-md transition border border-red-100">
              <span className="text-xl">{c.icon}</span>
              <div className="text-left">
                <p className="text-sm font-bold text-gray-800">{c.label}</p>
                <p className="text-xs text-blue-600">{c.number}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Callback Request */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-4">
        <h3 className="font-bold text-gray-800 mb-2">📱 Request Callback</h3>
        <p className="text-xs text-gray-500 mb-3">Hum aapko wapas call karenge</p>
        <button onClick={async () => {
          try {
            await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/helpline/callback-request`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ workerId: worker?.workerId || 'LL-KA-BLR-000001', phone: worker?.phone }),
            });
            alert('Callback request bhej di! Jald call aayega.');
          } catch { alert('Network error'); }
        }}
          className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition">
          📞 Request Callback
        </button>
      </div>

      {/* SMS Commands */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-4">
        <h3 className="font-bold text-gray-800 mb-3">💬 SMS Commands (Feature Phone)</h3>
        <div className="space-y-2">
          {SMS_COMMANDS.map((c, i) => (
            <div key={i} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
              <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-lg text-xs font-mono font-bold">{c.keyword}</span>
              <p className="text-sm text-gray-600">{c.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Worker Rights */}
      <button onClick={() => setShowRights(!showRights)}
        className="w-full bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-left mb-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-gray-800">⚖️ Aapke Adhikaar (Rights)</h3>
          <span className="text-gray-400">{showRights ? '▼' : '▶'}</span>
        </div>
        {showRights && (
          <ul className="mt-3 space-y-2">
            {WORKER_RIGHTS.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                <span className="text-green-500 mt-0.5">✓</span>{r}
              </li>
            ))}
          </ul>
        )}
      </button>
    </div>
  );
}

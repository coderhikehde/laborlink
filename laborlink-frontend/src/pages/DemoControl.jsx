import { useState } from 'react';
import { demoAPI } from '../services/api';

export default function DemoControl() {
  const [workerId, setWorkerId] = useState('LL-KA-BLR-000001');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState('');
  const [siteId] = useState('DEMO-SITE-001');

  function addLog(msg, type = 'info') {
    setLogs(prev => [{ msg, type, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 50));
  }

  async function simulateMissedCall() {
    setLoading('missedCall');
    try {
      const res = await demoAPI.simulateMissedCall({ workerId });
      addLog(`📞 Missed call: ${res.data.message || 'Success'}`, 'success');
    } catch (err) { addLog(`❌ Error: ${err.response?.data?.message || err.message}`, 'error'); }
    finally { setLoading(''); }
  }

  async function triggerBOCW90() {
    setLoading('bocw');
    try {
      const res = await demoAPI.triggerBOCW90({ workerId });
      addLog(`🏛️ BOCW 90: ${res.data.message || 'Triggered'}`, 'success');
    } catch (err) { addLog(`❌ Error: ${err.response?.data?.message || err.message}`, 'error'); }
    finally { setLoading(''); }
  }

  async function resetData() {
    setLoading('reset');
    try {
      const res = await demoAPI.reset();
      addLog(`🔄 Reset: ${res.data.message || 'Done'}`, 'success');
    } catch (err) { addLog(`❌ Error: ${err.response?.data?.message || err.message}`, 'error'); }
    finally { setLoading(''); }
  }

  async function triggerSOS() {
    setLoading('sos');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/sos/trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workerId, triggerMethod: 'demo_button' }),
      });
      const data = await res.json();
      addLog(`🆘 SOS: ${data.message || 'Triggered'}`, 'success');
    } catch (err) { addLog(`❌ Error: ${err.message}`, 'error'); }
    finally { setLoading(''); }
  }

  async function simulateCheckout() {
    setLoading('checkout');
    try {
      const res = await demoAPI.simulateCheckout({ workerId });
      addLog(`💸 Checkout: ${res.data.message || 'Success'}`, 'success');
    } catch (err) { addLog(`❌ Error: ${err.response?.data?.message || err.message}`, 'error'); }
    finally { setLoading(''); }
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold">🎮 Demo Control Panel</h1>
          <p className="text-gray-400 text-sm mt-1">Hackathon demo ke liye — backend chalu karein</p>
        </div>

        {/* Worker ID Input */}
        <div className="bg-gray-800 rounded-2xl p-4 mb-4">
          <label className="block text-xs text-gray-400 mb-1">Worker ID</label>
          <input type="text" value={workerId} onChange={e => setWorkerId(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 rounded-xl p-3 text-sm focus:outline-none focus:border-blue-500 font-mono" />
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          {[
            { key: 'missedCall', label: '📞 Missed Call', fn: simulateMissedCall, color: 'bg-blue-600 hover:bg-blue-700' },
            { key: 'checkout', label: '💸 Checkout', fn: simulateCheckout, color: 'bg-green-600 hover:bg-green-700' },
            { key: 'bocw', label: '🏛️ BOCW Day 90', fn: triggerBOCW90, color: 'bg-purple-600 hover:bg-purple-700' },
            { key: 'sos', label: '🆘 Trigger SOS', fn: triggerSOS, color: 'bg-red-600 hover:bg-red-700' },
          ].map(b => (
            <button key={b.key} onClick={b.fn} disabled={loading === b.key}
              className={`${b.color} text-white py-4 rounded-2xl font-bold transition disabled:opacity-50`}>
              {loading === b.key ? '⏳...' : b.label}
            </button>
          ))}
        </div>

        <button onClick={resetData} disabled={loading === 'reset'}
          className="w-full bg-yellow-600 text-white py-3 rounded-2xl font-bold mb-4 hover:bg-yellow-700 transition disabled:opacity-50">
          {loading === 'reset' ? '⏳ Resetting...' : '🔄 Reset All Data'}
        </button>

        {/* Quick Links */}
        <div className="bg-gray-800 rounded-2xl p-4 mb-4">
          <h3 className="font-bold mb-2 text-sm">Quick Links</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {[
              { label: 'Worker App', path: '/app' },
              { label: 'Supervisor', path: '/supervisor' },
              { label: 'Contractor', path: '/contractor/login' },
              { label: 'Government', path: '/govt' },
              { label: 'CSC Register', path: '/csc' },
              { label: 'Landing Page', path: '/' },
            ].map(l => (
              <a key={l.path} href={l.path}
                className="bg-gray-700 rounded-xl p-2 text-center hover:bg-gray-600 transition">
                {l.label}
              </a>
            ))}
          </div>
        </div>

        {/* Log */}
        <div className="bg-gray-800 rounded-2xl p-4">
          <h3 className="font-bold mb-2 text-sm">📋 Live Log</h3>
          {logs.length === 0 ? (
            <p className="text-gray-500 text-xs text-center py-4">No actions yet — try a button above</p>
          ) : (
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {logs.map((l, i) => (
                <div key={i} className={`text-xs p-2 rounded-lg ${
                  l.type === 'success' ? 'bg-green-900/30 text-green-300' :
                  l.type === 'error' ? 'bg-red-900/30 text-red-300' :
                  'bg-gray-700 text-gray-300'
                }`}>
                  <span className="text-gray-500">{l.time}</span> {l.msg}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

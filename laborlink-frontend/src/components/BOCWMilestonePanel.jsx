import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

export default function BOCWMilestonePanel({ siteId = 'DEMO-SITE-001' }) {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notifying, setNotifying] = useState('');

  useEffect(() => { fetchWorkers(); }, [siteId]);

  async function fetchWorkers() {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/bocw/site/${siteId}`);
      setWorkers(res.data.workers || res.data || []);
    } catch { setWorkers([]); } finally { setLoading(false); }
  }

  async function notifyApproaching(workerId) {
    setNotifying(workerId);
    try {
      await axios.post(`${API}/bocw/notify-approaching/${siteId}`);
      alert('SMS notification sent!');
    } catch { alert('Failed to send notification'); }
    finally { setNotifying(''); }
  }

  const approaching90 = workers.filter(w => (w.bocwDays || 0) >= 80 && (w.bocwDays || 0) < 90);
  const eligible = workers.filter(w => (w.bocwDays || 0) >= 90);
  const milestone30 = workers.filter(w => (w.bocwDays || 0) >= 30 && (w.bocwDays || 0) < 60);
  const milestone60 = workers.filter(w => (w.bocwDays || 0) >= 60 && (w.bocwDays || 0) < 80);

  if (loading) return (
    <div className="bg-white rounded-2xl shadow-md p-5 animate-pulse">
      <div className="h-6 bg-gray-200 rounded w-1/2 mb-4" />
      <div className="h-32 bg-gray-200 rounded" />
    </div>
  );

  return (
    <div className="bg-white rounded-2xl shadow-md p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-gray-800">🏛️ BOCW Milestones</h3>
        <button onClick={fetchWorkers} className="text-xs text-blue-600 hover:text-blue-800">🔄</button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        <div className="bg-green-50 rounded-xl p-2 text-center">
          <p className="text-lg font-bold text-green-700">{eligible.length}</p>
          <p className="text-xs text-green-600">Day 90 ✅</p>
        </div>
        <div className="bg-orange-50 rounded-xl p-2 text-center">
          <p className="text-lg font-bold text-orange-700">{approaching90.length}</p>
          <p className="text-xs text-orange-600">80-89 🔥</p>
        </div>
        <div className="bg-blue-50 rounded-xl p-2 text-center">
          <p className="text-lg font-bold text-blue-700">{milestone60.length}</p>
          <p className="text-xs text-blue-600">60-79</p>
        </div>
        <div className="bg-purple-50 rounded-xl p-2 text-center">
          <p className="text-lg font-bold text-purple-700">{milestone30.length}</p>
          <p className="text-xs text-purple-600">30-59</p>
        </div>
      </div>

      {/* Approaching 90 days */}
      {approaching90.length > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold text-sm text-orange-700">🔥 Approaching 90 Days</h4>
            <button onClick={() => notifyApproaching('all')}
              disabled={notifying === 'all'}
              className="text-xs bg-orange-500 text-white px-3 py-1 rounded-full hover:bg-orange-600 transition disabled:opacity-50">
              {notifying === 'all' ? '⏳' : '📱 SMS All'}
            </button>
          </div>
          <div className="space-y-2">
            {approaching90.map((w, i) => (
              <div key={w.workerId || i} className="flex items-center justify-between p-3 bg-orange-50 rounded-xl border border-orange-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-sm font-bold text-orange-700">
                    {w.bocwDays}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-gray-800">{w.name || w.workerId}</p>
                    <p className="text-xs text-gray-500">{90 - (w.bocwDays || 0)} days to go!</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-20 bg-gray-200 rounded-full h-2">
                    <div className="h-2 rounded-full bg-orange-500" style={{ width: `${((w.bocwDays || 0) / 90) * 100}%` }} />
                  </div>
                  <button onClick={() => notifyApproaching(w.workerId)}
                    disabled={notifying === w.workerId}
                    className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-lg hover:bg-orange-200 transition disabled:opacity-50">
                    {notifying === w.workerId ? '⏳' : '📱'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Eligible for enrollment */}
      {eligible.length > 0 && (
        <div className="mb-4">
          <h4 className="font-semibold text-sm text-green-700 mb-2">🎉 Day 90 — Eligible!</h4>
          <div className="space-y-2">
            {eligible.map((w, i) => (
              <div key={w.workerId || i} className="flex items-center justify-between p-3 bg-green-50 rounded-xl border border-green-100">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🎉</span>
                  <div>
                    <p className="font-semibold text-sm text-gray-800">{w.name || w.workerId}</p>
                    <p className="text-xs text-green-600">
                      {w.bocwEnrolled ? '✅ Enrolled' : 'Eligible for ₹2L insurance, health card, scholarship'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {workers.length === 0 && (
        <div className="text-center py-8 text-gray-400">
          <p className="text-3xl mb-2">🏛️</p>
          <p className="font-medium">No worker data</p>
        </div>
      )}

      <button onClick={fetchWorkers} className="w-full text-xs text-gray-400 mt-2 hover:text-gray-600">
        🔄 Refresh milestones
      </button>
    </div>
  );
}

import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const SITE_ID = 'DEMO-SITE-001';

function getStatusStyle(bocwStatus) {
  const styles = {
    enrolled: { bg: 'bg-green-100', text: 'text-green-700', bar: 'bg-green-500' },
    eligible: { bg: 'bg-green-100', text: 'text-green-600', bar: 'bg-green-400' },
    yellow: { bg: 'bg-yellow-100', text: 'text-yellow-700', bar: 'bg-yellow-400' },
    blue: { bg: 'bg-blue-100', text: 'text-blue-700', bar: 'bg-blue-400' },
    grey: { bg: 'bg-gray-100', text: 'text-gray-600', bar: 'bg-gray-400' },
  };
  return styles[bocwStatus] || styles.grey;
}

export default function BOCWMilestonePanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifying, setNotifying] = useState(false);
  const [notifyResult, setNotifyResult] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const res = await axios.get(`${API}/bocw/site/${SITE_ID}`);
      setData(res.data);
    } catch (err) {
      console.error('BOCW panel error:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleNotifyApproaching() {
    setNotifying(true);
    try {
      const res = await axios.post(`${API}/bocw/notify-approaching/${SITE_ID}`);
      setNotifyResult(`✅ ${res.data.notified} workers ko reminder bheja gaya!`);
      setTimeout(() => setNotifyResult(null), 4000);
    } catch (err) {
      setNotifyResult('❌ Notification failed');
    } finally {
      setNotifying(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow p-6 animate-pulse">
        <div className="h-5 bg-gray-200 rounded w-1/2 mb-4" />
        {[1,2,3].map(i => (
          <div key={i} className="h-12 bg-gray-100 rounded-xl mb-2" />
        ))}
      </div>
    );
  }

  if (!data) return null;

  const { siteName, workers } = data;
  const eligibleCount = workers.filter(w => w.bocwDays >= 90 && !w.bocwEnrolled).length;
  const approachingCount = workers.filter(w => w.bocwDays >= 80 && w.bocwDays < 90).length;

  return (
    <div className="bg-white rounded-2xl shadow p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-bold text-gray-800">📋 BOCW Milestones</h2>
          <p className="text-xs text-gray-500">{siteName}</p>
        </div>
        <div className="flex gap-2">
          {eligibleCount > 0 && (
            <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-full animate-pulse">
              {eligibleCount} Eligible!
            </span>
          )}
          {approachingCount > 0 && (
            <span className="bg-yellow-100 text-yellow-700 text-xs font-bold px-2 py-1 rounded-full">
              ⚠️ {approachingCount} Approaching
            </span>
          )}
        </div>
      </div>

      {/* Notify button */}
      {approachingCount > 0 && (
        <button
          onClick={handleNotifyApproaching}
          disabled={notifying}
          className="w-full bg-yellow-500 text-white py-2 rounded-xl text-sm font-semibold mb-4 hover:bg-yellow-600 transition disabled:opacity-50"
        >
          {notifying ? '⏳ Sending...' : `📱 Notify All ${approachingCount} Approaching Workers`}
        </button>
      )}

      {notifyResult && (
        <div className="mb-4 p-2 bg-green-50 rounded-xl text-sm text-green-700 text-center">
          {notifyResult}
        </div>
      )}

      {/* Worker List */}
      {workers.length === 0 ? (
        <p className="text-center text-gray-400 py-6">Koi worker nahi mila</p>
      ) : (
        <div className="space-y-3">
          {workers.map((worker) => {
            const style = getStatusStyle(worker.bocwStatus);
            const pct = Math.min(100, Math.round((worker.bocwDays / 90) * 100));

            return (
              <div key={worker.workerId} className="bg-gray-50 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-semibold text-sm text-gray-800">{worker.name}</p>
                    <p className="text-xs text-gray-500">{worker.workerId}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${style.bg} ${style.text} ${worker.bocwStatus === 'eligible' ? 'animate-pulse' : ''}`}>
                      {worker.statusLabel}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">{worker.bocwDays} / 90 din</p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${style.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Milestone dots */}
                <div className="flex justify-between mt-1">
                  {[30, 60, 80, 90].map(m => (
                    <span
                      key={m}
                      className={`text-xs ${worker.bocwDays >= m ? style.text : 'text-gray-300'}`}
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

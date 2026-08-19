import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const SITE_ID = 'DEMO-SITE-001';

export default function WorkerRoster({ siteId = SITE_ID }) {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchWorkers(); }, [siteId]);

  async function fetchWorkers() {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/supervisor/site/${siteId}/workers`);
      setWorkers(res.data.workers || res.data || []);
    } catch { setWorkers([]); } finally { setLoading(false); }
  }

  if (loading) return (
    <div className="space-y-2 animate-pulse">
      {[1,2,3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-xl" />)}
    </div>
  );

  const presentCount = workers.filter(w => w.isPresent || w.attendance?.status === 'present').length;

  return (
    <div className="bg-white rounded-2xl shadow-md p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-gray-800">👷 Worker Roster</h3>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-semibold">
            {presentCount}/{workers.length} Present
          </span>
        </div>
      </div>

      {workers.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <p className="text-3xl mb-2">👷</p>
          <p className="font-medium">No workers on site</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {workers.map((w, i) => (
            <div key={w.workerId || i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  w.isPresent || w.attendance?.status === 'present' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'
                }`}>
                  {w.name?.[0] || 'W'}
                </div>
                <div>
                  <p className="font-semibold text-sm text-gray-800">{w.name || w.workerId}</p>
                  <p className="text-xs text-gray-500">{w.primarySkill || w.skill || 'General'} · {w.workerId}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {w.isPresent && <span className="w-2 h-2 bg-green-500 rounded-full" />}
                {w.phone && <a href={`tel:${w.phone}`} className="text-green-600 text-lg">📞</a>}
              </div>
            </div>
          ))}
        </div>
      )}

      <button onClick={fetchWorkers} className="w-full text-xs text-gray-400 mt-3 hover:text-gray-600">
        🔄 Refresh
      </button>
    </div>
  );
}

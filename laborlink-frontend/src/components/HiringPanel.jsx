import { useState, useEffect } from 'react';
import { supervisorAPI } from '../services/api';

export default function HiringPanel({ siteId, onHire }) {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [action, setAction] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (siteId) fetchWorkers();
  }, [siteId]);

  async function fetchWorkers() {
    setLoading(true);
    try {
      const res = await supervisorAPI.getWorkers(siteId);
      setWorkers(res.data.workers || res.data || []);
    } catch {
      setWorkers([]);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        {[1, 2, 3].map(i => <div key={i} className="h-20 bg-gray-100 rounded-2xl" />)}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-md p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-gray-800">👷 Worker Roster</h3>
        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-semibold">
          {workers.length} workers
        </span>
      </div>

      {workers.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <div className="text-4xl mb-2">👷</div>
          <p className="font-medium">No workers on this site yet</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {workers.map((worker) => (
            <div
              key={worker.workerId}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-sm font-bold text-blue-700">
                  {worker.name?.[0] || 'W'}
                </div>
                <div>
                  <p className="font-semibold text-gray-800 text-sm">{worker.name || worker.workerId}</p>
                  <p className="text-xs text-gray-500">{worker.skill || 'General'} · {worker.workerId}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {worker.isPresent && (
                  <span className="w-2 h-2 bg-green-500 rounded-full" />
                )}
                {worker.phone && (
                  <a
                    href={`tel:${worker.phone}`}
                    className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-sm hover:bg-green-200 transition"
                  >
                    📞
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={fetchWorkers}
        className="w-full text-xs text-gray-400 mt-3 hover:text-gray-600"
      >
        🔄 Refresh roster
      </button>
    </div>
  );
}

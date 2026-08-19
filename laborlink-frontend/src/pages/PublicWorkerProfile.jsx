import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { workerAPI } from '../services/api';
import WorkerQRCode from '../components/WorkerQRCode';

export default function PublicWorkerProfile() {
  const { workerId } = useParams();
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { fetchWorker(); }, [workerId]);

  async function fetchWorker() {
    setLoading(true);
    try {
      const res = await workerAPI.getPublic(workerId);
      setWorker(res.data?.worker || res.data);
    } catch { setError('Worker profile nahi mil paya'); }
    finally { setLoading(false); }
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin text-4xl mb-3">👷</div>
        <p className="text-gray-500">Loading profile...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-5xl mb-4">🔍</p>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Profile Not Found</h2>
        <p className="text-gray-500">{error}</p>
      </div>
    </div>
  );

  const skillLevel = worker.experienceLevel || (worker.bocwDays >= 90 ? 'Expert' : worker.bocwDays >= 30 ? 'Intermediate' : 'Beginner');

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 pt-8 pb-12 text-center">
        <div className="w-20 h-20 rounded-full bg-white/20 mx-auto flex items-center justify-center text-3xl font-bold mb-3">
          {worker.name?.[0] || 'W'}
        </div>
        <h1 className="text-2xl font-bold">{worker.name}</h1>
        <p className="text-blue-200 text-sm">{worker.workerId}</p>
        <div className="mt-3 inline-flex items-center gap-2 bg-white/10 rounded-full px-3 py-1 border border-white/20">
          <span className="text-sm">{skillLevel === 'Expert' ? '🏆' : skillLevel === 'Intermediate' ? '⭐' : '🌱'}</span>
          <span className="text-xs font-semibold">{skillLevel}</span>
        </div>
      </div>

      <div className="px-4 -mt-6 space-y-4 pb-8">
        {/* QR Code */}
        <div className="bg-white rounded-2xl shadow-md p-5 text-center">
          <WorkerQRCode workerId={worker.workerId} size={160} />
          <p className="text-xs text-gray-500 mt-2">Scan to view profile</p>
        </div>

        {/* Details */}
        <div className="bg-white rounded-2xl shadow-sm p-4">
          <h3 className="font-bold text-gray-800 mb-3">Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-500">Skill</span><span className="font-medium uppercase">{worker.primarySkill || worker.skill || '—'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">District</span><span className="font-medium">{worker.district || '—'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Experience</span><span className="font-medium">{skillLevel}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">BOCW Days</span><span className="font-medium">{worker.bocwDays || 0}</span></div>
          </div>
        </div>

        {/* BOCW Status */}
        <div className="bg-white rounded-2xl shadow-sm p-4">
          <h3 className="font-bold text-gray-800 mb-3">BOCW Status</h3>
          <div className="w-full bg-gray-100 rounded-full h-3 mb-2">
            <div className="h-3 rounded-full bg-blue-500" style={{ width: `${Math.min((worker.bocwDays || 0) / 90 * 100, 100)}%` }} />
          </div>
          <p className="text-xs text-gray-500 text-center">
            {worker.bocwDays || 0}/90 days
            {(worker.bocwDays || 0) >= 90 ? ' — Eligible for BOCW benefits!' : ` — ${(90 - (worker.bocwDays || 0))} days remaining`}
          </p>
        </div>

        <button onClick={() => window.location.href = `tel:${worker.phone}`}
          className="w-full bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition">
          📞 Contact Worker
        </button>
      </div>
    </div>
  );
}

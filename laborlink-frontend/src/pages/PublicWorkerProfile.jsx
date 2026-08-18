import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const SKILL_ICONS = {
  mason:       '🧱',
  helper:      '🔨',
  electrician: '⚡',
  plumber:     '🔧',
  painter:     '🎨',
  carpenter:   '🪚',
  welder:      '🔩',
  scaffolder:  '🏗️',
  driver:      '🚛',
  other:       '🛠️',
};

const LEVEL_LABELS = {
  beginner:     { label: 'Beginner',     icon: '🌱', color: 'bg-green-100 text-green-700' },
  intermediate: { label: 'Intermediate', icon: '📈', color: 'bg-blue-100 text-blue-700' },
  expert:       { label: 'Expert',       icon: '⭐', color: 'bg-yellow-100 text-yellow-700' },
};

export default function PublicWorkerProfile() {
  const { workerId } = useParams();
  const [worker,  setWorker]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    async function fetchWorker() {
      try {
        const { data } = await axios.get(`${API}/api/workers/${workerId}/public`);
        setWorker(data.worker);
      } catch (err) {
        setError(err.response?.data?.message || 'Worker not found.');
      } finally {
        setLoading(false);
      }
    }
    if (workerId) fetchWorker();
  }, [workerId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <svg className="animate-spin h-10 w-10 text-blue-600 mx-auto mb-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
          </svg>
          <p className="text-gray-500">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow p-8 max-w-sm w-full text-center">
          <div className="text-5xl mb-4">❌</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Worker Not Found</h1>
          <p className="text-gray-500 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const level = LEVEL_LABELS[worker.experienceLevel] || null;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-lg max-w-sm w-full overflow-hidden">

        {/* Header */}
        <div className="bg-blue-700 text-white p-6 text-center">
          <div className="text-6xl mb-3">👷</div>
          <h1 className="text-2xl font-bold">{worker.name}</h1>
          <p className="text-blue-200 text-sm font-mono mt-1">{worker.workerId}</p>
        </div>

        <div className="p-6 space-y-5">

          {/* Experience Level */}
          {level && (
            <div className="flex items-center justify-center">
              <span className={`px-4 py-2 rounded-full font-semibold text-sm ${level.color}`}>
                {level.icon} {level.label}
              </span>
            </div>
          )}

          {/* Years Experience */}
          <div className="text-center">
            <p className="text-3xl font-bold text-blue-700">{worker.yearsExperience}</p>
            <p className="text-gray-500 text-sm">
              {worker.yearsExperience === 1 ? 'Year' : 'Years'} on LaborLink
            </p>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-100" />

          {/* Skills */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-3 text-center">Skills</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {(worker.skills || []).map((skill) => (
                <span key={skill}
                  className="flex items-center gap-1 bg-blue-50 border border-blue-200 text-blue-700 px-3 py-2 rounded-xl text-sm font-medium capitalize">
                  <span>{SKILL_ICONS[skill] || '🛠️'}</span>
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-100" />

          {/* LaborLink branding */}
          <div className="text-center">
            <p className="text-xs text-gray-400">Verified by</p>
            <p className="text-blue-700 font-bold text-lg">LaborLink</p>
            <p className="text-xs text-gray-400 mt-1">Digital Worker Identity Platform</p>
          </div>

        </div>
      </div>
    </div>
  );
}

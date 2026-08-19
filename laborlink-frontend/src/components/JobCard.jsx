import { useState } from 'react';

const SKILL_ICONS = {
  mason: '🧱', carpenter: '🪚', electrician: '⚡', plumber: '🔧',
  painter: '🎨', welder: '🔥', helper: '💪', supervisor: '👷',
  steel_fixer: '🔩', tile_worker: '🏠', glass_worker: '🪟',
};

export default function JobCard({ job, onAccept, onDecline, showActions = true }) {
  const [loading, setLoading] = useState(false);

  async function handleAccept() {
    setLoading(true);
    try { await onAccept?.(job); } finally { setLoading(false); }
  }

  const wageIndicator = job.fairWageIndicator || (job.dailyWage >= 500 ? 'green' : job.dailyWage >= 400 ? 'yellow' : 'red');
  const indicatorColors = { green: 'bg-green-500', yellow: 'bg-yellow-500', red: 'bg-red-500' };

  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden hover:shadow-lg transition-shadow">
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{SKILL_ICONS[job.skill] || '👷'}</span>
            <div>
              <h3 className="font-bold text-gray-800 capitalize">{job.skill?.replace('_', ' ')}</h3>
              <p className="text-xs text-gray-500">{job.siteName || job.siteId}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <span className={`w-2.5 h-2.5 rounded-full ${indicatorColors[wageIndicator]}`} />
            <span className="text-xs text-gray-500 capitalize">{wageIndicator}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="bg-green-50 rounded-xl p-2 text-center">
            <p className="text-lg font-bold text-green-700">₹{job.dailyWage}</p>
            <p className="text-xs text-green-600">Daily</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-2 text-center">
            <p className="text-lg font-bold text-blue-700">{job.slots || job.slotsRemaining || 1}</p>
            <p className="text-xs text-blue-600">Slots</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-2 text-center">
            <p className="text-lg font-bold text-purple-700">{job.duration || 30}d</p>
            <p className="text-xs text-purple-600">Duration</p>
          </div>
        </div>

        {job.distance != null && (
          <p className="text-xs text-gray-500 mb-2">
            📍 {typeof job.distance === 'number' ? job.distance.toFixed(1) : job.distance} km away
          </p>
        )}

        {job.startDate && (
          <p className="text-xs text-gray-500 mb-3">
            📅 Start: {new Date(job.startDate).toLocaleDateString('en-IN')}
          </p>
        )}

        {job.matchScore != null && (
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
              <span>Match Score</span>
              <span className="font-bold">{job.matchScore}%</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-blue-500 transition-all"
                style={{ width: `${Math.min(job.matchScore, 100)}%` }}
              />
            </div>
          </div>
        )}

        {showActions && (
          <div className="flex gap-2 mt-2">
            <button
              onClick={handleAccept}
              disabled={loading}
              className="flex-1 bg-green-500 text-white py-2.5 rounded-xl text-sm font-bold hover:bg-green-600 transition disabled:opacity-50"
            >
              {loading ? '⏳...' : '✅ Accept'}
            </button>
            {onDecline && (
              <button
                onClick={() => onDecline(job)}
                className="flex-1 bg-gray-100 text-gray-600 py-2.5 rounded-xl text-sm font-bold hover:bg-gray-200 transition"
              >
                ✕ Decline
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

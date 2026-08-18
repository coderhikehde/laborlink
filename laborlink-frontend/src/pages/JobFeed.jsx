import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5000/api';
const WORKER_ID = 'LL-KA-BLR-000001';

const SKILL_ICONS = {
  mason:       '🧱',
  carpenter:   '🪚',
  electrician: '⚡',
  plumber:     '🔧',
  welder:      '🔩',
  painter:     '🎨',
  helper:      '👷',
  driver:      '🚛',
  operator:    '🏗️',
  default:     '🔨',
};

function WageIndicator({ offered, average, label, color }) {
  const colors = {
    green:  { bg: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-200' },
    yellow: { bg: 'bg-yellow-50', text: 'text-yellow-700', border: 'border-yellow-200' },
    red:    { bg: 'bg-red-50',    text: 'text-red-700',    border: 'border-red-200' },
    grey:   { bg: 'bg-gray-50',   text: 'text-gray-600',   border: 'border-gray-200' },
  };
  const c = colors[color] || colors.grey;

  return (
    <div className={`${c.bg} ${c.border} border rounded-xl px-3 py-2 text-xs`}>
      <div className="flex justify-between mb-1">
        <span className="text-gray-500">Offered</span>
        <span className="font-bold text-gray-800">₹{offered}/din</span>
      </div>
      <div className="flex justify-between mb-1">
        <span className="text-gray-500">Area avg</span>
        <span className="font-bold text-gray-600">₹{average}/din</span>
      </div>
      <p className={`font-semibold ${c.text} mt-1`}>{label}</p>
    </div>
  );
}

function JobCard({ job, onAccept }) {
  const [expanded, setExpanded] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(job.alreadyApplied && job.myStatus === 'accepted');
  const icon = SKILL_ICONS[job.skill?.toLowerCase()] || SKILL_ICONS.default;

  async function handleAccept() {
    setAccepting(true);
    try {
      await axios.post(`${API}/jobs/accept`, {
        workerId: WORKER_ID,
        jobId: job.jobId,
      });
      setAccepted(true);
      onAccept(job.jobId);
    } catch (err) {
      alert(err.response?.data?.error || 'Accept karne mein dikkat hui');
    } finally {
      setAccepting(false);
    }
  }

  return (
    <div className={`bg-white rounded-2xl shadow-md border-2 overflow-hidden transition ${
      accepted ? 'border-green-400' : 'border-gray-100'
    }`}>
      {/* Header */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center text-2xl">
              {icon}
            </div>
            <div>
              <p className="font-bold text-gray-800 capitalize">{job.skill}</p>
              <p className="text-xs text-gray-500">{job.siteName}</p>
              <p className="text-xs text-gray-400">{job.siteDistrict}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-orange-600">₹{job.dailyWage}</p>
            <p className="text-xs text-gray-500">/din</p>
          </div>
        </div>

        {/* Info Row */}
        <div className="flex gap-2 flex-wrap mb-3">
          <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full font-medium">
            📅 {job.duration} din
          </span>
          <span className="bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded-full font-medium">
            👷 {job.slotsLeft} jagah baaki
          </span>
          {job.contractorRating && (
            <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-1 rounded-full font-medium">
              ⭐ {job.contractorRating}/5
            </span>
          )}
          {job.score && (
            <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium">
              🎯 Match: {Math.round(job.score * 100)}%
            </span>
          )}
        </div>

        {/* Wage Indicator */}
        <WageIndicator
          offered={job.dailyWage}
          average={job.averageWage}
          label={job.wageFairLabel}
          color={job.wageFairColor}
        />
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="px-4 pb-3 border-t border-gray-100 pt-3 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Start Date</span>
            <span className="font-medium">
              {job.startDate
                ? new Date(job.startDate).toLocaleDateString('en-IN')
                : 'Jald hi'}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Address</span>
            <span className="font-medium text-right">{job.siteAddress || 'Site pe confirm hoga'}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Job ID</span>
            <span className="font-medium text-orange-600">{job.jobId}</span>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="px-4 pb-4 flex gap-2">
        {accepted ? (
          <div className="flex-1 bg-green-500 text-white py-3 rounded-2xl font-bold text-center">
            ✅ Accept Kar Liya!
          </div>
        ) : (
          <>
            <button
              onClick={handleAccept}
              disabled={accepting}
              className="flex-1 bg-orange-500 text-white py-3 rounded-2xl font-bold hover:bg-orange-600 transition disabled:opacity-50"
            >
              {accepting ? '⏳...' : '✅ Accept'}
            </button>
            <button
              onClick={() => setExpanded(!expanded)}
              className="px-4 bg-gray-100 text-gray-700 py-3 rounded-2xl font-semibold hover:bg-gray-200 transition"
            >
              {expanded ? '▲' : '▼'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function JobFeed() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchJobs();
  }, []);

  async function fetchJobs() {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/jobs/match/${WORKER_ID}`);
      setJobs(res.data.jobs || []);
    } catch (err) {
      setError('Jobs load nahi ho sake. Backend check karein.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function handleAccept(jobId) {
    setJobs(prev => prev.map(j =>
      j.jobId === jobId
        ? { ...j, alreadyApplied: true, myStatus: 'accepted' }
        : j
    ));
  }

  // Filter jobs
  const filteredJobs = jobs.filter(j => {
    if (filter === 'fair')    return j.wageFairColor === 'green';
    if (filter === 'applied') return j.alreadyApplied;
    return true;
  });

  const fairCount    = jobs.filter(j => j.wageFairColor === 'green').length;
  const appliedCount = jobs.filter(j => j.alreadyApplied).length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-bounce">🏗️</div>
          <p className="text-gray-500">Kaam dhundh raha hai...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-gray-500 text-xl">←</button>
        <div className="flex-1">
          <h1 className="font-bold text-gray-800">Kaam Dhundho</h1>
          <p className="text-xs text-gray-500">Job Feed — {jobs.length} jobs available</p>
        </div>
        <button
          onClick={fetchJobs}
          className="text-orange-500 text-sm font-semibold"
        >
          🔄 Refresh
        </button>
      </div>

      <div className="p-4 max-w-md mx-auto">

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-white rounded-2xl p-3 text-center shadow-sm">
            <p className="text-2xl font-bold text-orange-600">{jobs.length}</p>
            <p className="text-xs text-gray-500">Total Jobs</p>
          </div>
          <div className="bg-white rounded-2xl p-3 text-center shadow-sm">
            <p className="text-2xl font-bold text-green-600">{fairCount}</p>
            <p className="text-xs text-gray-500">Fair Wage</p>
          </div>
          <div className="bg-white rounded-2xl p-3 text-center shadow-sm">
            <p className="text-2xl font-bold text-blue-600">{appliedCount}</p>
            <p className="text-xs text-gray-500">Applied</p>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-4">
          {[
            { id: 'all',     label: 'Sab' },
            { id: 'fair',    label: '🟢 Fair Wage' },
            { id: 'applied', label: '✅ Applied' },
          ].map(f => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3 py-2 rounded-xl text-sm font-semibold transition ${
                filter === f.id
                  ? 'bg-orange-500 text-white'
                  : 'bg-white text-gray-600 border border-gray-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-sm mb-4">
            {error}
          </div>
        )}

        {/* Job Cards */}
        {filteredJobs.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <div className="text-6xl mb-4">🔍</div>
            <p className="font-medium">Koi job nahi mili</p>
            <p className="text-sm">Baad mein dobara check karein</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredJobs.map(job => (
              <JobCard
                key={job.jobId}
                job={job}
                onAccept={handleAccept}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const CONTRACTOR_ID = 'DEMO-CONT-001';

const SKILLS = [
  'mason', 'carpenter', 'electrician', 'plumber',
  'welder', 'painter', 'helper', 'driver', 'operator',
];

export default function PostJob() {
  const [sites, setSites] = useState([]);
  const [form, setForm] = useState({
    siteId: 'DEMO-SITE-001',
    skill: 'mason',
    slots: 3,
    dailyWage: 550,
    duration: 30,
    startDate: new Date().toISOString().slice(0, 10),
  });
  const [avgWage, setAvgWage] = useState(null);
  const [posting, setPosting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSites();
  }, []);

  useEffect(() => {
    if (form.skill) fetchAvgWage();
  }, [form.skill, form.siteId]);

  async function fetchSites() {
    try {
      const res = await axios.get(`${API}/contractor/sites/${CONTRACTOR_ID}`);
      setSites(res.data.sites || []);
    } catch (err) {
      console.error('Sites fetch error:', err);
    }
  }

  async function fetchAvgWage() {
    try {
      const res = await axios.get(`${API}/jobs/fair-rate/bangalore/${form.skill}`);
      setAvgWage(res.data.averageWage);
    } catch (err) {
      setAvgWage(null);
    }
  }

  function getWageColor() {
    if (!avgWage) return 'text-gray-500';
    const ratio = form.dailyWage / avgWage;
    if (ratio >= 1.0) return 'text-green-600';
    if (ratio >= 0.9) return 'text-yellow-600';
    return 'text-red-600';
  }

  function getWageLabel() {
    if (!avgWage) return '';
    const ratio = form.dailyWage / avgWage;
    if (ratio >= 1.0) return '🟢 Fair wage hai!';
    if (ratio >= 0.9) return '🟡 Average ke barabar';
    return '🔴 Average se kam';
  }

  async function handlePost() {
    setPosting(true);
    setError('');
    setResult(null);
    try {
      const res = await axios.post(`${API}/jobs/post`, {
        contractorId: CONTRACTOR_ID,
        ...form,
        slots: Number(form.slots),
        dailyWage: Number(form.dailyWage),
        duration: Number(form.duration),
      });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Job post failed');
    } finally {
      setPosting(false);
    }
  }

  if (result) {
    return (
      <div className="bg-white rounded-2xl shadow p-6 text-center">
        <div className="text-5xl mb-3">✅</div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Job Posted!</h2>
        <p className="text-orange-600 font-bold text-lg mb-4">{result.jobId}</p>
        <div className="bg-green-50 rounded-xl p-4 mb-4 text-left space-y-2">
          <p className="text-sm text-green-700">
            👷 {result.matchedWorkers} workers ko offer bheja gaya
          </p>
          <p className="text-sm text-green-700">
            💰 {result.wageFairLabel}
          </p>
          <p className="text-sm text-green-700">
            📊 Area avg: ₹{result.fairWageData?.averageWage}/din
          </p>
        </div>
        <button
          onClick={() => setResult(null)}
          className="w-full bg-orange-500 text-white py-3 rounded-2xl font-bold"
        >
          Post Another Job
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow p-5 space-y-4">
      <h2 className="font-bold text-gray-800 text-lg">📋 Post a Job</h2>

      {/* Site */}
      <div>
        <label className="text-xs font-semibold text-gray-600 mb-1 block">Site</label>
        <select
          value={form.siteId}
          onChange={e => setForm({ ...form, siteId: e.target.value })}
          className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
        >
          {sites.length === 0 && (
            <option value="DEMO-SITE-001">Demo Site 001</option>
          )}
          {sites.map(s => (
            <option key={s.siteId} value={s.siteId}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* Skill */}
      <div>
        <label className="text-xs font-semibold text-gray-600 mb-1 block">Skill Required</label>
        <select
          value={form.skill}
          onChange={e => setForm({ ...form, skill: e.target.value })}
          className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
        >
          {SKILLS.map(s => (
            <option key={s} value={s} className="capitalize">{s}</option>
          ))}
        </select>
      </div>

      {/* Slots + Duration */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-gray-600 mb-1 block">Slots</label>
          <input
            type="number"
            value={form.slots}
            onChange={e => setForm({ ...form, slots: e.target.value })}
            className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
            min={1}
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-600 mb-1 block">Duration (days)</label>
          <input
            type="number"
            value={form.duration}
            onChange={e => setForm({ ...form, duration: e.target.value })}
            className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
            min={1}
          />
        </div>
      </div>

      {/* Daily Wage */}
      <div>
        <label className="text-xs font-semibold text-gray-600 mb-1 block">Daily Wage (₹)</label>
        <input
          type="number"
          value={form.dailyWage}
          onChange={e => setForm({ ...form, dailyWage: e.target.value })}
          className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
        />
        {avgWage && (
          <p className={`text-xs mt-1 font-medium ${getWageColor()}`}>
            {getWageLabel()} — Is area mein average: ₹{avgWage}/din
          </p>
        )}
      </div>

      {/* Start Date */}
      <div>
        <label className="text-xs font-semibold text-gray-600 mb-1 block">Start Date</label>
        <input
          type="date"
          value={form.startDate}
          onChange={e => setForm({ ...form, startDate: e.target.value })}
          className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-sm">
          ❌ {error}
        </div>
      )}

      <button
        onClick={handlePost}
        disabled={posting}
        className="w-full bg-orange-500 text-white py-4 rounded-2xl font-bold text-lg hover:bg-orange-600 transition disabled:opacity-50"
      >
        {posting ? '⏳ Posting...' : '📋 Post Job'}
      </button>
    </div>
  );
}

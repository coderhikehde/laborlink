import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const CONTRACTOR_ID = 'DEMO-CONT-001';

const SKILLS = [
  'mason', 'carpenter', 'electrician', 'plumber',
  'painter', 'welder', 'helper', 'supervisor',
  'steel_fixer', 'tile_worker', 'glass_worker',
];

export default function PostJob() {
  const [sites, setSites] = useState([]);
  const [form, setForm] = useState({
    siteId: 'DEMO-SITE-001',
    skill: 'mason',
    slots: 2,
    dailyWage: 500,
    duration: 30,
    startDate: new Date().toISOString().slice(0, 10),
  });
  const [avgWage, setAvgWage] = useState(null);
  const [posting, setPosting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    fetchSites();
  }, []);

  useEffect(() => {
    if (form.skill) fetchAvgWage(form.skill);
  }, [form.skill]);

  async function fetchSites() {
    try {
      const res = await axios.get(`${API}/sites/contractor/${CONTRACTOR_ID}`);
      setSites(res.data.sites || [{ siteId: 'DEMO-SITE-001', name: 'Hackathon Demo Site' }]);
    } catch {
      setSites([{ siteId: 'DEMO-SITE-001', name: 'Hackathon Demo Site' }]);
    }
  }

  async function fetchAvgWage(skill) {
    try {
      const res = await axios.get(`${API}/jobs/avg-wage/${skill}`);
      setAvgWage(res.data.avgWage || null);
    } catch {
      setAvgWage(null);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setPosting(true);
    setResult(null);
    try {
      const res = await axios.post(`${API}/jobs/post`, {
        ...form,
        contractorId: CONTRACTOR_ID,
        slots: Number(form.slots),
        dailyWage: Number(form.dailyWage),
        duration: Number(form.duration),
      });
      setResult({
        success: true,
        message: `✅ Job posted! ${res.data.matchedCount || 0} workers ko offer bheja gaya.`,
        jobId: res.data.jobId,
      });
    } catch (err) {
      setResult({
        success: false,
        message: '❌ ' + (err.response?.data?.error || err.message),
      });
    } finally {
      setPosting(false);
    }
  }

  const wageComparison = avgWage
    ? form.dailyWage >= avgWage
      ? { color: 'text-green-600', icon: '🟢', text: `Above average (₹${avgWage}/day)` }
      : { color: 'text-yellow-600', icon: '🟡', text: `Below average (₹${avgWage}/day)` }
    : null;

  return (
    <div className="bg-white rounded-2xl shadow p-5">
      <h3 className="font-bold text-gray-800 text-lg mb-4">📋 Post a Job</h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Site */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Site</label>
          <select
            name="siteId"
            value={form.siteId}
            onChange={handleChange}
            className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
          >
            {sites.map(s => (
              <option key={s.siteId} value={s.siteId}>{s.name}</option>
            ))}
          </select>
        </div>

        {/* Skill */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Skill Required</label>
          <select
            name="skill"
            value={form.skill}
            onChange={handleChange}
            className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
          >
            {SKILLS.map(s => (
              <option key={s} value={s}>{s.replace('_', ' ').toUpperCase()}</option>
            ))}
          </select>
        </div>

        {/* Slots */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Number of Slots</label>
          <input
            type="number"
            name="slots"
            value={form.slots}
            onChange={handleChange}
            min="1"
            max="100"
            className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
          />
        </div>

        {/* Daily Wage */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Daily Wage (₹)</label>
          <input
            type="number"
            name="dailyWage"
            value={form.dailyWage}
            onChange={handleChange}
            min="200"
            className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
          />
          {wageComparison && (
            <p className={`text-xs mt-1 ${wageComparison.color}`}>
              {wageComparison.icon} {wageComparison.text}
            </p>
          )}
        </div>

        {/* Duration */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Duration (days)</label>
          <input
            type="number"
            name="duration"
            value={form.duration}
            onChange={handleChange}
            min="1"
            max="365"
            className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
          />
        </div>

        {/* Start Date */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Start Date</label>
          <input
            type="date"
            name="startDate"
            value={form.startDate}
            onChange={handleChange}
            className="w-full border-2 border-gray-200 rounded-xl p-3 text-sm focus:outline-none focus:border-orange-400"
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={posting}
          className="w-full bg-orange-500 text-white py-3 rounded-xl font-bold hover:bg-orange-600 transition disabled:opacity-50"
        >
          {posting ? '⏳ Posting...' : '📋 Post Job'}
        </button>
      </form>

      {/* Result */}
      {result && (
        <div className={`mt-4 p-4 rounded-xl text-sm font-medium ${
          result.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        }`}>
          {result.message}
          {result.jobId && (
            <p className="text-xs mt-1 opacity-70">Job ID: {result.jobId}</p>
          )}
        </div>
      )}
    </div>
  );
}

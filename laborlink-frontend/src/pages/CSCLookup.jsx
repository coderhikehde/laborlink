import { useState } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const CSC_KEY = 'csc-dev-key-001';

export default function CSCLookup() {
  const [query, setQuery] = useState('');
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [phoneForm, setPhoneForm] = useState({ newPhone: '', aadhaar4: '', ecPhone: '' });
  const [phoneLoading, setPhoneLoading] = useState(false);
  const [phoneMsg, setPhoneMsg] = useState('');

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    setWorker(null);
    setShowPhoneForm(false);
    setPhoneMsg('');

    try {
      let res;
      if (/^[6-9]\d{9}$/.test(query.trim())) {
        res = await axios.get(`${API}/api/workers/phone/${query.trim()}`);
      } else {
        res = await axios.get(`${API}/api/workers/${query.trim().toUpperCase()}`);
      }
      setWorker(res.data.worker);
    } catch (err) {
      setError(err.response?.data?.message || 'Worker not found.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePhoneUpdate(e) {
    e.preventDefault();
    setPhoneLoading(true);
    setPhoneMsg('');

    try {
      await axios.put(
        `${API}/api/workers/${worker.workerId}/phone`,
        {
          newPhone: phoneForm.newPhone,
          aadhaarLast4: phoneForm.aadhaar4,
          emergencyContactPhone: phoneForm.ecPhone,
        },
        {
          headers: {
            'x-csc-agent-key': CSC_KEY,
            'x-csc-agent-id': 'CSC-001',
          },
        }
      );
      setPhoneMsg(`✅ Phone updated to ${phoneForm.newPhone}`);
      setWorker((w) => ({ ...w, phone: phoneForm.newPhone }));
      setShowPhoneForm(false);
      setPhoneForm({ newPhone: '', aadhaar4: '', ecPhone: '' });
    } catch (err) {
      setPhoneMsg(`❌ ${err.response?.data?.message || 'Update failed'}`);
    } finally {
      setPhoneLoading(false);
    }
  }

  const bocwPercent = worker ? Math.min((worker.bocwDays / 90) * 100, 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-xl mx-auto">
        <div className="bg-blue-700 text-white rounded-2xl p-6 mb-6 text-center">
          <h1 className="text-2xl font-bold">LaborLink</h1>
          <p className="text-blue-200 text-sm mt-1">CSC Agent — Worker Lookup</p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 mb-6">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Phone or Worker ID (LL-MH-BAN-000001)"
            className="flex-1 border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-700 text-white px-6 py-3 rounded-xl font-semibold hover:bg-blue-800 transition disabled:opacity-50"
          >
            {loading ? '...' : 'Search'}
          </button>
        </form>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 mb-4 text-sm">
            {error}
          </div>
        )}

        {phoneMsg && (
          <div className={`rounded-xl p-4 mb-4 text-sm ${phoneMsg.startsWith('✅') ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
            {phoneMsg}
          </div>
        )}

        {worker && (
          <div className="bg-white rounded-2xl shadow-md overflow-hidden">
            <div className="bg-blue-700 text-white p-5">
              <p className="text-blue-200 text-xs">Worker ID</p>
              <p className="text-2xl font-mono font-bold tracking-widest">{worker.workerId}</p>
              <p className="text-lg font-semibold mt-1">{worker.name}</p>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <InfoRow label="Phone" value={worker.phone} />
                <InfoRow label="Gender" value={worker.gender || '—'} />
                <InfoRow label="Language" value={worker.language} />
                <InfoRow label="District" value={worker.district} />
                <InfoRow label="State" value={worker.state} />
                <InfoRow label="Experience" value={worker.experienceLevel || '—'} />
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Skills</p>
                <div className="flex flex-wrap gap-2">
                  {(worker.skills || []).map((s) => (
                    <span key={s} className="bg-blue-100 text-blue-700 text-xs px-3 py-1 rounded-full font-medium capitalize">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
                  BOCW Progress — {worker.bocwDays}/90 days
                </p>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${worker.bocwDays >= 90 ? 'bg-green-500' : 'bg-blue-500'}`}
                    style={{ width: `${bocwPercent}%` }}
                  />
                </div>
                {worker.bocwDays >= 90 && !worker.bocwEnrolled && (
                  <p className="text-green-600 text-xs font-semibold mt-1">
                    ✅ ELIGIBLE — Prompt worker to enroll at CSC
                  </p>
                )}
                {worker.bocwDays < 90 && (
                  <p className="text-gray-500 text-xs mt-1">{90 - worker.bocwDays} more days needed</p>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Emergency Contacts</p>
                {worker.emergencyContact1?.phone && (
                  <p className="text-sm text-gray-700">
                    1. {worker.emergencyContact1.name} — {worker.emergencyContact1.phone}
                  </p>
                )}
                {worker.emergencyContact2?.phone && (
                  <p className="text-sm text-gray-700">
                    2. {worker.emergencyContact2.name} — {worker.emergencyContact2.phone}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <InfoRow label="UPI ID" value={worker.upiId || '—'} />
                <InfoRow label="Bank A/C" value={worker.bankAccountNumber ? '✓ On file' : '—'} />
              </div>

              <button
                onClick={() => setShowPhoneForm(!showPhoneForm)}
                className="w-full border-2 border-orange-400 text-orange-600 py-2 rounded-xl font-semibold text-sm hover:bg-orange-50 transition"
              >
                {showPhoneForm ? 'Cancel' : '📱 Update Phone Number'}
              </button>

              {showPhoneForm && (
                <form onSubmit={handlePhoneUpdate} className="bg-orange-50 rounded-xl p-4 space-y-3">
                  <p className="text-sm font-semibold text-orange-700">Identity Verification Required</p>
                  <input
                    value={phoneForm.newPhone}
                    onChange={(e) => setPhoneForm((f) => ({ ...f, newPhone: e.target.value }))}
                    placeholder="New phone (10 digits)"
                    maxLength={10}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                  <input
                    value={phoneForm.aadhaar4}
                    onChange={(e) => setPhoneForm((f) => ({ ...f, aadhaar4: e.target.value }))}
                    placeholder="Aadhaar last 4 digits"
                    maxLength={4}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                  <input
                    value={phoneForm.ecPhone}
                    onChange={(e) => setPhoneForm((f) => ({ ...f, ecPhone: e.target.value }))}
                    placeholder="Emergency contact 1 phone"
                    maxLength={10}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                  <button
                    type="submit"
                    disabled={phoneLoading}
                    className="w-full bg-orange-500 text-white py-2 rounded-lg font-semibold text-sm hover:bg-orange-600 transition disabled:opacity-50"
                  >
                    {phoneLoading ? 'Updating...' : 'Confirm Phone Update'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="bg-gray-50 rounded-lg p-3">
      <p className="text-xs text-gray-400 uppercase font-medium">{label}</p>
      <p className="text-sm text-gray-800 font-semibold mt-0.5 capitalize">{value}</p>
    </div>
  );
}

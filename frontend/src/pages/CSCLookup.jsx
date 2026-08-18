import { useState } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const CSC_KEY = import.meta.env.VITE_CSC_AGENT_KEY || 'csc-dev-key-001';
const CSC_ID  = 'CSC-AGENT-001';

export default function CSCLookup() {
  const [query,    setQuery]    = useState('');
  const [worker,   setWorker]   = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [showPhone,setShowPhone]= useState(false);

  const [newPhone,  setNewPhone]  = useState('');
  const [aadhaar4,  setAadhaar4]  = useState('');
  const [ecPhone,   setEcPhone]   = useState('');
  const [phoneMsg,  setPhoneMsg]  = useState('');
  const [phoneErr,  setPhoneErr]  = useState('');
  const [phoneLoad, setPhoneLoad] = useState(false);

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true); setError(''); setWorker(null); setShowPhone(false);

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
    setPhoneErr(''); setPhoneMsg(''); setPhoneLoad(true);
    try {
      await axios.put(
        `${API}/api/workers/${worker.workerId}/phone`,
        { newPhone, aadhaarLast4: aadhaar4, emergencyContactPhone: ecPhone },
        { headers: { 'x-csc-agent-key': CSC_KEY, 'x-csc-agent-id': CSC_ID } }
      );
      setPhoneMsg(`✅ Phone updated to ${newPhone}. SMS sent to worker.`);
      setWorker((w) => ({ ...w, phone: newPhone }));
      setShowPhone(false);
      setNewPhone(''); setAadhaar4(''); setEcPhone('');
    } catch (err) {
      setPhoneErr(err.response?.data?.message || 'Update failed.');
    } finally {
      setPhoneLoad(false);
    }
  }

  const bocwPercent = worker ? Math.min((worker.bocwDays / 90) * 100, 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-xl mx-auto">

        {/* Header */}
        <div className="bg-blue-700 text-white rounded-2xl p-6 mb-6 text-center">
          <h1 className="text-2xl font-bold">LaborLink</h1>
          <p className="text-blue-200 text-sm mt-1">CSC Agent — Worker Lookup</p>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2 mb-6">
          <input
            value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by phone or Worker ID (LL-KA-BLR-000001)"
            className="flex-1 border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <button
            type="submit"
            className="bg-blue-700 text-white px-5 py-3 rounded-xl font-semibold hover:bg-blue-800 transition"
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
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-4 mb-4 text-sm">
            {phoneMsg}
          </div>
        )}

        {/* Worker Card */}
        {worker && (
          <div className="bg-white rounded-2xl shadow-md overflow-hidden">

            {/* ID Banner */}
            <div className="bg-blue-700 text-white p-5 flex items-center justify-between">
              <div>
                <p className="text-blue-200 text-xs">Worker ID</p>
                <p className="text-2xl font-mono font-bold tracking-widest">
                  {worker.workerId}
                </p>
              </div>
              <div className="text-4xl">👷</div>
            </div>

            <div className="p-5 space-y-4">

              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-3">
                <InfoRow label="Name"   value={worker.name} />
                <InfoRow label="Phone"  value={worker.phone} />
                <InfoRow label="Gender" value={worker.gender || '—'} />
                <InfoRow label="Language" value={worker.language} />
                <InfoRow label="District" value={worker.district} />
                <InfoRow label="State"  value={worker.state} />
              </div>

              {/* Skills */}
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Skills</p>
                <div className="flex flex-wrap gap-2">
                  {(worker.skills || []).map((s) => (
                    <span key={s} className="bg-blue-100 text-blue-700 text-xs px-3 py-1 rounded-full font-medium">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* BOCW */}
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
                  BOCW Progress — {worker.bocwDays}/90 days
                </p>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all ${
                      worker.bocwDays >= 90 ? 'bg-green-500' : 'bg-blue-500'
                    }`}
                    style={{ width: `${bocwPercent}%` }}
                  />
                </div>
                {worker.bocwDays >= 90 && !worker.bocwEnrolled && (
                  <p className="text-green-600 text-xs font-semibold mt-1">
                    ✅ ELIGIBLE — Prompt worker to enroll at CSC
                  </p>
                )}
              </div>

              {/* Emergency Contacts */}
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
                  Emergency Contacts
                </p>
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

              {/* Payment */}
              <div className="grid grid-cols-2 gap-3">
                <InfoRow label="UPI ID"   value={worker.upiId || '—'} />
                <InfoRow label="Bank A/C" value={worker.bankAccountNumber ? '✓ On file' : '—'} />
              </div>

              {/* Update Phone */}
              <button
                onClick={() => { setShowPhone((v) => !v); setPhoneErr(''); }}
                className="w-full border-2 border-orange-400 text-orange-600 py-2 rounded-xl font-semibold text-sm hover:bg-orange-50 transition"
              >
                {showPhone ? 'Cancel Phone Update' : '📱 Update Phone Number'}
              </button>

              {showPhone && (
                <form onSubmit={handlePhoneUpdate} className="bg-orange-50 rounded-xl p-4 space-y-3">
                  <p className="text-sm font-semibold text-orange-700">
                    Update Phone — Identity Verification Required
                  </p>
                  <input
                    value={newPhone} onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="New phone number (10 digits)" maxLength={10} type="tel"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                  <input
                    value={aadhaar4} onChange={(e) => setAadhaar4(e.target.value)}
                    placeholder="Aadhaar last 4 digits" maxLength={4} type="text"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                  <input
                    value={ecPhone} onChange={(e) => setEcPhone(e.target.value)}
                    placeholder="Emergency contact 1 phone (verification)" maxLength={10} type="tel"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                  {phoneErr && <p className="text-red-500 text-xs">{phoneErr}</p>}
                  <button
                    type="submit" disabled={phoneLoad}
                    className="w-full bg-orange-500 text-white py-2 rounded-lg font-semibold text-sm hover:bg-orange-600 transition disabled:opacity-60"
                  >
                    {phoneLoad ? 'Updating...' : 'Confirm Phone Update'}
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
      <p className="text-sm text-gray-800 font-semibold mt-0.5">{value}</p>
    </div>
  );
}

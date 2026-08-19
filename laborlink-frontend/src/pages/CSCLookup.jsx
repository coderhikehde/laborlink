import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { workerAPI } from '../services/api';

export default function CSCLookup() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [updating, setUpdating] = useState(false);

  async function search() {
    if (!query) return;
    setLoading(true); setError(''); setWorker(null);
    try {
      const res = query.startsWith('LL-')
        ? await workerAPI.getById(query)
        : await workerAPI.getByPhone(query);
      setWorker(res.data?.worker || res.data);
    } catch { setError('Worker nahi mila. ID ya phone check karein.'); }
    finally { setLoading(false); }
  }

  async function updatePhone() {
    if (!newPhone || newPhone.length < 10) return;
    setUpdating(true);
    try {
      await workerAPI.updatePhone(worker.workerId, { phone: newPhone });
      setWorker({ ...worker, phone: newPhone });
      setNewPhone('');
      alert('Phone updated!');
    } catch { alert('Update failed'); }
    finally { setUpdating(false); }
  }

  return (
    <div className="px-4 pt-4 pb-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">🔍 Worker Lookup</h1>
      <p className="text-sm text-gray-500 mb-4">Phone ya Worker ID se dhoondo</p>

      <div className="flex gap-2 mb-4">
        <input type="text" value={query} onChange={e => setQuery(e.target.value)}
          placeholder="Phone number ya LL-XX-XX-XXXXXX" onKeyDown={e => e.key === 'Enter' && search()}
          className="flex-1 border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
        <button onClick={search} disabled={loading || !query}
          className="bg-blue-600 text-white px-5 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
          {loading ? '⏳' : '🔍'}
        </button>
      </div>

      {error && <div className="bg-red-50 text-red-600 text-sm rounded-xl p-3 mb-4 text-center">{error}</div>}

      {worker && (
        <div className="bg-white rounded-2xl shadow-md p-5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-xl font-bold text-blue-700">
              {worker.name?.[0] || 'W'}
            </div>
            <div>
              <h2 className="font-bold text-gray-800 text-lg">{worker.name}</h2>
              <p className="text-xs text-blue-600 font-mono">{worker.workerId}</p>
            </div>
          </div>

          <div className="space-y-2 text-sm mb-4">
            <div className="flex justify-between"><span className="text-gray-500">Phone</span><span className="font-medium">{worker.phone}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">State</span><span className="font-medium">{worker.state}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">District</span><span className="font-medium">{worker.district}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Skill</span><span className="font-medium uppercase">{worker.primarySkill || worker.skill}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">BOCW Days</span><span className="font-medium">{worker.bocwDays || 0}</span></div>
            {worker.upiId && <div className="flex justify-between"><span className="text-gray-500">UPI</span><span className="font-medium">{worker.upiId}</span></div>}
          </div>

          <div className="border-t border-gray-100 pt-3">
            <h3 className="font-bold text-sm text-gray-800 mb-2">📱 Update Phone</h3>
            <div className="flex gap-2">
              <input type="tel" value={newPhone} onChange={e => setNewPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="New phone number" className="flex-1 border-2 border-gray-200 rounded-xl p-2 text-sm focus:outline-none focus:border-blue-500" />
              <button onClick={updatePhone} disabled={updating || newPhone.length < 10}
                className="bg-orange-500 text-white px-4 rounded-xl text-sm font-bold hover:bg-orange-600 transition disabled:opacity-50">
                {updating ? '⏳' : 'Update'}
              </button>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <button onClick={() => navigate(`/public/${worker.workerId}`)}
              className="flex-1 bg-blue-100 text-blue-700 py-2 rounded-xl text-sm font-semibold hover:bg-blue-200 transition">
              👁️ Public Profile
            </button>
            <a href={`tel:${worker.phone}`}
              className="flex-1 bg-green-100 text-green-700 py-2 rounded-xl text-sm font-semibold hover:bg-green-200 transition text-center">
              📞 Call
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useWorker } from '../context/WorkerContext';
import { advanceAPI } from '../services/api';

export default function AdvanceRequest() {
  const { worker } = useWorker();
  const [eligibility, setEligibility] = useState(null);
  const [history, setHistory] = useState([]);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => { fetchData(); }, []);

  async function fetchData() {
    setLoading(true);
    const id = worker?.workerId || 'LL-KA-BLR-000001';
    try {
      const [eligRes, histRes] = await Promise.allSettled([
        advanceAPI.getEligibility(id),
        advanceAPI.getHistory(id),
      ]);
      if (eligRes.status === 'fulfilled') setEligibility(eligRes.value.data);
      if (histRes.status === 'fulfilled') setHistory(histRes.value.data?.advances || histRes.value.data || []);
    } catch {} finally { setLoading(false); }
  }

  async function requestAdvance() {
    const amt = Number(amount);
    if (!amt || amt <= 0) { setMessage('Amount dalein'); return; }
    if (eligibility && amt > eligibility.maxEligible) {
      setMessage(`Maximum ₹${eligibility.maxEligible} tak advance le sakte hain`);
      return;
    }
    setSubmitting(true); setMessage('');
    try {
      await advanceAPI.request({
        workerId: worker?.workerId || 'LL-KA-BLR-000001',
        amount: amt,
      });
      setMessage(`✅ ₹${amt} advance request bhej di! UPI pe aayega.`);
      setAmount('');
      fetchData();
    } catch (err) { setMessage('❌ ' + (err.response?.data?.message || 'Request failed')); }
    finally { setSubmitting(false); }
  }

  const maxEligible = eligibility?.maxEligible || 0;
  const earned = eligibility?.earnedThisMonth || eligibility?.monthlyEarnings || 0;
  const pendingAdvances = eligibility?.pendingAdvance || 0;

  return (
    <div className="px-4 pt-4 pb-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">💳 Wage Advance</h1>

      {/* Eligibility Card */}
      <div className="bg-white rounded-2xl shadow-md p-5 mb-4">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-3xl">💰</span>
          <div>
            <h2 className="font-bold text-gray-800">Zero Interest Advance</h2>
            <p className="text-xs text-gray-500">Earned wages ka 50% tak advance le sakte ho</p>
          </div>
        </div>

        {loading ? (
          <div className="h-20 bg-gray-100 rounded-xl animate-pulse" />
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-lg font-bold text-gray-800">₹{earned}</p>
                <p className="text-xs text-gray-500">Earned</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-3 text-center">
                <p className="text-lg font-bold text-blue-700">₹{maxEligible}</p>
                <p className="text-xs text-blue-600">Max Advance</p>
              </div>
              <div className="bg-orange-50 rounded-xl p-3 text-center">
                <p className="text-lg font-bold text-orange-700">₹{pendingAdvances}</p>
                <p className="text-xs text-orange-600">Pending</p>
              </div>
            </div>

            <div className="flex gap-2">
              <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
                placeholder={`Max ₹${maxEligible}`} min="1" max={maxEligible}
                className="flex-1 border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500 text-lg font-bold" />
              <button onClick={requestAdvance} disabled={submitting || !amount || maxEligible === 0}
                className="bg-blue-600 text-white px-6 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
                {submitting ? '⏳' : '💳 Request'}
              </button>
            </div>
          </>
        )}

        {message && <p className={`text-sm text-center mt-3 ${message.startsWith('✅') ? 'text-green-600' : 'text-red-500'}`}>{message}</p>}
      </div>

      {/* History */}
      <h3 className="font-bold text-gray-800 mb-3">Advance History</h3>
      {history.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <p className="font-medium">No advances taken yet</p>
        </div>
      ) : (
        <div className="space-y-2">
          {history.map((a, i) => (
            <div key={a._id || i} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center justify-between">
              <div>
                <p className="font-bold text-gray-800">₹{a.amount}</p>
                <p className="text-xs text-gray-500">
                  {a.createdAt ? new Date(a.createdAt).toLocaleDateString('en-IN') : '—'}
                  {a.interest === 0 && ' · 0% interest'}
                </p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                a.status === 'approved' || a.status === 'disbursed' ? 'bg-green-100 text-green-700' :
                a.status === 'rejected' ? 'bg-red-100 text-red-700' :
                'bg-yellow-100 text-yellow-700'
              }`}>
                {a.status || 'pending'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

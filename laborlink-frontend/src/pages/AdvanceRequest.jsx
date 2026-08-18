import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5000/api';
const WORKER_ID = 'LL-KA-BLR-000001';

export default function AdvanceRequest() {
  const navigate = useNavigate();
  const [eligibility, setEligibility] = useState(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchEligibility();
    fetchHistory();
  }, []);

  async function fetchEligibility() {
    try {
      const res = await axios.get(`${API}/advance/${WORKER_ID}/eligible`);
      setEligibility(res.data);
      setAmount(Math.floor(res.data.maxAllowed / 2));
    } catch (err) {
      setError('Eligibility check failed');
    } finally {
      setLoading(false);
    }
  }

  async function fetchHistory() {
    try {
      const res = await axios.get(`${API}/advance/${WORKER_ID}/history`);
      setHistory(res.data.advances || []);
    } catch (err) {
      console.error('Failed to fetch history:', err);
    }
  }

  async function handleSubmit() {
    if (!amount || amount <= 0) {
      setError('Please enter a valid amount');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await axios.post(`${API}/advance/request`, {
        workerId: WORKER_ID,
        amount: Number(amount),
        requestMethod: 'app',
      });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Request failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Success Screen ─────────────────────────────────────
  if (result?.success) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex flex-col items-center justify-center p-6">
        <div className="text-6xl mb-4">💰</div>
        <h1 className="text-2xl font-bold text-green-700 mb-2">
          {result.requiresCSC ? 'Request Mila!' : 'Advance Bheja Gaya!'}
        </h1>
        <p className="text-gray-500 text-center mb-6">{result.message}</p>

        <div className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-sm text-center mb-6">
          <p className="text-sm text-gray-500 mb-1">Advance ID</p>
          <p className="text-xl font-bold text-orange-600 mb-3">{result.advanceId}</p>
          <p className="text-3xl font-bold text-green-600 mb-4">₹{result.amount}</p>

          {result.upiDeepLink && (
            <a
              href={result.upiDeepLink}
              className="block w-full bg-purple-600 text-white py-3 rounded-2xl font-bold text-lg hover:bg-purple-700 transition mb-3"
            >
              📱 UPI se Receive Karein
            </a>
          )}

          {result.requiresCSC && (
            <div className="bg-orange-50 rounded-xl p-4 text-left space-y-2 text-sm text-orange-700">
              <p>⏱ 30 minute mein CSC agent contact karega</p>
              <p>📱 Apna phone ready rakhein</p>
              <p>✅ Amount cash mein milega</p>
            </div>
          )}
        </div>

        <div className="bg-yellow-50 rounded-xl p-4 w-full max-w-sm text-sm text-yellow-700 mb-6">
          <p className="font-semibold mb-1">⚠️ Yaad rakhein:</p>
          <p>₹{result.amount} agle payment mein automatic kata jayega</p>
        </div>

        <button
          onClick={() => navigate('/app')}
          className="bg-orange-500 text-white px-8 py-3 rounded-2xl font-semibold hover:bg-orange-600 transition"
        >
          🏠 Ghar Wapas
        </button>
      </div>
    );
  }

  // ── Loading ────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-bounce">💰</div>
          <p className="text-gray-500">Eligibility check ho rahi hai...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="text-gray-500 hover:text-gray-700 text-xl"
        >
          ←
        </button>
        <div>
          <h1 className="font-bold text-gray-800">Wage Advance</h1>
          <p className="text-xs text-gray-500">Apni kamai pehle lein</p>
        </div>
      </div>

      <div className="p-4 max-w-md mx-auto space-y-4">

        {/* Eligibility Card */}
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-2xl p-5 text-white shadow-lg">
          <p className="text-sm opacity-90 mb-1">Is mahine ki kamai</p>
          <p className="text-3xl font-bold mb-4">₹{eligibility?.totalEarned || 0}</p>
          <div className="flex justify-between">
            <div>
              <p className="text-xs opacity-75">Max Advance</p>
              <p className="text-xl font-bold">₹{eligibility?.maxAllowed || 0}</p>
            </div>
            <div className="text-right">
              <p className="text-xs opacity-75">Existing Advance</p>
              <p className="text-xl font-bold">₹{eligibility?.existingAdvance || 0}</p>
            </div>
          </div>
        </div>

        {/* Not eligible */}
        {!eligibility?.canRequest && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 text-center">
            <div className="text-4xl mb-3">❌</div>
            <p className="font-semibold text-red-700 mb-1">Abhi advance nahi mil sakta</p>
            <p className="text-sm text-red-500">
              {eligibility?.existingAdvance > 0
                ? `Pehle ka ₹${eligibility.existingAdvance} advance pending hai`
                : 'Is mahine koi kamai record nahi hui'}
            </p>
          </div>
        )}

        {/* Request Form */}
        {eligibility?.canRequest && (
          <div className="bg-white rounded-2xl shadow p-5">
            <h2 className="font-bold text-gray-800 mb-4">Kitna chahiye?</h2>

            {/* Amount Display */}
            <div className="text-center mb-4">
              <p className="text-5xl font-bold text-orange-600">₹{amount}</p>
              <p className="text-xs text-gray-400 mt-1">
                Max: ₹{eligibility.maxAllowed}
              </p>
            </div>

            {/* Slider */}
            <input
              type="range"
              min={100}
              max={eligibility.maxAllowed}
              step={50}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full accent-orange-500 mb-4"
            />

            {/* Quick amounts */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                Math.floor(eligibility.maxAllowed * 0.25),
                Math.floor(eligibility.maxAllowed * 0.5),
                eligibility.maxAllowed,
              ].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setAmount(preset)}
                  className={`py-2 rounded-xl text-sm font-semibold border-2 transition ${
                    amount === preset
                      ? 'border-orange-500 bg-orange-50 text-orange-600'
                      : 'border-gray-200 text-gray-600 hover:border-orange-300'
                  }`}
                >
                  ₹{preset}
                </button>
              ))}
            </div>

            {/* Manual Input */}
            <div className="mb-4">
              <label className="text-xs text-gray-500 mb-1 block">
                Ya khud likhein:
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => {
                  const val = Math.min(Number(e.target.value), eligibility.maxAllowed);
                  setAmount(val);
                }}
                max={eligibility.maxAllowed}
                min={100}
                className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-lg font-bold focus:outline-none focus:border-orange-500"
                placeholder="Amount likhein"
              />
            </div>

            {/* Info */}
            <div className="bg-blue-50 rounded-xl p-3 text-sm text-blue-700 mb-4 space-y-1">
              <p>✅ 0% interest — bilkul free</p>
              <p>✅ Agle payment mein automatic deduction</p>
              <p>✅ UPI pe instant transfer</p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600 mb-4">
                ❌ {error}
              </div>
            )}

            <button
              onClick={handleSubmit}
              disabled={submitting || amount <= 0 || amount > eligibility.maxAllowed}
              className="w-full bg-orange-500 text-white py-4 rounded-2xl font-bold text-lg hover:bg-orange-600 transition disabled:opacity-50"
            >
              {submitting ? '⏳ Request ho rahi hai...' : `💰 ₹${amount} Advance Maangein`}
            </button>
          </div>
        )}

        {/* History */}
        {history.length > 0 && (
          <div className="bg-white rounded-2xl shadow p-5">
            <h2 className="font-bold text-gray-800 mb-4">Advance History</h2>
            <div className="space-y-3">
              {history.map((adv) => (
                <div
                  key={adv.advanceId}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
                >
                  <div>
                    <p className="font-semibold text-sm text-gray-800">{adv.advanceId}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(adv.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-orange-600">₹{adv.amount}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      adv.status === 'deducted'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {adv.status === 'deducted' ? '✅ Deducted' : '⏳ Pending'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

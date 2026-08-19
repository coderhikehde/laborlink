import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ratingAPI } from '../services/api';

const CONTRACTORS = [
  { contractorId: 'DEMO-CONT-001', name: 'Lakshmi Constructions' },
  { contractorId: 'DEMO-CONT-002', name: 'Raj Buildtech' },
  { contractorId: 'DEMO-CONT-003', name: 'Ganesh Infra' },
];

export default function AnonymousRating() {
  const navigate = useNavigate();
  const [selectedContractor, setSelectedContractor] = useState('');
  const [ratings, setRatings] = useState({ paymentTimeliness: 3, siteSafety: 3, supervisorBehavior: 3 });
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [jobId, setJobId] = useState('');
  const [error, setError] = useState('');

  const RATING_LABELS = { 1: '❌ Very Bad', 2: '😟 Bad', 3: '😐 Okay', 4: '😊 Good', 5: '🌟 Excellent' };
  const RATING_COLORS = { 1: 'bg-red-100', 2: 'bg-orange-100', 3: 'bg-yellow-100', 4: 'bg-green-100', 5: 'bg-emerald-100' };

  function RatingSlider({ label, value, onChange }) {
    return (
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <p className="font-semibold text-sm text-gray-800 mb-2">{label}</p>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map(v => (
            <button key={v} onClick={() => onChange(v)}
              className={`flex-1 py-3 rounded-xl text-lg font-bold transition ${
                value === v ? `${RATING_COLORS[v]} border-2 border-blue-500` : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
              }`}>
              {v === 1 ? '❌' : v === 2 ? '😟' : v === 3 ? '😐' : v === 4 ? '😊' : '🌟'}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-500 text-center mt-1">{RATING_LABELS[value]}</p>
      </div>
    );
  }

  async function handleSubmit() {
    if (!selectedContractor) { setError('Contractor select karein'); return; }
    setSubmitting(true); setError('');
    try {
      await ratingAPI.submitRating({
        contractorId: selectedContractor,
        jobId: jobId || undefined,
        paymentTimeliness: ratings.paymentTimeliness,
        siteSafety: ratings.siteSafety,
        supervisorBehavior: ratings.supervisorBehavior,
        comment: comment || undefined,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Rating submit nahi ho payi');
    } finally { setSubmitting(false); }
  }

  if (submitted) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-md p-6 text-center max-w-sm">
        <div className="text-6xl mb-4">⭐</div>
        <h2 className="text-2xl font-bold text-green-700 mb-2">Shukriya!</h2>
        <p className="text-gray-500 mb-1">Aapka anonymous rating submit ho gaya.</p>
        <p className="text-xs text-gray-400 mb-6">Aapka naam contractor ko nahi dikhega.</p>
        <button onClick={() => navigate('/app')}
          className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition">
          ← Wapas Jayein
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-4 pt-6 pb-8 rounded-b-3xl">
        <h1 className="text-2xl font-bold">⭐ Rate Your Contractor</h1>
        <p className="text-sm text-yellow-100 mt-1">Aapka feedback anonymous hai — contractor ko aapka naam nahi dikhega</p>
      </div>

      <div className="px-4 -mt-4 space-y-4 pb-8">
        <div className="bg-white rounded-2xl shadow-md p-5">
          <label className="block text-xs font-semibold text-gray-600 mb-1">Select Contractor *</label>
          <select value={selectedContractor} onChange={e => setSelectedContractor(e.target.value)}
            className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-yellow-500">
            <option value="">— Contractor choose karein —</option>
            {CONTRACTORS.map(c => (
              <option key={c.contractorId} value={c.contractorId}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="bg-white rounded-2xl shadow-md p-5">
          <label className="block text-xs font-semibold text-gray-600 mb-1">Job ID (Optional)</label>
          <input type="text" value={jobId} onChange={e => setJobId(e.target.value)}
            placeholder="Job ID if known" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-yellow-500" />
        </div>

        <RatingSlider label="💰 Payment Timeliness" value={ratings.paymentTimeliness}
          onChange={v => setRatings({ ...ratings, paymentTimeliness: v })} />
        <RatingSlider label="🛡️ Site Safety" value={ratings.siteSafety}
          onChange={v => setRatings({ ...ratings, siteSafety: v })} />
        <RatingSlider label="👷 Supervisor Behavior" value={ratings.supervisorBehavior}
          onChange={v => setRatings({ ...ratings, supervisorBehavior: v })} />

        <div className="bg-white rounded-2xl shadow-md p-5">
          <label className="block text-xs font-semibold text-gray-600 mb-1">Comment (Optional)</label>
          <textarea value={comment} onChange={e => setComment(e.target.value)}
            placeholder="Koi sujhav ya feedback..."
            className="w-full border-2 border-gray-200 rounded-xl p-3 h-20 resize-none focus:outline-none focus:border-yellow-500" />
        </div>

        {error && <p className="text-red-500 text-sm text-center">{error}</p>}

        <button onClick={handleSubmit} disabled={submitting || !selectedContractor}
          className="w-full bg-yellow-500 text-white py-3 rounded-xl font-bold hover:bg-yellow-600 transition disabled:opacity-50">
          {submitting ? '⏳ Submitting...' : '⭐ Submit Anonymous Rating'}
        </button>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend
);

const API = 'http://localhost:5000/api';

function StarDisplay({ rating, max = 5 }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} className={`text-lg ${i <= Math.round(rating) ? 'text-yellow-400' : 'text-gray-200'}`}>
          ★
        </span>
      ))}
      <span className="text-sm font-bold text-gray-700 ml-1">{rating?.toFixed(1)}/5</span>
    </div>
  );
}

function TrustBadge({ score }) {
  const color =
    score >= 4 ? 'bg-green-100 text-green-700 border-green-300' :
    score >= 3 ? 'bg-yellow-100 text-yellow-700 border-yellow-300' :
    'bg-red-100 text-red-700 border-red-300';

  return (
    <div className={`border-2 rounded-2xl px-4 py-2 inline-flex items-center gap-2 ${color}`}>
      <span className="text-xl">🛡️</span>
      <div>
        <p className="text-xs font-medium">Trust Score</p>
        <p className="text-xl font-bold">{score}/5</p>
      </div>
    </div>
  );
}

const IMPROVEMENT_TIPS = [
  { icon: '💰', tip: 'Payment hamesha time pe karein' },
  { icon: '⛑️', tip: 'Site pe safety equipment dein' },
  { icon: '🤝', tip: 'Supervisor training karwayein' },
  { icon: '📋', tip: 'GSTIN aur license verify karwayein' },
  { icon: '⚖️', tip: 'Disputes ka jaldi jawab dein' },
];

export default function ContractorRating({ contractorId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showBreakdown, setShowBreakdown] = useState(false);

  useEffect(() => {
    if (contractorId) fetchData();
  }, [contractorId]);

  async function fetchData() {
    try {
      const res = await axios.get(`${API}/ratings/contractor/${contractorId}`);
      setData(res.data);
    } catch (err) {
      console.error('Rating fetch error:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow p-6 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/2 mb-4" />
        <div className="h-24 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  if (!data) return null;

  const { workerRating, trustScore, trend, gstinVerified, licenseVerified } = data;
  const composite = workerRating?.composite || 0;
  const totalRatings = workerRating?.totalRatings || 0;

  // Chart data
  const chartData = {
    labels: trend?.map(t => t.month) || [],
    datasets: [{
      label: 'Average Rating',
      data: trend?.map(t => t.avg) || [],
      borderColor: '#f97316',
      backgroundColor: 'rgba(249,115,22,0.1)',
      tension: 0.4,
      fill: true,
    }],
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: 0, max: 5, ticks: { stepSize: 1 } },
    },
  };

  return (
    <div className="space-y-4">
      {/* Main Rating Card */}
      <div className="bg-white rounded-2xl shadow p-5">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-bold text-gray-800 text-lg">Aapki Rating</h2>
            <p className="text-xs text-gray-500">{totalRatings} workers ki feedback se</p>
          </div>
          <TrustBadge score={trustScore} />
        </div>

        {/* Big Rating Display */}
        <div className="text-center bg-orange-50 rounded-2xl p-5 mb-4">
          <p className="text-6xl font-bold text-orange-600 mb-2">
            {composite.toFixed(1)}
          </p>
          <StarDisplay rating={composite} />
          <p className="text-sm text-gray-500 mt-2">
            {totalRatings} ratings total
          </p>
        </div>

        {/* Breakdown Button */}
        <button
          onClick={() => setShowBreakdown(!showBreakdown)}
          className="w-full bg-gray-100 text-gray-700 py-2 rounded-xl text-sm font-semibold hover:bg-gray-200 transition"
        >
          {showBreakdown ? '▲ Band karein' : '▼ Breakdown dekhein'}
        </button>

        {/* Breakdown */}
        {showBreakdown && (
          <div className="mt-4 space-y-3">
            {[
              { label: 'Payment Timeliness', value: workerRating?.paymentTimeliness?.avg, weight: '50%' },
              { label: 'Site Safety', value: workerRating?.siteSafety?.avg, weight: '25%' },
              { label: 'Supervisor Behavior', value: workerRating?.supervisorBehavior?.avg, weight: '25%' },
            ].map(({ label, value, weight }) => (
              <div key={label}>
                <div className="flex justify-between mb-1">
                  <span className="text-sm text-gray-600">{label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">{weight}</span>
                    <span className="text-sm font-bold">{value?.toFixed(1) || 'N/A'}</span>
                  </div>
                </div>
                <div className="bg-gray-100 rounded-full h-2">
                  <div
                    className="h-2 rounded-full bg-orange-500"
                    style={{ width: `${((value || 0) / 5) * 100}%` }}
                  />
                </div>
              </div>
            ))}

            {/* Verification badges */}
            <div className="flex gap-2 mt-3">
              <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                gstinVerified
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-500'
              }`}>
                {gstinVerified ? '✅' : '❌'} GSTIN
              </span>
              <span className={`text-xs px-3 py-1 rounded-full font-medium ${
                licenseVerified
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-500'
              }`}>
                {licenseVerified ? '✅' : '❌'} License
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Trend Chart */}
      {trend && trend.length > 0 && (
        <div className="bg-white rounded-2xl shadow p-5">
          <h3 className="font-bold text-gray-800 mb-4">📈 Last 6 Months Trend</h3>
          <Line data={chartData} options={chartOptions} />
        </div>
      )}

      {/* Warnings */}
      {data.isBlacklisted && (
        <div className="bg-red-50 border-2 border-red-400 rounded-2xl p-4">
          <p className="font-bold text-red-700">🚫 Account Blacklisted</p>
          <p className="text-sm text-red-600 mt-1">
            Bahut saare upheld disputes. Support se contact karein.
          </p>
        </div>
      )}

      {data.jobPostingBlocked && !data.isBlacklisted && (
        <div className="bg-orange-50 border-2 border-orange-400 rounded-2xl p-4">
          <p className="font-bold text-orange-700">⚠️ Job Posting Blocked</p>
          <p className="text-sm text-orange-600 mt-1">
            Rating 90 din se 2.5 se kam hai. Rating improve karein.
          </p>
        </div>
      )}

      {/* Improvement Tips */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h3 className="font-bold text-gray-800 mb-3">💡 Rating Kaise Badhayein?</h3>
        <div className="space-y-2">
          {IMPROVEMENT_TIPS.map(({ icon, tip }) => (
            <div key={tip} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
              <span className="text-xl">{icon}</span>
              <p className="text-sm text-gray-700">{tip}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

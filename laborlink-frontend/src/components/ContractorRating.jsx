import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const CONTRACTOR_ID = 'DEMO-CONT-001';

function StarDisplay({ value, max = 5 }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <span
          key={i}
          className={`text-lg ${i < Math.round(value) ? 'text-yellow-400' : 'text-gray-200'}`}
        >
          ★
        </span>
      ))}
    </div>
  );
}

function RatingBar({ label, value, count }) {
  const pct = (value / 5) * 100;
  const color = value >= 4 ? 'bg-green-500' : value >= 3 ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <div className="flex items-center gap-3">
      <p className="text-xs text-gray-600 w-32 shrink-0">{label}</p>
      <div className="flex-1 bg-gray-100 rounded-full h-2">
        <div
          className={`h-2 rounded-full ${color} transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs font-bold text-gray-700 w-8 text-right">{value?.toFixed(1)}</p>
      <p className="text-xs text-gray-400 w-12">({count})</p>
    </div>
  );
}

export default function ContractorRating() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    fetchRatings();
  }, []);

  async function fetchRatings() {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/ratings/${CONTRACTOR_ID}`);
      setData(res.data);
      setReviews(res.data.recentReviews || res.data.ratings || []);
    } catch (err) {
      console.error('Ratings fetch error:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-32 bg-gray-100 rounded-2xl" />
        <div className="h-24 bg-gray-100 rounded-2xl" />
      </div>
    );
  }

  const composite = data?.composite || data?.averages?.composite || 0;
  const totalRatings = data?.totalRatings || data?.count || 0;
  const averages = data?.averages || data?.workerRating || {};

  return (
    <div className="space-y-4">

      {/* Overall Score */}
      <div className="bg-white rounded-2xl shadow p-5">
        <h3 className="font-bold text-gray-800 mb-4">⭐ Worker Ratings</h3>

        <div className="flex items-center gap-5 mb-5">
          <div className="text-center">
            <p className="text-5xl font-bold text-yellow-500">
              {composite > 0 ? composite.toFixed(1) : '—'}
            </p>
            <StarDisplay value={composite} />
            <p className="text-xs text-gray-500 mt-1">{totalRatings} ratings</p>
          </div>
          <div className="flex-1 space-y-2">
            <RatingBar
              label="Payment Timeliness"
              value={averages?.paymentTimeliness?.avg || averages?.paymentTimeliness || 0}
              count={averages?.paymentTimeliness?.count || 0}
            />
            <RatingBar
              label="Site Safety"
              value={averages?.siteSafety?.avg || averages?.siteSafety || 0}
              count={averages?.siteSafety?.count || 0}
            />
            <RatingBar
              label="Supervisor Behavior"
              value={averages?.supervisorBehavior?.avg || averages?.supervisorBehavior || 0}
              count={averages?.supervisorBehavior?.count || 0}
            />
          </div>
        </div>

        {/* Score interpretation */}
        <div className={`rounded-xl p-3 text-sm font-medium ${
          composite >= 4   ? 'bg-green-50 text-green-700' :
          composite >= 3   ? 'bg-yellow-50 text-yellow-700' :
          composite > 0    ? 'bg-red-50 text-red-700' :
          'bg-gray-50 text-gray-600'
        }`}>
          {composite >= 4   ? '🌟 Excellent — Workers love working here' :
           composite >= 3   ? '👍 Good — Room for improvement' :
           composite > 0    ? '⚠️ Needs improvement — Workers have concerns' :
           '📊 No ratings yet — Complete jobs to get rated'}
        </div>
      </div>

      {/* Recent Reviews */}
      {reviews.length > 0 && (
        <div className="bg-white rounded-2xl shadow p-5">
          <h3 className="font-bold text-gray-800 mb-3">Recent Reviews</h3>
          <div className="space-y-3">
            {reviews.slice(0, 5).map((review, i) => (
              <div key={i} className="bg-gray-50 rounded-xl p-3">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-semibold text-gray-700">
                    Worker {review.workerId?.slice(-6) || 'Anonymous'}
                  </p>
                  <StarDisplay value={review.composite || review.overall || 0} />
                </div>
                {review.comment && (
                  <p className="text-sm text-gray-600">"{review.comment}"</p>
                )}
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(review.createdAt).toLocaleDateString('en-IN')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {reviews.length === 0 && (
        <div className="bg-white rounded-2xl shadow p-5 text-center text-gray-400">
          <div className="text-4xl mb-2">⭐</div>
          <p className="font-medium">No reviews yet</p>
          <p className="text-sm">Workers rate you after job completion</p>
        </div>
      )}

      <button
        onClick={fetchRatings}
        className="w-full text-gray-500 text-sm py-2 hover:text-gray-700"
      >
        🔄 Refresh ratings
      </button>
    </div>
  );
}

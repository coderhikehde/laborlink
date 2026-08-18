import { useEffect, useState } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_BADGE = {
  paid:     { label: 'Paid ✅',     class: 'bg-green-100 text-green-700' },
  pending:  { label: 'Pending ⏳',  class: 'bg-yellow-100 text-yellow-700' },
  held:     { label: 'Held 🔒',     class: 'bg-gray-100 text-gray-700' },
  disputed: { label: 'Disputed ⚠️', class: 'bg-red-100 text-red-700' },
};

export default function WageHistory({ workerId = 'LL-KA-BLR-000002' }) {
  const [wages,    setWages]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [page,     setPage]     = useState(1);
  const [hasMore,  setHasMore]  = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [summary,  setSummary]  = useState(null);

  async function fetchWages(p = 1) {
    try {
      setLoading(true);
      const { data } = await axios.get(`${API}/api/wages/${workerId}?page=${p}&limit=10`);
      if (p === 1) {
        setWages(data.wages);
      } else {
        setWages((prev) => [...prev, ...data.wages]);
      }
      setHasMore(data.pagination.page < data.pagination.pages);
      setPage(p);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchSummary() {
    try {
      const { data } = await axios.get(`${API}/api/wages/${workerId}/earned-today`);
      setSummary(data);
    } catch (err) {
      console.error(err);
    }
  }

  useEffect(() => {
    fetchWages(1);
    fetchSummary();
  }, [workerId]);

  function toggleExpand(receiptId) {
    setExpanded((prev) => (prev === receiptId ? null : receiptId));
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="max-w-xl mx-auto">

        {/* Header */}
        <div className="bg-blue-700 text-white rounded-2xl p-5 mb-5 text-center">
          <h1 className="text-xl font-bold">Wage History</h1>
          <p className="text-blue-200 text-sm mt-1">Aapki kamai ka hisaab</p>
        </div>

        {/* Summary Card */}
        {summary && (
          <div className="bg-white rounded-2xl shadow-md p-5 mb-5">
            <p className="text-xs font-semibold text-gray-400 uppercase mb-3">This Month</p>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-2xl font-bold text-blue-700">₹{summary.totalEarned}</p>
                <p className="text-xs text-gray-500">Total Earned</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-orange-500">₹{summary.pendingAdvance}</p>
                <p className="text-xs text-gray-500">Advance Pending</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-600">₹{summary.availableForAdvance}</p>
                <p className="text-xs text-gray-500">Advance Milega</p>
              </div>
            </div>
          </div>
        )}

        {/* Wage List */}
        {loading && wages.length === 0 ? (
          <div className="text-center py-12">
            <svg className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-2" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            <p className="text-gray-500 text-sm">Loading...</p>
          </div>
        ) : wages.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-md">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-gray-500">Abhi tak koi wage record nahi hai.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {wages.map((wage) => {
              const badge   = STATUS_BADGE[wage.paymentStatus] || STATUS_BADGE.pending;
              const isOpen  = expanded === wage.receiptId;
              const date    = new Date(wage.date).toLocaleDateString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric'
              });

              return (
                <div key={wage.receiptId}
                  className="bg-white rounded-2xl shadow-sm overflow-hidden">

                  {/* Card header */}
                  <button
                    onClick={() => toggleExpand(wage.receiptId)}
                    className="w-full p-4 text-left flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-gray-800">₹{wage.netPay}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {date} · {wage.siteName || wage.siteId} · {wage.hoursWorked}hr
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${badge.class}`}>
                        {badge.label}
                      </span>
                      <span className="text-gray-400">{isOpen ? '▲' : '▼'}</span>
                    </div>
                  </button>

                  {/* Expanded breakdown */}
                  {isOpen && (
                    <div className="border-t border-gray-100 px-4 pb-4">
                      <p className="text-xs text-gray-400 font-mono mt-3 mb-2">
                        Receipt: {wage.receiptId}
                      </p>

                      <div className="space-y-1 text-sm">
                        <Row label="Mool tankhwah"  value={`₹${wage.basePay}`} />
                        <Row label="Overtime"        value={`₹${wage.overtimePay}`} />
                        <Row label="Raat ka bonus"   value={`₹${wage.nightDiff}`} />
                        <Row label="Chutti din bonus"value={`₹${wage.restDayBonus}`} />
                        <Row label="Gross"           value={`₹${wage.grossPay}`} bold />
                        <Row label="Advance kata"    value={`- ₹${wage.advanceDeducted}`} red />
                        <div className="border-t border-gray-200 mt-2 pt-2">
                          <Row label="Aapki kamai"   value={`₹${wage.netPay}`} bold big />
                        </div>
                      </div>

                      <button
                        onClick={() => window.location.href = `/app/dispute?receiptId=${wage.receiptId}`}
                        className="mt-3 w-full border border-red-300 text-red-500 py-2 rounded-xl text-sm font-medium hover:bg-red-50 transition">
                        ⚠️ Raise Dispute
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Load more */}
            {hasMore && (
              <button
                onClick={() => fetchWages(page + 1)}
                disabled={loading}
                className="w-full bg-white border border-blue-300 text-blue-600 py-3 rounded-2xl font-semibold hover:bg-blue-50 transition disabled:opacity-50">
                {loading ? 'Loading...' : 'Load More'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, bold, red, big }) {
  return (
    <div className="flex justify-between">
      <span className={`text-gray-500 ${bold ? 'font-semibold text-gray-700' : ''} ${big ? 'text-base' : ''}`}>
        {label}
      </span>
      <span className={`${bold ? 'font-bold text-gray-800' : ''} ${red ? 'text-red-500' : ''} ${big ? 'text-lg font-bold text-green-700' : ''}`}>
        {value}
      </span>
    </div>
  );
}

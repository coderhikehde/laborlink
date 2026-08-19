import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorker } from '../context/WorkerContext';
import { wageAPI } from '../services/api';
import WageReceiptCard from '../components/WageReceiptCard';
import SMSReceipt from '../components/SMSReceipt';

export default function WageHistory() {
  const { worker } = useWorker();
  const navigate = useNavigate();
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => { fetchWages(); }, [page]);

  async function fetchWages() {
    setLoading(true);
    try {
      const id = worker?.workerId || 'LL-KA-BLR-000001';
      const res = await wageAPI.getHistory(id, page);
      const data = res.data;
      const newReceipts = data.receipts || data.wages || data.records || [];
      if (page === 1) setReceipts(newReceipts);
      else setReceipts(prev => [...prev, ...newReceipts]);
      setHasMore(data.hasMore || newReceipts.length >= 20);
    } catch { if (page === 1) setReceipts([]); } finally { setLoading(false); }
  }

  function handleFileDispute(receipt) {
    navigate('/app/dispute', { state: { receipt } });
  }

  const totalEarned = receipts.reduce((sum, r) => sum + (r.netPay || r.amount || 0), 0);
  const totalPaid = receipts.filter(r => r.paymentStatus === 'paid').reduce((sum, r) => sum + (r.netPay || r.amount || 0), 0);
  const pending = totalEarned - totalPaid;

  return (
    <div className="px-4 pt-4 pb-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">💰 Wage History</h1>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-green-50 rounded-2xl p-3 text-center">
          <p className="text-xl font-bold text-green-700">₹{totalEarned}</p>
          <p className="text-xs text-green-600">Total Earned</p>
        </div>
        <div className="bg-blue-50 rounded-2xl p-3 text-center">
          <p className="text-xl font-bold text-blue-700">₹{totalPaid}</p>
          <p className="text-xs text-blue-600">Paid</p>
        </div>
        <div className="bg-orange-50 rounded-2xl p-3 text-center">
          <p className="text-xl font-bold text-orange-700">₹{pending}</p>
          <p className="text-xs text-orange-600">Pending</p>
        </div>
      </div>

      {/* List */}
      {loading && receipts.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-16 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : receipts.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">💰</div>
          <p className="font-medium">No wage records yet</p>
          <p className="text-sm mt-1">Attendance karne pe yahan dikhega</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Latest paid receipt SMS preview */}
          {receipts.find(r => r.paymentStatus === 'paid') && (
            <div className="mb-2">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">📩 SMS Receipt (latest)</p>
              <SMSReceipt
                receipt={receipts.find(r => r.paymentStatus === 'paid')}
                phone={worker?.phone || '9876543210'}
              />
            </div>
          )}
          {receipts.map((r, i) => (
            <WageReceiptCard key={r.receiptId || r._id || i} receipt={r} onFileDispute={handleFileDispute} />
          ))}
        </div>
      )}

      {hasMore && !loading && (
        <button onClick={() => setPage(p => p + 1)}
          className="w-full text-blue-600 text-sm py-3 mt-4 hover:text-blue-800 font-semibold">
          Load More →
        </button>
      )}
    </div>
  );
}

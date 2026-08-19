import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

const HOLD_REASONS = [
  'Document verification pending',
  'Attendance dispute',
  'Advance adjustment',
  'Contractor review needed',
  'Other',
];

function PaymentRow({ payment, onPay, onHold }) {
  const [showHold, setShowHold] = useState(false);
  const [holdReason, setHoldReason] = useState(HOLD_REASONS[0]);
  const [paying, setPaying] = useState(false);
  const [holding, setHolding] = useState(false);
  const [status, setStatus] = useState(payment.paymentStatus);

  async function handlePay() {
    setPaying(true);
    try {
      const res = await axios.post(`${API}/payments/pay`, {
        wageReceiptId: payment.receiptId,
        workerId: payment.workerId,
        amount: payment.netPay,
      });
      setStatus('paid');
      onPay(payment.receiptId, res.data.upiDeepLink);
      if (res.data.upiDeepLink && /Android|iPhone/i.test(navigator.userAgent)) {
        window.location.href = res.data.upiDeepLink;
      }
    } catch (err) {
      alert('Payment failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setPaying(false);
    }
  }

  async function handleHold() {
    setHolding(true);
    try {
      await axios.post(`${API}/payments/hold`, {
        wageReceiptId: payment.receiptId,
        workerId: payment.workerId,
        holdReason,
      });
      setStatus('held');
      setShowHold(false);
      onHold(payment.receiptId);
    } catch (err) {
      alert('Hold failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setHolding(false);
    }
  }

  const statusColors = {
    pending: 'bg-orange-100 text-orange-700',
    paid:    'bg-green-100 text-green-700',
    held:    'bg-red-100 text-red-700',
  };

  return (
    <div className={`bg-white rounded-2xl shadow p-4 ${status !== 'pending' ? 'opacity-70' : ''}`}>
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="font-bold text-gray-800">{payment.workerName}</p>
          <p className="text-xs text-gray-500">{payment.workerId}</p>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColors[status] || statusColors.pending}`}>
          {status === 'paid' ? '✅ Paid' : status === 'held' ? '⏸️ Held' : '⏳ Pending'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3 text-center">
        <div className="bg-gray-50 rounded-xl p-2">
          <p className="text-lg font-bold text-gray-800">{payment.hoursWorked}h</p>
          <p className="text-xs text-gray-500">Hours</p>
        </div>
        <div className="bg-blue-50 rounded-xl p-2">
          <p className="text-lg font-bold text-blue-700">₹{payment.netPay}</p>
          <p className="text-xs text-blue-500">Net Pay</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-2">
          <p className="text-xs font-medium text-gray-600 truncate">{payment.workerUPI || 'No UPI'}</p>
          <p className="text-xs text-gray-500">UPI ID</p>
        </div>
      </div>

      {status === 'pending' && (
        <div className="flex gap-2">
          <button
            onClick={handlePay}
            disabled={paying}
            className="flex-1 bg-green-500 text-white py-2 rounded-xl text-sm font-semibold hover:bg-green-600 transition disabled:opacity-50"
          >
            {paying ? '⏳ Paying...' : '💸 Pay'}
          </button>
          <button
            onClick={() => setShowHold(!showHold)}
            className="flex-1 bg-orange-100 text-orange-700 py-2 rounded-xl text-sm font-semibold hover:bg-orange-200 transition"
          >
            ⏸️ Hold
          </button>
        </div>
      )}

      {showHold && status === 'pending' && (
        <div className="mt-3">
          <select
            value={holdReason}
            onChange={e => setHoldReason(e.target.value)}
            className="w-full border-2 border-gray-200 rounded-xl p-2 text-sm mb-2 focus:outline-none focus:border-orange-400"
          >
            {HOLD_REASONS.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <button
            onClick={handleHold}
            disabled={holding}
            className="w-full bg-orange-500 text-white py-2 rounded-xl text-sm font-semibold disabled:opacity-50"
          >
            {holding ? '⏳ Holding...' : 'Confirm Hold'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function PaymentPanel({ siteId = 'DEMO-SITE-001' }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalDue, setTotalDue] = useState(0);
  const [payingAll, setPayingAll] = useState(false);
  const [lastPaidUPI, setLastPaidUPI] = useState(null);

  useEffect(() => {
    fetchPayments();
  }, [siteId]);

  async function fetchPayments() {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/payments/today/${siteId}`);
      setPayments(res.data.payments || []);
      setTotalDue(res.data.totalDue || 0);
    } catch (err) {
      console.error('Payments fetch error:', err);
    } finally {
      setLoading(false);
    }
  }

  function handlePay(receiptId, upiDeepLink) {
    setPayments(prev =>
      prev.map(p => p.receiptId === receiptId ? { ...p, paymentStatus: 'paid' } : p)
    );
    setTotalDue(prev => {
      const paid = payments.find(p => p.receiptId === receiptId);
      return prev - (paid?.netPay || 0);
    });
    if (upiDeepLink) setLastPaidUPI(upiDeepLink);
  }

  function handleHold(receiptId) {
    setPayments(prev =>
      prev.map(p => p.receiptId === receiptId ? { ...p, paymentStatus: 'held' } : p)
    );
  }

  async function handlePayAll() {
    const pending = payments.filter(p => p.paymentStatus === 'pending');
    if (pending.length === 0) return;
    setPayingAll(true);
    for (const payment of pending) {
      try {
        await axios.post(`${API}/payments/pay`, {
          wageReceiptId: payment.receiptId,
          workerId: payment.workerId,
          amount: payment.netPay,
        });
        handlePay(payment.receiptId, null);
        await new Promise(r => setTimeout(r, 300));
      } catch (err) {
        console.error('Pay all error for', payment.receiptId, err);
      }
    }
    setPayingAll(false);
  }

  if (loading) {
    return (
      <div className="space-y-3 animate-pulse">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-32 bg-gray-100 rounded-2xl" />
        ))}
      </div>
    );
  }

  const pendingPayments = payments.filter(p => p.paymentStatus === 'pending');
  const today = new Date().toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric'
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl shadow p-4">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-bold text-gray-800">💸 Today's Payments</h3>
          <p className="text-xs text-gray-500">{today}</p>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-2xl font-bold text-green-600">₹{totalDue.toLocaleString()}</p>
            <p className="text-xs text-gray-500">Total due · {pendingPayments.length} workers pending</p>
          </div>
          {pendingPayments.length > 1 && (
            <button
              onClick={handlePayAll}
              disabled={payingAll}
              className="bg-green-500 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-green-600 transition disabled:opacity-50"
            >
              {payingAll ? '⏳ Paying...' : '💸 Pay All'}
            </button>
          )}
        </div>
      </div>

      {/* UPI link result */}
      {lastPaidUPI && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 text-xs text-blue-700">
          ✅ Payment processed!
          <a href={lastPaidUPI} className="block text-blue-500 underline mt-1 truncate">
            Open UPI App →
          </a>
        </div>
      )}

      {/* Payment list */}
      {payments.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <div className="text-5xl mb-3">✅</div>
          <p className="font-medium">No pending payments today</p>
          <p className="text-sm">All workers paid or no attendance recorded</p>
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map(payment => (
            <PaymentRow
              key={payment.receiptId}
              payment={payment}
              onPay={handlePay}
              onHold={handleHold}
            />
          ))}
        </div>
      )}

      <button
        onClick={fetchPayments}
        className="w-full text-gray-500 text-sm py-2 hover:text-gray-700"
      >
        🔄 Refresh payments
      </button>
    </div>
  );
}

import { useState, useEffect } from 'react';
import axios from 'axios';
import { generateGSTInvoice } from '../utils/generateGSTInvoice';

const API = 'http://localhost:5000/api';
const SITE_ID = 'DEMO-SITE-001';
const CONTRACTOR_ID = 'DEMO-CONT-001';

const HOLD_REASONS = [
  'Documents incomplete',
  'Dispute pending',
  'Bank details missing',
  'Attendance dispute',
  'Quality issue',
];

function PaymentRow({ payment, onPay, onHold }) {
  const [showHold, setShowHold] = useState(false);
  const [holdReason, setHoldReason] = useState('');
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);

  async function handlePay() {
    setPaying(true);
    try {
      const res = await axios.post(`${API}/payments/pay`, {
        wageReceiptId: payment.wageReceiptId,
        workerId: payment.workerId,
        amount: payment.netPay,
      });
      setPaid(true);
      onPay(payment.wageReceiptId, res.data.upiDeepLink);
      if (res.data.upiDeepLink) {
        window.location.href = res.data.upiDeepLink;
      }
    } catch (err) {
      alert('Payment failed: ' + err.response?.data?.error);
    } finally {
      setPaying(false);
    }
  }

  async function handleHold() {
    if (!holdReason) return;
    try {
      await axios.post(`${API}/payments/hold`, {
        wageReceiptId: payment.wageReceiptId,
        workerId: payment.workerId,
        holdReason,
      });
      onHold(payment.wageReceiptId);
      setShowHold(false);
    } catch (err) {
      alert('Hold failed: ' + err.response?.data?.error);
    }
  }

  if (paid) {
    return (
      <div className="flex items-center gap-3 p-3 bg-green-50 rounded-xl">
        <span className="text-green-500 text-xl">✅</span>
        <span className="font-medium text-green-700">{payment.workerName}</span>
        <span className="text-green-600 font-bold ml-auto">₹{payment.netPay} Paid!</span>
      </div>
    );
  }

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <div className="flex items-center gap-3 p-3 bg-white">
        <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center text-sm font-bold text-orange-600">
          {payment.workerName.charAt(0)}
        </div>
        <div className="flex-1">
          <p className="font-semibold text-sm text-gray-800">{payment.workerName}</p>
          <p className="text-xs text-gray-500">{payment.hoursWorked?.toFixed(1)}h worked</p>
        </div>
        <p className="font-bold text-orange-600">₹{payment.netPay}</p>
        <div className="flex gap-1">
          <button
            onClick={handlePay}
            disabled={paying}
            className="bg-green-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-green-600 transition disabled:opacity-50"
          >
            {paying ? '⏳' : '💸 Pay'}
          </button>
          <button
            onClick={() => setShowHold(!showHold)}
            className="bg-yellow-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-yellow-600 transition"
          >
            ⏸ Hold
          </button>
        </div>
      </div>

      {showHold && (
        <div className="p-3 bg-yellow-50 border-t border-yellow-200">
          <select
            value={holdReason}
            onChange={(e) => setHoldReason(e.target.value)}
            className="w-full border border-gray-200 rounded-lg p-2 text-sm mb-2"
          >
            <option value="">Reason chunein...</option>
            {HOLD_REASONS.map(r => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <button
              onClick={handleHold}
              disabled={!holdReason}
              className="flex-1 bg-yellow-500 text-white py-1.5 rounded-lg text-xs font-bold disabled:opacity-50"
            >
              Confirm Hold
            </button>
            <button
              onClick={() => setShowHold(false)}
              className="px-3 bg-gray-200 text-gray-600 py-1.5 rounded-lg text-xs"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PaymentPanel() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalDue, setTotalDue] = useState(0);
  const [payingAll, setPayingAll] = useState(false);
  const [paidReceipts, setPaidReceipts] = useState([]);
  const [showInvoice, setShowInvoice] = useState(false);
  const [date, setDate] = useState('');

  useEffect(() => {
    fetchPayments();
  }, []);

  async function fetchPayments() {
    try {
      const res = await axios.get(`${API}/payments/today/${SITE_ID}`);
      setPayments(res.data.payments || []);
      setTotalDue(res.data.totalDue || 0);
      setDate(res.data.date || '');
    } catch (err) {
      console.error('Payment fetch error:', err);
    } finally {
      setLoading(false);
    }
  }

  function handlePay(receiptId, upiDeepLink) {
    setPaidReceipts(prev => [...prev, receiptId]);
    setTotalDue(prev => {
      const payment = payments.find(p => p.wageReceiptId === receiptId);
      return prev - (payment?.netPay || 0);
    });
    if (paidReceipts.length + 1 >= payments.length) {
      setShowInvoice(true);
    }
  }

  function handleHold(receiptId) {
    setPayments(prev => prev.filter(p => p.wageReceiptId !== receiptId));
  }

  async function handlePayAll() {
    setPayingAll(true);
    for (const payment of payments) {
      if (paidReceipts.includes(payment.wageReceiptId)) continue;
      try {
        await axios.post(`${API}/payments/pay`, {
          wageReceiptId: payment.wageReceiptId,
          workerId: payment.workerId,
          amount: payment.netPay,
        });
        setPaidReceipts(prev => [...prev, payment.wageReceiptId]);
        await new Promise(r => setTimeout(r, 300));
      } catch (err) {
        console.error('Pay all error:', err);
      }
    }
    setPayingAll(false);
    setShowInvoice(true);
  }

  async function handleDownloadInvoice() {
    try {
      const res = await axios.get(`${API}/payments/invoice/${SITE_ID}/${date}`);
      const invoiceNumber = `INV-${date}-${SITE_ID}`;
      generateGSTInvoice(
        { businessName: 'Demo Contractor', gstin: '29ABCDE1234F1Z5' },
        res.data.site,
        res.data.wages,
        invoiceNumber
      );
    } catch (err) {
      alert('Invoice generation failed');
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow p-6 animate-pulse">
        <div className="h-5 bg-gray-200 rounded w-1/2 mb-4" />
        {[1, 2, 3].map(i => (
          <div key={i} className="h-12 bg-gray-100 rounded-xl mb-2" />
        ))}
      </div>
    );
  }

  const pendingPayments = payments.filter(
    p => !paidReceipts.includes(p.wageReceiptId)
  );

  return (
    <div className="bg-white rounded-2xl shadow p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-bold text-gray-800">💸 Today's Payments</h2>
          <p className="text-xs text-gray-500">{date}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500">Total Due</p>
          <p className="text-xl font-bold text-orange-600">₹{totalDue}</p>
        </div>
      </div>

      {/* Payment list */}
      {pendingPayments.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          <div className="text-4xl mb-2">✅</div>
          <p className="font-medium">Sab payments ho gayi!</p>
        </div>
      ) : (
        <div className="space-y-2 mb-4">
          {pendingPayments.map(payment => (
            <PaymentRow
              key={payment.wageReceiptId}
              payment={payment}
              onPay={handlePay}
              onHold={handleHold}
            />
          ))}
        </div>
      )}

      {/* Pay All */}
      {pendingPayments.length > 1 && (
        <button
          onClick={handlePayAll}
          disabled={payingAll}
          className="w-full bg-green-500 text-white py-3 rounded-2xl font-bold hover:bg-green-600 transition disabled:opacity-50 mb-3"
        >
          {payingAll ? '⏳ Paying...' : `💸 Pay All Workers (₹${totalDue})`}
        </button>
      )}

      {/* Invoice Download */}
      {showInvoice && (
        <button
          onClick={handleDownloadInvoice}
          className="w-full bg-blue-500 text-white py-3 rounded-2xl font-bold hover:bg-blue-600 transition"
        >
          📄 Download GST Invoice
        </button>
      )}
    </div>
  );
}

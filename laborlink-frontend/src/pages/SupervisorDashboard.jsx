import { useState, useEffect } from 'react';
import { supervisorAPI, disputeAPI, paymentAPI } from '../services/api';
import GenerateOTP from '../components/GenerateOTP';
import QRDisplay from '../components/QRDisplay';
import WorkerRoster from '../components/WorkerRoster';
import DisputeInbox from '../components/DisputeInbox';
import WeatherAlert from '../components/WeatherAlert';
import AttendanceMap from '../components/AttendanceMap';
import BOCWMilestonePanel from '../components/BOCWMilestonePanel';

const TABS = [
  { key: 'roster', label: '👷 Roster' },
  { key: 'attendance', label: '📍 Attendance' },
  { key: 'payments', label: '💸 Payments' },
  { key: 'bocw', label: '🏛️ BOCW' },
  { key: 'otp', label: '🔑 OTP' },
  { key: 'qr', label: '📷 QR' },
  { key: 'disputes', label: '⚖️ Disputes' },
];

export default function SupervisorDashboard() {
  const [tab, setTab] = useState('roster');
  const [siteId] = useState('DEMO-SITE-001');
  const [payments, setPayments] = useState([]);
  const [totalDue, setTotalDue] = useState(0);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [payingAll, setPayingAll] = useState(false);

  useEffect(() => {
    if (tab === 'payments') fetchPayments();
  }, [tab]);

  async function fetchPayments() {
    setLoadingPayments(true);
    try {
      const res = await paymentAPI.getToday(siteId);
      setPayments(res.data.payments || []);
      setTotalDue(res.data.totalDue || 0);
    } catch {} finally { setLoadingPayments(false); }
  }

  async function payWorker(payment) {
    try {
      const res = await paymentAPI.pay({ wageReceiptId: payment.receiptId, workerId: payment.workerId, amount: payment.netPay });
      setPayments(prev => prev.map(p => p.receiptId === payment.receiptId ? { ...p, paymentStatus: 'paid' } : p));
      setTotalDue(prev => prev - (payment.netPay || 0));
      if (res.data.upiDeepLink && /Android|iPhone/i.test(navigator.userAgent)) {
        window.location.href = res.data.upiDeepLink;
      }
    } catch (err) { alert('Payment failed: ' + (err.response?.data?.error || err.message)); }
  }

  async function payAll() {
    const pending = payments.filter(p => p.paymentStatus === 'pending');
    setPayingAll(true);
    for (const p of pending) {
      try { await payWorker(p); await new Promise(r => setTimeout(r, 300)); } catch {}
    }
    setPayingAll(false);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white px-4 pt-6 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">👷 Supervisor Dashboard</h1>
            <p className="text-xs text-orange-200">Site: {siteId}</p>
          </div>
          <button onClick={() => { localStorage.clear(); window.location.href = '/'; }}
            className="text-xs bg-white/20 px-3 py-1.5 rounded-full">
            Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto bg-white border-b border-gray-200 px-2 gap-1 sticky top-0 z-10">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`whitespace-nowrap px-4 py-3 text-sm font-semibold transition border-b-2 ${
              tab === t.key ? 'border-orange-500 text-orange-600' : 'border-transparent text-gray-400'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4 space-y-4">
        {/* Weather */}
        <WeatherAlert siteLocation={{ lat: 12.9716, lng: 77.5946 }} />

        {/* Tab Content */}
        {tab === 'roster' && <WorkerRoster siteId={siteId} />}

        {tab === 'attendance' && (
          <div className="space-y-4">
            <AttendanceMap
              siteLocation={{ lat: 12.9716, lng: 77.5946 }}
              siteName="Demo Site"
              geofenceRadius={200}
            />
            <WorkerRoster siteId={siteId} />
          </div>
        )}

        {tab === 'payments' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl shadow-sm p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-gray-800">💸 Today's Payments</h3>
                <p className="text-xs text-gray-500">{new Date().toLocaleDateString('en-IN')}</p>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold text-green-600">₹{totalDue.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">{payments.filter(p => p.paymentStatus === 'pending').length} pending</p>
                </div>
                {payments.filter(p => p.paymentStatus === 'pending').length > 1 && (
                  <button onClick={payAll} disabled={payingAll}
                    className="bg-green-500 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-green-600 disabled:opacity-50">
                    {payingAll ? '⏳...' : '💸 Pay All'}
                  </button>
                )}
              </div>
            </div>

            {loadingPayments ? (
              <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-28 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
            ) : payments.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <div className="text-5xl mb-3">✅</div>
                <p className="font-medium">No pending payments</p>
              </div>
            ) : (
              <div className="space-y-3">
                {payments.map(p => (
                  <div key={p.receiptId} className={`bg-white rounded-2xl p-4 shadow-sm border border-gray-100 ${p.paymentStatus !== 'pending' ? 'opacity-60' : ''}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="font-bold text-gray-800">{p.workerName || p.workerId}</p>
                        <p className="text-xs text-gray-500">{p.hoursWorked || 0}h · ₹{p.netPay}</p>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                        p.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' :
                        p.paymentStatus === 'held' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {p.paymentStatus === 'paid' ? '✅ Paid' : p.paymentStatus === 'held' ? '⏸️ Held' : '⏳ Pending'}
                      </span>
                    </div>
                    {p.paymentStatus === 'pending' && (
                      <button onClick={() => payWorker(p)}
                        className="w-full bg-green-500 text-white py-2 rounded-xl text-sm font-bold hover:bg-green-600 transition">
                        💸 Pay ₹{p.netPay}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'bocw' && <BOCWMilestonePanel siteId={siteId} />}

        {tab === 'otp' && <GenerateOTP siteId={siteId} />}

        {tab === 'qr' && <QRDisplay siteId={siteId} />}

        {tab === 'disputes' && <DisputeInbox />}
      </div>
    </div>
  );
}

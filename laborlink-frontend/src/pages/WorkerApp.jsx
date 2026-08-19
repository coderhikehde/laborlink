import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorker } from '../context/WorkerContext';
import { workerAPI, wageAPI, bocwAPI, schemeAPI } from '../services/api';
import SOSButton from '../components/SOSButton';
import AttendanceSummary from '../components/AttendanceSummary';
import BOCWProgress from '../components/BOCWProgress';
import SyncStatus from '../components/SyncStatus';

export default function WorkerApp() {
  const { worker, updateWorker } = useWorker();
  const navigate = useNavigate();
  const [wageData, setWageData] = useState(null);
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    if (!worker?.workerId) {
      navigate('/app/register');
      return;
    }
    fetchDashboard();
  }, [worker]);

  async function fetchDashboard() {
    setLoading(true);
    try {
      const [wageRes, schemeRes] = await Promise.allSettled([
        wageAPI.getEarnedToday(worker.workerId),
        schemeAPI.getEligible(worker.workerId),
      ]);
      if (wageRes.status === 'fulfilled') setWageData(wageRes.value.data);
      if (schemeRes.status === 'fulfilled') setSchemes(schemeRes.value.data?.schemes || []);
    } catch {} finally {
      setLoading(false);
    }
  }

  if (!worker) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-green-500 text-white px-4 pt-6 pb-8 rounded-b-3xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-xl font-bold">
              {worker.name?.[0] || 'W'}
            </div>
            <div>
              <p className="font-bold text-lg">{worker.name || 'Worker'}</p>
              <p className="text-xs text-green-100">{worker.workerId}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SyncStatus />
            <button
              onClick={() => setShowProfile(!showProfile)}
              className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-sm hover:bg-white/30 transition"
            >
              👤
            </button>
          </div>
        </div>

        {/* Quick wage summary */}
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-2xl font-bold">₹{wageData?.todayEarned || wageData?.today || 0}</p>
              <p className="text-xs text-green-100">Today</p>
            </div>
            <div>
              <p className="text-2xl font-bold">₹{wageData?.monthEarned || wageData?.month || 0}</p>
              <p className="text-xs text-green-100">This Month</p>
            </div>
            <div>
              <p className="text-2xl font-bold">{worker.bocwDays || 0}</p>
              <p className="text-xs text-green-100">BOCW Days</p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 -mt-4 space-y-4 pb-24">
        {/* Profile Dropdown */}
        {showProfile && (
          <div className="bg-white rounded-2xl shadow-md p-4 border border-gray-100">
            <h3 className="font-bold text-gray-800 mb-3">My Profile</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Name</span><span className="font-medium">{worker.name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Phone</span><span className="font-medium">{worker.phone}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Skill</span><span className="font-medium capitalize">{worker.primarySkill || worker.skill || '—'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">District</span><span className="font-medium">{worker.district || '—'}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Site</span><span className="font-medium">{worker.currentSiteId || '—'}</span></div>
            </div>
            <div className="flex gap-2 mt-4">
              <button onClick={() => navigate('/csc')} className="flex-1 bg-blue-100 text-blue-700 py-2 rounded-xl text-sm font-semibold">Update Profile</button>
              <button onClick={() => setShowProfile(false)} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-xl text-sm font-semibold">Close</button>
            </div>
          </div>
        )}

        {/* Attendance */}
        <AttendanceSummary workerId={worker.workerId} />

        {/* Quick Actions */}
        <div>
          <h3 className="font-bold text-gray-800 mb-3">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: '📱', label: 'Missed Call\nCheck-in', path: null, action: 'missedCall' },
              { icon: '📷', label: 'QR Scan\nAttendance', path: null, action: 'qrScan' },
              { icon: '🔑', label: 'Supervisor\nOTP', path: null, action: 'otp' },
              { icon: '💰', label: 'Wage\nHistory', path: '/app/wages' },
              { icon: '⚖️', label: 'File a\nDispute', path: '/app/dispute' },
              { icon: '💳', label: 'Wage\nAdvance', path: '/app/advance' },
              { icon: '💼', label: 'Find\nJobs', path: '/app/jobs' },
              { icon: '🏆', label: 'Benefits &\nSchemes', path: '/app/benefits' },
            ].map((a, i) => (
              <button
                key={i}
                onClick={() => {
                  if (a.action === 'missedCall') handleMissedCall();
                  else if (a.action === 'qrScan') handleQRScan();
                  else if (a.action === 'otp') handleOTP();
                  else if (a.path) navigate(a.path);
                }}
                className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-left hover:shadow-md transition active:scale-95"
              >
                <span className="text-2xl block mb-2">{a.icon}</span>
                <p className="text-sm font-bold text-gray-800 whitespace-pre-line leading-tight">{a.label}</p>
              </button>
            ))}
          </div>
        </div>

        {/* BOCW Progress */}
        <BOCWProgress workerId={worker.workerId} />

        {/* Schemes */}
        {schemes.length > 0 && (
          <div>
            <h3 className="font-bold text-gray-800 mb-3">Available Schemes</h3>
            <div className="space-y-2">
              {schemes.slice(0, 3).map((s, i) => (
                <div key={i} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
                  <span className="text-2xl">{s.icon || '🏛️'}</span>
                  <div className="flex-1">
                    <p className="font-bold text-sm text-gray-800">{s.name || s.schemeName}</p>
                    <p className="text-xs text-gray-500">{s.description || s.desc}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                    s.enrolled ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {s.enrolled ? 'Enrolled' : 'Eligible'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Helpline */}
        <button
          onClick={() => navigate('/app/helpline')}
          className="w-full bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3 hover:shadow-md transition"
        >
          <span className="text-2xl">📞</span>
          <div className="text-left flex-1">
            <p className="font-bold text-sm text-gray-800">Helpline</p>
            <p className="text-xs text-gray-500">1800-XXX-XXXX — 24/7 Worker Support</p>
          </div>
          <span className="text-gray-400">→</span>
        </button>
      </div>

      <SOSButton />
    </div>
  );

  async function handleMissedCall() {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/attendance/missed-call`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workerId: worker.workerId, phone: worker.phone }),
      });
      const data = await res.json();
      alert(data.message || (data.success ? 'Haaziri darj ho gayi!' : 'Kuch galat hua'));
      fetchDashboard();
    } catch {
      alert('Network error. Try again.');
    }
  }

  function handleQRScan() {
    navigate('/app/qr-scan');
  }

  function handleOTP() {
    const otp = window.prompt('Supervisor ka 6-digit code dalein:');
    if (otp && otp.length === 6) {
      fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/supervisor/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: worker.currentSiteId || 'DEMO-SITE-001', otp, workerId: worker.workerId, verifiedBy: 'otp' }),
      }).then(r => r.json()).then(data => {
        alert(data.message || (data.success ? 'OTP verified!' : 'Invalid OTP'));
        fetchDashboard();
      }).catch(() => alert('Network error'));
    }
  }
}

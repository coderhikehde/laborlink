import { useState, useEffect } from 'react';
import { govtAPI, govtAxios } from '../services/api';
import WorkerHeatMap from '../components/WorkerHeatMap';

const TABS = [
  { key: 'overview', label: '📊 Overview' },
  { key: 'heatmap', label: '🗺️ Heat Map' },
  { key: 'bocw', label: '🏛️ BOCW' },
  { key: 'disputes', label: '⚖️ Disputes' },
  { key: 'schemes', label: '📋 Schemes' },
  { key: 'audit', label: '🔍 Audit' },
];

export default function GovtDashboard() {
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem('govt_token') || '');
  const [adminPass, setAdminPass] = useState('');

  useEffect(() => { if (token) fetchData(); }, [tab, token]);

  async function handleAdminLogin() {
    try {
      const res = await govtAxios.get('/govt/overview', {
        headers: { 'x-govt-token': adminPass.trim() },
      });
      if (res.data.success) {
        localStorage.setItem('govt_token', adminPass.trim());
        setToken(adminPass.trim());
      } else {
        alert('Wrong password');
      }
    } catch {
      alert('Wrong password');
    }
  }

  async function fetchData() {
    setLoading(true);
    try {
      let res;
      switch (tab) {
        case 'overview': res = await govtAPI.getOverview(); break;
        case 'bocw': res = await govtAPI.getBOCWFunnel(); break;
        case 'disputes': res = await govtAPI.getDisputesByContractor(); break;
        case 'schemes': res = await govtAPI.getSchemes(); break;
        case 'audit': res = await govtAPI.getAllAuditFlags(); break;
        default: res = await govtAPI.getOverview();
      }
      setData(res.data);
    } catch {} finally { setLoading(false); }
  }

  function exportCSV() {
    const token = localStorage.getItem('govt_token') || '';
    const url = `${govtAPI.exportCSV()}?token=${encodeURIComponent(token)}`;
    window.open(url, '_blank');
  }

  function exportWorkerCSV() {
    if (!data?.workers) return;
    const rows = [['Worker ID', 'Name', 'Phone', 'State', 'District', 'Skill', 'BOCW Days', 'Registered']];
    const workers = data.workers?.list || data.workers || [];
    if (Array.isArray(workers)) {
      workers.forEach(w => {
        rows.push([w.workerId, w.name, w.phone, w.state, w.district, w.primarySkill, w.bocwDays, w.createdAt]);
      });
    }
    const csv = rows.map(r => r.map(v => `"${v || ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `laborlink-workers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {!token && (
        <div className="min-h-screen flex items-center justify-center bg-gray-900 px-4">
          <div className="bg-white rounded-2xl p-8 w-full max-w-sm shadow-xl">
            <h1 className="text-2xl font-bold text-gray-800 mb-1">🏛️ Govt Admin Login</h1>
            <p className="text-sm text-gray-500 mb-6">Demo password: govtadmin2024</p>
            <input
              type="password"
              value={adminPass}
              onChange={e => setAdminPass(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAdminLogin()}
              placeholder="Admin password"
              className="w-full border-2 border-gray-200 rounded-xl p-3 mb-4 focus:outline-none focus:border-indigo-500"
            />
            <button onClick={handleAdminLogin}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition">
              Login
            </button>
            <button onClick={() => window.location.href = '/'}
              className="w-full text-gray-400 text-sm mt-4 hover:text-gray-600">
              ← Back to Home
            </button>
          </div>
        </div>
      )}
      {token && (
      <div>
      <div className="bg-gradient-to-r from-indigo-700 to-purple-600 text-white px-4 pt-6 pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">🏛️ Government Dashboard</h1>
            <p className="text-xs text-indigo-200">Construction Worker Welfare Analytics</p>
          </div>
          <div className="flex gap-2">
            <button onClick={exportCSV} className="text-xs bg-white/20 px-3 py-1.5 rounded-full hover:bg-white/30 transition">
              📥 Export
            </button>
            <button onClick={() => { localStorage.clear(); window.location.href = '/'; }}
              className="text-xs bg-white/20 px-3 py-1.5 rounded-full">
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="flex overflow-x-auto bg-white border-b border-gray-200 px-2 gap-1 sticky top-0 z-10">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`whitespace-nowrap px-4 py-3 text-sm font-semibold transition border-b-2 ${
              tab === t.key ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-400'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4">
        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-32 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
        ) : !data ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">🏛️</p>
            <p className="font-medium">No data available</p>
            <p className="text-sm mt-1">Backend chalu karein</p>
          </div>
        ) : (
          <>
            {tab === 'overview' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Total Workers', value: data.totalWorkers || data.workers?.total || 0, icon: '👷' },
                    { label: 'Active Sites', value: data.activeSites || data.sites?.active || 0, icon: '🏗️' },
                    { label: 'Wages Paid', value: `₹${(data.totalWagesPaid || data.wages?.total || 0).toLocaleString()}`, icon: '💰' },
                    { label: 'Open Disputes', value: data.openDisputes || data.disputes?.open || 0, icon: '⚖️' },
                    { label: 'BOCW Enrolled', value: data.bocwEnrolled || data.bocw?.enrolled || 0, icon: '🏛️' },
                    { label: 'SOS Incidents', value: data.sosIncidents || data.sos?.total || 0, icon: '🆘' },
                  ].map((s, i) => (
                    <div key={i} className="stat-card">
                      <div className="flex items-center gap-2 mb-1"><span>{s.icon}</span><p className="text-xs text-gray-500">{s.label}</p></div>
                      <p className="text-2xl font-bold text-gray-800">{s.value}</p>
                    </div>
                  ))}
                </div>
                <button onClick={exportWorkerCSV}
                  className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition">
                  📥 Export Worker Data (CSV)
                </button>
              </div>
            )}

            {tab === 'heatmap' && (
              <WorkerHeatMap districts={data?.districts || data?.workersByDistrict} />
            )}

            {tab === 'bocw' && (
              <div className="bg-white rounded-2xl shadow-sm p-5">
                <h3 className="font-bold text-gray-800 mb-4">BOCW Enrollment Funnel</h3>
                {['day1', 'day30', 'day60', 'day80', 'day90', 'enrolled'].map((stage, i) => {
                  const count = data?.[stage] || data?.funnel?.[stage] || 0;
                  const max = data?.day1 || data?.funnel?.day1 || 1;
                  const pct = (count / max) * 100;
                  return (
                    <div key={i} className="mb-3">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">{stage.replace('day', 'Day ')}</span>
                        <span className="font-bold">{count}</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-3">
                        <div className="h-3 rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'disputes' && (
              <div className="space-y-3">
                <h3 className="font-bold text-gray-800">Contractor Dispute Analytics</h3>
                {(data.disputes || data.contractors || data || []).map((d, i) => {
                  const total = d.totalDisputes || d.count || 0;
                  const resolved = d.resolved || 0;
                  const rate = total > 0 ? ((resolved / total) * 100).toFixed(0) : 0;
                  return (
                    <div key={i} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-sm font-bold text-red-700">
                            {total}
                          </div>
                          <div>
                            <p className="font-bold text-gray-800">{d.contractorName || d._id || `Contractor ${i+1}`}</p>
                            <p className="text-xs text-gray-500">{d.companyName || ''}</p>
                          </div>
                        </div>
                        {total >= 5 && (
                          <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full font-bold">
                            ⚠️ Blacklisted
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center text-xs">
                        <div className="bg-green-50 rounded-lg p-2"><p className="font-bold text-green-600">{resolved}</p><p className="text-gray-500">Resolved</p></div>
                        <div className="bg-yellow-50 rounded-lg p-2"><p className="font-bold text-yellow-600">{d.pending || 0}</p><p className="text-gray-500">Pending</p></div>
                        <div className="bg-red-50 rounded-lg p-2"><p className="font-bold text-red-600">{d.escalated || 0}</p><p className="text-gray-500">Escalated</p></div>
                        <div className="bg-blue-50 rounded-lg p-2"><p className="font-bold text-blue-600">{rate}%</p><p className="text-gray-500">Resolved</p></div>
                      </div>
                      {total > 0 && (
                        <div className="w-full bg-gray-100 rounded-full h-2 mt-2">
                          <div className="h-2 rounded-full bg-green-500" style={{ width: `${rate}%` }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'schemes' && (
              <div className="space-y-3">
                {(data.schemes || data.enrollment || data || []).map((s, i) => {
                  const eligible = s.eligible || s.totalEligible || 0;
                  const enrolled = s.enrolled || s.totalEnrolled || 0;
                  const gap = eligible - enrolled;
                  const pct = eligible > 0 ? (enrolled / eligible) * 100 : 0;
                  return (
                    <div key={i} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-bold text-gray-800">{s.name || s.schemeName || `Scheme ${i+1}`}</p>
                        <span className="text-xs text-gray-500">{pct.toFixed(0)}% enrolled</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2 mb-2">
                        <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>Enrolled: {enrolled}</span>
                        <span className="text-red-500">Gap: {gap}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'audit' && (
              <div className="space-y-3">
                <h3 className="font-bold text-gray-800">Ghost Worker Audit — All Contractors</h3>
                {(data?.flags || data || []).length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <div className="text-5xl mb-3">✅</div>
                    <p className="font-medium">No audit flags system-wide</p>
                  </div>
                ) : (
                  (data?.flags || data || []).map((f, i) => (
                    <div key={f.flagId || i}
                      className={`bg-white rounded-2xl p-4 shadow-sm border ${
                        f.resolved ? 'border-green-200 opacity-60' : 'border-orange-200'
                      }`}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">
                            {f.type === 'ghost_worker' ? '👻' : f.type === 'low_rating' ? '⭐' :
                             f.type === 'wage_delay' ? '💸' : f.type === 'high_disputes' ? '⚖️' : '🚩'}
                          </span>
                          <div>
                            <p className="font-bold text-sm text-gray-800">{f.typeLabel || f.type}</p>
                            <p className="text-xs text-gray-500">{f.description}</p>
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                          f.resolved ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                        }`}>
                          {f.resolved ? 'resolved' : 'open'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 mt-2">
                        <span>Contractor: {f.contractorId}</span>
                        <span>Site: {f.siteName}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'audit' && (
              <div className="space-y-3">
                <h3 className="font-bold text-gray-800">Ghost Worker Audit — All Contractors</h3>
                {(data?.flags || data || []).length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <div className="text-5xl mb-3">✅</div>
                    <p className="font-medium">No audit flags system-wide</p>
                  </div>
                ) : (
                  (data?.flags || data || []).map((f, i) => (
                    <div key={f.flagId || i}
                      className={`bg-white rounded-2xl p-4 shadow-sm border ${
                        f.resolved ? 'border-green-200 opacity-60' : 'border-orange-200'
                      }`}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">
                            {f.type === 'ghost_worker' ? '👻' : f.type === 'low_rating' ? '⭐' :
                             f.type === 'wage_delay' ? '💸' : f.type === 'high_disputes' ? '⚖️' : '🚩'}
                          </span>
                          <div>
                            <p className="font-bold text-sm text-gray-800">{f.typeLabel || f.type}</p>
                            <p className="text-xs text-gray-500">{f.description}</p>
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                          f.resolved ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                        }`}>
                          {f.resolved ? 'resolved' : 'open'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 mt-2">
                        <span>Contractor: {f.contractorId}</span>
                        <span>Site: {f.siteName}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
      </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import axios from 'axios';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import { Bar, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, PointElement, LineElement,
  Title, Tooltip, Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend
);

const API = 'http://localhost:5000/api';
const GOVT_TOKEN = 'govtadmin2024';

const axiosGovt = axios.create({
  headers: { 'x-govt-token': GOVT_TOKEN },
});

// ── Login Gate ─────────────────────────────────────────────
function LoginGate({ onLogin }) {
  const [token, setToken] = useState('');
  const [error, setError] = useState('');

  function handleLogin() {
    if (token === 'govtadmin2024') {
      sessionStorage.setItem('govtToken', token);
      onLogin();
    } else {
      setError('Invalid token');
    }
  }

  return (
    <div className="min-h-screen bg-blue-900 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">🏛️</div>
          <h1 className="text-xl font-bold text-gray-800">Government Portal</h1>
          <p className="text-sm text-gray-500">LaborLink Analytics Dashboard</p>
        </div>
        <input
          type="password"
          value={token}
          onChange={e => setToken(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLogin()}
          placeholder="Enter govt token"
          className="w-full border-2 border-gray-200 rounded-xl p-3 mb-3 focus:outline-none focus:border-blue-500"
        />
        {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
        <button
          onClick={handleLogin}
          className="w-full bg-blue-700 text-white py-3 rounded-xl font-bold hover:bg-blue-800 transition"
        >
          Login
        </button>
        <p className="text-xs text-gray-400 text-center mt-3">
          Demo token: govtadmin2024
        </p>
      </div>
    </div>
  );
}

// ── Stat Box ───────────────────────────────────────────────
function StatBox({ label, value, icon, color = 'blue' }) {
  const colors = {
    blue:   'bg-blue-50 text-blue-700 border-blue-200',
    green:  'bg-green-50 text-green-700 border-green-200',
    orange: 'bg-orange-50 text-orange-700 border-orange-200',
    red:    'bg-red-50 text-red-700 border-red-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    teal:   'bg-teal-50 text-teal-700 border-teal-200',
  };

  return (
    <div className={`border-2 rounded-2xl p-4 ${colors[color]}`}>
      <p className="text-2xl mb-1">{icon}</p>
      <p className="text-2xl font-bold">
        {typeof value === 'number' && value > 1000
          ? `₹${(value / 1000).toFixed(0)}K`
          : value}
      </p>
      <p className="text-xs font-medium opacity-80">{label}</p>
    </div>
  );
}

export default function GovtDashboard() {
  const [loggedIn, setLoggedIn] = useState(
    !!sessionStorage.getItem('govtToken')
  );
  const [overview, setOverview] = useState(null);
  const [districts, setDistricts] = useState([]);
  const [bocwFunnel, setBocwFunnel] = useState(null);
  const [contractorDisputes, setContractorDisputes] = useState([]);
  const [sites, setSites] = useState([]);
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [showMore, setShowMore] = useState(false);

  useEffect(() => {
    if (loggedIn) fetchAll();
  }, [loggedIn]);

  async function fetchAll() {
    setLoading(true);
    try {
      const [ov, dist, bocw, disputes, sitesRes, schemesRes] = await Promise.all([
        axiosGovt.get(`${API}/govt/overview`),
        axiosGovt.get(`${API}/govt/workers/by-district`),
        axiosGovt.get(`${API}/govt/bocw/funnel`),
        axiosGovt.get(`${API}/govt/disputes/by-contractor`),
        axiosGovt.get(`${API}/govt/sites/active`),
        axiosGovt.get(`${API}/govt/schemes/enrollment`),
      ]);
      setOverview(ov.data);
      setDistricts(dist.data.data || []);
      setBocwFunnel(bocw.data);
      setContractorDisputes(disputes.data.data || []);
      setSites(sitesRes.data.sites || []);
      setSchemes(schemesRes.data.schemes || []);
      setLastUpdated(new Date().toLocaleTimeString('en-IN'));
    } catch (err) {
      console.error('Govt dashboard error:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleExportCSV() {
    window.open(`${API}/govt/export/csv`, '_blank');
  }

  if (!loggedIn) return <LoginGate onLogin={() => setLoggedIn(true)} />;

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-blue-900 px-4 py-4">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div>
            <h1 className="font-bold text-white text-lg">🏛️ Govt Analytics</h1>
            <p className="text-xs text-blue-300">
              Read Only | Last updated: {lastUpdated || 'Loading...'}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={fetchAll}
              className="bg-blue-700 text-white text-xs px-3 py-2 rounded-lg hover:bg-blue-600"
            >
              🔄 Refresh
            </button>
            <button
              onClick={handleExportCSV}
              className="bg-green-600 text-white text-xs px-3 py-2 rounded-lg hover:bg-green-500"
            >
              📥 Export CSV
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div className="text-5xl mb-4 animate-spin">🏛️</div>
            <p className="text-gray-500">Loading analytics...</p>
          </div>
        </div>
      ) : (
        <div className="p-4 max-w-4xl mx-auto space-y-6">

          {/* Panel 1 — Overview */}
          <div>
            <h2 className="font-bold text-gray-700 mb-3">📊 Overview</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <StatBox label="Total Workers"      value={overview?.totalWorkers || 0}           icon="👷" color="blue" />
              <StatBox label="Active Sites"        value={overview?.activeSites || 0}            icon="🏗️" color="green" />
              <StatBox label="Active Contractors"  value={overview?.activeContractors || 0}      icon="🏢" color="purple" />
              <StatBox label="Wages Processed"     value={overview?.totalWagesProcessed || 0}    icon="💰" color="teal" />
              <StatBox label="Disputes Filed"      value={overview?.disputesFiled || 0}          icon="⚖️" color="orange" />
              <StatBox label="Govt Escalated"      value={overview?.disputesGovtEscalated || 0} icon="🏛️" color="red" />
            </div>
          </div>

          {/* Panel 2 — BOCW Funnel */}
          {bocwFunnel && (
            <div className="bg-white rounded-2xl shadow p-5">
              <h2 className="font-bold text-gray-800 mb-2">📅 BOCW Funnel</h2>
              <div className="flex gap-4 mb-4">
                <div className="flex-1 bg-blue-50 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-blue-700">{bocwFunnel.totalEligible}</p>
                  <p className="text-xs text-blue-600">Eligible (≥90 days)</p>
                </div>
                <div className="flex-1 bg-green-50 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-green-700">{bocwFunnel.totalEnrolled}</p>
                  <p className="text-xs text-green-600">Enrolled</p>
                </div>
                <div className="flex-1 bg-orange-50 rounded-xl p-3 text-center">
                  <p className="text-2xl font-bold text-orange-700">{bocwFunnel.conversionRate}%</p>
                  <p className="text-xs text-orange-600">Conversion</p>
                </div>
              </div>

              {/* Progress bar */}
              <div className="bg-gray-100 rounded-full h-4 mb-2">
                <div
                  className="h-4 rounded-full bg-green-500 transition-all"
                  style={{ width: `${bocwFunnel.conversionRate}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 text-center">
                LaborLink target: 40%+ with proactive alerts
              </p>

              {/* BOCW Chart */}
              {bocwFunnel.trend?.length > 0 && (
                <div className="mt-4">
                  <Line
                    data={{
                      labels: bocwFunnel.trend.map(t => `${t._id.month}/${t._id.year}`),
                      datasets: [{
                        label: 'BOCW Eligible Workers',
                        data: bocwFunnel.trend.map(t => t.eligible),
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59,130,246,0.1)',
                        tension: 0.4,
                        fill: true,
                      }],
                    }}
                    options={{
                      responsive: true,
                      plugins: { legend: { display: false } },
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Panel 3 — Workers by District */}
          <div className="bg-white rounded-2xl shadow p-5">
            <h2 className="font-bold text-gray-800 mb-3">🗺️ Workers by District</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="text-left p-2 text-xs text-gray-500">District</th>
                    <th className="text-left p-2 text-xs text-gray-500">State</th>
                    <th className="text-right p-2 text-xs text-gray-500">Workers</th>
                    <th className="text-right p-2 text-xs text-gray-500">Eligible</th>
                    <th className="text-right p-2 text-xs text-gray-500">Enrolled</th>
                    <th className="text-right p-2 text-xs text-gray-500">Gap</th>
                  </tr>
                </thead>
                <tbody>
                  {(showMore ? districts : districts.slice(0, 10)).map((d, i) => {
                    const gap = d.bocwEligible - d.bocwEnrolled;
                    const gapColor =
                      gap > 1000 ? 'text-red-600 font-bold' :
                      gap > 500  ? 'text-yellow-600' :
                      'text-green-600';
                    return (
                      <tr key={i} className="border-t border-gray-100">
                        <td className="p-2">{d._id?.district || 'Unknown'}</td>
                        <td className="p-2 text-gray-500">{d._id?.state || 'Unknown'}</td>
                        <td className="p-2 text-right">{d.count}</td>
                        <td className="p-2 text-right text-blue-600">{d.bocwEligible}</td>
                        <td className="p-2 text-right text-green-600">{d.bocwEnrolled}</td>
                        <td className={`p-2 text-right ${gapColor}`}>{gap}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {districts.length > 10 && (
              <button
                onClick={() => setShowMore(!showMore)}
                className="mt-3 w-full text-blue-600 text-sm font-medium"
              >
                {showMore ? '▲ Show Less' : `▼ Load More (${districts.length - 10} more)`}
              </button>
            )}
          </div>

          {/* Panel 4 — Contractor Disputes */}
          <div className="bg-white rounded-2xl shadow p-5">
            <h2 className="font-bold text-gray-800 mb-3">⚖️ Contractor Dispute Analytics</h2>
            <div className="space-y-2">
              {contractorDisputes.slice(0, 10).map((c, i) => (
                <div
                  key={i}
                  className={`flex items-center gap-3 p-3 rounded-xl ${
                    c.isBlacklisted ? 'bg-red-50' : 'bg-gray-50'
                  }`}
                >
                  <div className="flex-1">
                    <p className={`font-medium text-sm ${c.isBlacklisted ? 'text-red-700' : 'text-gray-800'}`}>
                      {c.isBlacklisted ? '🚫 ' : ''}{c.businessName}
                    </p>
                    <p className="text-xs text-gray-500">{c.contractorId}</p>
                  </div>
                  <div className="text-right text-xs space-y-0.5">
                    <p className="text-gray-600">Total: {c.total}</p>
                    <p className="text-orange-600">Upheld: {c.upheld}</p>
                    {c.govtEscalated > 0 && (
                      <p className="text-red-600 font-bold">⚠️ Govt: {c.govtEscalated}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Panel 5 — Sites Map */}
          {sites.length > 0 && (
            <div className="bg-white rounded-2xl shadow p-5">
              <h2 className="font-bold text-gray-800 mb-3">🗺️ Active Sites Map</h2>
              <div className="rounded-xl overflow-hidden" style={{ height: '300px' }}>
                <MapContainer
                  center={[20.5937, 78.9629]}
                  zoom={5}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {sites.map(site => (
                    site.gpsCoordinates?.lat && (
                      <CircleMarker
                        key={site.siteId}
                        center={[site.gpsCoordinates.lat, site.gpsCoordinates.lng]}
                        radius={8}
                        fillColor={site.hasAuditFlags ? '#ef4444' : '#22c55e'}
                        color={site.hasAuditFlags ? '#dc2626' : '#16a34a'}
                        fillOpacity={0.8}
                      >
                        <Popup>
                          <div>
                            <p className="font-bold">{site.name}</p>
                            <p className="text-xs">{site.district}, {site.state}</p>
                            <p className="text-xs">Workers: {site.workerCount}</p>
                            {site.hasAuditFlags && (
                              <p className="text-xs text-red-600">⚠️ Has audit flags</p>
                            )}
                          </div>
                        </Popup>
                      </CircleMarker>
                    )
                  ))}
                </MapContainer>
              </div>
              <div className="flex gap-4 mt-2 text-xs text-gray-500">
                <span>🟢 Compliant site</span>
                <span>🔴 Has audit flags</span>
              </div>
            </div>
          )}

          {/* Panel 6 — Scheme Enrollment */}
          <div className="bg-white rounded-2xl shadow p-5">
            <h2 className="font-bold text-gray-800 mb-3">📋 Scheme Enrollment</h2>
            <div className="space-y-4">
              {schemes.map(scheme => {
                const pct = scheme.eligible > 0
                  ? Math.round((scheme.enrolled / scheme.eligible) * 100)
                  : 0;
                const barColor =
                  pct > 50 ? 'bg-green-500' :
                  pct > 20 ? 'bg-yellow-500' :
                  'bg-red-500';

                return (
                  <div key={scheme.scheme}>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">{scheme.scheme}</span>
                      <span className="text-xs text-gray-500">
                        {scheme.enrolled} / {scheme.eligible} ({pct}%)
                      </span>
                    </div>
                    <div className="bg-gray-100 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${barColor} transition-all`}
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs 
cat > /Users/jashverma/laborlink/laborlink-frontend/src/pages/DemoControl.jsx << 'EOF'
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';

const API = 'http://localhost:5000/api';
const DEMO_PASSWORD = 'laborlink2024';

const WORKERS = [
  { id: 'LL-KA-BLR-000001', name: 'Ramesh Kumar' },
  { id: 'LL-KA-BLR-000002', name: 'Priya Sundaram' },
  { id: 'LL-KA-BLR-000004', name: 'Arun Singh' },
];

function ActionButton({ label, onClick, color = 'orange', loading, result }) {
  const colors = {
    orange: 'bg-orange-500 hover:bg-orange-600',
    green:  'bg-green-500 hover:bg-green-600',
    blue:   'bg-blue-500 hover:bg-blue-600',
    red:    'bg-red-600 hover:bg-red-700',
    purple: 'bg-purple-500 hover:bg-purple-600',
    gray:   'bg-gray-600 hover:bg-gray-700',
  };

  return (
    <div className="mb-2">
      <button
        onClick={onClick}
        disabled={loading}
        className={`w-full ${colors[color]} text-white py-3 rounded-xl font-semibold text-sm transition disabled:opacity-50`}
      >
        {loading ? '⏳ Running...' : label}
      </button>
      {result && (
        <div className={`mt-1 p-2 rounded-lg text-xs ${
          result.startsWith('✅') ? 'bg-green-50 text-green-700' :
          result.startsWith('❌') ? 'bg-red-50 text-red-700' :
          'bg-blue-50 text-blue-700'
        }`}>
          {result}
        </div>
      )}
    </div>
  );
}

export default function DemoControl() {
  const [password, setPassword] = useState('');
  const [loggedIn, setLoggedIn] = useState(
    sessionStorage.getItem('demoAuth') === 'true'
  );
  const [selectedWorker, setSelectedWorker] = useState(WORKERS[0].id);
  const [loading, setLoading] = useState({});
  const [results, setResults] = useState({});
  const [logs, setLogs] = useState([]);
  const [sosActions, setSOSActions] = useState([]);
  const logsEndRef = useRef(null);

  useEffect(() => {
    if (!loggedIn) return;
    const socket = io('http://localhost:5000');
    socket.on('demo:action', (data) => {
      addLog(`📡 ${data.action}: ${data.result}`);
    });
    return () => socket.disconnect();
  }, [loggedIn]);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  function addLog(message) {
    const time = new Date().toLocaleTimeString('en-IN');
    setLogs(prev => [...prev, `[${time}] ${message}`]);
  }

  function setLoading1(key, val) { setLoading(p => ({ ...p, [key]: val })); }
  function setResult(key, val)   { setResults(p => ({ ...p, [key]: val })); }

  async function run(key, fn) {
    setLoading1(key, true);
    setResult(key, '');
    try {
      const result = await fn();
      setResult(key, `✅ ${result}`);
      addLog(`✅ ${key}: ${result}`);
    } catch (err) {
      const msg = err.response?.data?.error || err.message;
      setResult(key, `❌ ${msg}`);
      addLog(`❌ ${key}: ${msg}`);
    } finally {
      setLoading1(key, false);
    }
  }

  // ── Demo Actions ──────────────────────────────────────
  async function simulateMissedCall() {
    const res = await axios.post(`${API}/demo/simulate-missed-call`,
      { workerId: selectedWorker },
      { headers: { 'x-demo-password': DEMO_PASSWORD } }
    );
    return `${res.data.message} | ${res.data.attendance?.status}`;
  }

  async function triggerBOCW90() {
    const res = await axios.post(`${API}/demo/trigger-bocw-90`,
      { workerId: selectedWorker },
      { headers: { 'x-demo-password': DEMO_PASSWORD } }
    );
    // Read aloud using Web Speech API
    if (window.speechSynthesis) {
      const script =
        `Badhai ho! 90 din pura! ` +
        `Ab aapko milega: Do lakh rupaye ka accident insurance. ` +
        `Family health card. Bachhon ki scholarship. ` +
        `Do hazaar rupaye ka tool allowance. ` +
        `Kal CSC jaiye.`;
      const utterance = new SpeechSynthesisUtterance(script);
      utterance.lang = 'hi-IN';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
    return `Day ${res.data.bocwDays} triggered! IVR playing...`;
  }

  async function createDispute() {
    const wages = await axios.get(`${API}/wages/LL-KA-BLR-000002`);
    const receipts = wages.data.wages || wages.data || [];
    if (receipts.length === 0) throw new Error('No receipts found');
    const receiptId = receipts[0].receiptId;
    const res = await axios.post(`${API}/disputes/create`, {
      receiptId,
      workerId: 'LL-KA-BLR-000002',
      reason: 'wrong_amount',
      anonymous: false,
    });
    return `Dispute ${res.data.disputeId} created`;
  }

  async function advanceClock(level) {
    const disputes = await axios.get(`${API}/disputes/worker/LL-KA-BLR-000002`);
    const dispute = disputes.data.disputes?.[0];
    if (!dispute) throw new Error('No dispute found');
    const res = await axios.post(`${API}/disputes/demo/advance-clock`,
      { disputeId: dispute.disputeId }
    );
    return `Escalated! New status: ${res.data?.message || 'Updated'}`;
  }

  async function triggerSOS() {
    setSOSActions([]);
    const actions = [
      '📱 SMS to Emergency Contact 1',
      '📱 SMS to Emergency Contact 2',
      '📱 SMS to Project Manager',
      '📡 Socket.io alert to Supervisor',
      '📱 Confirmation SMS to Worker',
    ];

    const res = await axios.post(`${API}/sos/trigger`, {
      workerId: selectedWorker,
      triggerMethod: 'manual_button',
    });

    // Animate actions one by one
    for (let i = 0; i < actions.length; i++) {
      await new Promise(r => setTimeout(r, 500));
      setSOSActions(prev => [...prev, `✅ ${actions[i]}`]);
    }

    return `SOS triggered! Incident: ${res.data.incidentId}`;
  }

  async function runSchemes() {
    const res = await axios.post(`${API}/schemes/run-check`);
    return `${res.data.nudgedCount} workers nudged`;
  }

  async function resetDemo() {
    if (!confirm('Are you sure? This will reset ALL demo data!')) return;
    const res = await axios.post(`${API}/demo/reset`,
      {},
      { headers: { 'x-demo-password': DEMO_PASSWORD } }
    );
    return res.data.message || 'Demo reset complete!';
  }

  // ── Login Gate ─────────────────────────────────────────
  if (!loggedIn) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm">
          <div className="text-center mb-6">
            <div className="text-5xl mb-3">🎮</div>
            <h1 className="text-xl font-bold">Demo Control Panel</h1>
            <p className="text-sm text-gray-500">LaborLink Hackathon Demo</p>
          </div>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && password === DEMO_PASSWORD) {
                sessionStorage.setItem('demoAuth', 'true');
                setLoggedIn(true);
              }
            }}
            placeholder="Enter demo password"
            className="w-full border-2 border-gray-200 rounded-xl p-3 mb-3 focus:outline-none focus:border-orange-400"
          />
          <button
            onClick={() => {
              if (password === DEMO_PASSWORD) {
                sessionStorage.setItem('demoAuth', 'true');
                setLoggedIn(true);
              }
            }}
            className="w-full bg-orange-500 text-white py-3 rounded-xl font-bold"
          >
            Enter
          </button>
          <p className="text-xs text-gray-400 text-center mt-2">
            Password: laborlink2024
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <div className="bg-gray-800 px-4 py-4 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-lg">🎮 Demo Control Panel</h1>
          <p className="text-xs text-gray-400">LaborLink Hackathon Demo</p>
        </div>
        <span className="bg-green-500 text-white text-xs px-3 py-1 rounded-full animate-pulse">
          ● Live
        </span>
      </div>

      <div className="flex flex-col lg:flex-row">
        {/* Left — Controls */}
        <div className="flex-1 p-4 space-y-4 overflow-y-auto">

          {/* Worker Selector */}
          <div className="bg-gray-800 rounded-2xl p-4">
            <p className="text-xs text-gray-400 mb-2 font-semibold">SELECT WORKER</p>
            <select
              value={selectedWorker}
              onChange={e => setSelectedWorker(e.target.value)}
              className="w-full bg-gray-700 text-white rounded-xl p-3 text-sm"
            >
              {WORKERS.map(w => (
                <option key={w.id} value={w.id}>{w.name} ({w.id})</option>
              ))}
            </select>
          </div>

          {/* Section 1 — Attendance */}
          <div className="bg-gray-800 rounded-2xl p-4">
            <p className="text-xs text-gray-400 mb-3 font-semibold uppercase">
              📱 Attendance
            </p>
            <ActionButton
              label="🟢 Simulate Missed Call (Check-IN / Check-OUT)"
              color="green"
              loading={loading.missed_call}
              result={results.missed_call}
              onClick={() => run('missed_call', simulateMissedCall)}
            />
          </div>

          {/* Section 2 — BOCW */}
          <div className="bg-gray-800 rounded-2xl p-4">
            <p className="text-xs text-gray-400 mb-3 font-semibold uppercase">
              🏗️ BOCW
            </p>
            <ActionButton
              label="🏆 Trigger BOCW Day 90 (+ IVR Audio)"
              color="blue"
              loading={loading.bocw90}
              result={results.bocw90}
              onClick={() => run('bocw90', triggerBOCW90)}
            />
          </div>

          {/* Section 3 — Disputes */}
          <div className="bg-gray-800 rounded-2xl p-4">
            <p className="text-xs text-gray-400 mb-3 font-semibold uppercase">
              ⚖️ Disputes
            </p>
            <ActionButton
              label="⚠️ Create Dispute (Priya's Receipt)"
              color="orange"
              loading={loading.create_dispute}
              result={results.create_dispute}
              onClick={() => run('create_dispute', createDispute)}
            />
            <ActionButton
              label="⏩ Fast-Forward → Supervisor"
              color="purple"
              loading={loading.advance1}
              result={results.advance1}
              onClick={() => run('advance1', () => advanceClock('supervisor'))}
            />
            <ActionButton
              label="⏩⏩ Fast-Forward → Manager"
              color="purple"
              loading={loading.advance2}
              result={results.advance2}
              onClick={() => run('advance2', () => advanceClock('manager'))}
            />
            <ActionButton
              label="⏩⏩⏩ Fast-Forward → Government"
              color="purple"
              loading={loading.advance3}
              result={results.advance3}
              onClick={() => run('advance3', () => advanceClock('govt'))}
            />
          </div>

          {/* Section 4 — SOS */}
          <div className="bg-gray-800 rounded-2xl p-4">
            <p className="text-xs text-gray-400 mb-3 font-semibold uppercase">
              🚨 SOS Emergency
            </p>
            <ActionButton
              label="🚨 Trigger SOS (5 Actions Animated)"
              color="red"
              loading={loading.sos}
              result={results.sos}
              onClick={() => run('sos', triggerSOS)}
            />
            {sosActions.length > 0 && (
              <div className="mt-2 space-y-1">
                {sosActions.map((action, i) => (
                  <div key={i} className="text-xs text-green-400 flex items-center gap-2">
                    <span>{action}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 5 — Schemes */}
          <div className="bg-gray-800 rounded-2xl p-4">
            <p className="text-xs text-gray-400 mb-3 font-semibold uppercase">
              📋 Schemes
            </p>
            <ActionButton
              label="📋 Run Scheme Match"
              color="blue"
              loading={loading.schemes}
              result={results.schemes}
              onClick={() => run('schemes', runSchemes)}
            />
          </div>

          {/* Section 6 — Reset */}
          <div className="bg-gray-800 rounded-2xl p-4">
            <p className="text-xs text-gray-400 mb-3 font-semibold uppercase">
              🔄 Reset
            </p>
            <ActionButton
              label="🔄 Reset ALL Demo Data to Baseline"
              color="gray"
              loading={loading.reset}
              result={results.reset}
              onClick={() => run('reset', resetDemo)}
            />
          </div>
        </div>

        {/* Right — Live Activity Log */}
        <div className="lg:w-80 p-4">
          <div className="bg-gray-800 rounded-2xl p-4 lg:sticky lg:top-4">
            <p className="text-xs text-gray-400 mb-3 font-semibold uppercase flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              Live Activity Log
            </p>
            <div className="bg-black rounded-xl p-3 h-96 overflow-y-auto font-mono text-xs space-y-1">
              {logs.length === 0 && (
                <p className="text-gray-500">Waiting for actions...</p>
              )}
              {logs.map((log, i) => (
                <div
                  key={i}
                  className={
                    log.includes('✅') ? 'text-green-400' :
                    log.includes('❌') ? 'text-red-400' :
                    'text-gray-300'
                  }
                >
                  {log}
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
            <button
              onClick={() => setLogs([])}
              className="mt-2 w-full text-gray-500 text-xs py-1 hover:text-gray-300"
            >
              Clear Log
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useContractor } from '../context/ContractorContext';
import { contractorAPI, ratingAPI, govtAPI } from '../services/api';
import PostJob from '../components/PostJob';
import PaymentPanel from '../components/PaymentPanel';
import ContractorRating from '../components/ContractorRating';
import AuditFlagsView from '../components/AuditFlagsView';

const TABS = [
  { key: 'stats', label: '📊 Stats' },
  { key: 'post', label: '📋 Post Job' },
  { key: 'payments', label: '💸 Payments' },
  { key: 'ratings', label: '⭐ Ratings' },
  { key: 'audit', label: '🔍 Audit' },
  { key: 'gst', label: '📄 GST' },
];

export default function ContractorPortal() {
  const { contractor, token } = useContractor();
  const [tab, setTab] = useState('stats');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState([]);

  const contractorId = contractor?.contractorId || contractor?._id || 'DEMO-CONT-001';

  useEffect(() => { fetchDashboard(); fetchLeaderboard(); }, []);

  async function fetchDashboard() {
    setLoading(true);
    try {
      const res = await contractorAPI.getDashboard(contractorId);
      setDashboard(res.data);
    } catch {} finally { setLoading(false); }
  }

  async function fetchLeaderboard() {
    try {
      const res = await ratingAPI.leaderboard?.() || { data: { contractors: [] } };
      setLeaderboard(res.data?.contractors || []);
    } catch {}
  }

  function getTrustScoreColor(score) {
    if (score >= 4) return 'text-green-600 bg-green-50';
    if (score >= 3) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  }

  function getTrustScoreLabel(score) {
    if (score >= 4.5) return '🏆 Excellent';
    if (score >= 4) return '🌟 Very Good';
    if (score >= 3) return '👍 Good';
    if (score >= 2.5) return '⚠️ Needs Improvement';
    return '🚫 At Risk — Blacklisting Possible';
  }

  if (!token) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <p className="text-4xl mb-3">🏗️</p>
        <p className="text-gray-600 mb-4">Login required</p>
        <button onClick={() => window.location.href = '/contractor/login'} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold">Login</button>
      </div>
    </div>
  );

  const trustScore = dashboard?.trustScore || 3.5;
  const isBlacklisted = dashboard?.isBlacklisted || trustScore < 1;
  const canPostJobs = trustScore >= 2.5 && !isBlacklisted;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with Trust Score */}
      <div className="bg-gradient-to-r from-purple-600 to-violet-500 text-white px-4 pt-6 pb-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-bold">{contractor?.companyName || 'Contractor Portal'}</h1>
            <p className="text-xs text-purple-200">{contractorId}</p>
          </div>
          <button onClick={() => { localStorage.clear(); window.location.href = '/contractor/login'; }}
            className="text-xs bg-white/20 px-3 py-1.5 rounded-full">Logout</button>
        </div>

        {/* Trust Score Banner */}
        <div className={`rounded-2xl p-4 ${getTrustScoreColor(trustScore)} border border-white/20`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs opacity-80">Trust Score</p>
              <p className="text-3xl font-black">{trustScore.toFixed(1)}/5</p>
              <p className="text-xs font-semibold">{getTrustScoreLabel(trustScore)}</p>
            </div>
            <div className="text-right">
              {isBlacklisted && (
                <div className="bg-red-500 text-white text-xs px-3 py-1 rounded-full font-bold mb-1">
                  ⛔ BLACKLISTED
                </div>
              )}
              {!canPostJobs && !isBlacklisted && (
                <div className="bg-yellow-500 text-white text-xs px-3 py-1 rounded-full font-bold mb-1">
                  ⚠️ Job Posting Blocked
                </div>
              )}
              {canPostJobs && (
                <div className="bg-green-500 text-white text-xs px-3 py-1 rounded-full font-bold mb-1">
                  ✅ Can Post Jobs
                </div>
              )}
            </div>
          </div>

          {/* Enforcement Info */}
          <div className="mt-2 text-xs opacity-80 space-y-0.5">
            <p>• Trust Score {'<'} 2.5 → Job posting blocked</p>
            <p>• 5+ upheld disputes → Automatic blacklist</p>
            <p>• GSTIN verified → +0.5 trust bonus</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto bg-white border-b border-gray-200 px-2 gap-1 sticky top-0 z-10">
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`whitespace-nowrap px-4 py-3 text-sm font-semibold transition border-b-2 ${
              tab === t.key ? 'border-purple-600 text-purple-700' : 'border-transparent text-gray-400'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4">
        {tab === 'stats' && (
          <div className="space-y-4">
            {loading ? (
              <div className="grid grid-cols-2 gap-3">{[1,2,3,4].map(i => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />)}</div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Active Sites', value: dashboard?.activeSites || 0, color: 'blue' },
                    { label: 'Workers', value: dashboard?.totalWorkers || 0, color: 'green' },
                    { label: 'Projects Done', value: dashboard?.completedProjects || 0, color: 'purple' },
                    { label: 'Open Disputes', value: dashboard?.openDisputes || 0, color: dashboard?.openDisputes > 3 ? 'red' : 'orange' },
                  ].map((s, i) => (
                    <div key={i} className="stat-card">
                      <p className="text-2xl font-bold text-gray-800">{s.value}</p>
                      <p className="text-xs text-gray-500">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Blacklist Warning */}
                {(dashboard?.openDisputes >= 5 || isBlacklisted) && (
                  <div className="bg-red-50 rounded-2xl p-4 border border-red-200">
                    <p className="font-bold text-red-800 text-sm">⚠️ Compliance Warning</p>
                    <p className="text-xs text-red-600 mt-1">
                      {isBlacklisted
                        ? 'Your account has been blacklisted due to multiple upheld disputes. Job posting is disabled.'
                        : `${dashboard?.openDisputes || 0} open disputes. 5+ upheld disputes triggers automatic blacklisting.`}
                    </p>
                  </div>
                )}

                {dashboard?.recentActivity && (
                  <div className="bg-white rounded-2xl shadow-sm p-4">
                    <h3 className="font-bold text-gray-800 mb-3">Recent Activity</h3>
                    <div className="space-y-2">
                      {dashboard.recentActivity.map((a, i) => (
                        <div key={i} className="text-sm text-gray-600 flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-blue-500" />
                          {a.message || a.description || JSON.stringify(a)}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === 'post' && (
          <div>
            {!canPostJobs && (
              <div className="bg-red-50 rounded-2xl p-4 border border-red-200 mb-4">
                <p className="font-bold text-red-800 text-sm">⛔ Job Posting Blocked</p>
                <p className="text-xs text-red-600 mt-1">
                  Your trust score ({trustScore.toFixed(1)}) is below 2.5. Improve your ratings and resolve disputes to unblock.
                </p>
              </div>
            )}
            <PostJob />
          </div>
        )}

        {tab === 'payments' && <PaymentPanel />}
        {tab === 'ratings' && <ContractorRating />}
        {tab === 'audit' && <AuditFlagsView contractorId={contractorId} />}

        {tab === 'gst' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl shadow-sm p-5">
              <h3 className="font-bold text-gray-800 mb-3">📄 GST Compliance</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">GSTIN</span><span className="font-medium font-mono">{contractor?.gstin || 'Not verified'}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">HSN Code</span><span className="font-medium">9985 (Construction Services)</span></div>
                <div className="flex justify-between"><span className="text-gray-500">GST Rate</span><span className="font-medium">18%</span></div>
              </div>
            </div>

            <button onClick={() => {
              import('../utils/generateGSTInvoice').then(({ generateGSTInvoice }) => {
                const invoice = generateGSTInvoice({
                  contractorName: contractor?.companyName || 'Demo Contractor',
                  gstin: contractor?.gstin || '29ABCDE1234F1Z5',
                  siteName: 'Demo Construction Site',
                  invoiceDate: new Date().toISOString(),
                  items: [{ description: 'Construction Services (HSN 9985)', amount: 100000, gst: 18000 }],
                });
                alert('GST Invoice generated! (Demo)');
              }).catch(() => alert('GST invoice module not found'));
            }}
              className="w-full bg-purple-600 text-white py-3 rounded-xl font-bold hover:bg-purple-700 transition">
              📄 Generate GST Invoice
            </button>

            <button onClick={() => window.open(govtAPI.exportCSV?.() || '/api/govt/export/csv', '_blank')}
              className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition">
              📥 Export Payment Reports
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

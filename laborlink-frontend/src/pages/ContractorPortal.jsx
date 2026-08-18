import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import PaymentPanel from '../components/PaymentPanel';
import PostJob from '../components/PostJob';
import AuditFlagsView from '../components/AuditFlagsView';
import ContractorRating from '../components/ContractorRating';

const API = 'http://localhost:5000/api';
const CONTRACTOR_ID = 'DEMO-CONT-001';

const TABS = [
  { id: 'dashboard', label: '📊 Dashboard' },
  { id: 'post_job',  label: '📋 Post Job' },
  { id: 'payments',  label: '💸 Payments' },
  { id: 'rating',    label: '⭐ Rating' },
  { id: 'audit',     label: '👻 Audit' },
];

function DashboardTab({ data }) {
  if (!data) return null;
  return (
    <div className="space-y-4">
      {/* Business header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-2xl p-5 text-white">
        <p className="text-sm opacity-80 mb-1">Business</p>
        <h2 className="text-2xl font-bold mb-3">{data.businessName || 'Demo Contractor'}</h2>
        <div className="flex gap-4">
          <div>
            <p className="text-xs opacity-75">Trust Score</p>
            <p className="text-xl font-bold">🛡️ {data.trustScore}/5</p>
          </div>
          <div>
            <p className="text-xs opacity-75">Worker Rating</p>
            <p className="text-xl font-bold">⭐ {data.workerRating?.composite || 'N/A'}/5</p>
          </div>
        </div>
      </div>

      {/* Alert banner */}
      {data.jobPostingBlocked && (
        <div className="bg-red-50 border-2 border-red-400 rounded-2xl p-4">
          <p className="font-bold text-red-700">🚫 Job Posting Blocked!</p>
          <p className="text-sm text-red-600">Audit flags pending hain. Resolve karein.</p>
        </div>
      )}

      {data.auditFlags > 0 && !data.jobPostingBlocked && (
        <div className="bg-yellow-50 border-2 border-yellow-400 rounded-2xl p-4">
          <p className="font-bold text-yellow-700">⚠️ {data.auditFlags} Audit Flag(s) Open</p>
          <p className="text-sm text-yellow-600">Audit tab mein review karein.</p>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'Active Sites', value: data.activeSites, icon: '🏗️' },
          { label: "Today's Wage Bill", value: `₹${data.todayWageBill || 0}`, icon: '💰' },
          { label: 'Open Disputes', value: data.openDisputes || 0, icon: '⚖️' },
          { label: 'Audit Flags', value: data.auditFlags || 0, icon: '🚩' },
        ].map(({ label, value, icon }) => (
          <div key={label} className="bg-white rounded-2xl shadow p-4">
            <p className="text-2xl mb-1">{icon}</p>
            <p className="text-xl font-bold text-gray-800">{value}</p>
            <p className="text-xs text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Verification status */}
      <div className="bg-white rounded-2xl shadow p-4">
        <h3 className="font-bold text-gray-800 mb-3">Verification Status</h3>
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">GSTIN Verified</span>
            <span className={data.gstinVerified ? 'text-green-600' : 'text-red-500'}>
              {data.gstinVerified ? '✅ Verified' : '❌ Not verified'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">License Verified</span>
            <span className={data.licenseVerified ? 'text-green-600' : 'text-red-500'}>
              {data.licenseVerified ? '✅ Verified' : '❌ Not verified'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ContractorPortal() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  async function fetchDashboard() {
    try {
      const res = await axios.get(`${API}/contractor/dashboard/${CONTRACTOR_ID}`);
      setDashboard(res.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-blue-700 px-4 py-4 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-white opacity-80 text-xl">←</button>
        <div className="flex-1">
          <h1 className="font-bold text-white">Contractor Portal</h1>
          <p className="text-xs text-blue-200">LaborLink Business Dashboard</p>
        </div>
        <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
          {CONTRACTOR_ID}
        </span>
      </div>

      {/* Tabs */}
      <div className="bg-white shadow-sm overflow-x-auto">
        <div className="flex">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 max-w-md mx-auto">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-4xl animate-bounce mb-3">🏗️</div>
            <p className="text-gray-500">Loading...</p>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && <DashboardTab data={dashboard} />}
            {activeTab === 'post_job'  && <PostJob />}
            {activeTab === 'payments'  && <PaymentPanel />}
            {activeTab === 'rating'    && <ContractorRating contractorId={CONTRACTOR_ID} />}
            {activeTab === 'audit'     && <AuditFlagsView />}
          </>
        )}
      </div>
    </div>
  );
}

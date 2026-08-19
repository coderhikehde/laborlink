import { useState, useEffect } from 'react';
import { contractorAPI } from '../services/api';

export default function AuditFlagsView({ contractorId }) {
  const [flags, setFlags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState('');

  useEffect(() => { fetchFlags(); }, [contractorId]);

  async function fetchFlags() {
    setLoading(true);
    try {
      const res = await contractorAPI.getAuditFlags(contractorId);
      setFlags(res.data?.flags || res.data || []);
    } catch { setFlags([]); } finally { setLoading(false); }
  }

  async function resolveFlag(flagId) {
    setResolving(flagId);
    try {
      await contractorAPI.resolveAuditFlag(flagId, { resolution: 'resolved_by_contractor' });
      setFlags(prev => prev.map(f => f._id === flagId || f.flagId === flagId ? { ...f, status: 'resolved' } : f));
    } catch {} finally { setResolving(''); }
  }

  if (loading) return (
    <div className="space-y-3">
      {[1,2,3].map(i => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />)}
    </div>
  );

  if (flags.length === 0) return (
    <div className="text-center py-12 text-gray-400">
      <div className="text-5xl mb-3">✅</div>
      <p className="font-medium">No audit flags</p>
      <p className="text-sm mt-1">All clear! Good standing.</p>
    </div>
  );

  return (
    <div className="space-y-3">
      <h3 className="font-bold text-gray-800">🔍 Audit Flags ({flags.length})</h3>
      {flags.map((f, i) => (
        <div key={f._id || f.flagId || i}
          className={`bg-white rounded-2xl p-4 shadow-sm border ${
            f.status === 'resolved' ? 'border-green-200 opacity-60' : 'border-orange-200'
          }`}>
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-lg">
                {f.type === 'ghost_worker' ? '👻' : f.type === 'low_rating' ? '⭐' :
                 f.type === 'wage_delay' ? '💸' : f.type === 'high_disputes' ? '⚖️' : '🚩'}
              </span>
              <div>
                <p className="font-bold text-sm text-gray-800">{f.type?.replace(/_/g, ' ').toUpperCase()}</p>
                <p className="text-xs text-gray-500">{f.description || f.message}</p>
              </div>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
              f.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
            }`}>
              {f.status || 'open'}
            </span>
          </div>
          {f.severity && (
            <p className="text-xs text-gray-500 mb-2">Severity: {f.severity}</p>
          )}
          {f.status !== 'resolved' && (
            <button onClick={() => resolveFlag(f._id || f.flagId)} disabled={resolving === (f._id || f.flagId)}
              className="w-full bg-orange-500 text-white py-2 rounded-xl text-sm font-semibold hover:bg-orange-600 transition disabled:opacity-50">
              {resolving === (f._id || f.flagId) ? '⏳' : '✅ Mark Resolved'}
            </button>
          )}
        </div>
      ))}
      <button onClick={fetchFlags} className="w-full text-gray-500 text-sm py-2 hover:text-gray-700">
        🔄 Refresh flags
      </button>
    </div>
  );
}

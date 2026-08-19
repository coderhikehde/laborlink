import { useState, useEffect } from 'react';
import { useWorker } from '../context/WorkerContext';
import { bocwAPI, schemeAPI } from '../services/api';
import BOCWProgress from '../components/BOCWProgress';

const SCHEME_ICONS = {
  'BOCW Enrollment': '🏛️', 'Jan Dhan Yojana': '🏦', 'Ayushman Bharat': '🏥',
  'NSDC Skill Training': '📚', 'PM Vishwakarma': '🔨', 'PM Ujjwala': '💨', 'PM Awas': '🏠',
};

export default function Benefits() {
  const { worker } = useWorker();
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchSchemes(); }, []);

  async function fetchSchemes() {
    setLoading(true);
    try {
      const id = worker?.workerId || 'LL-KA-BLR-000001';
      const res = await schemeAPI.getEligible(id);
      setSchemes(res.data?.schemes || res.data || []);
    } catch { setSchemes([]); } finally { setLoading(false); }
  }

  return (
    <div className="px-4 pt-4 pb-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">🏆 Benefits & Schemes</h1>

      <BOCWProgress workerId={worker?.workerId || 'LL-KA-BLR-000001'} />

      <div className="mt-4">
        <h2 className="font-bold text-gray-800 mb-3">Government Schemes</h2>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />)}
          </div>
        ) : schemes.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <div className="text-4xl mb-2">🏛️</div>
            <p className="font-medium">Loading schemes...</p>
          </div>
        ) : (
          <div className="space-y-3">
            {schemes.map((s, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-start gap-3">
                  <span className="text-3xl">{SCHEME_ICONS[s.name] || s.icon || '🏛️'}</span>
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-800">{s.name || s.schemeName}</h3>
                    <p className="text-sm text-gray-500 mt-0.5">{s.description || s.desc}</p>
                    {s.benefit && <p className="text-sm text-green-600 font-medium mt-1">{s.benefit}</p>}
                    {s.documents && (
                      <p className="text-xs text-gray-400 mt-1">
                        📋 Documents: {Array.isArray(s.documents) ? s.documents.join(', ') : s.documents}
                      </p>
                    )}
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-bold whitespace-nowrap ${
                    s.enrolled ? 'bg-green-100 text-green-700' :
                    s.eligible ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-500'
                  }`}>
                    {s.enrolled ? '✅ Enrolled' : s.eligible ? 'Eligible' : 'Not Eligible'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button onClick={fetchSchemes}
        className="w-full text-gray-500 text-sm py-3 mt-4 hover:text-gray-700">
        🔄 Refresh schemes
      </button>
    </div>
  );
}

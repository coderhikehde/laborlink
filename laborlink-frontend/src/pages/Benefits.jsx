import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import BOCWProgress from '../components/BOCWProgress';

const API = 'http://localhost:5000/api';
const WORKER_ID = 'LL-KA-BLR-000001';

const SCHEME_ICONS = {
  bocw_enrollment: '🏗️',
  jan_dhan: '🏦',
  ayushman: '❤️',
  nsdc: '🎓',
  vishwakarma: '🔨',
  ujjwala_awas: '🏠',
};

function SchemeCard({ scheme, onEnroll }) {
  const [showSteps, setShowSteps] = useState(false);
  const icon = SCHEME_ICONS[scheme.schemeId] || '📋';

  if (scheme.eligible) {
    return (
      <div className="bg-white border-2 border-green-400 rounded-2xl overflow-hidden shadow-sm">
        {/* Header */}
        <div className="bg-green-50 px-4 py-3 flex items-center gap-3">
          <span className="text-2xl">{icon}</span>
          <div className="flex-1">
            <p className="font-bold text-green-800">{scheme.name}</p>
            <p className="text-xs text-green-600 font-medium">✅ Aap eligible hain!</p>
          </div>
          {scheme.alreadyNudged && (
            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
              SMS bheja
            </span>
          )}
        </div>

        {/* Body */}
        <div className="px-4 py-3">
          <div className="mb-3">
            <p className="text-xs text-gray-500 mb-1">Aapko milega:</p>
            <p className="text-sm font-medium text-gray-800">{scheme.whatYouGet}</p>
          </div>

          {/* Enroll Button */}
          <button
            onClick={() => setShowSteps(!showSteps)}
            className="w-full bg-green-500 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-green-600 transition"
          >
            {showSteps ? '▲ Band karein' : '🚀 Enroll Karein →'}
          </button>

          {/* Steps */}
          {showSteps && (
            <div className="mt-3 bg-green-50 rounded-xl p-3">
              <p className="text-xs font-bold text-green-700 mb-2">📋 Aagla kadam:</p>
              <p className="text-sm text-green-800">{scheme.nextStep}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Not eligible card
  return (
    <div className="bg-white border-2 border-gray-200 rounded-2xl overflow-hidden opacity-75">
      {/* Header */}
      <div className="bg-gray-50 px-4 py-3 flex items-center gap-3">
        <span className="text-2xl grayscale">{icon}</span>
        <div className="flex-1">
          <p className="font-bold text-gray-600">{scheme.name}</p>
          <p className="text-xs text-gray-400">⭕ Ab tak eligible nahi</p>
        </div>
      </div>

      {/* Body */}
      <div className="px-4 py-3">
        <div className="mb-2">
          <p className="text-xs text-gray-400 mb-1">Eligible hone ke liye:</p>
          <p className="text-sm text-gray-600">{scheme.reason}</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-2">
          <p className="text-xs text-gray-400">Milega: {scheme.whatYouGet}</p>
        </div>
      </div>
    </div>
  );
}

export default function Benefits() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [optingOut, setOptingOut] = useState(false);
  const [optedOut, setOptedOut] = useState(false);
  const [runningCheck, setRunningCheck] = useState(false);
  const [checkResult, setCheckResult] = useState('');

  useEffect(() => {
    fetchSchemes();
  }, []);

  async function fetchSchemes() {
    try {
      const res = await axios.get(`${API}/schemes/eligible/${WORKER_ID}`);
      setData(res.data);
    } catch (err) {
      console.error('Failed to fetch schemes:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleOptOut() {
    setOptingOut(true);
    try {
      await axios.post(`${API}/schemes/optout/${WORKER_ID}`);
      setOptedOut(true);
    } catch (err) {
      console.error('Opt out failed:', err);
    } finally {
      setOptingOut(false);
    }
  }

  async function handleRunCheck() {
    setRunningCheck(true);
    setCheckResult('');
    try {
      const res = await axios.post(`${API}/schemes/run-check`);
      setCheckResult(`✅ ${res.data.nudgedCount} workers ko nudge bheja gaya!`);
      fetchSchemes();
    } catch (err) {
      setCheckResult('❌ Check failed');
    } finally {
      setRunningCheck(false);
    }
  }

  // Loading
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4 animate-bounce">🏛️</div>
          <p className="text-gray-500">Yojanaen dhundh raha hai...</p>
        </div>
      </div>
    );
  }

  const eligibleSchemes = data?.schemes?.filter(s => s.eligible) || [];
  const ineligibleSchemes = data?.schemes?.filter(s => !s.eligible) || [];

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="text-gray-500 hover:text-gray-700 text-xl"
        >
          ←
        </button>
        <div>
          <h1 className="font-bold text-gray-800">Sarkari Yojanaen</h1>
          <p className="text-xs text-gray-500">Government Schemes for You</p>
        </div>
      </div>

      <div className="p-4 max-w-md mx-auto space-y-5">

        {/* Eligible count banner */}
        {eligibleSchemes.length > 0 && (
          <div className="bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl p-4 text-white shadow-lg">
            <div className="flex items-center gap-3">
              <span className="text-4xl">🎉</span>
              <div>
                <p className="font-bold text-lg">
                  {eligibleSchemes.length} yojana{eligibleSchemes.length > 1 ? 'en' : ''} available!
                </p>
                <p className="text-sm opacity-90">
                  Aap in sarkaari fayde ke haqdar hain
                </p>
              </div>
            </div>
          </div>
        )}

        {/* BOCW Progress Section */}
        <div>
          <h2 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
            <span>📅</span> BOCW Progress
          </h2>
          <BOCWProgress workerId={WORKER_ID} />
        </div>

        {/* Eligible Schemes */}
        {eligibleSchemes.length > 0 && (
          <div>
            <h2 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
              <span>✅</span>
              Eligible Yojanaen ({eligibleSchemes.length})
            </h2>
            <div className="space-y-3">
              {eligibleSchemes.map(scheme => (
                <SchemeCard key={scheme.schemeId} scheme={scheme} />
              ))}
            </div>
          </div>
        )}

        {/* Not Eligible Schemes */}
        {ineligibleSchemes.length > 0 && (
          <div>
            <h2 className="font-bold text-gray-700 mb-3 flex items-center gap-2">
              <span>⭕</span>
              Abhi Eligible Nahi ({ineligibleSchemes.length})
            </h2>
            <div className="space-y-3">
              {ineligibleSchemes.map(scheme => (
                <SchemeCard key={scheme.schemeId} scheme={scheme} />
              ))}
            </div>
          </div>
        )}

        {/* Demo — Run Check Manually */}
        <div className="bg-blue-50 rounded-2xl p-4">
          <p className="text-sm font-bold text-blue-800 mb-2">🔧 Demo Controls</p>
          <button
            onClick={handleRunCheck}
            disabled={runningCheck}
            className="w-full bg-blue-500 text-white py-2 rounded-xl text-sm font-semibold hover:bg-blue-600 transition disabled:opacity-50"
          >
            {runningCheck ? '⏳ Running...' : '▶️ Run Scheme Check Now'}
          </button>
          {checkResult && (
            <p className="text-xs text-blue-700 mt-2 text-center">{checkResult}</p>
          )}
        </div>

        {/* Opt Out */}
        {!optedOut ? (
          <div className="text-center">
            <button
              onClick={handleOptOut}
              disabled={optingOut}
              className="text-xs text-gray-400 underline hover:text-gray-600"
            >
              {optingOut ? 'Processing...' : 'SMS nudges band karein'}
            </button>
          </div>
        ) : (
          <div className="text-center bg-gray-100 rounded-xl p-3">
            <p className="text-xs text-gray-500">✅ SMS nudges band kar diye gaye hain</p>
          </div>
        )}
      </div>
    </div>
  );
}

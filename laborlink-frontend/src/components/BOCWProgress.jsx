import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';

const BENEFITS = [
  { icon: '🏥', title: 'Accident Insurance', amount: '₹2,00,000', desc: 'Kaam par chot lagne par' },
  { icon: '❤️', title: 'Family Health Card', amount: 'Free', desc: 'Puri family ka ilaaj' },
  { icon: '📚', title: 'Bachhon ki Scholarship', amount: '₹3,000/year', desc: 'Bachhon ki padhai' },
  { icon: '🔧', title: 'Tool Allowance', amount: '₹2,000', desc: 'Kaam ke auzaar' },
];

const DOCUMENTS = [
  { icon: '🪪', label: 'Aadhaar Card' },
  { icon: '📸', label: 'Passport Size Photo' },
  { icon: '🏦', label: 'Bank Passbook' },
  { icon: '📋', label: 'Site Certificate' },
];

const MILESTONES = [30, 60, 80, 90];

export default function BOCWProgress({ workerId }) {
  const [data, setData] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (workerId) fetchBOCW();
  }, [workerId]);

  async function fetchBOCW() {
    try {
      const res = await axios.get(`${API}/bocw/worker/${workerId}`);
      setData(res.data);
    } catch (err) {
      console.error('BOCW fetch error:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow p-4 animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
        <div className="h-8 bg-gray-200 rounded" />
      </div>
    );
  }

  if (!data) return null;

  const { bocwDays, bocwEnrolled, daysLeft, percentage } = data;
  const isEligible = bocwDays >= 90;

  // Color based on progress
  const progressColor =
    isEligible ? '#22c55e' :
    bocwDays >= 80 ? '#f59e0b' :
    bocwDays >= 60 ? '#3b82f6' :
    '#f97316';

  // Circular progress
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <>
      {/* Main Card */}
      <button
        onClick={() => setShowDetail(true)}
        className="w-full bg-white rounded-2xl shadow-md p-5 text-left hover:shadow-lg transition"
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold text-gray-800">BOCW Progress</h3>
            <p className="text-xs text-gray-500">Building & Construction Workers</p>
          </div>
          {isEligible && !bocwEnrolled && (
            <span className="bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full animate-pulse">
              🎉 ELIGIBLE!
            </span>
          )}
          {bocwEnrolled && (
            <span className="bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full">
              ✅ Enrolled
            </span>
          )}
        </div>

        <div className="flex items-center gap-5">
          {/* Circular Progress */}
          <div className="relative w-28 h-28 flex-shrink-0">
            <svg className="w-28 h-28 -rotate-90" viewBox="0 0 120 120">
              {/* Background circle */}
              <circle
                cx="60" cy="60" r={radius}
                fill="none"
                stroke="#f3f4f6"
                strokeWidth="10"
              />
              {/* Progress circle */}
              <circle
                cx="60" cy="60" r={radius}
                fill="none"
                stroke={progressColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{ transition: 'stroke-dashoffset 0.5s ease' }}
              />
              {/* Milestone markers */}
              {MILESTONES.map(m => {
                const angle = (m / 90) * 360 - 90;
                const rad = (angle * Math.PI) / 180;
                const x = 60 + radius * Math.cos(rad);
                const y = 60 + radius * Math.sin(rad);
                return (
                  <circle
                    key={m}
                    cx={x} cy={y} r="4"
                    fill={bocwDays >= m ? progressColor : '#d1d5db'}
                  />
                );
              })}
            </svg>
            {/* Center text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-gray-800">{bocwDays}</span>
              <span className="text-xs text-gray-500">/ 90</span>
            </div>
          </div>

          {/* Info */}
          <div className="flex-1">
            <div className="mb-3">
              <p className="text-2xl font-bold" style={{ color: progressColor }}>
                {percentage}%
              </p>
              <p className="text-sm text-gray-600">
                {isEligible
                  ? bocwEnrolled
                    ? 'Benefits active hai!'
                    : 'CSC jaiye aur enroll karein!'
                  : `Sirf ${daysLeft} din aur!`}
              </p>
            </div>

            {/* Milestone dots */}
            <div className="flex gap-1">
              {MILESTONES.map(m => (
                <div key={m} className="flex flex-col items-center">
                  <div className={`w-3 h-3 rounded-full ${bocwDays >= m ? 'bg-green-500' : 'bg-gray-200'}`} />
                  <span className="text-xs text-gray-400">{m}</span>
                </div>
              ))}
            </div>

            <p className="text-xs text-orange-500 mt-2 font-medium">
              Tap karein details ke liye →
            </p>
          </div>
        </div>
      </button>

      {/* Detail Sheet */}
      {showDetail && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end">
          <div className="bg-white w-full rounded-t-3xl max-h-[85vh] overflow-y-auto">
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-10 h-1 bg-gray-300 rounded-full" />
            </div>

            <div className="px-5 pb-8">
              {/* Header */}
              <div className="flex justify-between items-center mb-5">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">BOCW Benefits</h2>
                  <p className="text-sm text-gray-500">Building & Construction Workers Welfare</p>
                </div>
                <button
                  onClick={() => setShowDetail(false)}
                  className="text-gray-400 text-2xl hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              {/* Progress summary */}
              <div className="bg-orange-50 rounded-2xl p-4 mb-5">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-orange-700 font-medium">Aapka Progress</p>
                    <p className="text-3xl font-bold text-orange-600">{bocwDays} / 90 din</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-orange-700">Baaki</p>
                    <p className="text-2xl font-bold text-orange-500">{daysLeft} din</p>
                  </div>
                </div>
                {/* Linear progress */}
                <div className="mt-3 bg-orange-200 rounded-full h-3">
                  <div
                    className="h-3 rounded-full transition-all"
                    style={{ width: `${percentage}%`, backgroundColor: progressColor }}
                  />
                </div>
              </div>

              {/* Benefits */}
              <h3 className="font-bold text-gray-800 mb-3">90 din baad milega:</h3>
              <div className="grid grid-cols-2 gap-3 mb-5">
                {BENEFITS.map((b) => (
                  <div key={b.title} className="bg-gray-50 rounded-2xl p-3">
                    <div className="text-2xl mb-1">{b.icon}</div>
                    <p className="font-bold text-gray-800 text-sm">{b.title}</p>
                    <p className="text-orange-600 font-bold text-sm">{b.amount}</p>
                    <p className="text-xs text-gray-500">{b.desc}</p>
                  </div>
                ))}
              </div>

              {/* Documents */}
              <h3 className="font-bold text-gray-800 mb-3">Documents tayaar rakhein:</h3>
              <div className="space-y-2 mb-5">
                {DOCUMENTS.map((d) => (
                  <div key={d.label} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                    <span className="text-xl">{d.icon}</span>
                    <span className="text-sm font-medium text-gray-700">{d.label}</span>
                    <span className="ml-auto text-green-500">✓</span>
                  </div>
                ))}
              </div>

              {/* CSC Address */}
              <div className="bg-blue-50 rounded-2xl p-4 mb-5">
                <p className="font-semibold text-blue-800 mb-1">📍 Najdeeki CSC Centre:</p>
                <p className="text-sm text-blue-700">
                  Common Service Centre, Near Gram Panchayat Office,
                  Bangalore Rural, Karnataka — 562160
                </p>
                <p className="text-xs text-blue-500 mt-1">
                  Timing: Mon-Sat, 9AM - 5PM
                </p>
              </div>

              {/* Close */}
              <button
                onClick={() => setShowDetail(false)}
                className="w-full bg-orange-500 text-white py-3 rounded-2xl font-bold hover:bg-orange-600 transition"
              >
                Samajh Gaya ✓
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

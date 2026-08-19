import { useNavigate } from 'react-router-dom';
import { useWorker } from '../context/WorkerContext';

const FEATURES = [
  { icon: '📱', title: 'Digital Identity', desc: 'Worker ID card with QR code — recognized at every site' },
  { icon: '📍', title: '3-Mode Attendance', desc: 'Missed call, QR scan, or Supervisor OTP — works on any phone' },
  { icon: '💰', title: 'Wage Protection', desc: 'Automatic calculation, SMS receipts, zero-interest advances' },
  { icon: '⚖️', title: 'Dispute Resolution', desc: 'Auto-escalating 4-level system — from supervisor to government' },
  { icon: '🏛️', title: 'Govt Schemes', desc: 'Auto-matched to BOCW, Ayushman Bharat, PM Vishwakarma & more' },
  { icon: '🆘', title: 'SOS Emergency', desc: 'One-tap emergency alert with GPS to contacts and supervisor' },
];

const PORTALS = [
  { label: 'Worker', icon: '👷', path: '/app', color: 'from-emerald-600 to-green-500', desc: 'Attendance, wages, benefits' },
  { label: 'CSC Agent', icon: '🏪', path: '/csc', color: 'from-blue-600 to-indigo-500', desc: 'Register workers, update records' },
  { label: 'Supervisor', icon: '👷‍♂️', path: '/supervisor', color: 'from-orange-500 to-amber-500', desc: 'Site management, payments' },
  { label: 'Contractor', icon: '🏗️', path: '/contractor/login', color: 'from-purple-600 to-violet-500', desc: 'Jobs, invoices, ratings' },
  { label: 'Government', icon: '🏛️', path: '/govt', color: 'from-indigo-700 to-purple-600', desc: 'Analytics, compliance, exports' },
];

const STATS = [
  { value: '50M+', label: 'Construction Workers in India' },
  { value: '₹0', label: 'Interest on Wage Advances' },
  { value: '3', label: 'Attendance Methods' },
  { value: '4', label: 'Level Dispute System' },
];

export default function Landing() {
  const navigate = useNavigate();
  const { worker } = useWorker();

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-blue-300 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-lg mx-auto px-6 pt-16 pb-20 text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-1.5 mb-6 border border-white/20">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-xs font-semibold">68 Phases Complete — Hackathon Ready</span>
          </div>

          <h1 className="text-5xl font-black mb-4 leading-tight">
            Labor<span className="text-yellow-300">Link</span>
          </h1>
          <p className="text-lg text-blue-100 mb-8 leading-relaxed">
            Protecting India's 50 million construction workers with digital identity, wage protection, and government benefits.
          </p>

          <div className="flex flex-col gap-3">
            <button
              onClick={() => navigate(worker ? '/app' : '/app/register')}
              className="w-full bg-white text-blue-700 py-4 rounded-2xl font-bold text-lg hover:bg-blue-50 transition shadow-lg"
            >
              {worker ? '📱 Open Worker App' : '👷 Get Started — Register'}
            </button>
            <button
              onClick={() => navigate('/demo-control')}
              className="w-full bg-white/10 text-white border border-white/30 py-3 rounded-2xl font-semibold hover:bg-white/20 transition"
            >
              🎮 Demo Control Panel
            </button>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-8 bg-white rounded-t-3xl" />
      </section>

      {/* Stats */}
      <section className="max-w-lg mx-auto px-6 -mt-2">
        <div className="grid grid-cols-2 gap-3">
          {STATS.map((s, i) => (
            <div key={i} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-center">
              <p className="text-2xl font-black text-blue-600">{s.value}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-lg mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Key Features</h2>
        <div className="space-y-3">
          {FEATURES.map((f, i) => (
            <div key={i} className="flex items-start gap-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100 hover:shadow-md transition">
              <span className="text-3xl mt-0.5">{f.icon}</span>
              <div>
                <h3 className="font-bold text-gray-800">{f.title}</h3>
                <p className="text-sm text-gray-500 mt-0.5">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Portals */}
      <section className="max-w-lg mx-auto px-6 pb-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Portals</h2>
        <div className="grid grid-cols-2 gap-3">
          {PORTALS.map((p, i) => (
            <button
              key={i}
              onClick={() => navigate(p.path)}
              className={`bg-gradient-to-br ${p.color} text-white rounded-2xl p-4 text-left hover:scale-[1.02] transition shadow-md`}
            >
              <span className="text-3xl block mb-2">{p.icon}</span>
              <p className="font-bold">{p.label}</p>
              <p className="text-xs text-white/80 mt-0.5">{p.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gray-50 py-12">
        <div className="max-w-lg mx-auto px-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">How It Works</h2>
          <div className="space-y-4">
            {[
              { step: '1', title: 'Register at CSC Center', desc: 'Get your LL-STATE-DIST-XXXXXX digital ID' },
              { step: '2', title: 'Check in Daily', desc: 'Missed call, QR scan, or OTP — any phone works' },
              { step: '3', title: 'Get Paid Fairly', desc: 'Auto-calculated wages with SMS receipt' },
              { step: '4', title: 'Access Benefits', desc: 'BOCW, insurance, scholarships — auto-matched' },
            ].map((s, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-lg flex-shrink-0">
                  {s.step}
                </div>
                <div>
                  <p className="font-bold text-gray-800">{s.title}</p>
                  <p className="text-sm text-gray-500">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 py-8">
        <div className="max-w-lg mx-auto px-6 text-center">
          <p className="text-2xl font-black text-blue-600 mb-2">LaborLink</p>
          <p className="text-xs text-gray-400">Protecting workers. Empowering lives.</p>
          <p className="text-xs text-gray-300 mt-4">Built for Smart India Hackathon</p>
        </div>
      </footer>
    </div>
  );
}

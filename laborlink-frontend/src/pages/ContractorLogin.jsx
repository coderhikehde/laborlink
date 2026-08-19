import { useState } from 'react';

export default function ContractorLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('login'); // login | register

  const [regForm, setRegForm] = useState({
    companyName: '', email: '', phone: '', gstin: '', password: '',
  });

  async function handleLogin() {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/contractor/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.token) {
        localStorage.setItem('contractor_token', data.token);
        localStorage.setItem('contractor_data', JSON.stringify(data.contractor));
        window.location.href = '/contractor';
      } else {
        setError(data.message || 'Login failed');
      }
    } catch { setError('Network error'); } finally { setLoading(false); }
  }

  async function handleRegister() {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/contractor/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regForm),
      });
      const data = await res.json();
      if (data.token) {
        localStorage.setItem('contractor_token', data.token);
        localStorage.setItem('contractor_data', JSON.stringify(data.contractor));
        window.location.href = '/contractor';
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch { setError('Network error'); } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <span className="text-4xl">🏗️</span>
          <h1 className="text-2xl font-bold text-gray-800 mt-2">Contractor Portal</h1>
          <p className="text-sm text-gray-500 mt-1">Login ya register karein</p>
        </div>

        <div className="flex gap-2 mb-4">
          <button onClick={() => setMode('login')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${mode === 'login' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
            Login
          </button>
          <button onClick={() => setMode('register')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${mode === 'register' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
            Register
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-md p-5">
          {mode === 'login' ? (
            <div className="space-y-3">
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="Email" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="Password" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              {error && <p className="text-red-500 text-sm text-center">{error}</p>}
              <button onClick={handleLogin} disabled={loading || !email || !password}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
                {loading ? '⏳ Logging in...' : '🔑 Login'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <input type="text" value={regForm.companyName} onChange={e => setRegForm({ ...regForm, companyName: e.target.value })}
                placeholder="Company Name" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              <input type="email" value={regForm.email} onChange={e => setRegForm({ ...regForm, email: e.target.value })}
                placeholder="Email" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              <input type="tel" value={regForm.phone} onChange={e => setRegForm({ ...regForm, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="Phone" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              <input type="text" value={regForm.gstin} onChange={e => setRegForm({ ...regForm, gstin: e.target.value.toUpperCase().slice(0, 15) })}
                placeholder="GSTIN (Optional)" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              <input type="password" value={regForm.password} onChange={e => setRegForm({ ...regForm, password: e.target.value })}
                placeholder="Password" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              {error && <p className="text-red-500 text-sm text-center">{error}</p>}
              <button onClick={handleRegister} disabled={loading || !regForm.companyName || !regForm.email || !regForm.password}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
                {loading ? '⏳ Registering...' : '🏗️ Register'}
              </button>
            </div>
          )}
        </div>

        <button onClick={() => window.location.href = '/'}
          className="w-full text-center text-gray-500 text-sm mt-4 hover:text-gray-700">
          ← Back to Home
        </button>
      </div>
    </div>
  );
}

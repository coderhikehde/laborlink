import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorker } from '../context/WorkerContext';
import { workerAPI } from '../services/api';

const STATES = ['Karnataka', 'Maharashtra', 'Tamil Nadu', 'Delhi', 'Uttar Pradesh', 'Gujarat', 'Rajasthan', 'West Bengal', 'Kerala', 'Telangana'];
const SKILLS = ['mason', 'carpenter', 'electrician', 'plumber', 'painter', 'welder', 'helper', 'supervisor', 'steel_fixer', 'tile_worker'];

export default function WorkerRegister() {
  const navigate = useNavigate();
  const { login } = useWorker();
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [workerId, setWorkerId] = useState('');

  const [form, setForm] = useState({
    name: '', state: 'Karnataka', district: '', skill: 'mason',
    aadhaarLast4: '', emergencyName: '', emergencyPhone: '',
    bankAccount: '', upiId: '', gender: '',
  });

  async function sendOTP() {
    if (phone.length < 10) { setError('10-digit phone number dalein'); return; }
    setLoading(true); setError('');
    try {
      await workerAPI.sendOTP(phone);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.message || 'OTP bhejne mein dikkat hui');
    } finally { setLoading(false); }
  }

  async function verifyOTP() {
    if (otp.length < 4) { setError('OTP dalein'); return; }
    setLoading(true); setError('');
    try {
      const res = await workerAPI.verifyOTP(phone, otp);
      const data = res.data;
      if (data.isRegistered && data.worker) {
        login('demo-token', data.worker);
        setWorkerId(data.worker.workerId);
        setStep(4);
      } else {
        setStep(3);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'OTP galat hai');
    } finally { setLoading(false); }
  }

  async function register() {
    if (!form.name || !form.district || !form.emergencyName || !form.emergencyPhone) {
      setError('Naam, district, emergency contact name aur phone zaroori hai'); return;
    }
    if (form.emergencyPhone === phone) {
      setError('Emergency phone apne phone se alag hona chahiye'); return;
    }
    setLoading(true); setError('');
    try {
      const payload = {
        name: form.name,
        phone,
        aadhaarLast4: form.aadhaarLast4 || '0000',
        skills: [form.skill],
        state: form.state,
        district: form.district,
        emergencyContact1: {
          name: form.emergencyName,
          phone: form.emergencyPhone,
        },
        gender: form.gender || undefined,
        upiId: form.upiId || undefined,
        bankAccount: form.bankAccount || undefined,
        registeredBy: 'self',
        consentRecord: { timestamp: new Date().toISOString(), language: 'hindi', method: 'self_registration' },
      };
      const res = await workerAPI.register(payload);
      const data = res.data;
      if (data.worker) {
        login('demo-token', data.worker);
        setWorkerId(data.worker.workerId);
        setStep(4);
      }
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) {
        const first = Object.values(errors)[0];
        setError(first);
      } else {
        setError(err.response?.data?.message || 'Registration mein dikkat');
      }
    } finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 pt-6 pb-10 rounded-b-3xl">
        <button onClick={() => step > 1 && step < 4 ? setStep(step - 1) : navigate('/')} className="mb-4 text-white/80 hover:text-white">
          ← {step > 1 && step < 4 ? 'Back' : 'Home'}
        </button>
        <h1 className="text-2xl font-bold">Worker Registration</h1>
        <p className="text-sm text-blue-100 mt-1">Digital identity for every construction worker</p>
        <div className="flex gap-2 mt-4">
          {[1, 2, 3, 4].map(s => (
            <div key={s} className={`h-1.5 flex-1 rounded-full transition-all ${s <= step ? 'bg-white' : 'bg-white/30'}`} />
          ))}
        </div>
      </div>

      <div className="px-4 -mt-4 pb-8">
        {step === 1 && (
          <div className="bg-white rounded-2xl shadow-md p-5">
            <div className="text-center mb-6">
              <span className="text-4xl">📱</span>
              <h2 className="text-xl font-bold text-gray-800 mt-2">Phone Number</h2>
              <p className="text-sm text-gray-500 mt-1">OTP bhejenge is number pe</p>
            </div>
            <div className="flex gap-2 items-center mb-4">
              <span className="bg-gray-100 px-3 py-3 rounded-xl text-gray-600 font-semibold text-sm">+91</span>
              <input type="tel" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9876543210" maxLength={10}
                className="flex-1 border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500 text-lg font-mono tracking-wider" />
            </div>
            {error && <p className="text-red-500 text-sm text-center mb-3">{error}</p>}
            <button onClick={sendOTP} disabled={loading || phone.length < 10}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
              {loading ? '⏳ Sending...' : '📤 Send OTP'}
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="bg-white rounded-2xl shadow-md p-5">
            <div className="text-center mb-6">
              <span className="text-4xl">🔑</span>
              <h2 className="text-xl font-bold text-gray-800 mt-2">Verify OTP</h2>
              <p className="text-sm text-gray-500 mt-1">+91 {phone} pe bheja gaya</p>
            </div>
            <input type="tel" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="OTP dalein" maxLength={6}
              className="w-full border-2 border-gray-200 rounded-xl p-3 text-center text-2xl font-mono tracking-[0.5em] mb-4 focus:outline-none focus:border-blue-500" />
            {error && <p className="text-red-500 text-sm text-center mb-3">{error}</p>}
            <button onClick={verifyOTP} disabled={loading || otp.length < 4}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
              {loading ? '⏳ Verifying...' : '✅ Verify'}
            </button>
            <button onClick={() => setStep(1)}
              className="w-full text-gray-500 text-sm mt-3 py-2 hover:text-gray-700">
              Number change karein
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="bg-white rounded-2xl shadow-md p-5">
            <div className="text-center mb-6">
              <span className="text-4xl">👷</span>
              <h2 className="text-xl font-bold text-gray-800 mt-2">Aapki Details</h2>
              <p className="text-sm text-gray-500 mt-1">Digital ID banane ke liye</p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Naam *</label>
                <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Ramesh Kumar" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Gender</label>
                <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}
                  className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500">
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">State *</label>
                  <select value={form.state} onChange={e => setForm({ ...form, state: e.target.value })}
                    className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500">
                    {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">District *</label>
                  <input type="text" value={form.district} onChange={e => setForm({ ...form, district: e.target.value })}
                    placeholder="Bengaluru Urban" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Skill *</label>
                <select value={form.skill} onChange={e => setForm({ ...form, skill: e.target.value })}
                  className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500">
                  {SKILLS.map(s => <option key={s} value={s}>{s.replace('_', ' ').toUpperCase()}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Aadhaar Last 4 Digits *</label>
                <input type="tel" value={form.aadhaarLast4} onChange={e => setForm({ ...form, aadhaarLast4: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                  placeholder="1234" maxLength={4}
                  className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Emergency Contact Name *</label>
                <input type="text" value={form.emergencyName} onChange={e => setForm({ ...form, emergencyName: e.target.value })}
                  placeholder="Family member name" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Emergency Contact Phone *</label>
                <input type="tel" value={form.emergencyPhone} onChange={e => setForm({ ...form, emergencyPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  placeholder="Family member phone" maxLength={10}
                  className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">UPI ID (Optional — for payments)</label>
                <input type="text" value={form.upiId} onChange={e => setForm({ ...form, upiId: e.target.value })}
                  placeholder="name@upi" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
              </div>
            </div>

            {error && <p className="text-red-500 text-sm text-center mt-3">{error}</p>}

            <button onClick={register} disabled={loading || !form.name || !form.district || !form.emergencyName || !form.emergencyPhone}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold mt-4 hover:bg-blue-700 transition disabled:opacity-50">
              {loading ? '⏳ Registering...' : '🎉 Register'}
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="bg-white rounded-2xl shadow-md p-5 text-center">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-2xl font-bold text-green-700 mb-2">Registration Complete!</h2>
            <p className="text-gray-500 mb-4">Aapka Digital ID ban gaya hai</p>
            <div className="bg-gray-50 rounded-2xl p-4 mb-6">
              <p className="text-xs text-gray-500 mb-1">Your Worker ID</p>
              <p className="text-2xl font-mono font-bold text-blue-700">{workerId}</p>
            </div>
            <button onClick={() => navigate('/app')}
              className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition">
              📱 Open Worker App
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

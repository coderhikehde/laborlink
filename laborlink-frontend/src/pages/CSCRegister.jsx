import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWorker } from '../context/WorkerContext';
import { workerAPI } from '../services/api';
import WorkerQRCode from '../components/WorkerQRCode';
import { jsPDF } from 'jspdf';

const STATES = ['Karnataka', 'Maharashtra', 'Tamil Nadu', 'Delhi', 'Uttar Pradesh', 'Gujarat', 'Rajasthan'];
const SKILLS = ['mason', 'carpenter', 'electrician', 'plumber', 'painter', 'welder', 'helper'];

export default function CSCRegister() {
  const navigate = useNavigate();
  const { login } = useWorker();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [worker, setWorker] = useState(null);

  const [form, setForm] = useState({
    name: '', phone: '', state: 'Karnataka', district: '', skill: 'mason',
    aadhaarLast4: '', emergencyName: '', emergencyPhone: '',
    upiId: '', consent: false,
  });

  async function register() {
    if (!form.name || !form.phone || !form.district || !form.emergencyName || !form.emergencyPhone) {
      setError('Sab required fields bharein'); return;
    }
    if (!form.consent) { setError('Consent dena zaroori hai'); return; }
    if (form.aadhaarLast4.length !== 4) { setError('Aadhaar last 4 digits zaroori hai (CSC agent)'); return; }
    setLoading(true); setError('');
    try {
      const payload = {
        name: form.name,
        phone: form.phone,
        aadhaarLast4: form.aadhaarLast4 || '0000',
        skills: [form.skill],
        state: form.state,
        district: form.district,
        emergencyContact1: {
          name: form.emergencyName,
          phone: form.emergencyPhone,
        },
        upiId: form.upiId || undefined,
        registeredBy: 'csc',
        consentRecord: { timestamp: new Date().toISOString(), language: 'hindi', method: 'agent_confirmed' },
      };
      const res = await workerAPI.register(payload);
      const data = res.data;
      login('csc-token', data.worker);
      setWorker(data.worker);
      setStep(2);
    } catch (err) {
      const errors = err.response?.data?.errors;
      if (errors) { setError(Object.values(errors)[0]); }
      else { setError(err.response?.data?.message || 'Registration failed'); }
    } finally { setLoading(false); }
  }

  function downloadIDCard() {
    if (!worker) return;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [85.6, 53.98] });
    doc.setFillColor(30, 64, 175);
    doc.rect(0, 0, 85.6, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.text('LaborLink', 5, 7);
    doc.setFontSize(7);
    doc.text('Construction Worker Identity Card', 5, 12);
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(8);
    doc.text(`Name: ${worker.name}`, 5, 22);
    doc.text(`ID: ${worker.workerId}`, 5, 28);
    doc.text(`Phone: ${worker.phone}`, 5, 34);
    doc.text(`Skill: ${(worker.primarySkill || '').toUpperCase()}`, 5, 40);
    doc.text(`District: ${worker.district || '—'}`, 5, 46);
    doc.setFontSize(6);
    doc.setTextColor(128, 128, 128);
    doc.text('Issued by LaborLink CSC Network', 5, 52);
    doc.save(`${worker.workerId}-idcard.pdf`);
  }

  return (
    <div className="px-4 pt-4 pb-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">🏪 CSC Agent — Worker Registration</h1>
      <p className="text-sm text-gray-500 mb-4">Workers ko register karo aur ID card banao</p>

      {step === 1 && (
        <div className="bg-white rounded-2xl shadow-md p-5 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Worker Name *</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="Ramesh Kumar" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Phone *</label>
            <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
              placeholder="9876543210" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">State</label>
              <select value={form.state} onChange={e => setForm({ ...form, state: e.target.value })}
                className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500">
                {STATES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">District *</label>
              <input type="text" value={form.district} onChange={e => setForm({ ...form, district: e.target.value })}
                placeholder="Bengaluru" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Skill</label>
            <select value={form.skill} onChange={e => setForm({ ...form, skill: e.target.value })}
              className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500">
              {SKILLS.map(s => <option key={s}>{s.toUpperCase()}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Aadhaar Last 4 Digits *</label>
            <input type="tel" value={form.aadhaarLast4} onChange={e => setForm({ ...form, aadhaarLast4: e.target.value.replace(/\D/g, '').slice(0, 4) })}
              placeholder="1234" maxLength={4} className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Emergency Contact Name *</label>
            <input type="text" value={form.emergencyName} onChange={e => setForm({ ...form, emergencyName: e.target.value })}
              placeholder="Family member name" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Emergency Contact Phone *</label>
            <input type="tel" value={form.emergencyPhone} onChange={e => setForm({ ...form, emergencyPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
              placeholder="Different from worker phone" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">UPI ID (Optional)</label>
            <input type="text" value={form.upiId} onChange={e => setForm({ ...form, upiId: e.target.value })}
              placeholder="name@upi" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-blue-500" />
          </div>
          <label className="flex items-start gap-3 cursor-pointer bg-yellow-50 rounded-xl p-3 border border-yellow-200">
            <input type="checkbox" checked={form.consent} onChange={e => setForm({ ...form, consent: e.target.checked })}
              className="w-5 h-5 rounded text-blue-600 mt-0.5" />
            <div className="text-xs text-gray-600">
              <p className="font-semibold">Worker Consent</p>
              <p>Main is worker ki consent leta hoon ki unka data LaborLink pe store ho. BOCW benefits ke liye data share kiya jayega.</p>
            </div>
          </label>
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          <button onClick={register} disabled={loading || !form.consent}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
            {loading ? '⏳ Registering...' : '🎉 Register Worker'}
          </button>
        </div>
      )}

      {step === 2 && worker && (
        <div className="bg-white rounded-2xl shadow-md p-5 text-center">
          <div className="text-5xl mb-3">✅</div>
          <h2 className="text-xl font-bold text-green-700 mb-1">Worker Registered!</h2>
          <p className="text-sm text-gray-500 mb-4">{worker.workerId}</p>
          <div className="bg-gray-50 rounded-2xl p-4 mb-4">
            <WorkerQRCode workerId={worker.workerId} size={180} />
          </div>
          <div className="bg-gray-50 rounded-xl p-3 mb-4 text-sm text-left space-y-1">
            <p><span className="text-gray-500">Name:</span> <span className="font-medium">{worker.name}</span></p>
            <p><span className="text-gray-500">Phone:</span> <span className="font-medium">{worker.phone}</span></p>
            <p><span className="text-gray-500">Skill:</span> <span className="font-medium uppercase">{worker.primarySkill}</span></p>
            <p><span className="text-gray-500">District:</span> <span className="font-medium">{worker.district}</span></p>
          </div>
          <div className="flex gap-2">
            <button onClick={downloadIDCard}
              className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition">
              📄 Download ID Card
            </button>
            <button onClick={() => { setStep(1); setWorker(null); setForm({ ...form, name: '', phone: '', district: '' }); }}
              className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-200 transition">
              + Register Another
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useWorker } from '../context/WorkerContext';
import { disputeAPI } from '../services/api';
import DisputeTimer from '../components/DisputeTimer';

const REASONS = [
  { value: 'wrong_amount', label: '💰 Payment amount galat hai' },
  { value: 'payment_not_received', label: '❌ Payment hi nahi mili' },
  { value: 'wrong_deduction', label: '✂️ Deduction galat tha' },
  { value: 'overtime_missing', label: '⏰ Overtime ka paisa nahi mila' },
  { value: 'night_bonus_missing', label: '🌙 Night bonus nahi mila' },
  { value: 'other', label: '📝 Other reason' },
];

const ESCALATION_STEPS = [
  { status: 'pending_auto_review', label: 'Auto Review', time: '2 hours', icon: '🤖' },
  { status: 'pending_supervisor', label: 'Supervisor', time: '4 hours', icon: '👷' },
  { status: 'pending_manager', label: 'Manager', time: '24 hours', icon: '👔' },
  { status: 'govt_escalated', label: 'Government', time: 'Final', icon: '🏛️' },
];

export default function RaiseDispute() {
  const { worker } = useWorker();
  const location = useLocation();
  const navigate = useNavigate();
  const [tab, setTab] = useState('file');
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [voiceNote, setVoiceNote] = useState(null);
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const prefill = location.state?.receipt || {};
  const [form, setForm] = useState({
    reason: '', disputedAmount: prefill.netPay || '', description: '',
    anonymous: false, receiptId: prefill.receiptId || '',
  });

  useEffect(() => { if (tab === 'history') fetchDisputes(); }, [tab]);

  async function fetchDisputes() {
    setLoading(true);
    try {
      const id = worker?.workerId || 'LL-KA-BLR-000001';
      const res = await disputeAPI.getByWorker(id);
      setDisputes(res.data?.disputes || res.data || []);
    } catch { setDisputes([]); } finally { setLoading(false); }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setVoiceNote(blob);
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.start();
      setRecording(true);
    } catch { alert('Microphone access dena hoga'); }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  async function handleSubmit() {
    if (!form.reason || !form.disputedAmount) { setMessage('Reason aur amount zaroori hai'); return; }
    setSubmitting(true); setMessage('');
    try {
      const payload = {
        workerId: worker?.workerId || 'LL-KA-BLR-000001',
        reason: form.reason,
        disputedAmount: Number(form.disputedAmount),
        description: form.description,
        anonymous: form.anonymous,
        receiptId: form.receiptId || undefined,
      };
      await disputeAPI.create(payload);
      setMessage('✅ Dispute file ho gaya!');
      setForm({ reason: '', disputedAmount: '', description: '', anonymous: false, receiptId: '' });
      setVoiceNote(null);
    } catch (err) { setMessage('❌ ' + (err.response?.data?.message || 'Error')); }
    finally { setSubmitting(false); }
  }

  return (
    <div className="px-4 pt-4 pb-4">
      <h1 className="text-2xl font-bold text-gray-800 mb-4">⚖️ Wage Dispute</h1>

      <div className="flex gap-2 mb-4">
        <button onClick={() => setTab('file')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${tab === 'file' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
          📝 File Dispute
        </button>
        <button onClick={() => { setTab('history'); fetchDisputes(); }}
          className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${tab === 'history' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
          📋 My Disputes ({disputes.length})
        </button>
      </div>

      {tab === 'file' && (
        <div className="space-y-3">
          <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100">
            <h3 className="font-bold text-blue-800 text-sm mb-2">How disputes work</h3>
            <div className="flex gap-1">
              {ESCALATION_STEPS.map((s, i) => (
                <div key={i} className="flex-1 text-center">
                  <span className="text-lg">{s.icon}</span>
                  <p className="text-xs font-semibold text-gray-700 mt-1">{s.label}</p>
                  <p className="text-xs text-gray-400">{s.time}</p>
                </div>
              ))}
            </div>
          </div>

          {prefill.receiptId && (
            <div className="bg-green-50 rounded-xl p-3 border border-green-200 text-sm text-green-700">
              Receipt: {prefill.receiptId} — ₹{prefill.netPay}
            </div>
          )}

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Reason *</label>
              <select value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })}
                className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-red-500">
                <option value="">Select reason</option>
                {REASONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Disputed Amount (₹) *</label>
              <input type="number" value={form.disputedAmount} onChange={e => setForm({ ...form, disputedAmount: e.target.value })}
                placeholder="Kitna paisa kam mila?" className="w-full border-2 border-gray-200 rounded-xl p-3 focus:outline-none focus:border-red-500" />
            </div>

            {form.receiptId && (
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Receipt ID</label>
                <input type="text" value={form.receiptId} readOnly
                  className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl p-3 text-gray-500" />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Description (Optional)</label>
              <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Kya hua tha? Detail mein batao..."
                className="w-full border-2 border-gray-200 rounded-xl p-3 h-24 resize-none focus:outline-none focus:border-red-500" />
            </div>

            {/* Voice Note */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Voice Note (Optional)</label>
              <div className="flex gap-2">
                {!recording && !voiceNote && (
                  <button onClick={startRecording}
                    className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl text-sm font-semibold hover:bg-gray-200 transition">
                    🎤 Record Voice Note
                  </button>
                )}
                {recording && (
                  <button onClick={stopRecording}
                    className="flex-1 bg-red-100 text-red-700 py-3 rounded-xl text-sm font-semibold animate-pulse">
                    ⏹ Stop Recording
                  </button>
                )}
                {voiceNote && !recording && (
                  <div className="flex-1 bg-green-50 text-green-700 py-3 rounded-xl text-sm font-semibold text-center">
                    ✅ Voice note recorded ({Math.round(voiceNote.size / 1024)}KB)
                    <button onClick={() => setVoiceNote(null)} className="ml-2 text-red-500 text-xs">✕ Remove</button>
                  </div>
                )}
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={form.anonymous} onChange={e => setForm({ ...form, anonymous: e.target.checked })}
                className="w-5 h-5 rounded text-red-600" />
              <div>
                <p className="text-sm font-semibold text-gray-800">Anonymous File</p>
                <p className="text-xs text-gray-500">Aapka naam nahi dikhega</p>
              </div>
            </label>
          </div>

          {message && <p className={`text-sm text-center ${message.startsWith('✅') ? 'text-green-600' : 'text-red-500'}`}>{message}</p>}

          <button onClick={handleSubmit} disabled={submitting || !form.reason || !form.disputedAmount}
            className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition disabled:opacity-50">
            {submitting ? '⏳ Filing...' : '⚖️ File Dispute'}
          </button>
        </div>
      )}

      {tab === 'history' && (
        <div className="space-y-3">
          {loading ? (
            [1, 2].map(i => <div key={i} className="h-32 bg-gray-100 rounded-2xl animate-pulse" />)
          ) : disputes.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <div className="text-5xl mb-3">✅</div>
              <p className="font-medium">No disputes filed</p>
            </div>
          ) : (
            disputes.map((d, i) => (
              <div key={d.disputeId || i} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-bold text-gray-800">{REASONS.find(r => r.value === d.reason)?.label || d.reason}</p>
                    <p className="text-xs text-gray-500">₹{d.disputedAmount} · {new Date(d.createdAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full font-semibold bg-gray-100 text-gray-600">
                    {d.status?.replace(/_/g, ' ')}
                  </span>
                </div>
                {d.currentDeadline && <DisputeTimer dispute={d} compact />}
                {d.description && <p className="text-sm text-gray-600 mt-2">{d.description}</p>}
                {d.voiceNote && (
                  <div className="mt-2 bg-gray-50 rounded-xl p-2 text-xs text-gray-500">🎤 Voice note attached</div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

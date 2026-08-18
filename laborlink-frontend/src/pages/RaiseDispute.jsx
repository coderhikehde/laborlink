import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const WORKER_ID = 'LL-KA-BLR-000001'; // For demo

const REASONS = [
  { id: 'wrong_amount', emoji: '💰', label: 'Amount galat hai', sublabel: 'Amount wrong' },
  { id: 'payment_not_received', emoji: '❌', label: 'Payment nahi mili', sublabel: 'Payment not received' },
  { id: 'wrong_deduction', emoji: '✂️', label: 'Deduction galat tha', sublabel: 'Wrong deduction' },
  { id: 'overtime_missing', emoji: '⏰', label: 'Overtime nahi mila', sublabel: 'Overtime missing' },
  { id: 'night_bonus_missing', emoji: '🌙', label: 'Raat ka bonus nahi mila', sublabel: 'Night bonus missing' },
];

export default function RaiseDispute() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [receipts, setReceipts] = useState([]);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [selectedReason, setSelectedReason] = useState(null);
  const [anonymous, setAnonymous] = useState(false);
  const [voiceBlob, setVoiceBlob] = useState(null);
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const mediaRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    fetchReceipts();
    const prefilledReceipt = searchParams.get('receiptId');
    if (prefilledReceipt) setSelectedReceipt(prefilledReceipt);
  }, []);

  async function fetchReceipts() {
    try {
      const res = await axios.get(`${API}/wages/${WORKER_ID}`);
      setReceipts(res.data.wages || res.data || []);
    } catch (err) {
      console.error('Failed to fetch receipts:', err);
    }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setVoiceBlob(blob);
        stream.getTracks().forEach(t => t.stop());
      };
      mr.start();
      mediaRef.current = mr;
      setRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime(t => {
          if (t >= 60) { stopRecording(); return 60; }
          return t + 1;
        });
      }, 1000);
    } catch (err) {
      alert('Microphone access denied');
    }
  }

  function stopRecording() {
    if (mediaRef.current) mediaRef.current.stop();
    clearInterval(timerRef.current);
    setRecording(false);
  }

  async function handleSubmit() {
    if (!selectedReceipt || !selectedReason) return;
    setSubmitting(true);
    try {
      // Convert voice blob to base64 for demo
      let voiceNoteUrl = null;
      if (voiceBlob) {
        const reader = new FileReader();
        voiceNoteUrl = await new Promise((resolve) => {
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(voiceBlob);
        });
      }

      const res = await axios.post(`${API}/disputes/create`, {
        receiptId: selectedReceipt,
        workerId: WORKER_ID,
        reason: selectedReason,
        anonymous,
        voiceNoteUrl,
      });

      setResult(res.data);
    } catch (err) {
      alert('Error filing dispute: ' + (err.response?.data?.error || err.message));
    } finally {
      setSubmitting(false);
    }
  }

  // ── Success Screen ─────────────────────────────────────
  if (result?.success) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-50 to-white flex flex-col items-center justify-center p-6">
        <div className="text-6xl mb-4">✅</div>
        <h1 className="text-2xl font-bold text-green-700 mb-2">Vivad Darj Ho Gaya!</h1>
        <p className="text-gray-600 mb-6 text-center">Your dispute has been filed successfully.</p>
        <div className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-sm text-center">
          <p className="text-sm text-gray-500 mb-1">Reference Number</p>
          <p className="text-2xl font-bold text-orange-600 mb-4">{result.disputeId}</p>
          <div className="bg-orange-50 rounded-xl p-4 text-left space-y-2 text-sm text-gray-600">
            <p>⏱ 2 ghante mein auto-review hoga</p>
            <p>📱 SMS aapke phone pe aayega</p>
            <p>📋 Status: SMS karein STATUS {result.disputeId} 56767 pe</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/')}
          className="mt-6 bg-orange-500 text-white px-8 py-3 rounded-2xl font-semibold hover:bg-orange-600 transition"
        >
          🏠 Ghar Wapas
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm px-4 py-4 flex items-center gap-3">
        <button onClick={() => step > 1 ? setStep(step - 1) : navigate(-1)}
          className="text-gray-500 hover:text-gray-700 text-xl">
          ←
        </button>
        <div>
          <h1 className="font-bold text-gray-800">Vivad Darj Karein</h1>
          <p className="text-xs text-gray-500">Raise a Dispute</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white px-4 pb-4">
        <div className="flex gap-1 mt-3">
          {[1, 2, 3, 4, 5].map(s => (
            <div key={s} className={`h-1 flex-1 rounded-full transition-all ${s <= step ? 'bg-orange-500' : 'bg-gray-200'}`} />
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-1">Step {step} of 5</p>
      </div>

      <div className="p-4 max-w-md mx-auto">

        {/* ── Step 1: Receipt Selection ───────────────────── */}
        {step === 1 && (
          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-1">Receipt chunein</h2>
            <p className="text-sm text-gray-500 mb-4">Konsi payment ka vivad hai?</p>
            <div className="space-y-3">
              {receipts.length === 0 && (
                <p className="text-gray-400 text-center py-8">Koi receipt nahi mili</p>
              )}
              {receipts.map((r) => (
                <button
                  key={r.receiptId}
                  onClick={() => setSelectedReceipt(r.receiptId)}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition ${
                    selectedReceipt === r.receiptId
                      ? 'border-orange-500 bg-orange-50'
                      : 'border-gray-200 bg-white'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold text-gray-800">{r.receiptId}</p>
                      <p className="text-xs text-gray-500">{r.date}</p>
                      <p className="text-xs text-gray-500">{r.siteId}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">₹{r.netPay}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${
                        r.paymentStatus === 'paid'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {r.paymentStatus}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <button
              onClick={() => setStep(2)}
              disabled={!selectedReceipt}
              className="mt-6 w-full bg-orange-500 text-white py-3 rounded-2xl font-semibold disabled:opacity-40 hover:bg-orange-600 transition"
            >
              Aage →
            </button>
          </div>
        )}

        {/* ── Step 2: Reason ──────────────────────────────── */}
        {step === 2 && (
          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-1">Kaaran chunein</h2>
            <p className="text-sm text-gray-500 mb-4">Kya problem hai?</p>
            <div className="space-y-3">
              {REASONS.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelectedReason(r.id)}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition flex items-center gap-4 ${
                    selectedReason === r.id
                      ? 'border-orange-500 bg-orange-50'
                      : 'border-gray-200 bg-white'
                  }`}
                >
                  <span className="text-3xl">{r.emoji}</span>
                  <div>
                    <p className="font-semibold text-gray-800">{r.label}</p>
                    <p className="text-xs text-gray-500">{r.sublabel}</p>
                  </div>
                </button>
              ))}
            </div>
            <button
              onClick={() => setStep(3)}
              disabled={!selectedReason}
              className="mt-6 w-full bg-orange-500 text-white py-3 rounded-2xl font-semibold disabled:opacity-40 hover:bg-orange-600 transition"
            >
              Aage →
            </button>
          </div>
        )}

        {/* ── Step 3: Voice Note ──────────────────────────── */}
        {step === 3 && (
          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-1">Voice Note (optional)</h2>
            <p className="text-sm text-gray-500 mb-6">Apni baat record karein (max 60 seconds)</p>
            <div className="bg-white rounded-2xl shadow p-6 text-center">
              {!voiceBlob ? (
                <>
                  {recording ? (
                    <div>
                      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                        <span className="text-3xl">🎤</span>
                      </div>
                      <p className="text-red-500 font-bold text-lg mb-2">{recordingTime}s / 60s</p>
                      <button
                        onClick={stopRecording}
                        className="bg-red-500 text-white px-6 py-2 rounded-xl font-semibold hover:bg-red-600 transition"
                      >
                        ⏹ Stop
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <span className="text-3xl">🎤</span>
                      </div>
                      <p className="text-gray-500 mb-4 text-sm">Record karein apni shikayat</p>
                      <button
                        onClick={startRecording}
                        className="bg-orange-500 text-white px-6 py-2 rounded-xl font-semibold hover:bg-orange-600 transition"
                      >
                        🎤 Record Shuru Karein
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <div className="text-5xl mb-3">✅</div>
                  <p className="text-green-600 font-semibold mb-2">Voice note recorded!</p>
                  <p className="text-gray-500 text-sm mb-4">{recordingTime} seconds</p>
                  <audio controls src={URL.createObjectURL(voiceBlob)} className="w-full mb-3" />
                  <button
                    onClick={() => { setVoiceBlob(null); setRecordingTime(0); }}
                    className="text-red-500 text-sm underline"
                  >
                    Delete karo
                  </button>
                </div>
              )}
            </div>
            <button
              onClick={() => setStep(4)}
              className="mt-6 w-full bg-orange-500 text-white py-3 rounded-2xl font-semibold hover:bg-orange-600 transition"
            >
              Aage →
            </button>
            <button
              onClick={() => setStep(4)}
              className="mt-2 w-full text-gray-400 py-2 text-sm"
            >
              Skip karein →
            </button>
          </div>
        )}

        {/* ── Step 4: Anonymous ───────────────────────────── */}
        {step === 4 && (
          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-1">Apni pehchaan?</h2>
            <p className="text-sm text-gray-500 mb-6">Kya aap apna naam chhupaana chahte hain?</p>
            <div className="bg-white rounded-2xl shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="font-semibold text-gray-800">🕵️ Anonymous rahein</p>
                  <p className="text-xs text-gray-500 mt-1">Contractor ko sirf "Anonymous Worker" dikhega</p>
                </div>
                <button
                  onClick={() => setAnonymous(!anonymous)}
                  className={`w-14 h-7 rounded-full transition-all relative ${anonymous ? 'bg-orange-500' : 'bg-gray-300'}`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full absolute top-1 transition-all ${anonymous ? 'left-8' : 'left-1'}`} />
                </button>
              </div>
              {anonymous && (
                <div className="bg-orange-50 rounded-xl p-3 text-sm text-orange-700">
                  <p>✅ Aapka naam chhupaaya jayega</p>
                  <p>✅ Sirf system ko pata hoga</p>
                  <p>✅ Legal purposes ke liye record hoga</p>
                </div>
              )}
            </div>
            <button
              onClick={() => setStep(5)}
              className="mt-6 w-full bg-orange-500 text-white py-3 rounded-2xl font-semibold hover:bg-orange-600 transition"
            >
              Aage →
            </button>
          </div>
        )}

        {/* ── Step 5: Confirm & Submit ────────────────────── */}
        {step === 5 && (
          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-1">Confirm karein</h2>
            <p className="text-sm text-gray-500 mb-4">Sab theek hai?</p>
            <div className="bg-white rounded-2xl shadow p-4 space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-500 text-sm">Receipt</span>
                <span className="font-semibold text-sm">{selectedReceipt}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 text-sm">Kaaran</span>
                <span className="font-semibold text-sm">
                  {REASONS.find(r => r.id === selectedReason)?.label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 text-sm">Voice Note</span>
                <span className="font-semibold text-sm">{voiceBlob ? '✅ Yes' : '❌ No'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 text-sm">Anonymous</span>
                <span className="font-semibold text-sm">{anonymous ? '✅ Yes' : '❌ No'}</span>
              </div>
            </div>
            <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-700 mb-6 space-y-1">
              <p>⏱ 2 ghante mein auto-review</p>
              <p>📱 SMS confirmation milega</p>
              <p>⚖️ Fair process guaranteed</p>
            </div>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full bg-orange-500 text-white py-4 rounded-2xl font-bold text-lg hover:bg-orange-600 transition disabled:opacity-50"
            >
              {submitting ? '⏳ Darj ho raha hai...' : '✅ Vivad Darj Karein'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

import { useState, useEffect } from 'react';

const IVR_STEPS = [
  { label: 'Call connect ho rahi hai...', icon: '📞', seconds: 0 },
  { label: '"Namaste! LaborLink se aapko naukri ka offer mila hai."', icon: '🗣️', seconds: 3 },
  { label: '"Job: {jobTitle} · {site} · ₹{dailyWage}/din"', icon: '💼', seconds: 8 },
  { label: '"Accept karne ke liye 1 dabayein. Baad mein dekhne ke liye 2. Cancel ke liye 9."', icon: '⌨️', seconds: 15 },
];

export default function IVRJobOffer({ job, phone, onAccept, onDecline }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [ringing, setRinging] = useState(true);

  useEffect(() => {
    if (!job || ringing) return;
    const timers = [];
    IVR_STEPS.forEach((step, i) => {
      if (i === 0) return;
      timers.push(setTimeout(() => setStepIndex(i), step.seconds * 1000));
    });
    return () => timers.forEach(clearTimeout);
  }, [job, ringing]);

  if (!job) return null;

  const step = IVR_STEPS[stepIndex] || IVR_STEPS[IVR_STEPS.length - 1];

  function handleAccept() {
    setAccepted(true);
    onAccept?.(job);
  }

  function handleReject() {
    setRejected(true);
    onDecline?.(job);
  }

  return (
    <div className="bg-gray-900 rounded-2xl overflow-hidden border border-gray-700 shadow-lg">
      {/* Phone header */}
      <div className="bg-gray-800 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-300 font-medium">📱 Incoming Call · LaborLink IVR</span>
        </div>
        <span className="text-[10px] text-gray-500">+91-1800-LL-HELP</span>
      </div>

      <div className="p-4 text-center">
        {/* Caller ID */}
        <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-3xl mx-auto mb-2">
          📞
        </div>
        <p className="text-white font-bold">LaborLink Job Offer</p>
        <p className="text-gray-400 text-xs mb-4">Calling {phone || 'worker'}...</p>

        {ringing ? (
          <>
            <div className="flex justify-center gap-2 my-6">
              {[0, 1, 2].map(i => (
                <span key={i} className="w-2 h-2 bg-green-400 rounded-full animate-ping" style={{ animationDelay: `${i * 0.2}s` }} />
              ))}
            </div>
            <button
              onClick={() => setRinging(false)}
              className="w-full bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition"
            >
              📲 Call Uthayein (Answer)
            </button>
          </>
        ) : accepted || rejected ? (
          <div className="py-6">
            {accepted ? (
              <>
                <div className="text-5xl mb-3">🎉</div>
                <p className="text-green-400 font-bold text-lg">Job Accept Ho Gayi!</p>
                <p className="text-gray-400 text-sm mt-1">Aapki {job.title || 'job'} ke liye selection confirm hua hai. Kal subah site pe report karein.</p>
              </>
            ) : (
              <>
                <div className="text-5xl mb-3">🙏</div>
                <p className="text-gray-300 font-bold text-lg">Offer Decline Kiya</p>
                <p className="text-gray-400 text-sm mt-1">Koi baat nahi. Naye offers aate rahenge.</p>
              </>
            )}
            <button onClick={() => { setAccepted(false); setRejected(false); setRinging(true); setStepIndex(0); }}
              className="mt-4 text-xs text-blue-400 underline">
              🔄 Demo dobara chalayein
            </button>
          </div>
        ) : (
          <>
            {/* IVR message progress */}
            <div className="bg-gray-800 rounded-xl p-3 my-4 text-left min-h-[64px]">
              <p className="text-gray-300 text-sm whitespace-pre-wrap">
                {step.icon} {step.label
                  .replace('{jobTitle}', job.title || 'Mazdoori')
                  .replace('{site}', job.siteName || 'Construction Site')
                  .replace('{dailyWage}', job.dailyWage || job.wage || '500')}
              </p>
            </div>

            {/* Keypad */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <button onClick={handleAccept}
                className="bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 transition active:scale-95">
                1<br /><span className="text-[10px] font-normal">Accept</span>
              </button>
              <button
                className="bg-gray-700 text-white py-3 rounded-xl font-bold">
                2<br /><span className="text-[10px] font-normal">Baad Mein</span>
              </button>
              <button onClick={handleReject}
                className="bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition active:scale-95">
                9<br /><span className="text-[10px] font-normal">Cancel</span>
              </button>
            </div>

            <div className="space-y-2">
              <button onClick={handleAccept}
                className="w-full bg-green-500 text-white py-2.5 rounded-xl font-semibold hover:bg-green-600 transition">
                ✅ 1 — Job Accept Karein
              </button>
              <button onClick={handleReject}
                className="w-full bg-gray-700 text-gray-300 py-2.5 rounded-xl font-semibold hover:bg-gray-600 transition">
                ✕ 9 — Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
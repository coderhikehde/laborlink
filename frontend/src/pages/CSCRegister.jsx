import { useState } from 'react';
import axios from 'axios';

const SKILLS = [
  { value: 'mason',       label: 'Mason',       icon: '🧱' },
  { value: 'helper',      label: 'Helper',      icon: '🔨' },
  { value: 'electrician', label: 'Electrician', icon: '⚡' },
  { value: 'plumber',     label: 'Plumber',     icon: '🔧' },
  { value: 'painter',     label: 'Painter',     icon: '🎨' },
  { value: 'carpenter',   label: 'Carpenter',   icon: '🪚' },
  { value: 'welder',      label: 'Welder',      icon: '🔩' },
  { value: 'scaffolder',  label: 'Scaffolder',  icon: '🏗️' },
  { value: 'driver',      label: 'Driver',      icon: '🚛' },
  { value: 'other',       label: 'Other',       icon: '🛠️' },
];

const LANGUAGES = [
  'Hindi','Tamil','Telugu','Kannada','Malayalam',
  'Marathi','Bengali','Gujarati','Odia','Punjabi','Bhojpuri',
];

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh',
  'Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka',
  'Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram',
  'Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana',
  'Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi',
  'Jammu and Kashmir','Ladakh','Chandigarh','Puducherry',
];

const RADIUS_OPTIONS = [5, 10, 20, 50];

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const emptyForm = {
  name: '', phone: '', aadhaarLast4: '', gender: '',
  skills: [], experienceLevel: '', language: '',
  district: '', state: '',
  ec1Name: '', ec1Phone: '', ec2Name: '', ec2Phone: '',
  bankAccount: '', upiId: '', travelRadius: 10,
};

export default function CSCRegister() {
  const [form,    setForm]    = useState(emptyForm);
  const [errors,  setErrors]  = useState({});
  const [step,    setStep]    = useState('form');   // form | consent | success
  const [loading, setLoading] = useState(false);
  const [workerId,setWorkerId]= useState('');

  // ── Field change ────────────────────────────────────────────────────────────
  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  }

  function toggleSkill(skill) {
    setForm((f) => ({
      ...f,
      skills: f.skills.includes(skill)
        ? f.skills.filter((s) => s !== skill)
        : [...f.skills, skill],
    }));
    setErrors((er) => ({ ...er, skills: '' }));
  }

  function handleRadius(e) {
    setForm((f) => ({ ...f, travelRadius: Number(e.target.value) }));
  }

  // ── Client-side validation ───────────────────────────────────────────────────
  function validate() {
    const e = {};
    if (!form.name.trim() || form.name.trim().length < 2)
      e.name = 'Name must be at least 2 characters.';
    if (!/^[6-9]\d{9}$/.test(form.phone))
      e.phone = 'Enter a valid 10-digit Indian mobile number.';
    if (!/^\d{4}$/.test(form.aadhaarLast4))
      e.aadhaarLast4 = 'Enter exactly 4 numeric digits.';
    if (form.skills.length === 0)
      e.skills = 'Select at least one skill.';
    if (!form.language)
      e.language = 'Select a language.';
    if (!form.state)
      e.state = 'Select a state.';
    if (!form.district.trim())
      e.district = 'Enter district.';
    if (!form.ec1Name.trim())
      e.ec1Name = 'Emergency contact 1 name is required.';
    if (!/^[6-9]\d{9}$/.test(form.ec1Phone))
      e.ec1Phone = 'Enter a valid 10-digit number.';
    if (form.ec1Phone === form.phone)
      e.ec1Phone = 'Must be different from worker phone.';
    return e;
  }

  // ── Submit from form → consent screen ──────────────────────────────────────
  function handleFormSubmit(e) {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length > 0) { setErrors(e2); return; }
    setStep('consent');
  }

  // ── Confirm consent → call API ──────────────────────────────────────────────
  async function handleConsentConfirm() {
    setLoading(true);
    try {
      const payload = {
        name:           form.name.trim(),
        phone:          form.phone.trim(),
        aadhaarLast4:   form.aadhaarLast4.trim(),
        gender:         form.gender || null,
        skills:         form.skills,
        experienceLevel:form.experienceLevel || null,
        language:       form.language.toLowerCase(),
        district:       form.district.trim(),
        state:          form.state,
        emergencyContact1: { name: form.ec1Name.trim(), phone: form.ec1Phone.trim() },
        emergencyContact2: form.ec2Phone
          ? { name: form.ec2Name.trim(), phone: form.ec2Phone.trim() }
          : undefined,
        bankAccount:    form.bankAccount.trim() || null,
        upiId:          form.upiId.trim() || null,
        travelRadius:   form.travelRadius,
        registeredBy:   'csc_agent',
        consentRecord: {
          timestamp: new Date().toISOString(),
          language:  form.language.toLowerCase(),
          method:    'agent_confirmed',
        },
      };

      const { data } = await axios.post(`${API}/api/workers/register`, payload);
      setWorkerId(data.workerId);
      setStep('success');
    } catch (err) {
      const serverErrors = err.response?.data?.errors || {};
      if (Object.keys(serverErrors).length > 0) {
        setErrors(serverErrors);
        setStep('form');
      } else {
        alert(err.response?.data?.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  // ── Reset ───────────────────────────────────────────────────────────────────
  function handleReset() {
    setForm(emptyForm);
    setErrors({});
    setStep('form');
    setWorkerId('');
  }

  // ── Render: Success ──────────────────────────────────────────────────────────
  if (step === 'success') {
    return (
      <div className="min-h-screen bg-green-50 flex flex-col items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full text-center">
          <div className="text-6xl mb-4">✅</div>
          <h1 className="text-2xl font-bold text-green-700 mb-2">Registration Complete!</h1>
          <p className="text-gray-500 mb-6">Worker ID Card:</p>
          <div className="bg-green-100 border-2 border-green-400 rounded-xl p-6 mb-6">
            <p className="text-xs text-gray-500 mb-1">Worker ID</p>
            <p className="text-3xl font-mono font-bold text-green-800 tracking-widest">
              {workerId}
            </p>
          </div>
          <p className="text-sm text-gray-500 mb-6">
            Welcome SMS has been sent to the worker's phone.
          </p>
          <button
            onClick={handleReset}
            className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition mb-3"
          >
            Register Another Worker
          </button>
          <button
            disabled
            className="w-full bg-gray-200 text-gray-500 py-3 rounded-xl font-semibold cursor-not-allowed"
          >
            Download ID Card (Phase 3)
          </button>
        </div>
      </div>
    );
  }

  // ── Render: Consent ──────────────────────────────────────────────────────────
  if (step === 'consent') {
    return (
      <div className="min-h-screen bg-blue-50 flex flex-col items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full">
          <h2 className="text-xl font-bold text-center text-blue-800 mb-2">
            Audio Consent
          </h2>
          <p className="text-center text-gray-500 text-sm mb-6">
            Playing consent message in{' '}
            <span className="font-semibold">{form.language}</span>...
          </p>

          {/* Fake audio player */}
          <div className="bg-gray-100 rounded-xl p-4 mb-6 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white text-lg flex-shrink-0">
              ▶
            </div>
            <div className="flex-1">
              <div className="h-2 bg-blue-200 rounded-full overflow-hidden">
                <div className="h-2 bg-blue-600 rounded-full animate-pulse w-2/3" />
              </div>
              <p className="text-xs text-gray-400 mt-1">Consent message playing...</p>
            </div>
          </div>

          {/* Consent text */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 text-sm text-gray-700">
            <p className="font-semibold mb-2">What data we store:</p>
            <ul className="list-disc list-inside space-y-1 text-gray-600">
              <li>Your name and phone number</li>
              <li>Your skills and work history</li>
              <li>Daily attendance records</li>
              <li>Wage receipts (your proof of earnings)</li>
              <li>Only last 4 digits of Aadhaar</li>
            </ul>
            <p className="mt-3 text-xs text-gray-500">
              You can request data deletion anytime by calling 1800-XXX-XXXX.
            </p>
          </div>

          <button
            onClick={handleConsentConfirm}
            disabled={loading}
            className="w-full bg-green-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-green-700 transition disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Registering...
              </>
            ) : (
              '✅ Worker Confirmed — Press 1 to Agree'
            )}
          </button>

          <button
            onClick={() => setStep('form')}
            disabled={loading}
            className="w-full mt-3 text-gray-500 text-sm underline"
          >
            ← Back to form
          </button>
        </div>
      </div>
    );
  }

  // ── Render: Form ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="bg-blue-700 text-white rounded-2xl p-6 mb-6 text-center">
          <h1 className="text-2xl font-bold">LaborLink</h1>
          <p className="text-blue-200 text-sm mt-1">CSC Agent — Worker Registration</p>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-5" noValidate>

          {/* Name */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              name="name" value={form.name} onChange={handleChange}
              placeholder="Ramesh Kumar"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>

          {/* Phone */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Phone Number <span className="text-red-500">*</span>
            </label>
            <input
              name="phone" value={form.phone} onChange={handleChange}
              placeholder="9000000001" maxLength={10} type="tel"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            {form.phone.length > 0 && (
              <p className={`text-xs mt-1 ${/^[6-9]\d{9}$/.test(form.phone) ? 'text-green-600' : 'text-red-500'}`}>
                {/^[6-9]\d{9}$/.test(form.phone) ? '✓ Valid number' : 'Invalid number'}
              </p>
            )}
            {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
          </div>

          {/* Aadhaar Last 4 */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Aadhaar Last 4 Digits <span className="text-red-500">*</span>
            </label>
            <input
              name="aadhaarLast4" value={form.aadhaarLast4} onChange={handleChange}
              placeholder="XXXX" maxLength={4} type="text"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            {errors.aadhaarLast4 && <p className="text-red-500 text-xs mt-1">{errors.aadhaarLast4}</p>}
          </div>

          {/* Gender */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Gender</label>
            <select
              name="gender" value={form.gender} onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="">Select gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Skills */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Skills <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SKILLS.map((sk) => (
                <button
                  key={sk.value} type="button"
                  onClick={() => toggleSkill(sk.value)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition ${
                    form.skills.includes(sk.value)
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                  }`}
                >
                  <span>{sk.icon}</span>{sk.label}
                </button>
              ))}
            </div>
            {errors.skills && <p className="text-red-500 text-xs mt-2">{errors.skills}</p>}
          </div>

          {/* Experience Level */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Experience Level
            </label>
            <div className="flex gap-3">
              {[
                { value: 'beginner',     label: '🌱 Beginner' },
                { value: 'intermediate', label: '📈 Intermediate' },
                { value: 'expert',       label: '⭐ Expert' },
              ].map((lvl) => (
                <button
                  key={lvl.value} type="button"
                  onClick={() => setForm((f) => ({ ...f, experienceLevel: lvl.value }))}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition ${
                    form.experienceLevel === lvl.value
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-blue-400'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Preferred Language <span className="text-red-500">*</span>
            </label>
            <select
              name="language" value={form.language} onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="">Select language</option>
              {LANGUAGES.map((l) => (
                <option key={l} value={l.toLowerCase()}>{l}</option>
              ))}
            </select>
            {errors.language && <p className="text-red-500 text-xs mt-1">{errors.language}</p>}
          </div>

          {/* District + State */}
          <div className="bg-white rounded-xl p-4 shadow-sm space-y-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Home District <span className="text-red-500">*</span>
              </label>
              <input
                name="district" value={form.district} onChange={handleChange}
                placeholder="e.g. Pune"
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              {errors.district && <p className="text-red-500 text-xs mt-1">{errors.district}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">
                Home State <span className="text-red-500">*</span>
              </label>
              <select
                name="state" value={form.state} onChange={handleChange}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              {errors.state && <p className="text-red-500 text-xs mt-1">{errors.state}</p>}
            </div>
          </div>

          {/* Emergency Contact 1 */}
          <div className="bg-white rounded-xl p-4 shadow-sm space-y-3">
            <p className="text-sm font-semibold text-gray-700">
              Emergency Contact 1 <span className="text-red-500">*</span>
            </p>
            <input
              name="ec1Name" value={form.ec1Name} onChange={handleChange}
              placeholder="Contact name"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            {errors.ec1Name && <p className="text-red-500 text-xs">{errors.ec1Name}</p>}
            <input
              name="ec1Phone" value={form.ec1Phone} onChange={handleChange}
              placeholder="10-digit phone" maxLength={10} type="tel"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            {errors.ec1Phone && <p className="text-red-500 text-xs">{errors.ec1Phone}</p>}
          </div>

          {/* Emergency Contact 2 */}
          <div className="bg-white rounded-xl p-4 shadow-sm space-y-3">
            <p className="text-sm font-semibold text-gray-700">Emergency Contact 2 (optional)</p>
            <input
              name="ec2Name" value={form.ec2Name} onChange={handleChange}
              placeholder="Contact name"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <input
              name="ec2Phone" value={form.ec2Phone} onChange={handleChange}
              placeholder="10-digit phone" maxLength={10} type="tel"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          {/* Bank + UPI */}
          <div className="bg-white rounded-xl p-4 shadow-sm space-y-3">
            <p className="text-sm font-semibold text-gray-700">Payment Details (optional)</p>
            <input
              name="bankAccount" value={form.bankAccount} onChange={handleChange}
              placeholder="Bank account number"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <input
              name="upiId" value={form.upiId} onChange={handleChange}
              placeholder="UPI ID (e.g. ramesh@upi)"
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          {/* Travel Radius */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Travel Radius: <span className="text-blue-600 font-bold">{form.travelRadius} km</span>
            </label>
            <input
              type="range" min="5" max="50" step="5"
              value={form.travelRadius} onChange={handleRadius}
              className="w-full accent-blue-600"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              {RADIUS_OPTIONS.map((r) => <span key={r}>{r}km</span>)}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="w-full bg-blue-700 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-800 transition shadow-md"
          >
            Next → Play Consent Audio
          </button>
        </form>
      </div>
    </div>
  );
}

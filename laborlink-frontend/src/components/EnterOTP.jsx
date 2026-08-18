import { useState, useRef } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function EnterOTP({ siteId, workerId, onSuccess }) {
  const [digits,  setDigits]  = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const inputs = useRef([]);

  function handleChange(index, value) {
    if (!/^\d?$/.test(value)) return;
    const newDigits = [...digits];
    newDigits[index] = value;
    setDigits(newDigits);
    if (value && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const otp = digits.join('');
    if (otp.length < 6) return;

    setLoading(true);
    setMessage('');

    try {
      const { data } = await axios.post(`${API}/api/supervisor/otp/verify`, {
        siteId,
        otp,
        workerId,
        verifiedBy: 'otp',
      });

      if (data.success) {
        setSuccess(true);
        setMessage('✅ OTP verified! Attendance dual-verified.');
        if (onSuccess) onSuccess();
      } else {
        setMessage('❌ ' + (data.message || 'Invalid OTP'));
      }
    } catch (err) {
      setMessage('❌ ' + (err.response?.data?.message || 'Verification failed'));
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="text-center p-6">
        <div className="text-5xl mb-3">✅</div>
        <p className="text-green-700 font-bold text-lg">Dual Verified!</p>
        <p className="text-gray-500 text-sm mt-1">Attendance confirmed.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-md p-6">
      <h2 className="text-lg font-bold text-gray-800 text-center mb-2">
        Supervisor ka code daliye
      </h2>
      <p className="text-gray-500 text-sm text-center mb-6">
        Supervisor ke phone pe dikhne wala 6-digit code
      </p>

      <form onSubmit={handleSubmit}>
        <div className="flex gap-2 justify-center mb-6">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => (inputs.current[i] = el)}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              maxLength={1}
              type="tel"
              className="w-12 h-14 text-center text-2xl font-bold border-2 rounded-xl focus:border-blue-500 focus:outline-none"
            />
          ))}
        </div>

        {message && (
          <p className={`text-center text-sm mb-4 ${message.startsWith('✅') ? 'text-green-600' : 'text-red-500'}`}>
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || digits.join('').length < 6}
          className="w-full bg-blue-700 text-white py-3 rounded-xl font-bold hover:bg-blue-800 transition disabled:opacity-50">
          {loading ? 'Verifying...' : 'Verify OTP'}
        </button>
      </form>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { attendanceAPI } from '../services/api';

export default function AttendanceSummary({ workerId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!workerId) return;
    fetchAttendance();
  }, [workerId]);

  async function fetchAttendance() {
    setLoading(true);
    try {
      const res = await attendanceAPI.getWorker(workerId);
      setData(res.data);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-4 animate-pulse">
        <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
        <div className="h-16 bg-gray-200 rounded" />
      </div>
    );
  }

  const records = data?.records || data?.attendance || [];
  const todayRecord = records.find(r => {
    const d = new Date(r.date || r.createdAt);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  });

  const thisMonth = records.filter(r => {
    const d = new Date(r.date || r.createdAt);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const daysPresent = thisMonth.length;
  const isPresentToday = !!todayRecord;
  const isCheckedIn = todayRecord && todayRecord.checkIn && !todayRecord.checkOut;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-gray-800">Today's Attendance</h3>
        <span className={`text-xs font-bold px-3 py-1 rounded-full ${
          isCheckedIn ? 'bg-green-100 text-green-700' :
          isPresentToday ? 'bg-blue-100 text-blue-700' :
          'bg-gray-100 text-gray-500'
        }`}>
          {isCheckedIn ? 'Checked In' : isPresentToday ? 'Present' : 'Not yet'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-3">
        <div className="bg-green-50 rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-green-700">{daysPresent}</p>
          <p className="text-xs text-green-600">This Month</p>
        </div>
        <div className="bg-blue-50 rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-blue-700">{todayRecord?.checkIn ? new Date(todayRecord.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}</p>
          <p className="text-xs text-blue-600">Check In</p>
        </div>
        <div className="bg-orange-50 rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-orange-700">{todayRecord?.checkOut ? new Date(todayRecord.checkOut).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}</p>
          <p className="text-xs text-orange-600">Check Out</p>
        </div>
      </div>

      {todayRecord?.method && (
        <p className="text-xs text-gray-500 text-center">
          Via: {todayRecord.method === 'qr_scan' ? '📱 QR Scan' :
                todayRecord.method === 'missed_call' ? '📞 Missed Call' :
                todayRecord.method === 'otp_verified' ? '🔑 OTP Verified' :
                todayRecord.method}
          {todayRecord.dualVerified && ' · ✅ Dual Verified'}
        </p>
      )}

      <button onClick={fetchAttendance} className="w-full text-xs text-gray-400 mt-2 hover:text-gray-600">
        🔄 Refresh
      </button>
    </div>
  );
}

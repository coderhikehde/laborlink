import { useState, useEffect } from 'react';

const STATUS_CONFIG = {
  pending_auto_review: { label: 'Auto Review', color: 'blue', icon: '🤖', deadline: 2 },
  pending_supervisor: { label: 'Supervisor Review', color: 'orange', icon: '👷', deadline: 4 },
  pending_manager: { label: 'Manager Review', color: 'purple', icon: '👔', deadline: 24 },
  govt_escalated: { label: 'Govt Escalated', color: 'red', icon: '🏛️', deadline: null },
  supervisor_resolved: { label: 'Resolved', color: 'green', icon: '✅', deadline: null },
  auto_resolved: { label: 'Auto Resolved', color: 'teal', icon: '🤖', deadline: null },
};

export default function DisputeTimer({ dispute, compact = false }) {
  const [remaining, setRemaining] = useState('');
  const [urgency, setUrgency] = useState('green');
  const [pct, setPct] = useState(100);

  useEffect(() => {
    if (!dispute?.currentDeadline && !dispute?.createdAt) return;

    function update() {
      const now = Date.now();
      const deadline = dispute.currentDeadline
        ? new Date(dispute.currentDeadline).getTime()
        : null;

      if (!deadline) {
        setRemaining('No deadline');
        setUrgency('gray');
        return;
      }

      const diff = Math.max(0, deadline - now);
      const totalMs = deadline - new Date(dispute.createdAt || dispute.currentDeadline).getTime();
      const elapsed = totalMs - diff;
      setPct(Math.max(0, Math.min(100, ((totalMs - elapsed) / totalMs) * 100)));

      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;

      if (diff === 0) {
        setRemaining('⏰ Time expired — escalating...');
        setUrgency('red');
      } else if (hours > 0) {
        setRemaining(`${hours}h ${mins}m left`);
        setUrgency(hours > 2 ? 'green' : hours > 1 ? 'yellow' : 'red');
      } else {
        setRemaining(`${mins}m left`);
        setUrgency(minutes > 60 ? 'yellow' : 'red');
      }
    }

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [dispute]);

  const status = STATUS_CONFIG[dispute?.status] || { label: dispute?.status, color: 'gray', icon: '❓' };
  const colorMap = {
    green: 'bg-green-100 text-green-700 border-green-200',
    yellow: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    red: 'bg-red-100 text-red-700 border-red-200',
    orange: 'bg-orange-100 text-orange-700 border-orange-200',
    blue: 'bg-blue-100 text-blue-700 border-blue-200',
    purple: 'bg-purple-100 text-purple-700 border-purple-200',
    teal: 'bg-teal-100 text-teal-700 border-teal-200',
    gray: 'bg-gray-100 text-gray-700 border-gray-200',
  };
  const barColors = {
    green: 'bg-green-500', yellow: 'bg-yellow-500', red: 'bg-red-500',
    orange: 'bg-orange-500', blue: 'bg-blue-500', purple: 'bg-purple-500',
    teal: 'bg-teal-500', gray: 'bg-gray-400',
  };

  if (compact) {
    return (
      <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold border ${colorMap[urgency] || colorMap.gray}`}>
        <span>{status.icon}</span>
        <span>{remaining || status.label}</span>
      </div>
    );
  }

  return (
    <div className={`rounded-xl border p-3 ${colorMap[urgency] || colorMap.gray}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-lg">{status.icon}</span>
          <span className="font-semibold text-sm">{status.label}</span>
        </div>
        <span className="font-mono font-bold text-sm">{remaining}</span>
      </div>
      <div className="w-full bg-white/50 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all ${barColors[urgency] || barColors.gray}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

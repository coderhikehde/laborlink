import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API = 'http://localhost:5000/api';
const SITE_ID = 'DEMO-SITE-001';

function TimeRemaining({ deadline }) {
  const [remaining, setRemaining] = useState('');
  const [urgency, setUrgency] = useState('green');

  useEffect(() => {
    function update() {
      const now = Date.now();
      const end = new Date(deadline).getTime();
      const diff = Math.max(0, end - now);
      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(minutes / 60);
      const mins = minutes % 60;

      if (minutes > 120) setUrgency('green');
      else if (minutes > 60) setUrgency('yellow');
      else setUrgency('red');

      if (diff === 0) setRemaining('⏰ Expired!');
      else if (hours > 0) setRemaining(`${hours}h ${mins}m remaining`);
      else setRemaining(`${mins}m remaining`);
    }
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [deadline]);

  const colors = {
    green: 'bg-green-100 text-green-700',
    yellow: 'bg-yellow-100 text-yellow-700',
    red: 'bg-red-100 text-red-700 animate-pulse',
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-bold ${colors[urgency]}`}>
      ⏱ {remaining}
    </span>
  );
}

function reasonLabel(reason) {
  const map = {
    wrong_amount: '💰 Amount galat hai',
    payment_not_received: '❌ Payment nahi mili',
    wrong_deduction: '✂️ Deduction galat tha',
    overtime_missing: '⏰ Overtime nahi mila',
    night_bonus_missing: '🌙 Raat ka bonus nahi mila',
    other: '📝 Anya kaaran',
  };
  return map[reason] || reason;
}

function statusBadge(status) {
  const map = {
    pending_auto_review: { label: 'Auto Review', color: 'bg-blue-100 text-blue-700' },
    pending_supervisor: { label: 'Aapke paas', color: 'bg-orange-100 text-orange-700' },
    pending_manager: { label: 'Manager ke paas', color: 'bg-purple-100 text-purple-700' },
    govt_escalated: { label: 'Govt Escalated', color: 'bg-red-100 text-red-700' },
    supervisor_resolved: { label: 'Resolved', color: 'bg-green-100 text-green-700' },
    auto_resolved: { label: 'Auto Resolved', color: 'bg-teal-100 text-teal-700' },
  };
  const s = map[status] || { label: status, color: 'bg-gray-100 text-gray-700' };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${s.color}`}>
      {s.label}
    </span>
  );
}

export default function DisputeInbox() {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeDispute, setActiveDispute] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [actionText, setActionText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const fetchDisputes = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/disputes/site/${SITE_ID}`);
      setDisputes(res.data.disputes || []);
    } catch (err) {
      console.error('Failed to fetch disputes:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDisputes();
    const interval = setInterval(fetchDisputes, 30000);
    return () => clearInterval(interval);
  }, [fetchDisputes]);

  async function handleAction(disputeId, action) {
    if (!actionText && action !== 'approved') {
      setMessage('Please enter a reason or evidence.');
      return;
    }
    setSubmitting(true);
    try {
      await axios.put(`${API}/disputes/${disputeId}/respond`, {
        action,
        reason: action === 'rejected' ? actionText : undefined,
        evidence: action === 'evidence_added' ? actionText : undefined,
        notes: action === 'approved' ? actionText : undefined,
      });
      setMessage('✅ Response submitted!');
      setActiveDispute(null);
      setActionType(null);
      setActionText('');
      fetchDisputes();
    } catch (err) {
      setMessage('❌ Failed to submit response.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin text-4xl">⚖️</div>
        <span className="ml-3 text-gray-600">Loading disputes...</span>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-4">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">⚖️ Dispute Inbox</h2>
        <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-sm font-semibold">
          {disputes.length} Open
        </span>
      </div>

      {message && (
        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-700 text-sm">
          {message}
        </div>
      )}

      {disputes.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-6xl mb-4">✅</div>
          <p className="text-lg font-medium">No open disputes</p>
          <p className="text-sm">All clear!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {disputes.map((dispute) => (
            <div
              key={dispute.disputeId}
              className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden"
            >
              {/* Header */}
              <div className="p-4 border-b border-gray-100">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-bold text-gray-800">
                      {dispute.anonymous ? '🕵️ Anonymous Worker' : `👷 Worker`}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Receipt: {dispute.receiptId}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(dispute.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {statusBadge(dispute.status)}
                    {dispute.currentDeadline && (
                      <TimeRemaining deadline={dispute.currentDeadline} />
                    )}
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-700">
                    {reasonLabel(dispute.reason)}
                  </span>
                  <span className="text-lg font-bold text-orange-600">
                    ₹{dispute.disputedAmount}
                  </span>
                </div>

                {/* Action Buttons */}
                {dispute.status === 'pending_supervisor' && (
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => { setActiveDispute(dispute.disputeId); setActionType('approved'); }}
                      className="flex-1 bg-green-500 text-white py-2 rounded-xl text-sm font-semibold hover:bg-green-600 transition"
                    >
                      ✅ Approve
                    </button>
                    <button
                      onClick={() => { setActiveDispute(dispute.disputeId); setActionType('rejected'); }}
                      className="flex-1 bg-red-500 text-white py-2 rounded-xl text-sm font-semibold hover:bg-red-600 transition"
                    >
                      ❌ Reject
                    </button>
                    <button
                      onClick={() => { setActiveDispute(dispute.disputeId); setActionType('evidence_added'); }}
                      className="flex-1 bg-blue-500 text-white py-2 rounded-xl text-sm font-semibold hover:bg-blue-600 transition"
                    >
                      📎 Evidence
                    </button>
                  </div>
                )}

                {/* Action Form */}
                {activeDispute === dispute.disputeId && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-xl">
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      {actionType === 'approved' && '✅ Add notes (optional):'}
                      {actionType === 'rejected' && '❌ Enter reason for rejection:'}
                      {actionType === 'evidence_added' && '📎 Add evidence or context:'}
                    </p>
                    <textarea
                      value={actionText}
                      onChange={(e) => setActionText(e.target.value)}
                      placeholder={
                        actionType === 'rejected'
                          ? 'Rejection kaaran likhein...'
                          : 'Notes likhein...'
                      }
                      className="w-full border border-gray-200 rounded-lg p-2 text-sm resize-none h-20 focus:outline-none focus:ring-2 focus:ring-orange-400"
                    />
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => handleAction(dispute.disputeId, actionType)}
                        disabled={submitting}
                        className="flex-1 bg-orange-500 text-white py-2 rounded-lg text-sm font-semibold hover:bg-orange-600 transition disabled:opacity-50"
                      >
                        {submitting ? 'Submitting...' : 'Submit'}
                      </button>
                      <button
                        onClick={() => { setActiveDispute(null); setActionType(null); setActionText(''); }}
                        className="px-4 bg-gray-200 text-gray-700 py-2 rounded-lg text-sm font-semibold hover:bg-gray-300 transition"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

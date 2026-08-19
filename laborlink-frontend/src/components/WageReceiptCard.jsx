import { useState } from 'react';

export default function WageReceiptCard({ receipt, onFileDispute }) {
  const [expanded, setExpanded] = useState(false);

  if (!receipt) return null;

  const {
    date, hoursWorked, basePay, overtime, nightDiff,
    restDayBonus, advanceDeduction, netPay, paymentMethod,
    receiptId, paymentStatus, disputeFiled
  } = receipt;

  return (
    <div className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-all ${
      disputeFiled ? 'border-red-200' : 'border-gray-100'
    }`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full p-4 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
            <span className="text-lg">💰</span>
          </div>
          <div>
            <p className="font-bold text-gray-800">₹{netPay}</p>
            <p className="text-xs text-gray-500">
              {date ? new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
              {hoursWorked ? ` · ${hoursWorked}h` : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {disputeFiled && (
            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-semibold">
              Disputed
            </span>
          )}
          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
            paymentStatus === 'paid' ? 'bg-green-100 text-green-700' :
            paymentStatus === 'held' ? 'bg-orange-100 text-orange-700' :
            'bg-yellow-100 text-yellow-700'
          }`}>
            {paymentStatus === 'paid' ? 'Paid' : paymentStatus === 'held' ? 'Held' : 'Pending'}
          </span>
          <svg
            className={`w-5 h-5 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`}
            fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"
          >
            <path d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-100 pt-3">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Base Pay</span>
              <span className="font-medium">₹{basePay || 0}</span>
            </div>
            {overtime > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-500">Overtime</span>
                <span className="font-medium text-green-600">+₹{overtime}</span>
              </div>
            )}
            {nightDiff > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-500">Night Bonus</span>
                <span className="font-medium text-green-600">+₹{nightDiff}</span>
              </div>
            )}
            {restDayBonus > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-500">Rest Day Bonus</span>
                <span className="font-medium text-green-600">+₹{restDayBonus}</span>
              </div>
            )}
            {advanceDeduction > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-500">Advance Deduction</span>
                <span className="font-medium text-red-600">-₹{advanceDeduction}</span>
              </div>
            )}
            <div className="border-t border-gray-100 pt-2 flex justify-between font-bold">
              <span className="text-gray-800">Net Pay</span>
              <span className="text-green-700">₹{netPay}</span>
            </div>
          </div>

          {receiptId && (
            <p className="text-xs text-gray-400 mt-2">Receipt: {receiptId}</p>
          )}

          {!disputeFiled && onFileDispute && (
            <button
              onClick={() => onFileDispute(receipt)}
              className="w-full mt-3 text-sm text-red-600 border border-red-200 py-2 rounded-xl hover:bg-red-50 transition font-medium"
            >
              ⚖️ File Dispute
            </button>
          )}
        </div>
      )}
    </div>
  );
}

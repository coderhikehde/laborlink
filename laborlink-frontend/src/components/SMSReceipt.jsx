import { useState } from 'react';

export default function SMSReceipt({ receipt, phone }) {
  const [showDetails, setShowDetails] = useState(false);

  if (!receipt) return null;

  const {
    receiptId, date, hoursWorked, netPay, basePay, overtime,
    nightDiff, restDayBonus, advanceDeduction, paymentMethod,
    paymentStatus, siteName
  } = receipt;

  const isPaid = paymentStatus === 'paid';
  const paidAt = receipt.paidAt || receipt.updatedAt || date;

  const messageBody = [
    `[LL] Aapka mazdoori receipt`,
    `₹${netPay} ${isPaid ? 'PAID' : 'GENERATED'}`,
    ...(siteName ? [`Site: ${siteName}`] : []),
    `Hours: ${hoursWorked || 0}h · Date: ${date ? new Date(date).toLocaleDateString('en-IN') : '—'}`,
    ...(isPaid ? [`Payment: ${paymentMethod || 'UPI'}`] : []),
    `Receipt ID: ${receiptId || '—'}`,
  ].join('\n');

  return (
    <div className="bg-gray-900 rounded-2xl overflow-hidden border border-gray-700 shadow-lg">
      {/* Phone header */}
      <div className="bg-gray-800 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-green-400 rounded-full" />
          <span className="text-xs text-gray-300 font-medium">SMS · LaborLink</span>
        </div>
        <span className="text-[10px] text-gray-500">{new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
      </div>

      {/* SMS bubble */}
      <div className="p-4">
        <div className="bg-green-50 rounded-2xl rounded-tl-sm p-3 max-w-[90%] shadow-sm">
          <pre className="whitespace-pre-wrap text-[13px] text-gray-800 font-sans leading-relaxed">{messageBody}</pre>
        </div>

        <div className="mt-2 ml-2">
          <span className="text-[11px] text-gray-500">
            {isPaid ? `💰 Paid to ${phone || 'worker'} via ${paymentMethod || 'UPI'}` : `📨 SMS sent to ${phone || 'worker'}`}
            {paidAt && ` · ${new Date(paidAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`}
          </span>
        </div>

        {/* Expandable breakdown */}
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="mt-2 text-[11px] text-blue-400 underline"
        >
          {showDetails ? 'Breakdown chhupayein ▲' : 'Breakdown dekhein ▼'}
        </button>

        {showDetails && (
          <div className="mt-2 bg-gray-800 rounded-xl p-3 space-y-1 text-[12px] text-gray-300">
            <div className="flex justify-between"><span>Base Pay</span><span>₹{basePay || 0}</span></div>
            {overtime > 0 && <div className="flex justify-between"><span>Overtime</span><span className="text-green-400">+₹{overtime}</span></div>}
            {nightDiff > 0 && <div className="flex justify-between"><span>Night Bonus</span><span className="text-green-400">+₹{nightDiff}</span></div>}
            {restDayBonus > 0 && <div className="flex justify-between"><span>Rest Day Bonus</span><span className="text-green-400">+₹{restDayBonus}</span></div>}
            {advanceDeduction > 0 && <div className="flex justify-between"><span>Advance Deduction</span><span className="text-red-400">-₹{advanceDeduction}</span></div>}
            <div className="border-t border-gray-700 pt-1 flex justify-between font-bold text-white">
              <span>Net Pay</span><span>₹{netPay}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
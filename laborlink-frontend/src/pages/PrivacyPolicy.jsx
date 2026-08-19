import { useState } from 'react';

const SECTIONS = [
  {
    title: 'Data We Collect',
    icon: '📊',
    content: `We collect only what's necessary for your welfare:
• Name, phone number (last 4 digits of Aadhaar)
• Work attendance and wage records
• Emergency contact details
• Location during attendance (only at check-in)
• No full Aadhaar images are sent to our servers`,
  },
  {
    title: 'How We Use Your Data',
    icon: '🔐',
    content: `Your data is used solely for:
• Calculating and protecting your wages
• Enrolling you in government welfare schemes (BOCW, Ayushman Bharat, etc.)
• Sending you job opportunities and SMS receipts
• Emergency SOS notifications to your contacts
• Anonymous analytics for government policy improvement`,
  },
  {
    title: 'Data Sharing',
    icon: '🤝',
    content: `• We share anonymized data with government for welfare scheme delivery
• Your contractor sees only attendance and payment data
• Your phone number is NEVER shared with third parties
• Emergency contacts receive alerts only during SOS events
• We comply with DPDP Act 2023 data minimization principles`,
  },
  {
    title: 'Your Rights (DPDP Act 2023)',
    icon: '⚖️',
    content: `You have the right to:
• Access all your data (send SMS: STATUS)
• Request data deletion (send SMS: DELETE)
• Opt out of marketing nudges (send SMS: STOP)
• Withdraw consent at any time
• Data portability — take your Work DNA record anywhere
• We respond to deletion requests within 72 hours`,
  },
  {
    title: 'Data Security',
    icon: '🔒',
    content: `• All data is encrypted in transit (HTTPS/TLS)
• Aadhaar: Only last 4 digits stored (full image never stored)
• Wage records are immutable for legal protection
• SOS records are permanent and cannot be deleted (legal requirement)
• Regular security audits and penetration testing
• No third-party analytics or tracking`,
  },
  {
    title: 'Offline & PWA Data',
    icon: '📱',
    content: `• When offline, attendance data is stored locally on your phone
• Auto-syncs when you reconnect to internet
• Local data is cleared after successful sync
• No data is sent to servers when you're offline
• You can clear local data anytime from browser settings`,
  },
  {
    title: 'Contact & Grievances',
    icon: '📞',
    content: `For any privacy concerns:
• Helpline: 1800-XXX-XXXX (24/7)
• Email: privacy@laborlink.app
• In-app: Use the Helpline page for callback
• We acknowledge complaints within 24 hours
• Grievance Officer: Available Mon-Sat 9AM-6PM`,
  },
];

export default function PrivacyPolicy() {
  const [expanded, setExpanded] = useState(null);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-blue-700 to-indigo-700 text-white px-4 pt-6 pb-8 rounded-b-3xl">
        <h1 className="text-2xl font-bold">🔒 Privacy & Data Protection</h1>
        <p className="text-sm text-blue-200 mt-1">DPDP Act 2023 Compliant</p>
      </div>

      <div className="px-4 -mt-4 space-y-3 pb-8">
        {SECTIONS.map((s, i) => (
          <button key={i} onClick={() => setExpanded(expanded === i ? null : i)}
            className="w-full bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden text-left">
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{s.icon}</span>
                <h3 className="font-bold text-gray-800">{s.title}</h3>
              </div>
              <span className={`text-gray-400 transition-transform ${expanded === i ? 'rotate-180' : ''}`}>▼</span>
            </div>
            {expanded === i && (
              <div className="px-4 pb-4 border-t border-gray-100 pt-3">
                <p className="text-sm text-gray-600 whitespace-pre-line leading-relaxed">{s.content}</p>
              </div>
            )}
          </button>
        ))}

        <div className="bg-blue-50 rounded-2xl p-4 border border-blue-200 text-center">
          <p className="text-sm text-blue-700 font-medium">
            Last updated: January 2025
          </p>
          <p className="text-xs text-blue-500 mt-1">
            Compliant with Digital Personal Data Protection Act, 2023
          </p>
        </div>
      </div>
    </div>
  );
}

export default function GovHeader({ title, subtitle }) {
  return (
    <div className="bg-gradient-to-r from-indigo-700 to-purple-600 text-white px-4 pt-6 pb-8 rounded-b-3xl">
      <h1 className="text-xl font-bold">{title || '🏛️ Government Dashboard'}</h1>
      <p className="text-xs text-indigo-200 mt-1">{subtitle || 'Construction Worker Welfare Analytics'}</p>
    </div>
  );
}

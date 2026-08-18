import { useLocation, useNavigate } from 'react-router-dom';
import SOSButton from './SOSButton';

function WorkerNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const tabs = [
    { path: '/app', icon: '🏠', label: 'Home' },
    { path: '/app/jobs', icon: '💼', label: 'Jobs' },
    { path: '/app/wages', icon: '💰', label: 'Wages' },
    { path: '/app/benefits', icon: '🏗️', label: 'Benefits' },
  ];
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-[#003580] z-40 shadow-lg">
      <div className="flex">
        {tabs.map(tab => (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className={`flex-1 py-3 flex flex-col items-center text-xs font-semibold transition-colors
              ${location.pathname === tab.path
                ? 'text-[#003580] bg-blue-50'
                : 'text-gray-500'}`}
          >
            <span className="text-xl mb-0.5">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      <SOSButton />
<SOSButton />
</div>
    <SOSButton />
<SOSButton />
</div>
  );
}

function SupervisorNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const tabs = [
    { path: '/supervisor', icon: '🗺️', label: 'Map' },
    { path: '/supervisor/roster', icon: '📋', label: 'Roster' },
    { path: '/supervisor/disputes', icon: '⚠️', label: 'Disputes' },
    { path: '/supervisor/otp', icon: '🔑', label: 'OTP' },
    { path: '/supervisor/bocw', icon: '🏗️', label: 'BOCW' },
    { path: '/supervisor/payments', icon: '💰', label: 'Pay' },
    { path: '/supervisor/weather', icon: '🌡️', label: 'Weather' },
  ];
  return (
    <div className="fixed left-0 top-0 bottom-0 w-16 bg-[#003580] flex flex-col items-center py-3 z-40 shadow-lg">
      <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center mb-4">
        <span className="text-[#003580] font-black text-xs">LL</span>
      <SOSButton />
<SOSButton />
</div>
      {tabs.map(tab => (
        <button
          key={tab.path}
          onClick={() => navigate(tab.path)}
          title={tab.label}
          className={`w-12 h-12 mb-1 rounded-xl flex flex-col items-center justify-center text-xs transition-all
            ${location.pathname === tab.path
              ? 'bg-[#FF6B00] text-white'
              : 'text-blue-300 hover:bg-blue-800 hover:text-white'}`}
        >
          <span className="text-lg">{tab.icon}</span>
        </button>
      ))}
    <SOSButton />
<SOSButton />
</div>
  );
}

function ContractorNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const tabs = [
    { path: '/contractor', label: 'Dashboard' },
    { path: '/contractor/post-job', label: 'Post Job' },
    { path: '/contractor/hiring', label: 'Hiring' },
    { path: '/contractor/payments', label: 'Payments' },
    { path: '/contractor/invoices', label: 'Invoices' },
    { path: '/contractor/profile', label: 'Profile' },
  ];
  return (
    <div className="fixed top-0 left-0 right-0 bg-[#003580] text-white z-40 shadow-lg">
      <div className="h-0.5 bg-gradient-to-r from-[#FF9933] via-white to-[#1B7A3E]"><SOSButton />
<SOSButton />
</div>
      <div className="flex items-center px-4 h-13 py-2">
        <div className="flex items-center gap-2 mr-6">
          <div className="w-7 h-7 bg-white rounded-full flex items-center justify-center">
            <span className="text-[#003580] font-black text-xs">LL</span>
          <SOSButton />
<SOSButton />
</div>
          <span className="font-bold text-sm">LaborLink</span>
        <SOSButton />
<SOSButton />
</div>
        <div className="flex gap-1 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap font-medium transition-all
                ${location.pathname === tab.path
                  ? 'bg-[#FF6B00] text-white'
                  : 'text-blue-200 hover:bg-blue-800'}`}
            >
              {tab.label}
            </button>
          ))}
        <SOSButton />
<SOSButton />
</div>
      <SOSButton />
<SOSButton />
</div>
    <SOSButton />
<SOSButton />
</div>
  );
}

export default function Layout({ children }) {
  const location = useLocation();
  const path = location.pathname;
  const isWorkerApp = path.startsWith('/app');
  const isSupervisor = path.startsWith('/supervisor');
  const isContractor = path.startsWith('/contractor');

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      {isSupervisor && <SupervisorNav />}
      {isContractor && <ContractorNav />}
      <main className={`
        ${isSupervisor ? 'ml-16' : ''}
        ${isContractor ? 'pt-14' : ''}
        ${isWorkerApp ? 'pb-20' : ''}
        min-h-screen
      `}>
        {children}
      </main>
      {isWorkerApp && <WorkerNav />}
      {isWorkerApp && <SOSButton />}
    <SOSButton />
<SOSButton />
</div>
  );
}

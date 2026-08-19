import { useLocation, useNavigate } from 'react-router-dom';

const WORKER_TABS = [
  { path: '/app', icon: '🏠', label: 'Home' },
  { path: '/app/wages', icon: '💰', label: 'Wages' },
  { path: '/app/dispute', icon: '⚖️', label: 'Dispute' },
  { path: '/app/benefits', icon: '🏆', label: 'Benefits' },
  { path: '/app/jobs', icon: '💼', label: 'Jobs' },
];

const CSC_TABS = [
  { path: '/csc', icon: '📝', label: 'Register' },
  { path: '/csc/lookup', icon: '🔍', label: 'Lookup' },
];

export default function Layout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isWorker = location.pathname.startsWith('/app');
  const isCSC = location.pathname.startsWith('/csc');
  const showNav = isWorker || isCSC;
  const tabs = isCSC ? CSC_TABS : WORKER_TABS;

  return (
    <div className="min-h-screen bg-gray-50">
      <main className={showNav ? 'pb-20' : ''}>{children}</main>
      {showNav && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 shadow-lg"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="flex max-w-lg mx-auto">
            {tabs.map(tab => {
              const isActive = isCSC
                ? location.pathname === tab.path
                : location.pathname === tab.path || (tab.path !== '/app' && location.pathname.startsWith(tab.path));
              return (
                <button
                  key={tab.path}
                  onClick={() => navigate(tab.path)}
                  className={`flex-1 py-3 flex flex-col items-center text-xs font-semibold transition-all ${
                    isActive
                      ? 'text-blue-600 bg-blue-50 border-t-2 border-blue-500'
                      : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <span className={`text-xl mb-0.5 transition-transform ${isActive ? 'scale-110' : ''}`}>
                    {tab.icon}
                  </span>
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

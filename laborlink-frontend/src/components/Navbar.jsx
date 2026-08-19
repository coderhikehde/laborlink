import { useNavigate, useLocation } from 'react-router-dom';
import { useWorker } from '../context/WorkerContext';
import SyncStatus from './SyncStatus';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { worker } = useWorker();

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-lg mx-auto flex items-center justify-between px-4 h-14">
        <button onClick={() => navigate(-1)} className="p-2 -ml-2 text-gray-600 hover:text-gray-800">
          <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-blue-600">LL</span>
          {worker && (
            <span className="text-xs text-gray-500 hidden sm:inline">
              {worker.name || worker.workerId}
            </span>
          )}
        </div>

        <SyncStatus />
      </div>
    </header>
  );
}

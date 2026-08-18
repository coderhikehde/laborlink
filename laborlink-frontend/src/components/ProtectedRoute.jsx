import { Navigate } from 'react-router-dom';
import { useWorker } from '../context/WorkerContext';
import { useContractor } from '../context/ContractorContext';

export function WorkerProtectedRoute({ children }) {
  const { worker, loading } = useWorker();
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="text-4xl mb-4">⚙️</div>
        <p className="text-gray-600">Loading...</p>
      </div>
    </div>
  );
  if (!worker) return <Navigate to="/app/register" replace />;
  return children;
}

export function ContractorProtectedRoute({ children }) {
  const { contractor, loading } = useContractor();
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="text-4xl mb-4">⚙️</div>
        <p className="text-gray-600">Loading...</p>
      </div>
    </div>
  );
  if (!contractor) return <Navigate to="/contractor/login" replace />;
  return children;
}

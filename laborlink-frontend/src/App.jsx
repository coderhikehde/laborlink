import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { WorkerProvider } from './context/WorkerContext';
import { ContractorProvider } from './context/ContractorContext';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import CSCRegister from './pages/CSCRegister';
import CSCLookup from './pages/CSCLookup';
import WorkerApp from './pages/WorkerApp';
import WorkerRegister from './pages/WorkerRegister';
import JobFeed from './pages/JobFeed';
import WageHistory from './pages/WageHistory';
import Benefits from './pages/Benefits';
import RaiseDispute from './pages/RaiseDispute';
import AdvanceRequest from './pages/AdvanceRequest';
import SupervisorDashboard from './pages/SupervisorDashboard';
import ContractorPortal from './pages/ContractorPortal';
import ContractorLogin from './pages/ContractorLogin';
import GovtDashboard from './pages/GovtDashboard';
import PublicWorkerProfile from './pages/PublicWorkerProfile';
import DemoControl from './pages/DemoControl';
import Helpline from './pages/Helpline';
import AnonymousRating from './pages/AnonymousRating';
import PrivacyPolicy from './pages/PrivacyPolicy';
import SOSAlert from './components/SOSAlert';

export default function App() {
  return (
    <WorkerProvider>
      <ContractorProvider>
        <BrowserRouter>
          <SOSAlert />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/app" element={<Layout><WorkerApp /></Layout>} />
            <Route path="/app/register" element={<WorkerRegister />} />
            <Route path="/app/jobs" element={<Layout><JobFeed /></Layout>} />
            <Route path="/app/wages" element={<Layout><WageHistory /></Layout>} />
            <Route path="/app/benefits" element={<Layout><Benefits /></Layout>} />
            <Route path="/app/dispute" element={<Layout><RaiseDispute /></Layout>} />
            <Route path="/app/advance" element={<Layout><AdvanceRequest /></Layout>} />
            <Route path="/app/helpline" element={<Layout><Helpline /></Layout>} />
            <Route path="/csc" element={<Layout><CSCRegister /></Layout>} />
            <Route path="/csc/lookup" element={<Layout><CSCLookup /></Layout>} />
            <Route path="/supervisor" element={<SupervisorDashboard />} />
            <Route path="/contractor" element={<ContractorPortal />} />
            <Route path="/contractor/login" element={<ContractorLogin />} />
            <Route path="/govt" element={<GovtDashboard />} />
            <Route path="/public/:workerId" element={<PublicWorkerProfile />} />
            <Route path="/demo-control" element={<DemoControl />} />
            <Route path="/app/rate" element={<AnonymousRating />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="*" element={
              <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center px-4">
                  <p className="text-6xl mb-4">🔍</p>
                  <h1 className="text-2xl font-bold text-gray-800">Page Not Found</h1>
                  <p className="text-gray-500 text-sm mt-2">Yeh page exist nahi karta</p>
                  <a href="/" className="inline-block mt-4 bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition">
                    ← Go Home
                  </a>
                </div>
              </div>
            } />
          </Routes>
        </BrowserRouter>
      </ContractorProvider>
    </WorkerProvider>
  );
}

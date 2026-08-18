import { BrowserRouter, Routes, Route } from "react-router-dom";
import { WorkerProvider } from "./context/WorkerContext";
import { ContractorProvider } from "./context/ContractorContext";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import CSCRegister from "./pages/CSCRegister";
import CSCLookup from "./pages/CSCLookup";
import WorkerApp from "./pages/WorkerApp";
import WorkerRegister from "./pages/WorkerRegister";
import JobFeed from "./pages/JobFeed";
import WageHistory from "./pages/WageHistory";
import Benefits from "./pages/Benefits";
import RaiseDispute from "./pages/RaiseDispute";
import AdvanceRequest from "./pages/AdvanceRequest";
import SupervisorDashboard from "./pages/SupervisorDashboard";
import ContractorPortal from "./pages/ContractorPortal";
import ContractorLogin from "./pages/ContractorLogin";
import GovtDashboard from "./pages/GovtDashboard";
import PublicWorkerProfile from "./pages/PublicWorkerProfile";
import DemoControl from "./pages/DemoControl";
import Helpline from "./pages/Helpline";

export default function App() {
  return (
    <WorkerProvider>
      <ContractorProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/csc" element={<Layout><CSCRegister /></Layout>} />
            <Route path="/csc/lookup" element={<Layout><CSCLookup /></Layout>} />
            <Route path="/app" element={<Layout><WorkerApp /></Layout>} />
            <Route path="/app/register" element={<WorkerRegister />} />
            <Route path="/app/jobs" element={<Layout><JobFeed /></Layout>} />
            <Route path="/app/wages" element={<Layout><WageHistory /></Layout>} />
            <Route path="/app/benefits" element={<Layout><Benefits /></Layout>} />
            <Route path="/app/dispute" element={<Layout><RaiseDispute /></Layout>} />
            <Route path="/app/advance" element={<Layout><AdvanceRequest /></Layout>} />
            <Route path="/app/helpline" element={<Layout><Helpline /></Layout>} />
            <Route path="/supervisor" element={<Layout><SupervisorDashboard /></Layout>} />
            <Route path="/contractor" element={<Layout><ContractorPortal /></Layout>} />
            <Route path="/contractor/login" element={<ContractorLogin />} />
            <Route path="/govt" element={<Layout><GovtDashboard /></Layout>} />
            <Route path="/public/:workerId" element={<PublicWorkerProfile />} />
            <Route path="/demo-control" element={<DemoControl />} />
            <Route path="*" element={
              <div className="p-8 text-center">
                <h1 className="text-2xl font-bold">404</h1>
              </div>
            } />
          </Routes>
        </BrowserRouter>
      </ContractorProvider>
    </WorkerProvider>
  );
}

import { useState, useEffect } from 'react';
import { useWorker } from '../context/WorkerContext';
import { jobAPI } from '../services/api';
import JobCard from '../components/JobCard';
import IVRJobOffer from '../components/IVRJobOffer';

export default function JobFeed() {
  const { worker } = useWorker();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [message, setMessage] = useState('');
  const [ivrJob, setIvrJob] = useState(null);

  useEffect(() => { fetchJobs(); }, []);

  useEffect(() => {
    if (jobs.length === 0) return;
    const t = setTimeout(() => setIvrJob(jobs[0]), 4000);
    return () => clearTimeout(t);
  }, [jobs]);

  async function fetchJobs() {
    setLoading(true);
    try {
      if (worker?.workerId) {
        const res = await jobAPI.match(worker.workerId);
        setJobs(res.data.jobs || res.data.matchedJobs || []);
      } else {
        const res = await jobAPI.match('demo');
        setJobs(res.data.jobs || res.data.matchedJobs || []);
      }
    } catch { setJobs([]); } finally { setLoading(false); }
  }

  async function handleAccept(job) {
    try {
      await jobAPI.accept({ jobId: job.jobId || job._id, workerId: worker?.workerId });
      setMessage('✅ Job accept ho gaya!');
      fetchJobs();
    } catch { setMessage('❌ Accept karne mein dikkat hui'); }
  }

  const filtered = filter === 'all' ? jobs : jobs.filter(j => j.skill === filter);

  return (
    <div className="px-4 pt-4 pb-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-800">💼 Jobs</h1>
        <button onClick={fetchJobs} className="text-sm text-blue-600 hover:text-blue-800">🔄</button>
      </div>

      {message && (
        <div className="bg-blue-50 text-blue-700 text-sm rounded-xl p-3 mb-4 text-center">{message}</div>
      )}

      {/* IVR Job Offer Notification */}
      {ivrJob && (
        <div className="mb-4">
          <IVRJobOffer
            job={ivrJob}
            phone={worker?.phone || '9876543210'}
            onAccept={() => { handleAccept(ivrJob); setIvrJob(null); }}
            onDecline={() => setIvrJob(null)}
          />
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-4 -mx-4 px-4">
        {['all', 'mason', 'carpenter', 'electrician', 'painter', 'helper'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-semibold transition ${
              filter === f ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}>
            {f === 'all' ? 'All' : f.replace('_', ' ').toUpperCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-40 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">💼</div>
          <p className="font-medium">No jobs available</p>
          <p className="text-sm mt-1">Check back later or expand your skill filter</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(job => (
            <JobCard key={job.jobId || job._id} job={job} onAccept={handleAccept} />
          ))}
        </div>
      )}
    </div>
  );
}

import { createContext, useContext, useState, useEffect } from 'react';

const WorkerContext = createContext(null);

export function WorkerProvider({ children }) {
  const [worker, setWorker] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load from localStorage on app start
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('worker_token');
      const savedWorker = localStorage.getItem('worker_data');
      if (savedToken && savedWorker) {
        setToken(savedToken);
        setWorker(JSON.parse(savedWorker));
      }
    } catch (err) {
      console.error('Error loading worker session:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = (newToken, workerData) => {
    setToken(newToken);
    setWorker(workerData);
    localStorage.setItem('worker_token', newToken);
    localStorage.setItem('worker_data', JSON.stringify(workerData));
  };

  const logout = () => {
    setToken(null);
    setWorker(null);
    localStorage.removeItem('worker_token');
    localStorage.removeItem('worker_data');
  };

  const updateWorker = (updatedData) => {
    const merged = { ...worker, ...updatedData };
    setWorker(merged);
    localStorage.setItem('worker_data', JSON.stringify(merged));
  };

  return (
    <WorkerContext.Provider value={{ worker, token, loading, login, logout, updateWorker }}>
      {children}
    </WorkerContext.Provider>
  );
}

export function useWorker() {
  const context = useContext(WorkerContext);
  if (!context) throw new Error('useWorker must be used inside WorkerProvider');
  return context;
}

import { createContext, useContext, useState, useEffect } from 'react';

const ContractorContext = createContext(null);

export function ContractorProvider({ children }) {
  const [contractor, setContractor] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('contractor_token');
      const savedContractor = localStorage.getItem('contractor_data');
      if (savedToken && savedContractor) {
        setToken(savedToken);
        setContractor(JSON.parse(savedContractor));
      }
    } catch (err) {
      console.error('Error loading contractor session:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = (newToken, contractorData) => {
    setToken(newToken);
    setContractor(contractorData);
    localStorage.setItem('contractor_token', newToken);
    localStorage.setItem('contractor_data', JSON.stringify(contractorData));
  };

  const logout = () => {
    setToken(null);
    setContractor(null);
    localStorage.removeItem('contractor_token');
    localStorage.removeItem('contractor_data');
  };

  return (
    <ContractorContext.Provider value={{ contractor, token, loading, login, logout }}>
      {children}
    </ContractorContext.Provider>
  );
}

export function useContractor() {
  const context = useContext(ContractorContext);
  if (!context) throw new Error('useContractor must be used inside ContractorProvider');
  return context;
}

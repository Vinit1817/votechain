import { createContext, useContext, useState, useEffect } from 'react';
import { useWallet } from '../hooks/useWallet';
import { useContract } from '../hooks/useContract';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const wallet = useWallet();
  const contractHook = useContract(wallet.signer, wallet.provider);

  const [role, setRole] = useState(0); // 0=None,1=Voter,2=Auditor,3=Admin
  const [voterInfo, setVoterInfo] = useState(null);
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('votechain-theme') || 'dark';
  });
  const [isPaused, setIsPaused] = useState(false);

  // Detect role when account changes
  useEffect(() => {
    if (!wallet.account || !contractHook.isReady) {
      setRole(0);
      setVoterInfo(null);
      return;
    }

    const detect = refreshAppState;

    refreshAppState();
  }, [wallet.account, contractHook.isReady]);

  // Apply theme class to html element
  useEffect(() => {
    const el = document.documentElement;
    if (theme === 'dark') {
      el.classList.add('dark');
      el.classList.remove('light');
    } else {
      el.classList.remove('dark');
      el.classList.add('light');
    }
    localStorage.setItem('votechain-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const refreshAppState = async () => {
    if (!wallet.account || !contractHook.isReady) return;
    
    try {
      const [r, paused] = await Promise.all([
        contractHook.getRole(wallet.account),
        contractHook.isPaused()
      ]);
      
      setRole(r);
      setIsPaused(paused);

      // Always fetch voter info to catch Pending/Rejected status even if role is not yet 1 (Voter)
      const v = await contractHook.getVoter(wallet.account);
      setVoterInfo(v);
    } catch (err) {
      console.error('Failed to refresh app state:', err);
    }
  };

  return (
    <AppContext.Provider
      value={{
        // Wallet
        ...wallet,
        // Contract
        ...contractHook,
        // App State
        role,
        roleLabel: ['None', 'Voter', 'Auditor', 'Admin'][role] || 'None',
        isAdmin: role === 3,
        isVoter: role === 1,
        isAuditor: role === 2,
        voterInfo,
        isPaused,
        // Theme
        theme,
        toggleTheme,
        // Refresh
        refreshAppState,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

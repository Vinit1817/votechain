import React from 'react';
import { useApp } from '../context/AppContext';
import { shortenAddress } from '../utils/formatters';
import { Wallet, LogOut, Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function WalletConnect() {
  const {
    account,
    displayName,
    isConnected,
    isConnecting,
    isSupported,
    networkName,
    connectWallet,
    connectDemoWallet,
    switchNetwork,
    disconnectWallet,
    error,
    isDemoMode
  } = useApp();

  return (
    <div className="relative">
      <AnimatePresence mode="wait">
        {!isConnected ? (
          <motion.button
            key="connect"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={connectWallet}
            disabled={isConnecting}
            className="btn-primary"
            aria-label="Connect MetaMask Wallet"
          >
            {isConnecting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Wallet className="w-5 h-5" />
            )}
            <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
          </motion.button>
        ) : (
          <motion.div
            key="connected"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="flex items-center gap-3"
          >
            <div className="hidden sm:flex flex-col items-end">
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${isSupported ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' : 'bg-red-500'}`} />
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground" style={{ color: 'var(--text-muted)' }}>
                  {networkName || 'Unknown Network'}
                </span>
              </div>
              <span className="text-sm font-semibold text-white">
                {displayName ? (displayName.length > 20 ? shortenAddress(displayName) : displayName) : ''}
              </span>
            </div>

            <div className="flex items-center gap-2 glass-card p-1 pr-3 rounded-full border-purple">
              <div className="w-8 h-8 rounded-full bg-purple-gradient flex items-center justify-center text-white font-bold text-xs">
                {account ? account.slice(2, 4).toUpperCase() : '??'}
              </div>
              <button
                onClick={disconnectWallet}
                className="p-1.5 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white"
                title="Disconnect Wallet"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && !isConnected && (
        <div className="absolute top-full right-0 mt-3 w-64 glass-card p-4 border-red-500/50 bg-red-500/5 z-50 animate-slide-up shadow-2xl">
          <div className="flex gap-2 text-red-400 mb-3">
            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="text-xs font-medium leading-relaxed">{error}</p>
          </div>
          
          <button
            onClick={connectDemoWallet}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-[10px] font-bold uppercase tracking-wider transition-all"
          >
            <CheckCircle2 className="w-3 h-3" />
            Bypass & Use Demo Mode
          </button>
        </div>
      )}

      {isConnected && !isSupported && !isDemoMode && (
        <div className="absolute top-full right-0 mt-3 w-64 glass-card p-4 border-yellow-500/50 bg-yellow-500/5 z-50 animate-slide-up shadow-2xl">
          <div className="flex gap-2 text-yellow-400 mb-4">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-bold leading-none">Wrong Network</p>
              <p className="text-[10px] leading-relaxed">Your wallet is connected to an unsupported network.</p>
            </div>
          </div>
          
          <button
            onClick={() => switchNetwork(31337)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-yellow-400 hover:bg-yellow-500 text-navy-950 text-[10px] font-bold uppercase tracking-wider transition-all shadow-lg"
          >
            Switch to Localhost
          </button>
        </div>
      )}
    </div>
  );
}

function AlertTriangle(props) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

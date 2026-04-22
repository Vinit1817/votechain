import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ShieldCheck, 
  Wallet, 
  ChevronRight, 
  Lock, 
  Users, 
  Zap,
  LayoutDashboard,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { isConnected, connectWallet, isDemoMode } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  // Get the redirect path from location state, or default to dashboard
  const from = location.state?.from?.pathname || "/dashboard";

  useEffect(() => {
    if (isConnected) {
      toast.success('Authenticated successfully');
      navigate(from, { replace: true });
    }
  }, [isConnected, navigate, from]);

  const handleConnect = async () => {
    try {
      await connectWallet();
    } catch (err) {
      console.error(err);
      toast.error('Connection failed. Please try again.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center p-4 relative overflow-hidden bg-navy-950">
      {/* Background Decor */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[120px] animate-pulse pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-[120px] animate-pulse pointer-events-none" style={{ animationDelay: '2s' }} />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md z-10"
      >
        <div className="glass-card p-10 border-purple shadow-[0_0_100px_rgba(124,58,237,0.15)] text-center">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="w-20 h-20 rounded-[28px] bg-purple-gradient flex items-center justify-center text-white mx-auto mb-8 shadow-purple-glow"
          >
            <ShieldCheck className="w-10 h-10" />
          </motion.div>

          <h1 className="text-3xl font-black text-white mb-2 tracking-tight">
            Welcome to <span className="gradient-text">VoteChain</span>
          </h1>
          <p className="text-slate-400 text-sm mb-10 leading-relaxed font-medium">
            Connect your secure Ethereum wallet to access the voting protocol and manage your digital identity.
          </p>

          <div className="space-y-4">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleConnect}
              className="w-full btn-primary py-5 px-6 flex items-center justify-center gap-3 shadow-purple-glow text-base font-black uppercase tracking-[0.2em]"
            >
              <Wallet className="w-5 h-5" />
              Connect Wallet
            </motion.button>

            <div className="flex items-center gap-4 py-2">
              <div className="h-px flex-1 bg-white/5" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">Secure Gateway</span>
              <div className="h-px flex-1 bg-white/5" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="glass-card p-4 border-transparent bg-white/5 text-left">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 w-fit mb-3">
                  <Lock className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-white mb-1">Encrypted</h4>
                <p className="text-[10px] text-slate-500 leading-tight">All transactions are secured by blockchain.</p>
              </div>
              <div className="glass-card p-4 border-transparent bg-white/5 text-left">
                <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 w-fit mb-3">
                  <Users className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-bold text-white mb-1">Sybil Resistant</h4>
                <p className="text-[10px] text-slate-500 leading-tight">Identity verified through smart contracts.</p>
              </div>
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 text-center space-y-4"
        >
          <p className="text-xs text-slate-500 font-medium">
            New to VoteChain? <span className="text-purple-light hover:underline cursor-pointer">Learn about decentralized IDs</span>
          </p>
          
          <div className="p-4 rounded-2xl bg-white/5 border border-glass flex items-center justify-between group cursor-help transition-all hover:bg-white/10">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-400 flex items-center justify-center">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Environment</p>
                <p className="text-[10px] text-slate-500">Connected to Localhost / Sepolia</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-700 group-hover:translate-x-1 transition-transform" />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

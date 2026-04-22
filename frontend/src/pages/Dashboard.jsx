import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  UserPlus, 
  Clock, 
  ShieldAlert, 
  Loader2, 
  ShieldCheck,
  User,
  ArrowRight,
  CheckCircle2,
  Lock
} from 'lucide-react';
import AdminPanel from './AdminPanel';
import VoterPanel from './VoterPanel';
import { Spinner } from '../components/SkeletonLoader';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { 
    account, 
    isConnected, 
    connectWallet, 
    role, 
    roleLabel,
    voterInfo, 
    contract, 
    isReady,
    refreshAppState,
    isPaused
  } = useApp();

  const [registering, setRegistering] = React.useState(false);

  const handleRegister = async () => {
    if (!contract) return;
    setRegistering(true);
    const tid = toast.loading('Sending registration request...', {
      style: { background: 'var(--bg-card)', color: '#fff', border: '1px solid var(--border-glass)' }
    });
    
    try {
      const tx = await contract.registerVoter();
      toast.loading('Confirming on blockchain...', { id: tid });
      await tx.wait();
      toast.success('Registration request sent! Awaiting admin approval.', { id: tid, duration: 5000 });
      await refreshAppState();
    } catch (err) {
      console.error(err);
      toast.error(err.reason || err.message || 'Registration failed', { id: tid });
    } finally {
      setRegistering(false);
    }
  };

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] px-4 space-y-6 text-center">
        <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center text-slate-600 mb-4">
          <User className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-black text-white">Wallet Not Connected</h1>
          <p className="text-slate-400 max-w-md">Please connect your MetaMask wallet to access the voting dashboard and participate in elections.</p>
        </div>
        <button onClick={connectWallet} className="btn-primary py-4 px-10 group shadow-purple-glow">
          Connect Wallet
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    );
  }

  if (!isReady) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh]">
        <Spinner size="xl" />
        <p className="mt-4 text-slate-400 font-bold uppercase tracking-widest text-xs">Initializing Secure Protocol...</p>
      </div>
    );
  }

  // Role: 3 = Admin
  if (role === 3) {
    return <AdminPanel />;
  }

  // Role: 1 = Voter (and check info for approval status)
  if (role === 1 || (voterInfo && voterInfo.status !== undefined)) {
    // voterInfo.status: 1=Pending, 2=Approved, 3=Rejected
    const status = Number(voterInfo?.status);
    
    if (status === 1) {
      return (
        <div className="page-container flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="relative">
            <div className="absolute inset-0 bg-yellow-500/20 blur-[60px] rounded-full" />
            <div className="relative glass-card p-10 max-w-lg border-yellow-500/30">
              <Clock className="w-16 h-16 text-yellow-500 mx-auto mb-6 animate-pulse" />
              <h2 className="text-3xl font-bold text-white mb-4">Registration Pending</h2>
              <p className="text-slate-400 mb-8 leading-relaxed">
                Your request to become a verified voter has been submitted to the blockchain. 
                An admin must approve your address before you can participate in elections.
              </p>
              <div className="p-4 rounded-xl bg-yellow-500/5 border border-yellow-500/10 text-yellow-500 text-xs font-bold uppercase tracking-widest">
                Address: {account}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (status === 3) {
      return (
        <div className="page-container flex flex-col items-center justify-center min-h-[60vh] text-center">
          <div className="glass-card p-10 max-w-lg border-red-500/30">
            <ShieldAlert className="w-16 h-16 text-red-500 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-white mb-4">Registration Rejected</h2>
            <p className="text-slate-400 mb-8 leading-relaxed">
              Unfortunately, your voter registration request was rejected by the election administrator. 
              Please contact the support team if you believe this is an error.
            </p>
            <Link to="/" className="btn-outline py-3 px-8 text-sm">Return Home</Link>
          </div>
        </div>
      );
    }

    // status === 2: Approved
    return <VoterPanel />;
  }

  // Not registered yet
  return (
    <div className="page-container py-20 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-8 md:p-12 border-purple/30 bg-purple-gradient/5 text-center overflow-hidden relative"
        >
          {/* Decorative background element */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-1 bg-purple-gradient" />
          
          <div className="relative z-10 space-y-8">
            <div className="mx-auto w-20 h-20 rounded-2xl bg-purple-gradient flex items-center justify-center text-white shadow-purple-glow">
              <UserPlus className="w-10 h-10" />
            </div>
            
            <div className="space-y-4">
              <h1 className="text-4xl font-black text-white leading-tight">
                Register as a <span className="gradient-text">Verified Voter</span>
              </h1>
              <p className="text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed">
                Join the VoteChain network to participate in secure, decentralized elections. 
                Your registration will be recorded on the blockchain and requires admin approval to ensure the integrity of the voting pool.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left py-8 border-y border-glass">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-purple-light font-bold text-sm uppercase tracking-widest">
                  <ShieldCheck className="w-4 h-4" /> Secure
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">Your identity is cryptographically linked to your wallet.</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-purple-light font-bold text-sm uppercase tracking-widest">
                  <Lock className="w-4 h-4" /> Privacy
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">Vote anonymously while maintaining public verifiability.</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-purple-light font-bold text-sm uppercase tracking-widest">
                  <CheckCircle2 className="w-4 h-4" /> Immutable
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">Registration records cannot be altered once approved.</p>
              </div>
            </div>

            {isPaused ? (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center gap-3">
                <ShieldAlert className="w-5 h-5" />
                <span className="text-sm font-bold">Contract is currently paused for maintenance.</span>
              </div>
            ) : (
              <button 
                onClick={handleRegister} 
                disabled={registering}
                className="btn-primary py-4 px-12 group shadow-purple-glow text-lg font-black"
              >
                {registering ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    Registering...
                  </>
                ) : (
                  <>
                    Start Registration
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            )}
            
            <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.2em]">
              Connected as: <span className="text-slate-400">{account}</span>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

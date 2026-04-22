import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Vote, 
  Users, 
  History, 
  Search, 
  Filter, 
  ShieldCheck,
  UserCheck,
  UserPlus,
  ArrowRight,
  Info,
  Clock,
  ExternalLink,
  ChevronRight,
  UserX
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ElectionCard } from '../components/ElectionCard';
import { CardSkeleton, Spinner } from '../components/SkeletonLoader';
import { shortenAddress, getElectionStatus } from '../utils/formatters';
import toast from 'react-hot-toast';

export default function VoterPanel() {
  const { 
    account, 
    getAllElections, 
    readContract, 
    voterInfo, 
    contract, 
    refreshAppState,
    isPaused 
  } = useApp();
  
  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('All');
  
  const [isDelegating, setIsDelegating] = useState(false);
  const [isRevoking, setIsRevoking] = useState(false);
  const [delegateAddress, setDelegateAddress] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const all = await getAllElections();
      setElections(all);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [readContract]);

  const handleDelegate = async (e) => {
    e.preventDefault();
    if (!delegateAddress || isPaused) return;
    
    setIsDelegating(true);
    const tid = toast.loading('Initiating vote delegation...');
    
    try {
      const tx = await contract.delegateVote(delegateAddress);
      toast.loading('Confirming delegation on-chain...', { id: tid });
      await tx.wait();
      toast.success('Vote successfully delegated!', { id: tid });
      setDelegateAddress('');
      await refreshAppState();
    } catch (err) {
      toast.error(err.reason || err.message || 'Delegation failed', { id: tid });
    } finally {
      setIsDelegating(false);
    }
  };

  const handleRevoke = async () => {
    if (isPaused) return;
    setIsRevoking(true);
    const tid = toast.loading('Revoking delegation...');
    try {
      const tx = await contract.revokeDelegation();
      toast.loading('Confirming transaction...', { id: tid });
      await tx.wait();
      toast.success('Delegation revoked!', { id: tid });
      await refreshAppState();
    } catch (err) {
      toast.error(err.reason || err.message || 'Revocation failed', { id: tid });
    } finally {
      setIsRevoking(false);
    }
  };

  const filteredElections = elections.filter(e => {
    const status = getElectionStatus(e).toLowerCase();
    const matchesSearch = e.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'All' || status === filterType.toLowerCase();
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="page-container py-10">
      {/* Voter Profile Header */}
      <div className="flex flex-col lg:flex-row gap-8 mb-12">
        <div className="flex-1 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-gradient flex items-center justify-center text-white shadow-purple-glow-sm">
              <UserCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-white">Verified <span className="gradient-text">Voter Portal</span></h1>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                Authorized Participant • {shortenAddress(account, 6)}
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <div className="badge badge-green">
              <ShieldCheck className="w-3 h-3 mr-1" /> Verified Address
            </div>
            <div className="badge badge-purple">
              <Clock className="w-3 h-3 mr-1" /> Active Status
            </div>
          </div>
        </div>

        {/* Delegation Control Card */}
        <div className="lg:w-96">
          <div className="glass-card p-6 border-purple/30 bg-purple-gradient/5 h-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-200">Vote Delegation</h3>
              <Info className="w-4 h-4 text-slate-500 cursor-help" title="Delegate your voting power to someone you trust." />
            </div>
            
            {voterInfo?.isDelegating ? (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-white/5 border border-glass">
                  <p className="text-[10px] uppercase font-black text-slate-500 mb-1">Delegated To</p>
                  <p className="text-sm font-mono text-purple-light truncate">{voterInfo.delegate}</p>
                </div>
                <button 
                  onClick={handleRevoke}
                  disabled={isPaused || isRevoking}
                  className="w-full btn-outline py-2.5 text-xs font-black uppercase border-red-500/20 text-red-400 hover:bg-red-500/5 hover:border-red-500/40"
                >
                  {isRevoking ? <Spinner size="sm" /> : (
                    <>
                      <UserX className="w-4 h-4 mr-2" /> 
                      Revoke Delegation
                    </>
                  )}
                </button>
              </div>
            ) : (
              <form onSubmit={handleDelegate} className="space-y-4">
                <div className="relative group">
                  <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-purple-light transition-colors" />
                  <input 
                    type="text" 
                    placeholder="Delegate Address (0x...)"
                    value={delegateAddress}
                    onChange={(e) => setDelegateAddress(e.target.value)}
                    className="input-field pl-10 py-2.5 text-xs bg-navy-950/50"
                  />
                </div>
                <button 
                  type="submit"
                  disabled={isDelegating || !delegateAddress || isPaused}
                  className="w-full btn-primary py-2.5 text-xs font-black uppercase shadow-none"
                >
                  {isDelegating ? <Spinner size="sm" /> : 'Delegate Voting Power'}
                </button>
                <p className="text-[9px] text-center text-slate-500 px-4">
                  Note: You cannot vote individually while delegating power.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="divider mb-12 opacity-50" />

      {/* Main Content: Elections List */}
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Vote className="w-6 h-6 text-purple-light" /> 
              Available Elections
            </h2>
            <p className="text-sm text-slate-500">Participate in active elections or view upcoming ballots.</p>
          </div>

          <div className="flex gap-3">
             <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-purple-light transition-colors" />
              <input 
                type="text" 
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input-field pl-9 py-2 text-sm bg-white/5 md:w-64"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
              <select 
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="input-field pl-8 py-2 text-xs font-bold uppercase appearance-none bg-white/5 pr-8 hover:bg-white/10"
              >
                {['All', 'Active', 'Upcoming', 'Ended'].map(t => (
                  <option key={t} value={t} className="bg-navy-900">{t}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <CardSkeleton count={3} />
        ) : filteredElections.length === 0 ? (
          <div className="glass-card p-24 text-center space-y-6">
            <div className="mx-auto w-20 h-20 rounded-full bg-white/5 flex items-center justify-center text-slate-700">
              <History className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-slate-400">No matching elections found</h3>
              <p className="text-slate-600 max-w-sm mx-auto">Either there are no elections currently scheduled or your search term doesn't match any titles.</p>
            </div>
            <button onClick={() => { setSearchTerm(''); setFilterType('All'); }} className="btn-outline px-6 py-2 text-xs font-bold">Clear Filters</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredElections.map(election => (
              <ElectionCard key={election.id} election={election} />
            ))}
          </div>
        )}
      </div>
      
      {/* Help Section */}
      <div className="mt-20 glass-card p-8 border-glass bg-white/2 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-5">
           <ShieldCheck className="w-32 h-32 text-white" />
        </div>
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-white font-bold text-sm">
                <span className="w-5 h-5 rounded-full bg-purple-gradient text-white text-[10px] flex items-center justify-center">1</span>
                Connect Wallet
             </div>
             <p className="text-xs text-slate-500 leading-relaxed">Ensure your wallet is connected to the right network (Sepolia/Localhost).</p>
          </div>
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-white font-bold text-sm">
                <span className="w-5 h-5 rounded-full bg-purple-gradient text-white text-[10px] flex items-center justify-center">2</span>
                Choose Election
             </div>
             <p className="text-xs text-slate-500 leading-relaxed">Browse through active elections and select one to view its candidates.</p>
          </div>
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-white font-bold text-sm">
                <span className="w-5 h-5 rounded-full bg-purple-gradient text-white text-[10px] flex items-center justify-center">3</span>
                Review Candidates
             </div>
             <p className="text-xs text-slate-500 leading-relaxed">Check candidate backgrounds and party affiliations before deciding.</p>
          </div>
          <div className="space-y-3">
             <div className="flex items-center gap-2 text-white font-bold text-sm">
                <span className="w-5 h-5 rounded-full bg-purple-gradient text-white text-[10px] flex items-center justify-center">4</span>
                Cast Your Vote
             </div>
             <p className="text-xs text-slate-500 leading-relaxed">Sign the transaction to immortalize your vote on the blockchain.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

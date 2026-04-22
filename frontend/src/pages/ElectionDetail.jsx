import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  Share2, 
  ShieldCheck, 
  Info, 
  AlertCircle,
  BarChart3,
  Users,
  Trophy,
  CheckCircle2,
  Lock,
  Globe
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useElection } from '../hooks/useElection';
import { useGasEstimate } from '../hooks/useGasEstimate';
import { 
  getElectionStatus, 
  getStatusBadge, 
  formatTimestamp,
  getVotePercentage
} from '../utils/formatters';
import { CandidateCard } from '../components/CandidateCard';
import { VoteModal } from '../components/VoteModal';
import { VoteTallyChart } from '../components/VoteTallyChart';
import { QRShareModal } from '../components/QRShareModal';
import { Spinner, SkeletonLoader } from '../components/SkeletonLoader';
import toast from 'react-hot-toast';

export default function ElectionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { 
    account, 
    contract, 
    readContract, 
    isVoter, 
    isAdmin, 
    isPaused, 
    provider,
    refreshAppState,
    voterInfo
  } = useApp();

  const { 
    election, 
    candidates, 
    hasVoted, 
    loading, 
    error, 
    refetch 
  } = useElection(id, contract, readContract, account);

  const { estimate, estimateGas, clearEstimate } = useGasEstimate();

  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [isVoteModalOpen, setIsVoteModalOpen] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const status = election ? getElectionStatus(election) : 'loading';
  const badge = getStatusBadge(status);
  const shareUrl = window.location.href;

  const handleVoteClick = async (candidate) => {
    if (!isVoter) {
       toast.error('Only verified voters can participate.');
       return;
    }
    if (voterInfo?.isDelegating) {
       toast.error('You have delegated your voting power.');
       return;
    }
    if (status !== 'active') {
       toast.error('Voting is currently closed for this election.');
       return;
    }
    
    setSelectedCandidate(candidate);
    setIsVoteModalOpen(true);
    
    // Estimate gas
    await estimateGas(contract, 'castVote', [Number(id), Number(candidate.id)], provider);
  };

  const handleConfirmVote = async () => {
    if (!contract || !selectedCandidate) return false;
    
    setIsPending(true);
    try {
      const tx = await contract.castVote(Number(id), Number(selectedCandidate.id));
      await tx.wait();
      await refetch();
      await refreshAppState();
      return true;
    } catch (err) {
      console.error(err);
      toast.error(err.reason || err.message || 'Transaction failed');
      return false;
    } finally {
      setIsPending(false);
      clearEstimate();
    }
  };

  if (loading) {
    return (
      <div className="page-container py-20 flex flex-col items-center justify-center space-y-4">
        <Spinner size="xl" />
        <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Fetching Election Smart Contract...</p>
      </div>
    );
  }

  if (error || !election) {
    return (
      <div className="page-container py-20 text-center space-y-6">
        <div className="mx-auto w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
          <AlertCircle className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-black text-white">Election Not Found</h1>
          <p className="text-slate-400 max-w-md mx-auto">{error || "The election you're looking for doesn't exist or hasn't been synced yet."}</p>
        </div>
        <Link to="/dashboard" className="btn-outline px-8 py-3 rounded-xl">Back to Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="page-container py-10">
      {/* Header */}
      <div className="flex flex-col gap-8 mb-12">
        <div className="flex items-center justify-between">
          <button 
            onClick={() => navigate(-1)} 
            className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors group text-sm font-bold uppercase tracking-widest"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back
          </button>
          
          <button 
            onClick={() => setIsQRModalOpen(true)}
            className="p-2.5 rounded-xl glass-card border-none hover:bg-white/10 text-slate-400 hover:text-purple-light transition-all duration-300"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`badge ${badge.variant}`}>{badge.label}</span>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Election ID: #{election.id}</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-black text-white leading-tight">{election.title}</h1>
            <p className="text-slate-400 text-lg leading-relaxed max-w-3xl">{election.description}</p>
          </div>
          
          <div className="stat-card md:w-64 border-purple/30 bg-purple-gradient/5">
             <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Network Consensus</span>
                <Globe className="w-3 h-3 text-purple-light" />
             </div>
             <div className="text-2xl font-black text-white flex items-baseline gap-2">
                {election.totalVotes.toString()}
                <span className="text-xs text-slate-500 font-bold uppercase">Votes Cast</span>
             </div>
             <div className="mt-4 pt-4 border-t border-glass flex items-center gap-2 text-xs font-bold text-slate-400">
                <ShieldCheck className="w-4 h-4 text-green-500" />
                Immutable Protocol
             </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Candidates Section */}
        <div className="lg:col-span-8 space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <Users className="w-6 h-6 text-purple-light" />
              Ballot Sheet
            </h2>
            {status === 'active' && !hasVoted && (
               <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 animate-pulse">
                Select a candidate to vote
               </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {candidates.map(candidate => (
              <CandidateCard 
                key={candidate.id}
                candidate={candidate}
                totalVotes={election.totalVotes}
                isVoted={hasVoted && voterInfo?.votedElectionId?.toString() === id && candidate.voteCount > 0} // Note: This logic is simple; real check would verify which candidate user voted for via mapping if stored. Contract only stores hasVoted bool per election.
                onVote={handleVoteClick}
                disabled={status !== 'active' || hasVoted || isPaused || isVoter === false || voterInfo?.isDelegating}
                showResults={hasVoted || status === 'ended' || status === 'finalized'}
                isWinner={election.finalized && election.winnerId.toString() === candidate.id.toString()}
              />
            ))}
          </div>

          {/* Voting Policy Alert */}
          {!hasVoted && status === 'active' && !isVoter && (
            <div className="p-6 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 flex gap-4">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <div>
                <p className="font-bold text-sm mb-1 uppercase tracking-wider">Restricted Access</p>
                <p className="text-xs leading-relaxed opacity-80">You are currently viewing this election in read-only mode. Only approved voters can sign transactions and cast ballots. Please visit the dashboard to register.</p>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar: Live Tally & Info */}
        <div className="lg:col-span-4 space-y-8">
           {/* Section 1: Chart */}
           <div className="glass-card p-6 border-glass overflow-hidden">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-200 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-purple-light" />
                  Live Network Tally
                </h3>
              </div>
              
              {(hasVoted || status === 'ended' || status === 'finalized') ? (
                <VoteTallyChart candidates={candidates} totalVotes={election.totalVotes} />
              ) : (
                <div className="py-20 text-center space-y-6">
                   <div className="relative mx-auto w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-slate-700">
                      <Lock className="w-8 h-8" />
                      <div className="absolute inset-0 bg-purple-500/10 blur-xl rounded-full" />
                   </div>
                   <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-400">Tally Locked</h4>
                      <p className="text-[10px] text-slate-600 uppercase tracking-widest max-w-[200px] mx-auto leading-relaxed">Cast your vote to unlock real-time election insights.</p>
                   </div>
                </div>
              )}
           </div>

           {/* Section 2: Info & Stats */}
           <div className="glass-card p-6 border-glass space-y-6">
              <div className="space-y-4">
                 <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">Election Schedule</h3>
                 <div className="space-y-3">
                    <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center text-green-500">
                          <CheckCircle2 className="w-4 h-4" />
                       </div>
                       <div className="min-w-0">
                          <p className="text-[10px] uppercase font-black text-slate-600">Start Time</p>
                          <p className="text-xs font-bold text-white">{formatTimestamp(election.startTime)}</p>
                       </div>
                    </div>
                    <div className="flex items-center gap-3">
                       <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500">
                          <Clock className="w-4 h-4" />
                       </div>
                       <div className="min-w-0">
                          <p className="text-[10px] uppercase font-black text-slate-600">End Time</p>
                          <p className="text-xs font-bold text-white">{formatTimestamp(election.endTime)}</p>
                       </div>
                    </div>
                 </div>
              </div>
              
              <div className="pt-6 border-t border-glass space-y-4">
                 <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">Technical Data</h3>
                 <div className="p-3 rounded-xl bg-white/5 border border-glass space-y-2">
                    <div className="flex justify-between text-[10px]">
                       <span className="text-slate-500 font-bold uppercase">Consensus Status</span>
                       <span className="text-green-500 font-black uppercase">Verified</span>
                    </div>
                    <div className="flex justify-between text-[10px]">
                       <span className="text-slate-500 font-bold uppercase">Contract Origin</span>
                       <span className="text-white font-mono">{shortenAddress(readContract.target)}</span>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      </div>

      {/* Modals */}
      <VoteModal 
        isOpen={isVoteModalOpen}
        onClose={() => { setIsVoteModalOpen(false); clearEstimate(); }}
        candidate={selectedCandidate}
        election={election}
        onConfirm={handleConfirmVote}
        gasEstimate={estimate}
        isPending={isPending}
      />

      <QRShareModal 
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        url={shareUrl}
        title={election.title}
      />
    </div>
  );
}

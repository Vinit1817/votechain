import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  Trophy, 
  FileDown, 
  Search, 
  ChevronRight, 
  Calendar, 
  Users,
  CheckCircle2,
  Lock,
  ArrowRight,
  History,
  TrendingUp,
  Award
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { exportElectionPDF } from '../utils/pdfExport';
import { formatTimestamp, getElectionStatus } from '../utils/formatters';
import { CardSkeleton, Spinner } from '../components/SkeletonLoader';
import toast from 'react-hot-toast';

export default function Results() {
  const { getAllElections, readContract, getElectionCandidates } = useApp();
  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [exportingId, setExportingId] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const all = await getAllElections();
      // Sort: Finalized first, then by date
      const sorted = all.sort((a, b) => {
        if (a.finalized && !b.finalized) return -1;
        if (!a.finalized && b.finalized) return 1;
        return b.endTime - a.endTime;
      });
      setElections(sorted);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [readContract]);

  const handleExportPDF = async (election) => {
    if (!election.finalized) {
      toast.error('Election must be finalized by admin to export official results.');
      return;
    }

    setExportingId(election.id);
    const tid = toast.loading('Generating official PDF report...');

    try {
      // Fetch all candidates for details
      const candidates = await getElectionCandidates(election.id);
      const winner = candidates.find(c => c.id.toString() === election.winnerId.toString());
      
      exportElectionPDF(election, candidates, winner);
      toast.success('Report downloaded successfully!', { id: tid });
    } catch (err) {
      toast.error('Failed to generate PDF. Please try again.', { id: tid });
    } finally {
      setExportingId(null);
    }
  };

  const filteredElections = elections.filter(e => 
    e.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="page-container py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-slate-500">
             <Trophy className="w-4 h-4 text-yellow-500" />
             Consensus Archives
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white leading-tight">Election <span className="gradient-text">Results</span></h1>
          <p className="text-slate-400 text-lg max-w-2xl">Official records of all past and current elections recorded on the VoteChain network.</p>
        </div>

        <div className="relative group md:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-purple-light transition-colors" />
          <input 
            type="text" 
            placeholder="Search election archives..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-11 py-3.5 bg-white/5 md:text-sm"
          />
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : filteredElections.length === 0 ? (
        <div className="glass-card p-24 text-center space-y-6">
           <div className="mx-auto w-20 h-20 rounded-full bg-white/5 flex items-center justify-center text-slate-700">
              <History className="w-10 h-10" />
           </div>
           <h3 className="text-xl font-bold text-slate-400">No elections found in the archive</h3>
           <p className="text-slate-600 max-w-sm mx-auto text-sm">Either no elections have been created yet, or your search didn't yield any matches.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {filteredElections.map((election, idx) => {
            const status = getElectionStatus(election);
            const isFinalized = election.finalized;

            return (
              <motion.div
                key={election.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                className={`glass-card p-0 overflow-hidden group border-glass hover:border-purple/30 transition-all ${
                  isFinalized ? 'bg-purple-gradient/2' : ''
                }`}
              >
                <div className="flex flex-col lg:flex-row">
                  {/* Status Side */}
                  <div className={`lg:w-2 bg-glass ${isFinalized ? 'bg-purple-gradient' : ''}`} />
                  
                  {/* Content Body */}
                  <div className="flex-1 p-6 lg:p-8 flex flex-col lg:flex-row gap-8 items-start lg:items-center">
                    <div className="flex-1 space-y-4">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className={`badge ${isFinalized ? 'badge-purple' : 'badge-yellow'}`}>
                          {isFinalized ? 'Official Results' : status.toUpperCase()}
                        </span>
                        <span className="text-[10px] font-black tracking-widest text-slate-500 uppercase">Archive ID: #{election.id}</span>
                      </div>
                      
                      <h2 className="text-2xl font-black text-white group-hover:text-purple-light transition-colors">{election.title}</h2>
                      <p className="text-sm text-slate-400 leading-relaxed line-clamp-2 max-w-2xl">{election.description}</p>
                      
                      <div className="flex flex-wrap gap-6 pt-4 border-t border-glass/50">
                        <div className="flex items-center gap-2">
                           <Calendar className="w-4 h-4 text-slate-500" />
                           <span className="text-xs font-bold text-slate-300">Concluded {formatTimestamp(election.endTime)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                           <Users className="w-4 h-4 text-slate-500" />
                           <span className="text-xs font-bold text-slate-300">{election.totalVotes.toString()} Verified Votes</span>
                        </div>
                      </div>
                    </div>

                    {/* Action Panel */}
                    <div className="w-full lg:w-72 flex flex-col gap-3">
                      {isFinalized ? (
                        <>
                          <div className="p-4 rounded-2xl bg-white/5 border border-glass flex items-center justify-between group/win cursor-default">
                             <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-yellow-500/10 text-yellow-500 flex items-center justify-center">
                                   <Award className="w-6 h-6" />
                                </div>
                                <div className="min-w-0">
                                   <p className="text-[9px] font-black uppercase text-slate-500 tracking-tighter">Election Winner</p>
                                   <p className="text-sm font-bold text-white truncate">Finalized Logged</p>
                                </div>
                             </div>
                             <CheckCircle2 className="w-5 h-5 text-green-500 opacity-50" />
                          </div>
                          
                          <button 
                            disabled={exportingId === election.id}
                            onClick={() => handleExportPDF(election)}
                            className="w-full btn-outline py-3 text-xs font-black uppercase tracking-widest group/btn hover:border-purple/50"
                          >
                            {exportingId === election.id ? (
                              <Spinner size="sm" />
                            ) : (
                              <>
                                <FileDown className="w-4 h-4 mr-2 group-hover/btn:translate-y-0.5 transition-transform" />
                                Download Report (PDF)
                              </>
                            )}
                          </button>
                        </>
                      ) : (
                        <div className="p-6 rounded-2xl bg-white/2 border border-glass/50 text-center space-y-4">
                           <div className="flex justify-center">
                              <Lock className="w-6 h-6 text-slate-700" />
                           </div>
                           <p className="text-[10px] font-black uppercase tracking-widest text-slate-600 leading-relaxed">
                              Waiting for Administrator Finalization Protocol
                           </p>
                        </div>
                      )}

                      <Link 
                        to={`/election/${election.id}`}
                        className="w-full btn-primary py-3 text-xs font-black uppercase tracking-widest shadow-none"
                      >
                        <span className="flex items-center justify-center gap-2">
                           View Details
                           <ChevronRight className="w-4 h-4" />
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Trust Quote */}
      <div className="mt-20 text-center">
         <div className="inline-flex flex-col items-center gap-4 max-w-xl">
            <div className="w-12 h-px bg-purple-gradient" />
            <p className="text-slate-500 text-xs italic leading-loose">
              "The results listed here are immutable and mathematically verifiable via the blockchain state. 
              The VoteChain protocol ensures that once an election is finalized, no third party can alter the recorded votes or winner outcome."
            </p>
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-700">
               <ShieldCheck className="w-3 h-3" /> Securing Democracy via Cryptography
            </div>
         </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  PlusCircle, 
  Users, 
  Settings, 
  ShieldCheck, 
  PieChart, 
  History,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  TrendingUp,
  Activity,
  AlertCircle,
  PauseCircle,
  PlayCircle,
  Search,
  ChevronRight,
  UserCheck,
  Loader2,
  Lock,
  X
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useContract } from '../hooks/useContract';
import { formatTimestamp, shortenAddress, getElectionStatus } from '../utils/formatters';
import { uploadJSONToIPFS, uploadFileToIPFS } from '../utils/ipfs';
import { Spinner, SkeletonLoader, CardSkeleton } from '../components/SkeletonLoader';
import { AuditTable } from '../components/AuditTable';
import toast from 'react-hot-toast';

export default function AdminPanel() {
  const { 
    account, 
    contract, 
    readContract, 
    getAllElections, 
    isPaused, 
    getEvents,
    signer,
    provider,
    refreshAppState
  } = useApp();
  
  const [activeTab, setActiveTab] = useState('overview'); // overview, elections, voters, audit
  const [elections, setElections] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingVoters, setPendingVoters] = useState([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Election Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    candidates: [{ name: '', party: '', photo: null }]
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [e, ev] = await Promise.all([
        getAllElections(),
        getEvents()
      ]);
      setElections(e);
      setEvents(ev);
      
      // Get pending voters from events (simplified approach)
      const regEvents = ev.filter(event => event.event === 'VoterRegistered');
      const appEvents = ev.filter(event => event.event === 'VoterApproved');
      const rejEvents = ev.filter(event => event.event === 'VoterRejected');
      
      const approvedAddrs = new Set(appEvents.map(e => e.args.voter.toLowerCase()));
      const rejectedAddrs = new Set(rejEvents.map(e => e.args.voter.toLowerCase()));
      
      const pending = [];
      const seen = new Set();
      
      // Most recent registrations first
      regEvents.forEach(ev => {
        const addr = ev.args.voter.toLowerCase();
        if (!seen.has(addr) && !approvedAddrs.has(addr) && !rejectedAddrs.has(addr)) {
          pending.push({ address: ev.args.voter, timestamp: ev.timestamp });
          seen.add(addr);
        }
      });
      
      setPendingVoters(pending);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [readContract]);

  const handleTogglePause = async () => {
    try {
      const tx = isPaused ? await contract.unpause() : await contract.pause();
      const tid = toast.loading(`${isPaused ? 'Unpausing' : 'Pausing'} protocol...`);
      await tx.wait();
      toast.success(`Protocol ${isPaused ? 'Active' : 'Paused'}`, { id: tid });
      await refreshAppState();
    } catch (err) {
      toast.error(err.reason || err.message || 'Action failed');
    }
  };

  const handleApproveVoter = async (addr) => {
    try {
      const tx = await contract.approveVoter(addr);
      const tid = toast.loading(`Approving ${shortenAddress(addr)}...`);
      await tx.wait();
      toast.success('Voter Approved', { id: tid });
      fetchData();
    } catch (err) {
      toast.error(err.reason || err.message || 'Approval failed');
    }
  };

  const handleRejectVoter = async (addr) => {
    try {
      const tx = await contract.rejectVoter(addr);
      const tid = toast.loading(`Rejecting ${shortenAddress(addr)}...`);
      await tx.wait();
      toast.success('Voter Rejected', { id: tid });
      fetchData();
    } catch (err) {
      toast.error(err.reason || err.message || 'Rejection failed');
    }
  };

  const handleCreateElection = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    const tid = toast.loading('Initiating election creation...');
    
    try {
      // 1. Upload candidates photos and metadata to IPFS
      const candidatesWithHashes = await Promise.all(
        formData.candidates.map(async (c) => {
          let hash = '';
          if (c.photo) {
            hash = await uploadFileToIPFS(c.photo);
          }
          return { name: c.name, party: c.party, photoIPFSHash: hash };
        })
      );
      
      const metadataHash = await uploadJSONToIPFS({
        title: formData.title,
        description: formData.description,
        createdAt: Date.now(),
        createdBy: account
      });
      
      const start = Math.floor(new Date(formData.startTime).getTime() / 1000);
      const end = Math.floor(new Date(formData.endTime).getTime() / 1000);
      
      // 2. Create Election on-chain
      toast.loading('Writing election to blockchain...', { id: tid });
      const tx = await contract.createElection(
        formData.title,
        formData.description,
        metadataHash,
        start,
        end
      );
      const receipt = await tx.wait();
      
      // Get election ID from events
      const event = receipt.logs.find(log => {
        try {
          const parsed = contract.interface.parseLog(log);
          return parsed.name === 'ElectionCreated';
        } catch { return false; }
      });
      const electionId = contract.interface.parseLog(event).args.electionId;
      
      // 3. Add candidates to the election
      toast.loading(`Enrolling ${candidatesWithHashes.length} candidates...`, { id: tid });
      for (const c of candidatesWithHashes) {
        const cTx = await contract.addCandidate(
          electionId,
          c.name,
          c.party,
          c.photoIPFSHash
        );
        await cTx.wait();
      }
      
      toast.success('Election created smoothly!', { id: tid });
      setIsModalOpen(false);
      fetchData();
      await refreshAppState();
    } catch (err) {
      console.error(err);
      toast.error(err.reason || err.message || 'Election creation failed', { id: tid });
    } finally {
      setIsSubmitting(false);
    }
  };

  const addCandidateField = () => {
    setFormData({
      ...formData,
      candidates: [...formData.candidates, { name: '', party: '', photo: null }]
    });
  };

  const removeCandidateField = (index) => {
    const newCands = [...formData.candidates];
    newCands.splice(index, 1);
    setFormData({ ...formData, candidates: newCands });
  };

  return (
    <div className="page-container py-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div className="space-y-1">
          <h1 className="text-4xl font-black text-white leading-tight">Admin <span className="gradient-text">Control Room</span></h1>
          <p className="text-slate-400 text-sm font-medium flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-purple-light" />
            Voter Registry Authority • Contract Address: {shortenAddress(contract.target, 6)}
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={handleTogglePause}
            className={`btn-ghost rounded-xl border border-glass px-5 ${isPaused ? 'text-green-400' : 'text-red-400'}`}
          >
            {isPaused ? <PlayCircle className="w-5 h-5 mr-2" /> : <PauseCircle className="w-5 h-5 mr-2" />}
            {isPaused ? 'Resume Protocol' : 'Emergency Pause'}
          </button>
          
          <button 
            onClick={() => setIsModalOpen(true)}
            className="btn-primary py-3 px-6 shadow-purple-glow-sm"
          >
            <PlusCircle className="w-5 h-5 mr-2" />
            New Election
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-glass mb-8 overflow-x-auto no-scrollbar">
        {[
          { id: 'overview', name: 'Overview', icon: PieChart },
          { id: 'elections', name: 'Elections', icon: History },
          { id: 'voters', name: 'Voter Approvals', icon: Users, badge: pendingVoters.length },
          { id: 'audit', name: 'Audit Log', icon: ShieldCheck }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-8 py-4 text-sm font-bold uppercase tracking-widest flex items-center gap-2 transition-all relative border-b-2 ${
              activeTab === tab.id 
                ? 'text-white border-purple' 
                : 'text-slate-500 border-transparent hover:text-slate-300 hover:bg-white/5'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.name}
            {tab.badge > 0 && (
              <span className="bg-purple text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            <div className="stat-card">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400">
                  <TrendingUp className="w-6 h-6" />
                </div>
                {loading ? <Spinner size="sm" /> : <Activity className="w-4 h-4 text-green-500" />}
              </div>
              <h4 className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-500">Live Elections</h4>
              <p className="text-3xl font-black text-white">{elections.filter(e => getElectionStatus(e) === 'active').length}</p>
            </div>

            <div className="stat-card">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400">
                  <Users className="w-6 h-6" />
                </div>
              </div>
              <h4 className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-500">Total Voters</h4>
              <p className="text-3xl font-black text-white">{events.filter(e => e.event === 'VoterApproved').length}</p>
            </div>

            <div className="stat-card">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2.5 rounded-xl bg-green-500/10 text-green-400">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              </div>
              <h4 className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-500">Votes Cast</h4>
              <p className="text-3xl font-black text-white">{events.filter(e => e.event === 'VoteCast').length}</p>
            </div>

            <div className="stat-card">
              <div className="flex justify-between items-start mb-4">
                <div className="p-2.5 rounded-xl bg-yellow-500/10 text-yellow-400">
                  <AlertCircle className="w-6 h-6" />
                </div>
              </div>
              <h4 className="text-[10px] uppercase font-black tracking-[0.2em] text-slate-500">System Status</h4>
              <p className={`text-xl font-black ${isPaused ? 'text-red-500' : 'text-green-500'}`}>
                {isPaused ? 'SUSPENDED' : 'OPERATIONAL'}
              </p>
            </div>
          </motion.div>
        )}

        {activeTab === 'elections' && (
          <motion.div
            key="elections"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {loading ? <CardSkeleton /> : elections.length === 0 ? (
              <div className="glass-card p-12 text-center text-slate-500 italic">No elections created yet.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {elections.map(e => (
                  <div key={e.id} className="glass-card p-6 flex flex-col group">
                    <div className="flex justify-between mb-4">
                      <span className={`badge ${
                        getElectionStatus(e) === 'active' ? 'badge-green' : 
                        getElectionStatus(e) === 'upcoming' ? 'badge-blue' : 'badge-yellow'
                      }`}>
                        {getElectionStatus(e)}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">#{e.id.toString()}</span>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2 line-clamp-1">{e.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2 mb-6 leading-relaxed">{e.description}</p>
                    <div className="mt-auto space-y-4 pt-4 border-t border-glass">
                      <div className="flex justify-between text-[10px] font-black uppercase text-slate-500">
                        <span>Participants</span>
                        <span className="text-white">{e.candidateIds.length} Candidates</span>
                      </div>
                      <div className="flex justify-between text-[10px] font-black uppercase text-slate-500">
                        <span>End Date</span>
                        <span className="text-white">{formatTimestamp(e.endTime)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'voters' && (
          <motion.div
            key="voters"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-white">Pending Registrations</h2>
              <div className="text-xs font-black uppercase tracking-widest text-slate-500">
                Found {pendingVoters.length} Requests
              </div>
            </div>

            {loading ? <SkeletonLoader rows={5} /> : pendingVoters.length === 0 ? (
              <div className="glass-card p-20 text-center space-y-4">
                <div className="mx-auto w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-slate-600">
                  <UserCheck className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-400">All set!</h3>
                <p className="text-slate-600 text-sm">There are no pending voter registration requests at the moment.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingVoters.map((v, i) => (
                  <motion.div 
                    key={v.address}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-purple/30 group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-slate-400 group-hover:bg-purple-gradient group-hover:text-white transition-all">
                        <Users className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-mono text-white truncate max-w-xs md:max-w-none">{v.address}</p>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-1">Requested {formatTimestamp(v.timestamp)}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={() => handleRejectVoter(v.address)}
                        className="px-4 py-2 text-xs font-black uppercase tracking-widest text-red-400 hover:text-red-300 transition-colors"
                      >
                        Reject
                      </button>
                      <button 
                        onClick={() => handleApproveVoter(v.address)}
                        className="btn-primary py-2.5 px-6 text-[10px] shadow-none"
                      >
                        Approve Access
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'audit' && (
          <motion.div
            key="audit"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <AuditTable events={events} loading={loading} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* New Election Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isSubmitting && setIsModalOpen(false)}
              className="absolute inset-0 bg-navy-950/90 backdrop-blur-md"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 40 }}
              className="relative w-full max-w-2xl glass-card p-0 overflow-hidden border-purple shadow-[0_0_80px_rgba(124,58,237,0.15)]"
            >
              <div className="p-6 border-glass flex justify-between items-center bg-purple-gradient/5">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-gradient text-white">
                    <PlusCircle className="w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-bold text-white tracking-tight">Create New Election</h2>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
              
              <form onSubmit={handleCreateElection} className="p-8 space-y-8 max-h-[75vh] overflow-y-auto custom-scrollbar">
                {/* Basic Info */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2">
                    <Settings className="w-3 h-3" /> Basic Information
                  </div>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 ml-1">Election Title</label>
                      <input 
                        required
                        placeholder="e.g. Presidential Election 2026"
                        className="input-field"
                        value={formData.title}
                        onChange={e => setFormData({...formData, title: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 ml-1">Description</label>
                      <textarea 
                        required
                        placeholder="Detailed description of the election purpose..."
                        className="input-field min-h-[100px] resize-none"
                        value={formData.description}
                        onChange={e => setFormData({...formData, description: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                {/* Timing */}
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 ml-1">Start Time</label>
                    <input 
                      required
                      type="datetime-local"
                      className="input-field"
                      value={formData.startTime}
                      onChange={e => setFormData({...formData, startTime: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 ml-1">End Time</label>
                    <input 
                      required
                      type="datetime-local"
                      className="input-field"
                      value={formData.endTime}
                      onChange={e => setFormData({...formData, endTime: e.target.value})}
                    />
                  </div>
                </div>

                {/* Candidates */}
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                      <Users className="w-3 h-3" /> Candidate Registry
                    </div>
                    <button 
                      type="button"
                      onClick={addCandidateField}
                      className="text-xs font-bold text-purple-light hover:text-white transition-colors"
                    >
                      + Add Candidate
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    {formData.candidates.map((cand, idx) => (
                      <div key={idx} className="p-4 rounded-2xl bg-white/5 border border-glass space-y-4 relative group/cand">
                        <div className="flex gap-4">
                          <div className="flex-1 space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Candidate Name</label>
                            <input 
                              required
                              placeholder="Full Name"
                              className="input-field py-2 text-sm"
                              value={cand.name}
                              onChange={e => {
                                const newCands = [...formData.candidates];
                                newCands[idx].name = e.target.value;
                                setFormData({...formData, candidates: newCands});
                              }}
                            />
                          </div>
                          <div className="flex-1 space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Party / Group</label>
                            <input 
                              required
                              placeholder="e.g. Digital Liberty Party"
                              className="input-field py-2 text-sm"
                              value={cand.party}
                              onChange={e => {
                                const newCands = [...formData.candidates];
                                newCands[idx].party = e.target.value;
                                setFormData({...formData, candidates: newCands});
                              }}
                            />
                          </div>
                          {formData.candidates.length > 2 && (
                            <button 
                              type="button"
                              onClick={() => removeCandidateField(idx)}
                              className="mt-6 p-2 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-400/10 transition-all opacity-0 group-hover/cand:opacity-100"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Profile Photo (Upload to IPFS)</label>
                          <input 
                            type="file"
                            accept="image/*"
                            className="text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-purple-gradient file:text-white file:shadow-sm"
                            onChange={e => {
                              const newCands = [...formData.candidates];
                              newCands[idx].photo = e.target.files[0];
                              setFormData({...formData, candidates: newCands});
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 border-t border-glass flex gap-4">
                   <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    disabled={isSubmitting}
                    className="flex-1 btn-outline"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-[2] btn-primary shadow-purple-glow py-4 text-base font-black uppercase tracking-[0.2em]"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Deploying...
                      </>
                    ) : (
                      'Launch Election'
                    )}
                  </button>
                </div>
                
                <div className="flex justify-center gap-4 text-slate-600">
                  <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-tighter">
                    <ShieldCheck className="w-2.5 h-2.5" /> Multi-Tx Atomic Deploy
                  </div>
                  <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-tighter">
                    <Clock className="w-2.5 h-2.5" /> Estimated ~30s
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

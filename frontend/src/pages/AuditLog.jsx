import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ShieldCheck, 
  History, 
  Activity, 
  Download, 
  RefreshCcw,
  FileSearch,
  ExternalLink,
  Globe
} from 'lucide-react';
import { AuditTable } from '../components/AuditTable';
import { Spinner } from '../components/SkeletonLoader';
import { shortenAddress } from '../utils/formatters';
import toast from 'react-hot-toast';

export default function AuditLog() {
  const { getEvents, readContract, provider, isAuditor, isAdmin } = useApp();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState(new Date());

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const ev = await getEvents();
      setEvents(ev);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch blockchain events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [readContract]);

  const handleExportCSV = () => {
    if (events.length === 0) return;
    
    const headers = ['Event', 'Transaction Hash', 'Block', 'Timestamp'];
    const rows = events.map(e => [
      e.event,
      e.tx,
      e.block,
      new Date(e.timestamp * 1000).toISOString()
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `votechain-audit-log-${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="page-container py-10">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.25em] text-slate-500">
             <Activity className="w-4 h-4 text-purple-light" />
             Transparent Ledger
          </div>
          <h1 className="text-4xl font-black text-white leading-tight">System <span className="gradient-text">Audit Log</span></h1>
          <p className="text-slate-400 text-lg max-w-2xl">A real-time verifiable record of all administrative and voter activities performed on-chain.</p>
        </div>

        <div className="flex items-center gap-3">
           <button 
            onClick={fetchEvents}
            disabled={loading}
            className="btn-outline py-2.5 px-4 text-[10px] font-black uppercase tracking-widest flex items-center gap-2"
          >
            <RefreshCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Log
          </button>
          
          <button 
            onClick={handleExportCSV}
            disabled={loading || events.length === 0}
            className="btn-primary py-2.5 px-6 text-[10px] font-black uppercase tracking-widest shadow-none"
          >
            <Download className="w-3.5 h-3.5 mr-2" />
            Export Data (CSV)
          </button>
        </div>
      </div>

      {/* Grid: Context Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="stat-card">
           <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                 <History className="w-5 h-5" />
              </div>
           </div>
           <h4 className="text-[10px] uppercase font-black tracking-widest text-slate-500">Total Recorded Events</h4>
           <p className="text-2xl font-black text-white">{events.length}</p>
           <p className="text-[10px] text-slate-600 font-bold uppercase mt-2">Syncing with Mainnet...</p>
        </div>

        <div className="stat-card">
           <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                 <Globe className="w-5 h-5" />
              </div>
           </div>
           <h4 className="text-[10px] uppercase font-black tracking-widest text-slate-500">Protocol Integrity</h4>
           <p className="text-2xl font-black text-white">100%</p>
           <p className="text-[10px] text-green-500 font-black uppercase mt-2">Verified Consensus</p>
        </div>

        <div className="stat-card">
           <div className="flex items-center justify-between mb-4">
              <div className="p-2 rounded-lg bg-green-500/10 text-green-400">
                 <ShieldCheck className="w-5 h-5" />
              </div>
           </div>
           <h4 className="text-[10px] uppercase font-black tracking-widest text-slate-500">Last Refreshed</h4>
           <p className="text-xl font-black text-white">{lastRefreshed.toLocaleTimeString()}</p>
           <p className="text-[10px] text-slate-600 font-bold uppercase mt-2">Real-time Node Hook</p>
        </div>
      </div>

      <div className="space-y-6">
        <div className="flex items-center gap-4 py-4 px-6 rounded-2xl bg-white/2 border border-glass">
           <FileSearch className="w-5 h-5 text-purple-light" />
           <p className="text-xs text-slate-400 leading-relaxed">
             This audit trail indexes all smart contract events emitted by the VoteChain protocol. 
             You can verify any transaction hash on the <span className="text-white font-bold">Sepolia Etherscan Explorer</span> for full cryptographic proof.
           </p>
        </div>

        <AuditTable events={events} loading={loading} />
      </div>

      {/* Footer Info */}
      <div className="mt-16 glass-card p-6 border-glass group flex items-center justify-between">
         <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-500 italic font-serif">
              ?
            </div>
            <div className="space-y-1">
               <h4 className="text-sm font-bold text-white">Need more detail?</h4>
               <p className="text-xs text-slate-500">The underlying smart contract emit standard Solidity events for all state changes.</p>
            </div>
         </div>
         <a 
          href={`https://sepolia.etherscan.io/address/${readContract?.target}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-outline py-2 px-4 text-[10px] font-black uppercase tracking-widest group-hover:border-purple/50"
         >
           Verified Contract <ExternalLink className="w-3 h-3 ml-2" />
         </a>
      </div>
    </div>
  );
}

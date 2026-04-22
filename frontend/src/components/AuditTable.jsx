import React, { useState } from 'react';
import { 
  Search, 
  ArrowUpDown, 
  ExternalLink, 
  ChevronLeft, 
  ChevronRight,
  Filter,
  Calendar,
  Layers,
  History
} from 'lucide-react';
import { formatTimestamp, shortenAddress } from '../utils/formatters';
import { TableSkeleton } from './SkeletonLoader';
import { motion, AnimatePresence } from 'framer-motion';

export function AuditTable({ events, loading }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [filterType, setFilterType] = useState('All');
  const itemsPerPage = 8;

  const eventTypes = ['All', ...new Set(events.map(e => e.event))];

  const filteredEvents = events.filter(event => {
    const matchesSearch = 
      event.event.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.tx.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'All' || event.event === filterType;
    return matchesSearch && matchesFilter;
  });

  const totalPages = Math.ceil(filteredEvents.length / itemsPerPage);
  const paginatedEvents = filteredEvents.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-glass md:p-2 rounded-2xl md:border border-glass">
        <div className="relative w-full md:w-96 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-purple-light transition-colors" />
          <input
            type="text"
            placeholder="Search transactions or events..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-11 py-2.5 bg-transparent border-none focus:ring-0"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative w-full md:w-auto">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
            <select
              value={filterType}
              onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}
              className="input-field pl-9 py-2 text-xs font-bold uppercase transition-all bg-white/5 pr-8 appearance-none hover:bg-white/10"
            >
              {eventTypes.map(type => (
                <option key={type} value={type} className="bg-navy-900">{type}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table Content */}
      <div className="glass-card overflow-hidden border-glass shadow-card">
        {loading ? (
          <div className="p-6">
            <TableSkeleton rows={itemsPerPage} />
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="p-20 text-center space-y-4">
            <div className="inline-flex p-4 rounded-full bg-white/5 text-slate-600">
              <History className="w-12 h-12" />
            </div>
            <h3 className="text-lg font-bold text-slate-400">No events found</h3>
            <p className="text-sm text-slate-600">Try adjusting your filters or search terms.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-glass bg-white/2">
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Event Type</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Transaction Hash</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Block</th>
                  <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {paginatedEvents.map((event, idx) => (
                    <motion.tr
                      key={event.tx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: idx * 0.05 }}
                      className="group border-b border-glass/50 hover:bg-purple-gradient/5 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-white/5 text-purple-light group-hover:bg-purple-gradient group-hover:text-white transition-all shadow-sm">
                            <Layers className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-sm font-bold text-white transition-colors">{event.event}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 group/tx">
                          <span className="text-xs font-mono text-slate-400 group-hover/tx:text-white transition-colors">
                            {shortenAddress(event.tx, 10)}
                          </span>
                          <a
                            href={`https://sepolia.etherscan.io/tx/${event.tx}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 rounded bg-white/5 text-slate-500 hover:text-purple-light hover:bg-white/10 transition-all opacity-0 group-hover:opacity-100"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <span className="font-mono">{event.block}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex flex-col items-end">
                          <span className="text-xs font-bold text-slate-300">{formatTimestamp(event.timestamp)}</span>
                          <div className="flex items-center gap-1 text-[9px] text-slate-500 uppercase tracking-tighter">
                            <Calendar className="w-2.5 h-2.5" />
                            Confirmed
                          </div>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-2">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
            Showing <span className="text-white">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="text-white">{Math.min(currentPage * itemsPerPage, filteredEvents.length)}</span> of <span className="text-white">{filteredEvents.length}</span> Results
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-xl glass-card border-none hover:bg-white/10 disabled:opacity-30 transition-all"
            >
              <ChevronLeft className="w-5 h-5 text-white" />
            </button>
            
            <div className="flex gap-1">
              {[...Array(totalPages)].map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`w-9 h-9 rounded-xl text-xs font-bold transition-all shadow-sm ${
                    currentPage === i + 1 
                      ? 'bg-purple-gradient text-white shadow-purple-glow-sm scale-110' 
                      : 'glass-card border-none text-slate-400 hover:bg-white/10'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-xl glass-card border-none hover:bg-white/10 disabled:opacity-30 transition-all"
            >
              <ChevronRight className="w-5 h-5 text-white" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  Users, 
  Trophy, 
  ArrowRight,
  Clock,
  CheckCircle2,
  Info
} from 'lucide-react';
import { getElectionStatus, getStatusBadge, formatTimestamp } from '../utils/formatters';
import { CountdownTimer } from './CountdownTimer';

export function ElectionCard({ election }) {
  const status = getElectionStatus(election);
  const badge = getStatusBadge(status);

  return (
    <motion.div
      layout
      whileHover={{ y: -5 }}
      className="glass-card flex flex-col group h-full"
    >
      <div className="p-6 flex flex-col h-full gap-5">
        {/* Header: Status and ID */}
        <div className="flex justify-between items-center">
          <span className={`badge ${badge.variant} flex items-center gap-1.5`}>
            <div className={`w-1.5 h-1.5 rounded-full ${status === 'active' ? 'bg-green-500 animate-pulse' : 'bg-current opacity-50'}`} />
            {badge.label}
          </span>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
            ID: #{election.id.toString().padStart(4, '0')}
          </span>
        </div>

        {/* Title and Description */}
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-white group-hover:text-purple-light transition-colors line-clamp-1">
            {election.title}
          </h3>
          <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed">
            {election.description || "No description provided for this election."}
          </p>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-4 py-4 border-y border-glass">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <Users className="w-3 h-3" />
              Candidates
            </div>
            <p className="text-sm font-bold text-white">{election.candidateIds?.length || 0}</p>
          </div>
          <div className="space-y-1 text-right">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 justify-end">
              <Trophy className="w-3 h-3 text-yellow-500" />
              Total Votes
            </div>
            <p className="text-sm font-bold text-white">{election.totalVotes?.toString() || 0}</p>
          </div>
        </div>

        {/* Footer / Timer / Action */}
        <div className="mt-auto pt-2 flex flex-col gap-4">
          {status === 'active' ? (
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Time Left</span>
              <CountdownTimer endTime={election.endTime} />
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Calendar className="w-3.5 h-3.5" />
                <span>End: {formatTimestamp(election.endTime)}</span>
              </div>
            </div>
          )}

          <Link
            to={`/election/${election.id}`}
            className={`w-full group/btn ${
              status === 'active' 
                ? 'btn-primary py-2.5' 
                : 'btn-outline py-2.5 text-xs'
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              {status === 'active' ? 'Enter Election' : 'View Details'}
              <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
            </span>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

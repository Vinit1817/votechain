import React from 'react';
import { motion } from 'framer-motion';
import { User, Shield, CheckCircle2 } from 'lucide-react';
import { getIPFSUrl, getVotePercentage } from '../utils/formatters';

export function CandidateCard({ 
  candidate, 
  totalVotes, 
  isVoted, 
  onVote, 
  disabled, 
  showResults = false,
  isWinner = false 
}) {
  const votePercentage = getVotePercentage(candidate.voteCount, totalVotes);
  const photoUrl = getIPFSUrl(candidate.photoIPFSHash);

  return (
    <motion.div
      layout
      whileHover={{ y: -5 }}
      className={`glass-card relative overflow-hidden group ${
        isWinner ? 'border-purple border-2 animate-glow' : ''
      }`}
    >
      {/* Winner Badge */}
      {isWinner && (
        <div className="absolute top-0 right-0 z-10">
          <div className="bg-purple-gradient text-white text-[10px] font-black px-3 py-1 rounded-bl-xl shadow-lg uppercase tracking-wider flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Election Winner
          </div>
        </div>
      )}

      <div className="p-5 flex flex-col h-full">
        <div className="flex items-start gap-4 mb-4">
          {/* Avatar Section */}
          <div className="relative shrink-0">
            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center overflow-hidden border-2 group-hover:border-purple transition-colors duration-300 ${
              isWinner ? 'border-purple shadow-purple-glow-sm' : 'border-glass'
            }`}>
              {photoUrl ? (
                <img 
                  src={photoUrl} 
                  alt={candidate.name} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  onError={(e) => { e.target.src = ''; e.target.parentElement.innerHTML = '<div class="text-slate-500"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg></div>'; }}
                />
              ) : (
                <div className="text-slate-500 bg-white/5 w-full h-full flex items-center justify-center">
                  <User className="w-8 h-8" />
                </div>
              )}
            </div>
            {isVoted && (
              <div className="absolute -bottom-1 -right-1 bg-green-500 text-white p-1 rounded-full shadow-lg">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            )}
          </div>

          {/* Name and Party */}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-white truncate group-hover:text-purple-light transition-colors">
              {candidate.name}
            </h3>
            <div className="flex items-center gap-1.5 mt-1 text-slate-400">
              <Shield className="w-3 h-3 text-purple-light" />
              <span className="text-xs font-semibold uppercase tracking-wider">{candidate.party}</span>
            </div>
          </div>
        </div>

        {/* Results Section */}
        <div className="mt-auto space-y-3">
          {(showResults || isWinner) && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold uppercase tracking-wider">
                <span style={{ color: 'var(--text-secondary)' }}>Live Tally</span>
                <span className="text-purple-light">{candidate.voteCount} Votes</span>
              </div>
              <div className="vote-bar">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${votePercentage}%` }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="vote-bar-fill" 
                />
              </div>
              <div className="flex justify-between text-[10px] font-bold text-slate-500">
                <span>{votePercentage}% Share</span>
                {totalVotes > 0 && <span>/ {totalVotes} Total</span>}
              </div>
            </div>
          )}

          {!disabled && !isVoted && !showResults && (
            <button
              onClick={() => onVote(candidate)}
              className="w-full btn-primary py-2.5 text-sm"
              aria-label={`Vote for ${candidate.name}`}
            >
              Cast Vote
            </button>
          )}

          {isVoted && (
            <div className="w-full py-2.5 px-4 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center gap-2 text-green-400 text-xs font-bold uppercase tracking-widest">
              <CheckCircle2 className="w-4 h-4" />
              Your Vote Cast
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

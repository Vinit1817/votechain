import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  ShieldCheck, 
  Zap, 
  AlertCircle, 
  Loader2, 
  CheckCircle2 
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { formatEth, formatGwei } from '../utils/formatters';

export function VoteModal({ 
  isOpen, 
  onClose, 
  candidate, 
  election, 
  onConfirm, 
  gasEstimate,
  isPending 
}) {
  const [success, setSuccess] = useState(false);

  const handleConfirm = async () => {
    const ok = await onConfirm();
    if (ok) {
      setSuccess(true);
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#7C3AED', '#6366F1', '#A855F7']
      });
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 3000);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={!isPending && !success ? onClose : undefined}
            className="absolute inset-0 bg-navy-950/80 backdrop-blur-sm"
          />

          {/* Modal Content */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md glass-card border-purple p-0 overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="p-6 border-b border-glass flex justify-between items-center bg-purple-gradient/5">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-gradient text-white">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h2 className="text-xl font-bold text-white">Confirm Vote</h2>
              </div>
              {!isPending && !success && (
                <button 
                  onClick={onClose}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Body */}
            <div className="p-6 space-y-6">
              {success ? (
                <div className="text-center py-8 space-y-4 animate-scale-in">
                  <div className="flex justify-center">
                    <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center text-green-500 animate-pulse">
                      <CheckCircle2 className="w-12 h-12" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-black text-white">Vote Cast Successfully!</h3>
                  <p className="text-slate-400">Your voice has been recorded on the blockchain forever.</p>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    <p className="text-slate-400 text-sm">
                      You are about to cast your vote for <span className="text-white font-bold">{candidate.name}</span> in the <span className="text-white font-bold">"{election.title}"</span> election.
                    </p>
                    
                    <div className="p-4 rounded-xl bg-white/5 border border-glass space-y-3">
                      <div className="flex justify-between items-center text-xs uppercase tracking-widest font-bold text-slate-500">
                        <span>Gas Estimation</span>
                        <Zap className="w-3 h-3 text-yellow-500" />
                      </div>
                      
                      {gasEstimate ? (
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-500 uppercase font-black">Estimated Cost</span>
                            <p className="text-sm font-mono text-white">{gasEstimate.estimatedCostEth} ETH</p>
                          </div>
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-500 uppercase font-black">Gas Price</span>
                            <p className="text-sm font-mono text-white">{gasEstimate.gasPriceGwei} Gwei</p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-slate-500 text-sm italic">
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Calculating network fees...
                        </div>
                      )}
                    </div>

                    <div className="flex gap-3 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-500/80">
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      <p className="text-xs font-semibold leading-relaxed">
                        Votes are final and cannot be changed or revoked once confirmed. This transaction will incur a small gas fee.
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3">
                    <button
                      disabled={isPending}
                      onClick={onClose}
                      className="flex-1 btn-outline py-3 text-sm font-bold"
                    >
                      Cancel
                    </button>
                    <button
                      disabled={isPending}
                      onClick={handleConfirm}
                      className="flex-[2] btn-primary py-3 text-sm font-bold shadow-purple-glow-sm"
                    >
                      {isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        'Confirm and Sign'
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

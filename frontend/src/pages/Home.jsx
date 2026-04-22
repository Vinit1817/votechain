import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  ShieldCheck, 
  Zap, 
  Lock, 
  Globe, 
  ChevronRight, 
  CheckCircle2,
  Users,
  Trophy,
  BarChart3
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Home() {
  const { isConnected, connectWallet } = useApp();

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.3
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Hero Section */}
      <section className="relative pt-20 pb-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card border-purple/30 bg-purple-500/5 text-purple-light text-xs font-black uppercase tracking-[0.2em] mb-10 shadow-purple-glow-sm"
          >
            <ShieldCheck className="w-4 h-4" />
            Next-Gen Blockchain Protocol
          </motion.div>
          
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-5xl md:text-7xl font-black tracking-tight text-white mb-8"
          >
            Decentralized Voting <br />
            <span className="gradient-text">For Everyone.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="max-w-2xl mx-auto text-lg md:text-xl text-slate-400 mb-12 leading-relaxed"
          >
            VoteChain is a secure, transparent, and immutable voting platform built on the Ethereum blockchain. Empowering communities with trustless digital democracy.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            {isConnected ? (
              <Link to="/dashboard" className="btn-primary py-4 px-10 group shadow-purple-glow">
                Go to Dashboard
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            ) : (
              <Link to="/login" className="btn-primary py-4 px-10 group shadow-purple-glow">
                Sign In to Begin
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            )}
            <Link to="/results" className="btn-outline py-4 px-10 hover:bg-white/5 transition-all">
              View Past Elections
            </Link>
          </motion.div>

          {/* Stats Section */}
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-32"
          >
            {[
              { label: 'Blockchain Secured', value: '100%', icon: Lock, desc: 'Every vote is cryptographically signed and stored.' },
              { label: 'Network nodes', value: 'Global', icon: Globe, desc: 'Powered by the Ethereum decentralized network.' },
              { label: 'Network Power', value: 'Instant', icon: Zap, desc: 'Real-time tallying with zero manual counting errors.' }
            ].map((stat, i) => (
              <motion.div key={i} variants={item} className="stat-card group hover:border-purple/50">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-3 rounded-xl bg-purple-gradient/10 text-purple-light group-hover:bg-purple-gradient group-hover:text-white transition-all shadow-sm">
                    <stat.icon className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-black uppercase tracking-widest text-slate-500">{stat.label}</h4>
                    <p className="text-2xl font-bold text-white leading-none">{stat.value}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-500 text-left leading-relaxed">{stat.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Detail */}
      <section className="py-20 px-4 bg-navy-950/30">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              <h2 className="text-4xl font-bold text-white">How it Works</h2>
              <div className="space-y-6">
                {[
                  { title: 'Identity Verification', desc: 'Securely register your identity with your Ethereum wallet address.', icon: CheckCircle2 },
                  { title: 'One Person One Vote', desc: 'Smart contracts ensure no double voting and maintain election integrity.', icon: Users },
                  { title: 'Real-time Insights', desc: 'Watch the tally update as votes are cast across the network.', icon: BarChart3 },
                  { title: 'Immutable Results', desc: 'Once an election ends, the winner is fixed and verifiable by anyone.', icon: Trophy }
                ].map((step, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="shrink-0 w-12 h-12 rounded-xl glass-card flex items-center justify-center text-purple-light shadow-sm">
                      <step.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-lg">{step.title}</h4>
                      <p className="text-slate-400 text-sm leading-relaxed">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="relative rounded-3xl overflow-hidden glass-card p-1 border-purple/30 group shadow-purple-glow-sm"
            >
              <div className="absolute inset-0 bg-purple-gradient opacity-10 group-hover:opacity-20 transition-opacity" />
              <div className="relative aspect-video rounded-[22px] overflow-hidden bg-navy-900 flex items-center justify-center">
                {/* Mock UI Representation */}
                <div className="w-full h-full p-8 space-y-6 opacity-40">
                  <div className="flex justify-between items-center">
                    <div className="w-32 h-6 rounded bg-slate-800" />
                    <div className="w-20 h-8 rounded-full bg-purple-600/20" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="h-32 rounded-xl bg-slate-800/50" />
                    <div className="h-32 rounded-xl bg-slate-800/50" />
                  </div>
                  <div className="h-20 rounded-xl bg-slate-800/50" />
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                  <div className="w-20 h-20 rounded-full bg-purple-gradient flex items-center justify-center shadow-purple-glow">
                    <ShieldCheck className="w-10 h-10 text-white" />
                  </div>
                  <p className="text-white font-bold tracking-widest text-xs uppercase underline underline-offset-8">On-Chain Protocol</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 border-t border-glass">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-slate-500 text-xs font-bold tracking-widest uppercase mb-4">
            Powered by Ethereum & Web3 Infrastructure
          </p>
          <div className="flex justify-center gap-6 text-slate-600">
            <span className="text-[10px] uppercase font-black">Audit Reports</span>
            <span className="text-[10px] uppercase font-black">Documentation</span>
            <span className="text-[10px] uppercase font-black">Open Source</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

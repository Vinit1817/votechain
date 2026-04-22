import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  LabelList
} from 'recharts';
import { motion } from 'framer-motion';

export function VoteTallyChart({ candidates, totalVotes }) {
  // Sort candidates by vote count for the chart
  const data = [...candidates]
    .sort((a, b) => b.voteCount - a.voteCount)
    .map(c => ({
      name: c.name,
      votes: c.voteCount,
      percentage: totalVotes > 0 ? ((c.voteCount / totalVotes) * 100).toFixed(1) : 0,
    }));

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="glass-card p-3 border-purple bg-navy-900/95 backdrop-blur-md shadow-2xl">
          <p className="text-sm font-bold text-white mb-1">{payload[0].payload.name}</p>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-purple-light shadow-[0_0_8px_rgba(168,85,247,0.6)]" />
            <p className="text-xs text-slate-300">
              <span className="font-bold text-white">{payload[0].value}</span> Votes
              <span className="ml-2 text-purple-light">({payload[0].payload.percentage}%)</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-[400px] mt-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 20, right: 30, left: 10, bottom: 60 }}
          barSize={40}
        >
          <defs>
            <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A855F7" stopOpacity={1} />
              <stop offset="100%" stopColor="#7C3AED" stopOpacity={1} />
            </linearGradient>
          </defs>
          
          <XAxis 
            dataKey="name" 
            axisLine={false} 
            tickLine={false}
            tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
            interval={0}
            angle={-45}
            textAnchor="end"
            dy={10}
          />
          
          <YAxis 
            axisLine={false} 
            tickLine={false}
            tick={{ fill: '#475569', fontSize: 10 }}
            allowDecimals={false}
          />
          
          <Tooltip 
            content={<CustomTooltip />}
            cursor={{ fill: 'rgba(124, 58, 237, 0.05)', radius: 8 }}
          />

          <Bar 
            dataKey="votes" 
            radius={[8, 8, 0, 0]}
            animationDuration={1500}
            animationBegin={300}
          >
            {data.map((entry, idx) => (
              <Cell 
                key={entry.name} 
                fill="url(#purpleGradient)"
                style={{ filter: idx === 0 ? 'drop-shadow(0 0 10px rgba(168,85,247,0.3))' : 'none' }}
              />
            ))}
            <LabelList 
              dataKey="votes" 
              position="top" 
              style={{ fill: '#A855F7', fontSize: 12, fontWeight: 900, fontFamily: 'JetBrains Mono' }} 
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

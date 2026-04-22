import { useState, useEffect } from 'react';
import { getTimeRemaining } from '../utils/formatters';
import { Clock } from 'lucide-react';

export function CountdownTimer({ endTime, onExpire }) {
  const [remaining, setRemaining] = useState(() => getTimeRemaining(endTime));

  useEffect(() => {
    const interval = setInterval(() => {
      const r = getTimeRemaining(endTime);
      setRemaining(r);
      if (r.expired && onExpire) onExpire();
    }, 1000);
    return () => clearInterval(interval);
  }, [endTime, onExpire]);

  if (remaining.expired) {
    return (
      <div className="flex items-center gap-2 text-yellow-400 text-sm font-medium">
        <Clock className="w-4 h-4" />
        Election Ended
      </div>
    );
  }

  const pad = (n) => String(n).padStart(2, '0');

  return (
    <div className="flex items-center gap-1" aria-label="Time remaining in election">
      <Clock className="w-4 h-4 mr-1" style={{ color: 'var(--purple-light)' }} />
      {[
        { value: remaining.days, label: 'd' },
        { value: remaining.hours, label: 'h' },
        { value: remaining.minutes, label: 'm' },
        { value: remaining.seconds, label: 's' },
      ].map(({ value, label }, idx) => (
        <span key={label} className="flex items-baseline gap-0.5">
          {idx > 0 && <span className="countdown-number text-sm">:</span>}
          <span className="countdown-number text-sm font-mono font-bold"
            style={{ color: 'var(--purple-light)' }}>
            {pad(value)}
          </span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</span>
        </span>
      ))}
    </div>
  );
}

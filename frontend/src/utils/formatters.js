/**
 * Shortens an Ethereum address: 0x1234...5678
 */
export function shortenAddress(address, chars = 4) {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

/**
 * Formats a Unix timestamp to a human-readable date/time
 */
export function formatTimestamp(unixTimestamp) {
  if (!unixTimestamp) return 'N/A';
  const ts = Number(unixTimestamp);
  return new Date(ts * 1000).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Formats a Unix timestamp to date only
 */
export function formatDate(unixTimestamp) {
  if (!unixTimestamp) return 'N/A';
  const ts = Number(unixTimestamp);
  return new Date(ts * 1000).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Formats wei to Gwei with 2 decimals
 */
export function formatGwei(wei) {
  if (!wei) return '0';
  return (Number(wei) / 1e9).toFixed(2);
}

/**
 * Formats wei to ETH with 6 decimals
 */
export function formatEth(wei) {
  if (!wei) return '0.000000';
  return (Number(wei) / 1e18).toFixed(6);
}

/**
 * Returns election status string based on timestamps and finalized flag
 */
export function getElectionStatus(election) {
  if (!election) return 'unknown';
  const now = Math.floor(Date.now() / 1000);
  const start = Number(election.startTime);
  const end = Number(election.endTime);

  if (election.finalized) return 'finalized';
  if (now < start) return 'upcoming';
  if (now >= start && now <= end) return 'active';
  if (now > end && !election.finalized) return 'ended';
  return 'unknown';
}

/**
 * Returns a status badge variant
 */
export function getStatusBadge(status) {
  const map = {
    active: { label: 'Active', variant: 'badge-green' },
    upcoming: { label: 'Upcoming', variant: 'badge-blue' },
    ended: { label: 'Ended', variant: 'badge-yellow' },
    finalized: { label: 'Finalized', variant: 'badge-purple' },
    unknown: { label: 'Unknown', variant: 'badge-red' },
  };
  return map[status] || map.unknown;
}

/**
 * Get vote percentage for a candidate
 */
export function getVotePercentage(voteCount, totalVotes) {
  if (!totalVotes || Number(totalVotes) === 0) return 0;
  return Math.round((Number(voteCount) / Number(totalVotes)) * 100);
}

/**
 * Gets IPFS gateway URL from hash
 */
export function getIPFSUrl(hash) {
  if (!hash) return null;
  if (hash.startsWith('http')) return hash;
  return `https://ipfs.io/ipfs/${hash}`;
}

/**
 * Format voter status code to label
 */
export function formatVoterStatus(statusCode) {
  const statuses = ['Not Registered', 'Pending', 'Approved', 'Rejected'];
  return statuses[Number(statusCode)] || 'Unknown';
}

/**
 * Format role code to label
 */
export function formatRole(roleCode) {
  const roles = ['None', 'Voter', 'Auditor', 'Admin'];
  return roles[Number(roleCode)] || 'Unknown';
}

/**
 * Truncate text with ellipsis
 */
export function truncate(str, maxLength = 100) {
  if (!str) return '';
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + '...';
}

/**
 * Format number with commas
 */
export function formatNumber(num) {
  return Number(num).toLocaleString();
}

/**
 * Calculate time remaining and return formatted segments
 */
export function getTimeRemaining(endTimestamp) {
  const now = Math.floor(Date.now() / 1000);
  const end = Number(endTimestamp);
  const diff = end - now;

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }

  return {
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    minutes: Math.floor((diff % 3600) / 60),
    seconds: diff % 60,
    expired: false,
  };
}

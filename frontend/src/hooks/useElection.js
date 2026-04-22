import { useState, useEffect, useCallback } from 'react';

/**
 * useElection — fetches and tracks a single election's data including
 * candidates, voter status, and real-time updates via contract events.
 */
export function useElection(electionId, contract, readContract, account) {
  const [election, setElection] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    if (!readContract || !electionId) return;
    setLoading(true);
    setError(null);
    try {
      // Fetch election
      const e = await readContract.getElection(electionId);
      const electionData = {
        id: Number(e.id),
        title: e.title,
        description: e.description,
        metadataIPFSHash: e.metadataIPFSHash,
        startTime: Number(e.startTime),
        endTime: Number(e.endTime),
        candidateIds: e.candidateIds.map(Number),
        finalized: e.finalized,
        winnerId: Number(e.winnerId),
        totalVotes: Number(e.totalVotes),
      };
      setElection(electionData);

      // Fetch candidates
      const candidateList = [];
      for (const cid of electionData.candidateIds) {
        const c = await readContract.getCandidate(electionId, cid);
        candidateList.push({
          id: Number(c.id),
          name: c.name,
          party: c.party,
          photoIPFSHash: c.photoIPFSHash,
          voteCount: Number(c.voteCount),
        });
      }
      setCandidates(candidateList);

      // Check if user has voted
      if (account) {
        const voted = await readContract.hasVotedIn(electionId, account);
        setHasVoted(voted);
      }
    } catch (err) {
      setError(err.message || 'Failed to load election data');
    } finally {
      setLoading(false);
    }
  }, [readContract, electionId, account]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Listen for VoteCast events and update candidate vote counts in real-time
  useEffect(() => {
    if (!readContract || !electionId) return;

    const filter = readContract.filters.VoteCast(electionId);
    const handler = (eId, candidateId, voter) => {
      const cid = Number(candidateId);
      setCandidates(prev =>
        prev.map(c =>
          c.id === cid
            ? { ...c, voteCount: c.voteCount + 1 }
            : c
        )
      );
      setElection(prev =>
        prev ? { ...prev, totalVotes: prev.totalVotes + 1 } : prev
      );
      if (account && voter.toLowerCase() === account.toLowerCase()) {
        setHasVoted(true);
      }
    };

    readContract.on(filter, handler);
    return () => {
      readContract.off(filter, handler);
    };
  }, [readContract, electionId, account]);

  return {
    election,
    candidates,
    hasVoted,
    loading,
    error,
    refetch: fetchData,
  };
}

import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import contractConfig from '../utils/contractConfig';

export function useContract(signer, provider) {
  const [contract, setContract] = useState(null);
  const [readContract, setReadContract] = useState(null);

  useEffect(() => {
    if (!contractConfig.address || contractConfig.address === '0x0000000000000000000000000000000000000000') {
      return;
    }

    if (provider) {
      const rc = new ethers.Contract(contractConfig.address, contractConfig.abi, provider);
      setReadContract(rc);
    }

    if (signer) {
      const c = new ethers.Contract(contractConfig.address, contractConfig.abi, signer);
      setContract(c);
    }
  }, [signer, provider]);

  /**
   * Get the role of an address (0=None,1=Voter,2=Auditor,3=Admin)
   */
  const getRole = useCallback(async (address) => {
    if (!readContract || !address) return 0;
    try {
      const role = await readContract.getRole(address);
      return Number(role);
    } catch {
      return 0;
    }
  }, [readContract]);

  /**
   * Get voter details
   */
  const getVoter = useCallback(async (address) => {
    if (!readContract || !address) return null;
    try {
      return await readContract.getVoter(address);
    } catch {
      return null;
    }
  }, [readContract]);

  /**
   * Get total election count
   */
  const getElectionCount = useCallback(async () => {
    if (!readContract) return 0;
    try {
      const count = await readContract.getElectionCount();
      return Number(count);
    } catch {
      return 0;
    }
  }, [readContract]);

  /**
   * Get election by ID
   */
  const getElection = useCallback(async (id) => {
    if (!readContract) return null;
    try {
      const e = await readContract.getElection(id);
      return {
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
    } catch {
      return null;
    }
  }, [readContract]);

  /**
   * Get all elections
   */
  const getAllElections = useCallback(async () => {
    if (!readContract) return [];
    try {
      const count = await readContract.getElectionCount();
      const elections = [];
      for (let i = 1; i <= Number(count); i++) {
        const e = await getElection(i);
        if (e) elections.push(e);
      }
      return elections;
    } catch {
      return [];
    }
  }, [readContract, getElection]);

  /**
   * Get candidate
   */
  const getCandidate = useCallback(async (electionId, candidateId) => {
    if (!readContract) return null;
    try {
      const c = await readContract.getCandidate(electionId, candidateId);
      return {
        id: Number(c.id),
        name: c.name,
        party: c.party,
        photoIPFSHash: c.photoIPFSHash,
        voteCount: Number(c.voteCount),
      };
    } catch {
      return null;
    }
  }, [readContract]);

  /**
   * Get all candidates for an election
   */
  const getElectionCandidates = useCallback(async (electionId) => {
    if (!readContract) return [];
    try {
      const ids = await readContract.getElectionCandidates(electionId);
      const candidateList = [];
      for (const id of ids) {
        const c = await getCandidate(electionId, Number(id));
        if (c) candidateList.push(c);
      }
      return candidateList;
    } catch {
      return [];
    }
  }, [readContract, getCandidate]);

  /**
   * Check if address has voted in election
   */
  const hasVotedIn = useCallback(async (electionId, address) => {
    if (!readContract || !address) return false;
    try {
      return await readContract.hasVotedIn(electionId, address);
    } catch {
      return false;
    }
  }, [readContract]);

  /**
   * Check if contract is paused
   */
  const isPaused = useCallback(async () => {
    if (!readContract) return false;
    try {
      return await readContract.paused();
    } catch {
      return false;
    }
  }, [readContract]);

  /**
   * Get on-chain events (audit log)
   */
  const getEvents = useCallback(async () => {
    if (!readContract || !provider) return [];
    try {
      const events = [];
      const eventNames = [
        'VoterRegistered', 'VoterApproved', 'VoterRejected',
        'ElectionCreated', 'CandidateAdded', 'VoteCast',
        'VoteDelegated', 'ElectionFinalized', 'AuditorAdded',
        'ContractPaused', 'ContractUnpaused',
      ];

      const blockCache = new Map();

      for (const eventName of eventNames) {
        try {
          const filter = readContract.filters[eventName]();
          const logs = await readContract.queryFilter(filter, -10000);
          for (const log of logs) {
            let timestamp;
            if (blockCache.has(log.blockNumber)) {
              timestamp = blockCache.get(log.blockNumber);
            } else {
              const block = await provider.getBlock(log.blockNumber);
              timestamp = block?.timestamp ? Number(block.timestamp) : Date.now() / 1000;
              blockCache.set(log.blockNumber, timestamp);
            }

            events.push({
              event: eventName,
              args: log.args,
              block: log.blockNumber,
              tx: log.transactionHash,
              timestamp: timestamp,
            });
          }
        } catch (err) {
          console.warn(`Failed to fetch ${eventName} events:`, err);
        }
      }

      return events.sort((a, b) => b.block - a.block);
    } catch {
      return [];
    }
  }, [readContract, provider]);

  return {
    contract,
    readContract,
    getRole,
    getVoter,
    getElection,
    getAllElections,
    getElectionCount,
    getCandidate,
    getElectionCandidates,
    hasVotedIn,
    isPaused,
    getEvents,
    isReady: !!readContract,
  };
}

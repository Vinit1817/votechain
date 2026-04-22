import { expect } from "chai";
import hre from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
const { ethers } = hre;

describe("VoteChain", function () {
  let voteChain;
  let owner, voter1, voter2, voter3, auditor, stranger;
  let electionId;

  const ONE_HOUR = 3600;
  const ONE_DAY = 86400;

  beforeEach(async function () {
    [owner, voter1, voter2, voter3, auditor, stranger] =
      await ethers.getSigners();

    const VoteChain = await ethers.getContractFactory("VoteChain");
    voteChain = await VoteChain.deploy();
    await voteChain.waitForDeployment();
  });

  // ─── Helper Functions ──────────────────────────────────────────────────────

  async function createTestElection(startOffset = ONE_HOUR, duration = ONE_DAY) {
    const now = await time.latest();
    const startTime = now + startOffset;
    const endTime = startTime + duration;

    const tx = await voteChain
      .connect(owner)
      .createElection(
        "Test Election",
        "A test election",
        "QmTestHash",
        startTime,
        endTime
      );
    await tx.wait();
    return { startTime, endTime };
  }

  async function addTestCandidate(eId, name = "Alice", party = "Party A") {
    const tx = await voteChain
      .connect(owner)
      .addCandidate(eId, name, party, "QmCandidateHash");
    await tx.wait();
  }

  async function registerAndApprove(voter) {
    await voteChain.connect(voter).registerVoter();
    await voteChain.connect(owner).approveVoter(voter.address);
  }

  // ─── Role & Permissions ────────────────────────────────────────────────────

  describe("Roles & Permissions", function () {
    it("Owner should have Admin role", async function () {
      const role = await voteChain.getRole(owner.address);
      expect(role).to.equal(3); // Role.Admin = 3
    });

    it("Owner can add an auditor", async function () {
      await expect(voteChain.connect(owner).addAuditor(auditor.address))
        .to.emit(voteChain, "AuditorAdded");

      const role = await voteChain.getRole(auditor.address);
      expect(role).to.equal(2); // Role.Auditor = 2
    });

    it("Non-owner cannot add auditor", async function () {
      await expect(
        voteChain.connect(voter1).addAuditor(auditor.address)
      ).to.be.revertedWithCustomError(voteChain, "OwnableUnauthorizedAccount");
    });

    it("Cannot add a role to address that already has one", async function () {
      await voteChain.connect(owner).addAuditor(auditor.address);
      await expect(
        voteChain.connect(owner).addAuditor(auditor.address)
      ).to.be.revertedWith("VoteChain: address already has a role");
    });
  });

  // ─── Election Management ───────────────────────────────────────────────────

  describe("Election Management", function () {
    it("Admin can create election", async function () {
      const now = await time.latest();
      const startTime = now + ONE_HOUR;
      const endTime = startTime + ONE_DAY;

      await expect(
        voteChain
          .connect(owner)
          .createElection("Election 1", "Desc", "QmHash", startTime, endTime)
      )
        .to.emit(voteChain, "ElectionCreated");

      const election = await voteChain.getElection(1);
      expect(election.title).to.equal("Election 1");
      expect(election.finalized).to.equal(false);
    });

    it("Non-admin cannot create election", async function () {
      const now = await time.latest();
      await expect(
        voteChain
          .connect(voter1)
          .createElection("Hack", "desc", "0x", now + ONE_HOUR, now + ONE_DAY)
      ).to.be.revertedWithCustomError(voteChain, "OwnableUnauthorizedAccount");
    });

    it("Rejects invalid time range (start >= end)", async function () {
      const now = await time.latest();
      await expect(
        voteChain
          .connect(owner)
          .createElection("Bad", "desc", "0x", now + ONE_DAY, now + ONE_HOUR)
      ).to.be.revertedWith("VoteChain: invalid time range");
    });

    it("Rejects end time in the past", async function () {
      const now = await time.latest();
      await expect(
        voteChain
          .connect(owner)
          .createElection("Bad", "desc", "0x", now - ONE_DAY, now - ONE_HOUR)
      ).to.be.revertedWith("VoteChain: end time in past");
    });

    it("Election count increments correctly", async function () {
      await createTestElection();
      await createTestElection();
      expect(await voteChain.getElectionCount()).to.equal(2);
    });
  });

  // ─── Candidate Management ─────────────────────────────────────────────────

  describe("Candidate Management", function () {
    beforeEach(async function () {
      await createTestElection(); // electionId = 1
      electionId = 1;
    });

    it("Admin can add candidate before election starts", async function () {
      await expect(
        voteChain.connect(owner).addCandidate(electionId, "Alice", "Party A", "QmHash1")
      )
        .to.emit(voteChain, "CandidateAdded");

      const candidate = await voteChain.getCandidate(electionId, 1);
      expect(candidate.name).to.equal("Alice");
      expect(candidate.party).to.equal("Party A");
    });

    it("Cannot add candidate after election starts", async function () {
      const election = await voteChain.getElection(electionId);
      await time.increaseTo(Number(election.startTime) + 1);

      await expect(
        voteChain.connect(owner).addCandidate(electionId, "Bob", "Party B", "0x")
      ).to.be.revertedWith("VoteChain: election already started");
    });

    it("Multiple candidates can be added", async function () {
      await addTestCandidate(electionId, "Alice", "Party A");
      await addTestCandidate(electionId, "Bob", "Party B");

      const candidateIds = await voteChain.getElectionCandidates(electionId);
      expect(candidateIds.length).to.equal(2);
    });
  });

  // ─── Voter Registration ───────────────────────────────────────────────────

  describe("Voter Registration", function () {
    it("Voter can register and emit event", async function () {
      await expect(voteChain.connect(voter1).registerVoter())
        .to.emit(voteChain, "VoterRegistered")
        .withArgs(voter1.address, await time.latest() + 1);

      const v = await voteChain.getVoter(voter1.address);
      expect(v.status).to.equal(1); // VoterStatus.Pending = 1
    });

    it("Cannot register twice", async function () {
      await voteChain.connect(voter1).registerVoter();
      await expect(
        voteChain.connect(voter1).registerVoter()
      ).to.be.revertedWith("VoteChain: already registered or pending");
    });

    it("Owner cannot register as voter", async function () {
      await expect(
        voteChain.connect(owner).registerVoter()
      ).to.be.revertedWith("VoteChain: admin cannot register as voter");
    });

    it("Admin can approve voter", async function () {
      await voteChain.connect(voter1).registerVoter();
      await expect(voteChain.connect(owner).approveVoter(voter1.address))
        .to.emit(voteChain, "VoterApproved");

      const v = await voteChain.getVoter(voter1.address);
      expect(v.status).to.equal(2); // VoterStatus.Approved = 2
    });

    it("Admin can reject voter", async function () {
      await voteChain.connect(voter1).registerVoter();
      await expect(voteChain.connect(owner).rejectVoter(voter1.address))
        .to.emit(voteChain, "VoterRejected");

      const v = await voteChain.getVoter(voter1.address);
      expect(v.status).to.equal(3); // VoterStatus.Rejected = 3
    });

    it("Cannot approve non-pending voter", async function () {
      await expect(
        voteChain.connect(owner).approveVoter(stranger.address)
      ).to.be.revertedWith("VoteChain: voter not pending");
    });
  });

  // ─── Voting ──────────────────────────────────────────────────────────────

  describe("Voting", function () {
    let candidateId1, candidateId2;

    beforeEach(async function () {
      await createTestElection(); // electionId = 1
      electionId = 1;
      await addTestCandidate(electionId, "Alice", "Party A");
      candidateId1 = 1;
      await addTestCandidate(electionId, "Bob", "Party B");
      candidateId2 = 2;

      await registerAndApprove(voter1);
      await registerAndApprove(voter2);

      // Advance time to election start
      const election = await voteChain.getElection(electionId);
      await time.increaseTo(Number(election.startTime) + 1);
    });

    it("Approved voter can cast vote", async function () {
      await expect(
        voteChain.connect(voter1).castVote(electionId, candidateId1)
      )
        .to.emit(voteChain, "VoteCast")
        .withArgs(electionId, candidateId1, voter1.address, await time.latest() + 1);

      const candidate = await voteChain.getCandidate(electionId, candidateId1);
      expect(candidate.voteCount).to.equal(1);
    });

    it("Prevents double voting in same election", async function () {
      await voteChain.connect(voter1).castVote(electionId, candidateId1);
      await expect(
        voteChain.connect(voter1).castVote(electionId, candidateId2)
      ).to.be.revertedWith("VoteChain: already voted in this election");
    });

    it("Unregistered voter cannot vote", async function () {
      await expect(
        voteChain.connect(stranger).castVote(electionId, candidateId1)
      ).to.be.revertedWith("VoteChain: not an approved voter");
    });

    it("Cannot vote before election starts", async function () {
      const now = await time.latest();
      await voteChain
        .connect(owner)
        .createElection("Future", "desc", "0x", now + ONE_DAY, now + 2 * ONE_DAY);

      await expect(
        voteChain.connect(voter1).castVote(2, candidateId1)
      ).to.be.revertedWith("VoteChain: election has not started");
    });

    it("Cannot vote after election ends", async function () {
      const election = await voteChain.getElection(electionId);
      await time.increaseTo(Number(election.endTime) + 1);

      await expect(
        voteChain.connect(voter1).castVote(electionId, candidateId1)
      ).to.be.revertedWith("VoteChain: election has ended");
    });

    it("Cannot vote for candidate not in election", async function () {
      await expect(
        voteChain.connect(voter1).castVote(electionId, 999)
      ).to.be.revertedWith("VoteChain: candidate not in this election");
    });

    it("Multiple voters can vote for different candidates", async function () {
      await voteChain.connect(voter1).castVote(electionId, candidateId1);
      await voteChain.connect(voter2).castVote(electionId, candidateId2);

      const c1 = await voteChain.getCandidate(electionId, candidateId1);
      const c2 = await voteChain.getCandidate(electionId, candidateId2);

      expect(c1.voteCount).to.equal(1);
      expect(c2.voteCount).to.equal(1);

      const election = await voteChain.getElection(electionId);
      expect(election.totalVotes).to.equal(2);
    });
  });

  // ─── Vote Delegation ─────────────────────────────────────────────────────

  describe("Vote Delegation", function () {
    beforeEach(async function () {
      await createTestElection();
      electionId = 1;
      await addTestCandidate(electionId, "Alice", "Party A");

      await registerAndApprove(voter1);
      await registerAndApprove(voter2);
      await registerAndApprove(voter3);

      const election = await voteChain.getElection(electionId);
      await time.increaseTo(Number(election.startTime) + 1);
    });

    it("Approved voter can delegate to another voter", async function () {
      await expect(voteChain.connect(voter1).delegateVote(voter2.address))
        .to.emit(voteChain, "VoteDelegated")
        .withArgs(voter1.address, voter2.address, await time.latest() + 1);

      const v = await voteChain.getVoter(voter1.address);
      expect(v.isDelegating).to.equal(true);
      expect(v.delegate).to.equal(voter2.address);
    });

    it("Delegating voter cannot vote directly", async function () {
      await voteChain.connect(voter1).delegateVote(voter2.address);
      await expect(
        voteChain.connect(voter1).castVote(electionId, 1)
      ).to.be.revertedWith("VoteChain: you have delegated your vote");
    });

    it("Cannot delegate to yourself", async function () {
      await expect(
        voteChain.connect(voter1).delegateVote(voter1.address)
      ).to.be.revertedWith("VoteChain: cannot delegate to yourself");
    });

    it("Cannot create circular delegation", async function () {
      await voteChain.connect(voter1).delegateVote(voter2.address);
      await expect(
        voteChain.connect(voter2).delegateVote(voter1.address)
      ).to.be.revertedWith("VoteChain: circular delegation detected");
    });

    it("Voter can revoke delegation", async function () {
      await voteChain.connect(voter1).delegateVote(voter2.address);
      await voteChain.connect(voter1).revokeDelegation();

      const v = await voteChain.getVoter(voter1.address);
      expect(v.isDelegating).to.equal(false);
    });

    it("Cannot double delegate", async function () {
      await voteChain.connect(voter1).delegateVote(voter2.address);
      await expect(
        voteChain.connect(voter1).delegateVote(voter3.address)
      ).to.be.revertedWith("VoteChain: already delegating");
    });
  });

  // ─── Election Finalization ────────────────────────────────────────────────

  describe("Election Finalization", function () {
    beforeEach(async function () {
      await createTestElection();
      electionId = 1;
      await addTestCandidate(electionId, "Alice", "Party A");
      await addTestCandidate(electionId, "Bob", "Party B");

      await registerAndApprove(voter1);
      await registerAndApprove(voter2);
      await registerAndApprove(voter3);

      const election = await voteChain.getElection(electionId);
      await time.increaseTo(Number(election.startTime) + 1);

      // voter1 and voter2 vote for Alice (candidateId=1), voter3 for Bob (candidateId=2)
      await voteChain.connect(voter1).castVote(electionId, 1);
      await voteChain.connect(voter2).castVote(electionId, 1);
      await voteChain.connect(voter3).castVote(electionId, 2);

      // End the election
      const e = await voteChain.getElection(electionId);
      await time.increaseTo(Number(e.endTime) + 1);
    });

    it("Admin can finalize election after end", async function () {
      await expect(voteChain.connect(owner).finalizeElection(electionId))
        .to.emit(voteChain, "ElectionFinalized")
        .withArgs(electionId, 1, "Alice", 2, await time.latest() + 1);

      const election = await voteChain.getElection(electionId);
      expect(election.finalized).to.equal(true);
      expect(election.winnerId).to.equal(1);
    });

    it("Cannot finalize before election ends", async function () {
      const now = await time.latest();
      await voteChain
        .connect(owner)
        .createElection("Active", "desc", "0x", now + ONE_HOUR, now + 2 * ONE_DAY);

      await expect(
        voteChain.connect(owner).finalizeElection(2)
      ).to.be.revertedWith("VoteChain: election not ended yet");
    });

    it("Cannot finalize twice", async function () {
      await voteChain.connect(owner).finalizeElection(electionId);
      await expect(
        voteChain.connect(owner).finalizeElection(electionId)
      ).to.be.revertedWith("VoteChain: already finalized");
    });

    it("Winner has highest vote count", async function () {
      await voteChain.connect(owner).finalizeElection(electionId);
      const election = await voteChain.getElection(electionId);
      const winner = await voteChain.getCandidate(electionId, election.winnerId);
      expect(winner.voteCount).to.equal(2); // Alice got 2 votes
    });
  });

  // ─── Emergency Pause ─────────────────────────────────────────────────────

  describe("Emergency Pause", function () {
    it("Owner can pause contract", async function () {
      await voteChain.connect(owner).pause();
      expect(await voteChain.paused()).to.equal(true);
    });

    it("Voting blocked when paused", async function () {
      const now = await time.latest();
      await voteChain
        .connect(owner)
        .createElection("Paused Test", "desc", "0x", now + ONE_HOUR, now + ONE_DAY);
      
      const eid = await voteChain.electionCount();
      await voteChain.connect(owner).addCandidate(eid, "Alice", "Party A", "0x");
      
      // Setup voter
      await voteChain.connect(voter1).registerVoter();
      await voteChain.connect(owner).approveVoter(voter1.address);
      
      await time.increaseTo(now + ONE_HOUR + 1);

      await voteChain.connect(owner).pause();

      await expect(
        voteChain.connect(voter1).castVote(eid, 1)
      ).to.be.revertedWithCustomError(voteChain, "EnforcedPause");
    });

    it("Voter registration blocked when paused", async function () {
      await voteChain.connect(owner).pause();
      await expect(
        voteChain.connect(stranger).registerVoter()
      ).to.be.revertedWithCustomError(voteChain, "EnforcedPause");
    });

    it("Owner can unpause contract", async function () {
      await voteChain.connect(owner).pause();
      await voteChain.connect(owner).unpause();
      expect(await voteChain.paused()).to.equal(false);
    });

    it("Non-owner cannot pause", async function () {
      await expect(
        voteChain.connect(voter1).pause()
      ).to.be.revertedWithCustomError(voteChain, "OwnableUnauthorizedAccount");
    });
  });

  // ─── View Functions ───────────────────────────────────────────────────────

  describe("View Functions", function () {
    it("getElectionCandidates returns correct IDs", async function () {
      await createTestElection();
      await addTestCandidate(1, "Alice", "Party A");
      await addTestCandidate(1, "Bob", "Party B");

      const ids = await voteChain.getElectionCandidates(1);
      expect(ids.length).to.equal(2);
    });

    it("hasVotedIn returns correct bool", async function () {
      await createTestElection();
      await addTestCandidate(1, "Alice", "Party A");
      await registerAndApprove(voter1);

      const election = await voteChain.getElection(1);
      await time.increaseTo(Number(election.startTime) + 1);

      expect(await voteChain.hasVotedIn(1, voter1.address)).to.equal(false);
      await voteChain.connect(voter1).castVote(1, 1);
      expect(await voteChain.hasVotedIn(1, voter1.address)).to.equal(true);
    });

    it("getAuditors returns correct list", async function () {
      await voteChain.connect(owner).addAuditor(auditor.address);
      const auditors = await voteChain.getAuditors();
      expect(auditors).to.include(auditor.address);
    });

    it("Reverts on non-existent election", async function () {
      await expect(voteChain.getElection(999)).to.be.revertedWith(
        "VoteChain: election does not exist"
      );
    });
  });
});

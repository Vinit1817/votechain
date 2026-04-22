// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title VoteChain
 * @author VoteChain Team
 * @notice Decentralized voting smart contract with role-based access,
 *         multiple elections, vote delegation, and immutable results.
 */
contract VoteChain is Ownable, Pausable, ReentrancyGuard {
    // ─────────────────────────────────────────────────────────────────────────
    // Enums & Structs
    // ─────────────────────────────────────────────────────────────────────────

    enum Role {
        None,
        Voter,
        Auditor,
        Admin
    }

    enum VoterStatus {
        NotRegistered,
        Pending,
        Approved,
        Rejected
    }

    struct Voter {
        VoterStatus status;
        bool hasVoted;
        uint256 votedElectionId;
        address delegate;       // 0x0 means no delegation
        bool isDelegating;
        Role role;
    }

    struct Candidate {
        uint256 id;
        string name;
        string party;
        string photoIPFSHash;
        uint256 voteCount;
    }

    struct Election {
        uint256 id;
        string title;
        string description;
        string metadataIPFSHash;
        uint256 startTime;
        uint256 endTime;
        uint256[] candidateIds;
        bool finalized;
        uint256 winnerId;
        uint256 totalVotes;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // State
    // ─────────────────────────────────────────────────────────────────────────

    mapping(address => Voter) public voters;
    mapping(address => Role)  public roles;

    // electionId → Election
    mapping(uint256 => Election) public elections;

    // electionId → candidateId → Candidate
    mapping(uint256 => mapping(uint256 => Candidate)) public candidates;

    // electionId → voter address → has voted in this election
    mapping(uint256 => mapping(address => bool)) public hasVotedInElection;

    // auditors list
    address[] public auditorList;

    uint256 public electionCount;
    uint256 public candidateCount;

    // ─────────────────────────────────────────────────────────────────────────
    // Events
    // ─────────────────────────────────────────────────────────────────────────

    event VoterRegistered(address indexed voter, uint256 timestamp);
    event VoterApproved(address indexed voter, uint256 timestamp);
    event VoterRejected(address indexed voter, uint256 timestamp);
    event ElectionCreated(
        uint256 indexed electionId,
        string title,
        uint256 startTime,
        uint256 endTime,
        uint256 timestamp
    );
    event CandidateAdded(
        uint256 indexed electionId,
        uint256 indexed candidateId,
        string name,
        string party,
        uint256 timestamp
    );
    event VoteCast(
        uint256 indexed electionId,
        uint256 indexed candidateId,
        address indexed voter,
        uint256 timestamp
    );
    event VoteDelegated(
        address indexed delegator,
        address indexed delegate,
        uint256 timestamp
    );
    event ElectionFinalized(
        uint256 indexed electionId,
        uint256 indexed winnerId,
        string winnerName,
        uint256 winnerVotes,
        uint256 timestamp
    );
    event AuditorAdded(address indexed auditor, uint256 timestamp);
    event ContractPaused(address indexed by, uint256 timestamp);
    event ContractUnpaused(address indexed by, uint256 timestamp);

    // ─────────────────────────────────────────────────────────────────────────
    // Modifiers
    // ─────────────────────────────────────────────────────────────────────────

    modifier onlyApprovedVoter() {
        require(
            voters[msg.sender].status == VoterStatus.Approved,
            "VoteChain: not an approved voter"
        );
        _;
    }

    modifier electionExists(uint256 _electionId) {
        require(_electionId > 0 && _electionId <= electionCount, "VoteChain: election does not exist");
        _;
    }

    modifier electionActive(uint256 _electionId) {
        Election storage e = elections[_electionId];
        require(block.timestamp >= e.startTime, "VoteChain: election has not started");
        require(block.timestamp <= e.endTime, "VoteChain: election has ended");
        require(!e.finalized, "VoteChain: election already finalized");
        _;
    }

    modifier electionEnded(uint256 _electionId) {
        Election storage e = elections[_electionId];
        require(block.timestamp > e.endTime || e.finalized, "VoteChain: election not ended yet");
        _;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Constructor
    // ─────────────────────────────────────────────────────────────────────────

    constructor() Ownable(msg.sender) {
        roles[msg.sender] = Role.Admin;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Admin Functions
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * @notice Create a new election
     */
    function createElection(
        string calldata _title,
        string calldata _description,
        string calldata _metadataIPFSHash,
        uint256 _startTime,
        uint256 _endTime
    ) external onlyOwner {
        require(_startTime < _endTime, "VoteChain: invalid time range");
        require(_endTime > block.timestamp, "VoteChain: end time in past");

        electionCount++;
        Election storage e = elections[electionCount];
        e.id = electionCount;
        e.title = _title;
        e.description = _description;
        e.metadataIPFSHash = _metadataIPFSHash;
        e.startTime = _startTime;
        e.endTime = _endTime;
        e.finalized = false;
        e.winnerId = 0;
        e.totalVotes = 0;

        emit ElectionCreated(electionCount, _title, _startTime, _endTime, block.timestamp);
    }

    /**
     * @notice Add a candidate to an election (only before it starts)
     */
    function addCandidate(
        uint256 _electionId,
        string calldata _name,
        string calldata _party,
        string calldata _photoIPFSHash
    ) external onlyOwner electionExists(_electionId) {
        Election storage e = elections[_electionId];
        require(block.timestamp < e.startTime, "VoteChain: election already started");

        candidateCount++;
        uint256 candidateId = candidateCount;

        candidates[_electionId][candidateId] = Candidate({
            id: candidateId,
            name: _name,
            party: _party,
            photoIPFSHash: _photoIPFSHash,
            voteCount: 0
        });

        e.candidateIds.push(candidateId);

        emit CandidateAdded(_electionId, candidateId, _name, _party, block.timestamp);
    }

    /**
     * @notice Approve a voter's registration request
     */
    function approveVoter(address _voter) external onlyOwner {
        require(voters[_voter].status == VoterStatus.Pending, "VoteChain: voter not pending");
        voters[_voter].status = VoterStatus.Approved;
        voters[_voter].role = Role.Voter;
        roles[_voter] = Role.Voter;
        emit VoterApproved(_voter, block.timestamp);
    }

    /**
     * @notice Reject a voter's registration request
     */
    function rejectVoter(address _voter) external onlyOwner {
        require(voters[_voter].status == VoterStatus.Pending, "VoteChain: voter not pending");
        voters[_voter].status = VoterStatus.Rejected;
        emit VoterRejected(_voter, block.timestamp);
    }

    /**
     * @notice Finalize election and determine winner
     */
    function finalizeElection(uint256 _electionId)
        external
        onlyOwner
        electionExists(_electionId)
    {
        Election storage e = elections[_electionId];
        require(
            block.timestamp > e.endTime,
            "VoteChain: election not ended yet"
        );
        require(!e.finalized, "VoteChain: already finalized");

        uint256 highestVotes = 0;
        uint256 winnerId = 0;

        // Note: Simple loop determines winner. 
        // In case of a tie, the candidate who appears earlier in the array is selected.
        for (uint256 i = 0; i < e.candidateIds.length; i++) {
            uint256 cid = e.candidateIds[i];
            if (candidates[_electionId][cid].voteCount > highestVotes) {
                highestVotes = candidates[_electionId][cid].voteCount;
                winnerId = cid;
            }
        }

        e.finalized = true;
        e.winnerId = winnerId;

        string memory winnerName = winnerId > 0
            ? candidates[_electionId][winnerId].name
            : "No winner (no votes cast)";

        emit ElectionFinalized(
            _electionId,
            winnerId,
            winnerName,
            highestVotes,
            block.timestamp
        );
    }

    /**
     * @notice Add an auditor address
     */
    function addAuditor(address _auditor) external onlyOwner {
        require(roles[_auditor] == Role.None, "VoteChain: address already has a role");
        roles[_auditor] = Role.Auditor;
        voters[_auditor].role = Role.Auditor;
        auditorList.push(_auditor);
        emit AuditorAdded(_auditor, block.timestamp);
    }

    /**
     * @notice Emergency pause
     */
    function pause() external onlyOwner {
        _pause();
        emit ContractPaused(msg.sender, block.timestamp);
    }

    /**
     * @notice Unpause after emergency
     */
    function unpause() external onlyOwner {
        _unpause();
        emit ContractUnpaused(msg.sender, block.timestamp);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Voter Functions
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * @notice Register as a voter (pending admin approval)
     */
    function registerVoter() external whenNotPaused {
        require(
            voters[msg.sender].status == VoterStatus.NotRegistered,
            "VoteChain: already registered or pending"
        );
        require(msg.sender != owner(), "VoteChain: admin cannot register as voter");

        voters[msg.sender].status = VoterStatus.Pending;
        emit VoterRegistered(msg.sender, block.timestamp);
    }

    /**
     * @notice Cast a vote in an active election
     */
    function castVote(uint256 _electionId, uint256 _candidateId)
        external
        whenNotPaused
        nonReentrant
        onlyApprovedVoter
        electionExists(_electionId)
        electionActive(_electionId)
    {
        require(
            !hasVotedInElection[_electionId][msg.sender],
            "VoteChain: already voted in this election"
        );
        require(!voters[msg.sender].isDelegating, "VoteChain: you have delegated your vote");

        Election storage e = elections[_electionId];
        bool candidateFound = false;
        for (uint256 i = 0; i < e.candidateIds.length; i++) {
            if (e.candidateIds[i] == _candidateId) {
                candidateFound = true;
                break;
            }
        }
        require(candidateFound, "VoteChain: candidate not in this election");

        hasVotedInElection[_electionId][msg.sender] = true;
        voters[msg.sender].hasVoted = true;
        voters[msg.sender].votedElectionId = _electionId;

        candidates[_electionId][_candidateId].voteCount++;
        elections[_electionId].totalVotes++;

        emit VoteCast(_electionId, _candidateId, msg.sender, block.timestamp);
    }

    /**
     * @notice Delegate your vote to another approved voter
     * @param _delegate The address to delegate to
     */
    function delegateVote(address _delegate)
        external
        whenNotPaused
        onlyApprovedVoter
    {
        require(_delegate != msg.sender, "VoteChain: cannot delegate to yourself");
        require(
            voters[_delegate].status == VoterStatus.Approved,
            "VoteChain: delegate must be an approved voter"
        );
        require(!voters[msg.sender].isDelegating, "VoteChain: already delegating");
        require(!voters[msg.sender].hasVoted, "VoteChain: already voted");
        // Prevent circular delegation
        require(
            voters[_delegate].delegate != msg.sender,
            "VoteChain: circular delegation detected"
        );

        voters[msg.sender].delegate = _delegate;
        voters[msg.sender].isDelegating = true;

        emit VoteDelegated(msg.sender, _delegate, block.timestamp);
    }

    /**
     * @notice Revoke your delegation
     */
    function revokeDelegation() external onlyApprovedVoter {
        require(voters[msg.sender].isDelegating, "VoteChain: no active delegation");
        require(!voters[msg.sender].hasVoted, "VoteChain: delegate already voted on your behalf");

        voters[msg.sender].delegate = address(0);
        voters[msg.sender].isDelegating = false;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // View Functions
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * @notice Get all candidate IDs for an election
     */
    function getElectionCandidates(uint256 _electionId)
        external
        view
        electionExists(_electionId)
        returns (uint256[] memory)
    {
        return elections[_electionId].candidateIds;
    }

    /**
     * @notice Get candidate details
     */
    function getCandidate(uint256 _electionId, uint256 _candidateId)
        external
        view
        returns (Candidate memory)
    {
        return candidates[_electionId][_candidateId];
    }

    /**
     * @notice Get full election details
     */
    function getElection(uint256 _electionId)
        external
        view
        electionExists(_electionId)
        returns (Election memory)
    {
        return elections[_electionId];
    }

    /**
     * @notice Get voter details
     */
    function getVoter(address _voter) external view returns (Voter memory) {
        return voters[_voter];
    }

    /**
     * @notice Get voter role
     */
    function getRole(address _address) external view returns (Role) {
        if (_address == owner()) return Role.Admin;
        return roles[_address];
    }

    /**
     * @notice Get total elections count
     */
    function getElectionCount() external view returns (uint256) {
        return electionCount;
    }

    /**
     * @notice Get all auditors
     */
    function getAuditors() external view returns (address[] memory) {
        return auditorList;
    }

    /**
     * @notice Check if address has voted in an election
     */
    function hasVotedIn(uint256 _electionId, address _voter)
        external
        view
        returns (bool)
    {
        return hasVotedInElection[_electionId][_voter];
    }
}

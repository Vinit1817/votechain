# 🗳️ VoteChain — Decentralized Voting DApp

VoteChain is a production-grade, full-stack decentralized voting application built with **Solidity**, **Hardhat**, **React**, and **ethers.js**. It provides a secure, transparent, and immutable platform for conducting elections on the blockchain.

## 🚀 Key Features

- **Role-Based Access**: Specialized views for Admin, Voters, and Auditors.
- **Election Lifecycle**: Complete management from creation and candidate enrollment to live voting and finalization.
- **Vote Delegation**: Empower users to delegate their voting power to trusted representatives.
- **Real-Time Analytics**: Live vote tallying with interactive charts powered by on-chain events.
- **IPFS Integration**: Off-chain storage for candidate photos and election metadata via Pinata.
- **Gas Estimation**: Transparent transaction fee estimation before signing.
- **Exportable Reports**: Generate official election result PDF reports.
- **Blockchain Audit**: Searchable on-chain activity log for total transparency.

## 🛠️ Technology Stack

- **Smart Contracts**: Solidity ^0.8.20, OpenZeppelin (Ownable, Pausable, ReentrancyGuard)
- **Development Environment**: Hardhat + Ethers.js
- **Frontend**: React 18, Vite, Tailwind CSS
- **Styling**: Framer Motion (Animations), Lucide React (Icons)
- **Data Visualization**: Recharts
- **Storage**: IPFS (Pinata API)

## 📦 Project Structure

```text
/votechain
  /contracts        → Solidity smart contracts
  /scripts          → Hardhat deploy scripts
  /test             → Contract unit tests
  /frontend
    /src
      /components   → Reusable UI components
      /pages        → Admin, Voter, Results, Home
      /hooks        → Web3 custom hooks
      /utils        → Helpers & Config
  hardhat.config.js
  .env              → Configuration secrets
```

## 🔧 Installation & Setup

### 1. Prerequisites
- Node.js (v18+)
- MetaMask Browser Extension

### 2. Clone and Install Dependencies
```bash
# In the root directory
npm install

# In the frontend directory
cd frontend
npm install
```

### 3. Environment Configuration
Create a `.env` file in the root directory and add your credentials:
```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
PRIVATE_KEY=your_wallet_private_key
PINATA_API_KEY=your_pinata_key
PINATA_SECRET_API_KEY=your_pinata_secret
```

### 4. Local Development (Hardhat Node)

Open a terminal and start the local blockchain:
```bash
npx hardhat node
```

In a second terminal, deploy the contracts:
```bash
npx hardhat run scripts/deploy.js --network localhost
```

Start the React frontend:
```bash
cd frontend
npm run dev
```

### 5. Deploy to Sepolia Testnet
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

## 🧪 Running Tests
```bash
npx hardhat test
```

## 🛡️ Security & Integrity
- **Double Voting Prevention**: Smart contracts strictly enforce a "one person, one vote" policy.
- **Immutable Records**: Once an election is finalized, the winner and total votes are stored permanently and cannot be altered.
- **Emergency Pause**: Admins can suspend the contract in case of detected vulnerabilities.

---
Built with 💜 by VoteChain Labs

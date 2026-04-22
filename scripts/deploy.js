import hre from "hardhat";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log("🚀 Deploying VoteChain contract...\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "ETH\n");

  // Deploy VoteChain
  const VoteChain = await hre.ethers.getContractFactory("VoteChain");
  const voteChain = await VoteChain.deploy();
  await voteChain.waitForDeployment();

  const contractAddress = await voteChain.getAddress();
  console.log("✅ VoteChain deployed to:", contractAddress);
  console.log("Deployer (Admin):", deployer.address);
  console.log("Network:", hre.network.name);

  // Save ABI and address to frontend
  const artifactsDir = path.join(
    __dirname,
    "..",
    "frontend",
    "src",
    "utils"
  );

  if (!fs.existsSync(artifactsDir)) {
    fs.mkdirSync(artifactsDir, { recursive: true });
  }

  // Get ABI from artifacts
  const artifact = await hre.artifacts.readArtifact("VoteChain");

  const contractConfig = {
    address: contractAddress,
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    deployedAt: new Date().toISOString(),
    deployer: deployer.address,
    abi: artifact.abi,
  };

  fs.writeFileSync(
    path.join(artifactsDir, "contractConfig.json"),
    JSON.stringify(contractConfig, null, 2)
  );

  console.log("\n📁 Contract config saved to frontend/src/utils/contractConfig.json");

  // Verify on Etherscan if not local
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("\n⏳ Waiting for block confirmations before verification...");
    const receipt = await voteChain.deploymentTransaction().wait(5);
    console.log("Confirmed in block:", receipt.blockNumber);

    try {
      console.log("\n🔍 Verifying on Etherscan...");
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [],
      });
      console.log("✅ Contract verified on Etherscan!");
    } catch (err) {
      console.log("❌ Verification failed:", err.message);
    }
  }

  console.log("\n🎉 Deployment complete!");
  console.log("─────────────────────────────────────────");
  console.log("Contract Address:", contractAddress);
  console.log("Network:", hre.network.name);
  console.log("─────────────────────────────────────────\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });

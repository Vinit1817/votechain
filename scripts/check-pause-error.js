import pkg from 'hardhat';
const { ethers } = pkg;

async function main() {
  const vc = await ethers.getContractAt("VoteChain", "0x5FbDB2315678afecb367f032d93F642f64180aa3");
  const owner = await vc.owner();
  const paused = await vc.paused();
  const [signer] = await ethers.getSigners();
  
  console.log("Contract Address:", vc.target);
  console.log("Owner:", owner);
  console.log("Paused:", paused);
  console.log("Signer Address:", signer.address);

  try {
    await vc.pause.estimateGas();
    console.log("Gas estimation successful");
  } catch (err) {
    console.log("Gas estimation failed:");
    console.log(err.data);
    if (err.data) {
        // Try to decode if we had the ABI, but we do
        try {
            const decoded = vc.interface.parseError(err.data);
            console.log("Decoded Error:", decoded.name, decoded.args);
        } catch (e) {
            console.log("Could not decode error data");
        }
    } else {
        console.log(err);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

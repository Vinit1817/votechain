import axios from 'axios';

const PINATA_API_KEY = import.meta.env.VITE_PINATA_API_KEY || '';
const PINATA_SECRET = import.meta.env.VITE_PINATA_SECRET_API_KEY || '';
const PINATA_BASE_URL = 'https://api.pinata.cloud';
const IPFS_GATEWAY = 'https://gateway.pinata.cloud/ipfs';

/**
 * Upload a file (image) to IPFS via Pinata
 */
export async function uploadFileToIPFS(file) {
  if (!PINATA_API_KEY) {
    console.warn('Pinata API key not set. Using mock IPFS hash.');
    return `QmMock${Date.now()}`;
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append(
    'pinataMetadata',
    JSON.stringify({ name: `votechain-${file.name}` })
  );
  formData.append(
    'pinataOptions',
    JSON.stringify({ cidVersion: 1 })
  );

  const res = await axios.post(
    `${PINATA_BASE_URL}/pinning/pinFileToIPFS`,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
        pinata_api_key: PINATA_API_KEY,
        pinata_secret_api_key: PINATA_SECRET,
      },
    }
  );

  return res.data.IpfsHash;
}

/**
 * Upload JSON metadata to IPFS via Pinata
 */
export async function uploadJSONToIPFS(jsonData, name = 'votechain-metadata') {
  if (!PINATA_API_KEY) {
    console.warn('Pinata API key not set. Using mock IPFS hash.');
    return `QmMock${Date.now()}`;
  }

  const res = await axios.post(
    `${PINATA_BASE_URL}/pinning/pinJSONToIPFS`,
    {
      pinataMetadata: { name },
      pinataContent: jsonData,
    },
    {
      headers: {
        'Content-Type': 'application/json',
        pinata_api_key: PINATA_API_KEY,
        pinata_secret_api_key: PINATA_SECRET,
      },
    }
  );

  return res.data.IpfsHash;
}

/**
 * Fetch JSON from IPFS
 */
export async function fetchFromIPFS(hash) {
  if (!hash || hash.startsWith('QmMock')) return null;
  const res = await axios.get(`${IPFS_GATEWAY}/${hash}`);
  return res.data;
}

/**
 * Convert IPFS hash to HTTP gateway URL
 */
export function getIPFSUrl(hash) {
  if (!hash) return null;
  if (hash.startsWith('http')) return hash;
  return `${IPFS_GATEWAY}/${hash}`;
}

import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';

const SUPPORTED_CHAINS = {
  31337: {
    name: 'Hardhat Localhost',
    rpcUrls: ['http://127.0.0.1:8545'],
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  },
  11155111: {
    name: 'Sepolia Testnet',
    rpcUrls: ['https://rpc.sepolia.org'],
    nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
  },
};

export function useWallet() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [ensName, setEnsName] = useState(null);
  const [error, setError] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [hasProvider, setHasProvider] = useState(false);

  // Discovery logic
  useEffect(() => {
    if (window.ethereum) setHasProvider(true);
    
    const onAnnouncement = () => setHasProvider(true);
    window.addEventListener('eip6963:announceProvider', onAnnouncement);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    
    return () => window.removeEventListener('eip6963:announceProvider', onAnnouncement);
  }, []);

  const resolveENS = useCallback(async (address, prov) => {
    try {
      if (prov && address) {
        const name = await prov.lookupAddress(address);
        setEnsName(name);
      }
    } catch {
      setEnsName(null);
    }
  }, []);

  const connectWallet = useCallback(async () => {
    const ethereum = window.ethereum;
    if (!ethereum) {
      setError('MetaMask extension not found');
      return;
    }

    setIsConnecting(true);
    setError(null);
    setIsDemoMode(false);

    try {
      const _provider = new ethers.BrowserProvider(ethereum);
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      
      if (accounts.length === 0) throw new Error('No accounts authorized');
      
      const _signer = await _provider.getSigner();
      const _account = await _signer.getAddress();
      const network = await _provider.getNetwork();
      const _chainId = Number(network.chainId);

      setProvider(_provider);
      setSigner(_signer);
      setAccount(_account);
      setChainId(_chainId);

      resolveENS(_account, _provider);
    } catch (err) {
      setError(err.message || 'Connection failed');
    } finally {
      setIsConnecting(false);
    }
  }, [resolveENS]);

  const switchNetwork = useCallback(async (targetChainId) => {
    if (!window.ethereum) return;
    
    const hexId = `0x${targetChainId.toString(16)}`;
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: hexId }],
      });
    } catch (switchError) {
      // If the network is not added to MetaMask, add it
      if (switchError.code === 4902) {
        const chainInfo = SUPPORTED_CHAINS[targetChainId];
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: hexId,
            chainName: chainInfo.name,
            rpcUrls: chainInfo.rpcUrls,
            nativeCurrency: chainInfo.nativeCurrency,
          }],
        });
      }
    }
  }, []);

  const connectDemoWallet = useCallback(async () => {
    setIsConnecting(true);
    setError(null);

    try {
      const _provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545');
      const privateKey = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
      const _signer = new ethers.Wallet(privateKey, _provider);
      const _account = await _signer.getAddress();
      const network = await _provider.getNetwork();
      const _chainId = Number(network.chainId);

      setProvider(_provider);
      setSigner(_signer);
      setAccount(_account);
      setChainId(_chainId);
      setIsDemoMode(true);
      setEnsName('Demo Admin');
    } catch (err) {
      setError('Could not reach Localhost (8545). Check Hardhat terminal.');
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const disconnectWallet = useCallback(() => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setChainId(null);
    setEnsName(null);
    setError(null);
    setIsDemoMode(false);
  }, []);

  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) disconnectWallet();
      else if (!isDemoMode) connectWallet();
    };

    const handleChainChanged = (newChainId) => {
      setChainId(Number(newChainId));
      window.location.reload();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    // Initial check
    window.ethereum.request({ method: 'eth_accounts' })
      .then(accounts => { if (accounts.length > 0) connectWallet(); })
      .catch(() => {});

    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener('chainChanged', handleChainChanged);
    };
  }, [isDemoMode, connectWallet, disconnectWallet]);

  const networkName = SUPPORTED_CHAINS[chainId]?.name || (chainId ? `Chain #${chainId}` : null);
  const isSupported = chainId ? !!SUPPORTED_CHAINS[chainId] : false;

  return {
    account,
    provider,
    signer,
    chainId,
    networkName,
    isSupported,
    ensName,
    isConnecting,
    error,
    isMetaMaskInstalled: !!window.ethereum || hasProvider,
    isDemoMode,
    isConnected: !!account,
    connectWallet,
    connectDemoWallet,
    switchNetwork,
    disconnectWallet,
    displayName: ensName || account,
  };
}

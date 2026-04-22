import { useState, useCallback } from 'react';

/**
 * useGasEstimate — estimates gas cost for a contract function call
 */
export function useGasEstimate() {
  const [estimate, setEstimate] = useState(null);
  const [estimating, setEstimating] = useState(false);
  const [estimateError, setEstimateError] = useState(null);

  /**
   * Estimate gas for a contract function
   * @param {ethers.Contract} contract - Contract instance
   * @param {string} functionName - Contract function name
   * @param {Array} args - Arguments for the function
   * @param {ethers.Provider} provider - Provider for gas price
   */
  const estimateGas = useCallback(async (contract, functionName, args = [], provider) => {
    if (!contract || !functionName) return null;
    setEstimating(true);
    setEstimateError(null);
    setEstimate(null);

    try {
      // Estimate gas units
      const gasUnits = await contract[functionName].estimateGas(...args);

      // Get current fee data
      const feeData = await provider.getFeeData();
      const gasPrice = feeData.gasPrice || feeData.maxFeePerGas;

      const estimatedCostWei = gasUnits * gasPrice;
      const estimatedCostEth = Number(estimatedCostWei) / 1e18;
      const gasPriceGwei = Number(gasPrice) / 1e9;

      const result = {
        gasUnits: Number(gasUnits),
        gasPriceGwei: gasPriceGwei.toFixed(2),
        estimatedCostEth: estimatedCostEth.toFixed(8),
        estimatedCostWei: estimatedCostWei.toString(),
      };

      setEstimate(result);
      return result;
    } catch (err) {
      const msg = err.reason || err.message || 'Gas estimation failed';
      setEstimateError(msg);
      return null;
    } finally {
      setEstimating(false);
    }
  }, []);

  const clearEstimate = useCallback(() => {
    setEstimate(null);
    setEstimateError(null);
  }, []);

  return { estimate, estimating, estimateError, estimateGas, clearEstimate };
}

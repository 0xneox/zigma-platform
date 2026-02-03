/**
 * Polygon Wallet Manager
 * Create and manage Polygon wallets for Polymarket trading
 */

import { ethers } from 'ethers';
import config from '../config.js';
import { encryptPrivateKey, decryptPrivateKey } from './encryption.js';

let provider: ethers.JsonRpcProvider | null = null;

/**
 * Get Polygon provider
 */
function getProvider(): ethers.JsonRpcProvider {
  if (!provider) {
    provider = new ethers.JsonRpcProvider(config.POLYGON_RPC_URL);
  }
  return provider;
}

/**
 * Create new Polygon wallet (platform-managed)
 */
export function createPlatformWallet(): {
  address: string;
  encryptedPrivateKey: string;
} {
  const wallet = ethers.Wallet.createRandom();
  
  return {
    address: wallet.address,
    encryptedPrivateKey: encryptPrivateKey(wallet.privateKey),
  };
}

/**
 * Get wallet from encrypted private key
 */
export function getWalletFromEncrypted(encryptedPrivateKey: string): ethers.Wallet {
  const privateKey = decryptPrivateKey(encryptedPrivateKey);
  const provider = getProvider();
  return new ethers.Wallet(privateKey, provider);
}

/**
 * Get wallet from plain private key (BYOW)
 */
export function getWalletFromPrivateKey(privateKey: string): ethers.Wallet {
  const provider = getProvider();
  return new ethers.Wallet(privateKey, provider);
}

/**
 * Get wallet balance (USDC or native)
 */
export async function getWalletBalance(
  address: string,
  tokenAddress?: string
): Promise<string> {
  const provider = getProvider();
  
  if (!tokenAddress) {
    // Get native MATIC balance
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
  }
  
  // Get ERC20 token balance
  const abi = ['function balanceOf(address) view returns (uint256)'];
  const contract = new ethers.Contract(tokenAddress, abi, provider);
  const balance = await contract.balanceOf(address);
  
  return ethers.formatUnits(balance, 6); // USDC has 6 decimals
}

/**
 * Validate Ethereum address
 */
export function isValidAddress(address: string): boolean {
  return ethers.isAddress(address);
}

/**
 * Validate private key
 */
export function isValidPrivateKey(privateKey: string): boolean {
  try {
    new ethers.Wallet(privateKey);
    return true;
  } catch {
    return false;
  }
}

/**
 * Sign message with wallet
 */
export async function signMessage(
  encryptedPrivateKey: string,
  message: string
): Promise<string> {
  const wallet = getWalletFromEncrypted(encryptedPrivateKey);
  return await wallet.signMessage(message);
}

/**
 * Send transaction
 */
export async function sendTransaction(
  encryptedPrivateKey: string,
  to: string,
  value: string,
  data?: string
): Promise<string> {
  const wallet = getWalletFromEncrypted(encryptedPrivateKey);
  
  const tx = await wallet.sendTransaction({
    to,
    value: ethers.parseEther(value),
    data: data || '0x',
  });
  
  await tx.wait();
  return tx.hash;
}

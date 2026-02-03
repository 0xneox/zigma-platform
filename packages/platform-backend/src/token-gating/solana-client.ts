/**
 * Solana Client
 * Check $ZIGMA token balance on Solana
 */

import { Connection, PublicKey } from '@solana/web3.js';
import config from '../config.js';

let connection: Connection | null = null;

/**
 * Get Solana connection
 */
function getConnection(): Connection {
  if (!connection) {
    connection = new Connection(config.SOLANA_RPC_URL, 'confirmed');
  }
  return connection;
}

/**
 * Get $ZIGMA token balance for a wallet
 */
export async function getZigmaBalance(walletAddress: string): Promise<number> {
  try {
    const conn = getConnection();
    const publicKey = new PublicKey(walletAddress);
    
    // If no token address configured, return 0
    if (!config.ZIGMA_TOKEN_ADDRESS) {
      console.warn('[Solana] ZIGMA_TOKEN_ADDRESS not configured');
      return 0;
    }
    
    const tokenMint = new PublicKey(config.ZIGMA_TOKEN_ADDRESS);
    
    // Get token accounts for this wallet
    const tokenAccounts = await conn.getParsedTokenAccountsByOwner(publicKey, {
      mint: tokenMint,
    });
    
    if (tokenAccounts.value.length === 0) {
      return 0;
    }
    
    // Sum up all token account balances
    let totalBalance = 0;
    for (const account of tokenAccounts.value) {
      const balance = account.account.data.parsed.info.tokenAmount.uiAmount;
      totalBalance += balance || 0;
    }
    
    return totalBalance;
  } catch (error) {
    console.error('[Solana] Failed to get ZIGMA balance:', error);
    return 0;
  }
}

/**
 * Validate Solana address
 */
export function isValidSolanaAddress(address: string): boolean {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get SOL balance
 */
export async function getSolBalance(walletAddress: string): Promise<number> {
  try {
    const conn = getConnection();
    const publicKey = new PublicKey(walletAddress);
    const balance = await conn.getBalance(publicKey);
    
    // Convert lamports to SOL
    return balance / 1e9;
  } catch (error) {
    console.error('[Solana] Failed to get SOL balance:', error);
    return 0;
  }
}

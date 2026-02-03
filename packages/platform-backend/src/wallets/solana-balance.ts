/**
 * Solana Wallet Balance Checker
 * Check $ZIGMA token balance and assign tier
 */

import { Connection, PublicKey } from '@solana/web3.js';
import { getDatabase } from '../database/client.js';
import config from '../config.js';

const ZIGMA_TOKEN_MINT = config.ZIGMA_TOKEN_ADDRESS || 'YOUR_ZIGMA_TOKEN_MINT_ADDRESS';

/**
 * Get $ZIGMA token balance for a Solana wallet
 */
export async function getZigmaBalance(walletAddress: string): Promise<number> {
  try {
    const connection = new Connection(config.SOLANA_RPC_URL);
    const publicKey = new PublicKey(walletAddress);
    
    // Get token accounts for this wallet
    const tokenAccounts = await connection.getParsedTokenAccountsByOwner(publicKey, {
      mint: new PublicKey(ZIGMA_TOKEN_MINT),
    });
    
    if (tokenAccounts.value.length === 0) {
      return 0;
    }
    
    // Get balance from first token account
    const balance = tokenAccounts.value[0].account.data.parsed.info.tokenAmount.uiAmount;
    return balance || 0;
  } catch (error) {
    console.error('[Solana] Failed to get $ZIGMA balance:', error);
    return 0;
  }
}

/**
 * Determine tier based on $ZIGMA balance
 */
export function getTierFromBalance(balance: number): 'FREE' | 'BASIC' | 'PRO' | 'WHALE' {
  if (balance >= 100000) return 'WHALE';
  if (balance >= 10000) return 'PRO';
  if (balance >= 1000) return 'BASIC';
  return 'FREE';
}

/**
 * Update agent tier based on Solana wallet balance
 */
export async function updateAgentTier(agentId: string, walletAddress: string): Promise<{
  tier: 'FREE' | 'BASIC' | 'PRO' | 'WHALE';
  balance: number;
}> {
  const db = getDatabase();
  
  try {
    // Get $ZIGMA balance
    const balance = await getZigmaBalance(walletAddress);
    const tier = getTierFromBalance(balance);
    
    // Update agent
    const { error } = await db
      .from('agents')
      .update({
        zigma_balance: balance,
        tier: tier,
      })
      .eq('id', agentId);
    
    if (error) {
      console.error('[Solana] Failed to update agent tier:', error);
    } else {
      console.log(`[Solana] Updated ${agentId} to ${tier} tier (${balance} $ZIGMA)`);
    }
    
    return { tier, balance };
  } catch (error) {
    console.error('[Solana] Update tier error:', error);
    return { tier: 'FREE', balance: 0 };
  }
}

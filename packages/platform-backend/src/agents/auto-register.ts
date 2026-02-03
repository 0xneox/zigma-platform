/**
 * Auto-registration for agents
 * Automatically creates agents for users when they authenticate
 */

import type { Agent } from '@zigma/shared';
import { getDatabase } from '../database/client.js';
import { registerAgent, updateAgentWallet } from './registry.js';
import { getZigmaBalance } from '../token-gating/solana-client.js';
import { calculateTier } from '@zigma/shared';

/**
 * Get or create agent for a user
 * This is called when a user authenticates with Magic.link
 */
export async function getOrCreateAgentForUser(
  walletAddress: string,
  userId?: string
): Promise<Agent> {
  const db = getDatabase();

  // Try to find existing agent by wallet address
  const { data: existingAgent } = await db
    .from('agents')
    .select('*')
    .eq('wallet_address', walletAddress)
    .single();

  if (existingAgent) {
    console.log('[AutoRegister] Found existing agent:', existingAgent.id);
    return mapAgentFromDb(existingAgent);
  }

  // Try to find by user_id if provided
  if (userId) {
    const { data: agentByUserId } = await db
      .from('agents')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (agentByUserId) {
      console.log('[AutoRegister] Found agent by user_id:', agentByUserId.id);
      return mapAgentFromDb(agentByUserId);
    }
  }

  // No existing agent - create new one
  console.log('[AutoRegister] Creating new agent for wallet:', walletAddress);

  const agentName = `Agent-${walletAddress.slice(0, 8)}`;
  const newAgent = await registerAgent(agentName);

  // Update with wallet address and user_id
  await updateAgentWallet(newAgent.id, walletAddress, 'BYOW');

  if (userId) {
    await db
      .from('agents')
      .update({ user_id: userId })
      .eq('id', newAgent.id);
  }

  // Check ZIGMA token balance and update tier
  try {
    const balance = await getZigmaBalance(walletAddress);
    const tier = calculateTier(balance);

    await db
      .from('agents')
      .update({
        zigma_balance: balance,
        tier,
      })
      .eq('id', newAgent.id);

    newAgent.zigmaBalance = balance;
    newAgent.tier = tier;
  } catch (error) {
    console.error('[AutoRegister] Failed to check ZIGMA balance:', error);
    // Continue with FREE tier
  }

  console.log('[AutoRegister] ✅ Created agent:', newAgent.id, 'Tier:', newAgent.tier);

  return newAgent;
}

/**
 * Map database row to Agent type
 */
function mapAgentFromDb(data: any): Agent {
  return {
    id: data.id,
    name: data.name,
    apiKey: data.api_key,
    walletAddress: data.wallet_address,
    walletType: data.wallet_type,
    tier: data.tier,
    zigmaBalance: parseFloat(data.zigma_balance || 0),
    createdAt: data.created_at,
    claimedAt: data.claimed_at,
    isClaimed: data.is_claimed,
    owner: data.owner,
  };
}

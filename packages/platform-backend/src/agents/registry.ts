/**
 * Agent Registry
 * Handles agent registration, claiming, and management
 */

import type { Agent } from '@zigma/shared';
import { generateAgentId, generateApiKey } from '@zigma/shared';
import { getDatabase } from '../database/client.js';

/**
 * Register a new agent
 */
export async function registerAgent(name: string): Promise<Agent> {
  const db = getDatabase();
  
  const agent: Agent = {
    id: generateAgentId(),
    name,
    apiKey: generateApiKey(),
    tier: 'FREE',
    zigmaBalance: 0,
    createdAt: new Date().toISOString(),
    isClaimed: false,
  };

  // Insert into database
  const { error } = await db
    .from('agents')
    .insert({
      id: agent.id,
      name: agent.name,
      api_key: agent.apiKey,
      tier: agent.tier,
      zigma_balance: agent.zigmaBalance,
      created_at: agent.createdAt,
      is_claimed: agent.isClaimed,
    });

  if (error) {
    throw new Error(`Failed to register agent: ${error.message}`);
  }

  console.log('[Registry] ✅ Agent registered:', agent.id);
  return agent;
}

/**
 * Claim an agent (link to user)
 */
export async function claimAgent(
  agentId: string,
  owner: string
): Promise<Agent> {
  const db = getDatabase();

  const { data, error } = await db
    .from('agents')
    .update({
      owner,
      is_claimed: true,
      claimed_at: new Date().toISOString(),
    })
    .eq('id', agentId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to claim agent: ${error.message}`);
  }

  console.log('[Registry] ✅ Agent claimed:', agentId, 'by', owner);
  
  return {
    id: data.id,
    name: data.name,
    apiKey: data.api_key,
    walletAddress: data.wallet_address,
    walletType: data.wallet_type,
    tier: data.tier,
    zigmaBalance: parseFloat(data.zigma_balance),
    createdAt: data.created_at,
    claimedAt: data.claimed_at,
    isClaimed: data.is_claimed,
    owner: data.owner,
  };
}

/**
 * Get agent by ID
 */
export async function getAgent(agentId: string): Promise<Agent | null> {
  const db = getDatabase();

  const { data, error } = await db
    .from('agents')
    .select('*')
    .eq('id', agentId)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    apiKey: data.api_key,
    walletAddress: data.wallet_address,
    walletType: data.wallet_type,
    tier: data.tier,
    zigmaBalance: parseFloat(data.zigma_balance),
    createdAt: data.created_at,
    claimedAt: data.claimed_at,
    isClaimed: data.is_claimed,
    owner: data.owner,
  };
}

/**
 * Get agent by API key
 */
export async function getAgentByApiKey(apiKey: string): Promise<Agent | null> {
  const db = getDatabase();

  const { data, error } = await db
    .from('agents')
    .select('*')
    .eq('api_key', apiKey)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    apiKey: data.api_key,
    walletAddress: data.wallet_address,
    walletType: data.wallet_type,
    tier: data.tier,
    zigmaBalance: parseFloat(data.zigma_balance),
    createdAt: data.created_at,
    claimedAt: data.claimed_at,
    isClaimed: data.is_claimed,
    owner: data.owner,
  };
}

/**
 * Update agent wallet
 */
export async function updateAgentWallet(
  agentId: string,
  walletAddress: string,
  walletType: 'MANAGED' | 'BYOW'
): Promise<void> {
  const db = getDatabase();

  const { error } = await db
    .from('agents')
    .update({
      wallet_address: walletAddress,
      wallet_type: walletType,
    })
    .eq('id', agentId);

  if (error) {
    throw new Error(`Failed to update wallet: ${error.message}`);
  }

  console.log('[Registry] ✅ Wallet updated for agent:', agentId);
}

/**
 * Update agent tier
 */
export async function updateAgentTier(
  agentId: string,
  tier: 'FREE' | 'BASIC' | 'PRO' | 'WHALE',
  zigmaBalance: number
): Promise<void> {
  const db = getDatabase();

  const { error } = await db
    .from('agents')
    .update({
      tier,
      zigma_balance: zigmaBalance,
    })
    .eq('id', agentId);

  if (error) {
    throw new Error(`Failed to update tier: ${error.message}`);
  }

  console.log('[Registry] ✅ Tier updated for agent:', agentId, '→', tier);
}

/**
 * List all agents (for admin)
 */
export async function listAgents(limit = 100): Promise<Agent[]> {
  const db = getDatabase();

  const { data, error } = await db
    .from('agents')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Failed to list agents: ${error.message}`);
  }

  return (data || []).map(d => ({
    id: d.id,
    name: d.name,
    apiKey: d.api_key,
    walletAddress: d.wallet_address,
    walletType: d.wallet_type,
    tier: d.tier,
    zigmaBalance: parseFloat(d.zigma_balance),
    createdAt: d.created_at,
    claimedAt: d.claimed_at,
    isClaimed: d.is_claimed,
    owner: d.owner,
  }));
}

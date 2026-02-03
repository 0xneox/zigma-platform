/**
 * Tier Calculator
 * Calculate user tier based on $ZIGMA balance
 */

import type { UserTier } from '@zigma/shared';
import { calculateTier, TOKEN_REQUIREMENTS, TIER_LIMITS } from '@zigma/shared';
import { getZigmaBalance } from './solana-client.js';
import { updateAgentTier } from '../agents/registry.js';

/**
 * Check and update agent tier based on $ZIGMA balance
 */
export async function checkAndUpdateTier(
  agentId: string,
  solanaWallet?: string
): Promise<{
  tier: UserTier;
  zigmaBalance: number;
}> {
  // If no Solana wallet, default to FREE
  if (!solanaWallet) {
    return {
      tier: 'FREE',
      zigmaBalance: 0,
    };
  }
  
  // Get $ZIGMA balance from Solana
  const zigmaBalance = await getZigmaBalance(solanaWallet);
  
  // Calculate tier
  const tier = calculateTier(zigmaBalance);
  
  // Update agent tier in database
  await updateAgentTier(agentId, tier, zigmaBalance);
  
  console.log(`[Tier] Agent ${agentId}: ${tier} (${zigmaBalance} $ZIGMA)`);
  
  return { tier, zigmaBalance };
}

/**
 * Get tier limits for a specific tier
 */
export function getTierLimits(tier: UserTier) {
  return TIER_LIMITS[tier];
}

/**
 * Check if agent can perform action based on tier
 */
export function canPerformAction(
  tier: UserTier,
  action: 'signals' | 'walletAnalysis' | 'arbitrage' | 'apiAccess',
  currentUsage?: {
    signalsToday?: number;
    walletAnalysesToday?: number;
  }
): { allowed: boolean; reason?: string } {
  const limits = getTierLimits(tier);
  
  switch (action) {
    case 'signals':
      if (limits.signalsPerDay === Infinity) {
        return { allowed: true };
      }
      if ((currentUsage?.signalsToday || 0) >= limits.signalsPerDay) {
        return {
          allowed: false,
          reason: `Daily signal limit reached (${limits.signalsPerDay}). Upgrade to ${getNextTier(tier)} for more.`,
        };
      }
      return { allowed: true };
      
    case 'walletAnalysis':
      if (limits.walletAnalysisPerDay === Infinity) {
        return { allowed: true };
      }
      if ((currentUsage?.walletAnalysesToday || 0) >= limits.walletAnalysisPerDay) {
        return {
          allowed: false,
          reason: `Daily wallet analysis limit reached (${limits.walletAnalysisPerDay}). Upgrade to ${getNextTier(tier)}.`,
        };
      }
      return { allowed: true };
      
    case 'arbitrage':
      if (!limits.arbitrage) {
        return {
          allowed: false,
          reason: 'Arbitrage scanner requires PRO tier or higher.',
        };
      }
      return { allowed: true };
      
    case 'apiAccess':
      if (!limits.apiAccess) {
        return {
          allowed: false,
          reason: 'API access requires WHALE tier.',
        };
      }
      return { allowed: true };
      
    default:
      return { allowed: true };
  }
}

/**
 * Get next tier for upgrade messaging
 */
function getNextTier(currentTier: UserTier): UserTier {
  switch (currentTier) {
    case 'FREE':
      return 'BASIC';
    case 'BASIC':
      return 'PRO';
    case 'PRO':
      return 'WHALE';
    case 'WHALE':
      return 'WHALE';
    default:
      return 'BASIC';
  }
}

/**
 * Get required $ZIGMA for next tier
 */
export function getRequiredForNextTier(currentTier: UserTier): number {
  const nextTier = getNextTier(currentTier);
  return TOKEN_REQUIREMENTS[nextTier];
}

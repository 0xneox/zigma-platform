/**
 * Shared utility functions
 */

import type { UserTier } from './types.js';
import { TOKEN_REQUIREMENTS } from './constants.js';

/**
 * Calculate user tier based on $ZIGMA balance
 */
export function calculateTier(zigmaBalance: number): UserTier {
  if (zigmaBalance >= TOKEN_REQUIREMENTS.WHALE) return 'WHALE';
  if (zigmaBalance >= TOKEN_REQUIREMENTS.PRO) return 'PRO';
  if (zigmaBalance >= TOKEN_REQUIREMENTS.BASIC) return 'BASIC';
  return 'FREE';
}

/**
 * Generate a random agent ID
 */
export function generateAgentId(): string {
  return `agent_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Generate a random API key
 */
export function generateApiKey(): string {
  const prefix = 'zgm';
  const random = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  return `${prefix}_${random}`;
}

/**
 * Validate Ethereum address
 */
export function isValidEthAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Validate Solana address
 */
export function isValidSolanaAddress(address: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
}

/**
 * Format currency
 */
export function formatCurrency(amount: number, decimals = 2): string {
  return `$${amount.toFixed(decimals)}`;
}

/**
 * Format percentage
 */
export function formatPercentage(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Calculate win rate
 */
export function calculateWinRate(wins: number, total: number): number {
  if (total === 0) return 0;
  return wins / total;
}

/**
 * Calculate Sharpe ratio
 */
export function calculateSharpeRatio(returns: number[], riskFreeRate = 0): number {
  if (returns.length === 0) return 0;
  
  const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
  const stdDev = Math.sqrt(variance);
  
  if (stdDev === 0) return 0;
  return (avgReturn - riskFreeRate) / stdDev;
}

/**
 * Calculate reputation score
 * Composite metric: PnL (40%) + Win Rate (30%) + Consistency (20%) + Longevity (10%)
 */
export function calculateReputationScore(
  totalPnl: number,
  winRate: number,
  sharpeRatio: number,
  daysActive: number
): number {
  // Normalize PnL (assume $10k is excellent)
  const pnlScore = Math.min(totalPnl / 10000, 1) * 40;
  
  // Win rate score (0-30)
  const winRateScore = winRate * 30;
  
  // Consistency score based on Sharpe (assume 2.0 is excellent)
  const consistencyScore = Math.min(sharpeRatio / 2, 1) * 20;
  
  // Longevity score (assume 365 days is excellent)
  const longevityScore = Math.min(daysActive / 365, 1) * 10;
  
  return Math.round(pnlScore + winRateScore + consistencyScore + longevityScore);
}

/**
 * Sleep utility
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000
): Promise<T> {
  let lastError: Error | undefined;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (i < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        await sleep(delay);
      }
    }
  }
  
  throw lastError;
}

/**
 * Usage Limiter
 * Track and enforce daily usage limits per tier
 */

import { getDatabase } from '../database/client.js';
import type { UserTier } from '@zigma/shared';
import { canPerformAction } from './tier-calculator.js';

/**
 * Get today's usage for an agent
 */
export async function getTodayUsage(agentId: string): Promise<{
  signalsRequested: number;
  walletAnalyses: number;
  tradesExecuted: number;
  apiCalls: number;
}> {
  const db = getDatabase();
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  
  const { data, error } = await db
    .from('usage_tracking')
    .select('*')
    .eq('agent_id', agentId)
    .eq('date', today)
    .single();
  
  if (error || !data) {
    return {
      signalsRequested: 0,
      walletAnalyses: 0,
      tradesExecuted: 0,
      apiCalls: 0,
    };
  }
  
  return {
    signalsRequested: data.signals_requested || 0,
    walletAnalyses: data.wallet_analyses || 0,
    tradesExecuted: data.trades_executed || 0,
    apiCalls: data.api_calls || 0,
  };
}

/**
 * Increment usage counter
 */
export async function incrementUsage(
  agentId: string,
  type: 'signals' | 'walletAnalysis' | 'trade' | 'apiCall'
): Promise<void> {
  const db = getDatabase();
  const today = new Date().toISOString().split('T')[0];
  
  const field = {
    signals: 'signals_requested',
    walletAnalysis: 'wallet_analyses',
    trade: 'trades_executed',
    apiCall: 'api_calls',
  }[type];
  
  // Get current usage
  const current = await getTodayUsage(agentId);
  
  // Increment the specific field
  const newValue = {
    signals: current.signalsRequested + 1,
    walletAnalysis: current.walletAnalyses + 1,
    trade: current.tradesExecuted + 1,
    apiCall: current.apiCalls + 1,
  }[type];
  
  // Upsert (insert or update)
  const { error } = await db
    .from('usage_tracking')
    .upsert({
      agent_id: agentId,
      date: today,
      signals_requested: type === 'signals' ? newValue : current.signalsRequested,
      wallet_analyses: type === 'walletAnalysis' ? newValue : current.walletAnalyses,
      trades_executed: type === 'trade' ? newValue : current.tradesExecuted,
      api_calls: type === 'apiCall' ? newValue : current.apiCalls,
    }, {
      onConflict: 'agent_id,date',
    });
  
  if (error) {
    console.error('[Usage] Failed to increment:', error);
  }
}

/**
 * Check if agent can perform action (with usage tracking)
 */
export async function checkUsageLimit(
  agentId: string,
  tier: UserTier,
  action: 'signals' | 'walletAnalysis' | 'arbitrage' | 'apiAccess'
): Promise<{ allowed: boolean; reason?: string }> {
  const usage = await getTodayUsage(agentId);
  
  return canPerformAction(tier, action, {
    signalsToday: usage.signalsRequested,
    walletAnalysesToday: usage.walletAnalyses,
  });
}

/**
 * Reset usage for a specific date (admin function)
 */
export async function resetUsage(agentId: string, date?: string): Promise<void> {
  const db = getDatabase();
  const targetDate = date || new Date().toISOString().split('T')[0];
  
  const { error } = await db
    .from('usage_tracking')
    .delete()
    .eq('agent_id', agentId)
    .eq('date', targetDate);
  
  if (error) {
    console.error('[Usage] Failed to reset:', error);
  }
}

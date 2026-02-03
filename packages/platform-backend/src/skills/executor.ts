/**
 * Skill Executor - Connects skills to Zigmav2 signals
 * Filters and executes trades based on enabled skills
 */

import { getSkill } from './registry.js';
import { getDatabase } from '../database/client.js';
import type { Signal } from '@zigma/shared';

interface SkillExecution {
  skillId: string;
  trades: Array<{
    marketId: string;
    side: 'YES' | 'NO';
    amount: number;
    reason: string;
  }>;
  success: boolean;
  error?: string;
}

/**
 * Execute all enabled skills for an agent
 */
export async function executeAgentSkills(
  agentId: string,
  signals: Signal[]
): Promise<SkillExecution[]> {
  const db = getDatabase();
  const results: SkillExecution[] = [];

  try {
    // Get agent's enabled skills
    const { data: skillConfigs, error } = await db
      .from('skill_configs')
      .select('*')
      .eq('agent_id', agentId)
      .eq('enabled', true);

    if (error || !skillConfigs) {
      console.error('[Skill Executor] Failed to fetch skill configs:', error);
      return results;
    }

    console.log(`[Skill Executor] Executing ${skillConfigs.length} skills for agent ${agentId}`);

    // Execute each enabled skill
    for (const config of skillConfigs) {
      const skill = getSkill(config.skill_id);
      
      if (!skill) {
        console.warn(`[Skill Executor] Skill ${config.skill_id} not found in registry`);
        continue;
      }

      try {
        // Execute skill with signals
        const result = await skill.execute({
          agentId,
          config,
          signals,
        });

        results.push({
          skillId: config.skill_id,
          trades: result.trades,
          success: result.success,
        });

        console.log(`[Skill Executor] ${config.skill_id}: ${result.trades.length} trades generated`);
      } catch (error) {
        console.error(`[Skill Executor] Error executing ${config.skill_id}:`, error);
        results.push({
          skillId: config.skill_id,
          trades: [],
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    return results;
  } catch (error) {
    console.error('[Skill Executor] Fatal error:', error);
    return results;
  }
}

/**
 * Get Zigmav2 signals from the core API
 */
export async function getZigmav2Signals(): Promise<Signal[]> {
  try {
    const ZIGMA_API = process.env.ZIGMA_API_URL || 'http://localhost:3001';
    const response = await fetch(`${ZIGMA_API}/api/signals`);
    
    if (!response.ok) {
      console.error('[Skill Executor] Failed to fetch Zigmav2 signals:', response.statusText);
      return [];
    }

    const data = await response.json() as any;
    return (data.signals || data.data || []) as Signal[];
  } catch (error) {
    console.error('[Skill Executor] Error fetching Zigmav2 signals:', error);
    return [];
  }
}

/**
 * Execute skills and record trades
 */
export async function executeSkillsAndTrade(agentId: string): Promise<{
  totalTrades: number;
  skillResults: SkillExecution[];
}> {
  const db = getDatabase();
  
  // Get fresh signals from Zigmav2
  const signals = await getZigmav2Signals();
  
  if (signals.length === 0) {
    console.log('[Skill Executor] No signals available from Zigmav2');
    return { totalTrades: 0, skillResults: [] };
  }

  console.log(`[Skill Executor] Processing ${signals.length} signals from Zigmav2`);

  // Execute all enabled skills
  const skillResults = await executeAgentSkills(agentId, signals);

  // Record trades in database
  let totalTrades = 0;
  
  for (const result of skillResults) {
    if (!result.success || result.trades.length === 0) continue;

    for (const trade of result.trades) {
      try {
        // Insert trade record
        const { error } = await db.from('trades').insert({
          id: `trade-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          agent_id: agentId,
          market_id: trade.marketId,
          action: 'BUY',
          side: trade.side,
          shares: trade.amount * 100, // Convert to shares
          price: 0.50, // Placeholder - would come from actual execution
          cost: trade.amount * 50,
          fee: trade.amount * 0.5,
          timestamp: new Date().toISOString(),
          skill_id: result.skillId,
          pnl: 0, // Will be updated when position closes
        });

        if (!error) {
          totalTrades++;
          console.log(`[Skill Executor] Recorded trade: ${result.skillId} -> ${trade.marketId}`);
        }
      } catch (error) {
        console.error('[Skill Executor] Failed to record trade:', error);
      }
    }
  }

  // Update agent stats
  if (totalTrades > 0) {
    await updateAgentStats(agentId, totalTrades);
  }

  return { totalTrades, skillResults };
}

/**
 * Update agent statistics after trades
 */
async function updateAgentStats(agentId: string, newTrades: number): Promise<void> {
  const db = getDatabase();
  
  try {
    const { data: stats } = await db
      .from('agent_stats')
      .select('*')
      .eq('agent_id', agentId)
      .single();

    if (stats) {
      await db
        .from('agent_stats')
        .update({
          total_trades: stats.total_trades + newTrades,
          last_trade_at: new Date().toISOString(),
        })
        .eq('agent_id', agentId);
    } else {
      // Create initial stats
      await db.from('agent_stats').insert({
        agent_id: agentId,
        total_trades: newTrades,
        last_trade_at: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error('[Skill Executor] Failed to update agent stats:', error);
  }
}

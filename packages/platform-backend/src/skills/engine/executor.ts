/**
 * Skill Execution Engine
 * Orchestrates skill execution with Zigmav2 backend
 */

import type { Signal } from '@zigma/shared';
import type { Skill, SkillConfig, SkillExecutionContext, SkillExecutionResult } from '../types.js';
import { getAgent } from '../../agents/registry.js';
import { checkUsageLimit, incrementUsage } from '../../token-gating/usage-limiter.js';
import { executeTrade } from '../../trading/clob-executor.js';
import { notifyTradeExecuted } from '../../notifications/sender.js';
import config from '../../config.js';

// Signal cache to reduce Zigmav2 API calls
interface CachedSignals {
  signals: Signal[];
  timestamp: number;
}

const signalCache = new Map<string, CachedSignals>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Fetch signals from Zigmav2 backend (with caching)
 */
async function fetchZigmav2Signals(params?: {
  category?: string;
  minEdge?: number;
  minConfidence?: number;
  limit?: number;
}): Promise<Signal[]> {
  try {
    // Generate cache key
    const cacheKey = JSON.stringify(params || {});
    
    // Check cache
    const cached = signalCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      console.log('[Executor] Using cached signals');
      return cached.signals;
    }
    
    // Fetch from Zigmav2
    const query = new URLSearchParams();
    if (params?.category) query.append('category', params.category);
    if (params?.minEdge) query.append('minEdge', params.minEdge.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    
    const url = `${config.ZIGMA_API_URL}/api/signals/recent?${query.toString()}`;
    
    console.log(`[Executor] Fetching signals from Zigmav2: ${url}`);
    
    const response = await fetch(url, {
      headers: {
        'x-api-key': config.ZIGMA_API_KEY,
      },
    });
    
    if (!response.ok) {
      throw new Error(`Zigmav2 API error: ${response.status}`);
    }
    
    const signals = await response.json() as Signal[];
    
    // Filter by confidence if specified
    let filteredSignals = signals;
    if (params?.minConfidence) {
      filteredSignals = signals.filter(s => s.confidence >= params.minConfidence!);
    }
    
    // Cache the result
    signalCache.set(cacheKey, {
      signals: filteredSignals,
      timestamp: Date.now(),
    });
    
    console.log(`[Executor] Fetched ${filteredSignals.length} signals from Zigmav2`);
    
    return filteredSignals;
  } catch (error) {
    console.error('[Executor] Failed to fetch Zigmav2 signals:', error);
    return [];
  }
}

/**
 * Execute a skill for an agent
 */
export async function executeSkill(
  skill: Skill,
  skillConfig: SkillConfig
): Promise<SkillExecutionResult> {
  const startTime = Date.now();
  
  try {
    console.log(`[Executor] Running skill: ${skill.metadata.id} for agent: ${skillConfig.agentId}`);
    
    // Get agent
    const agent = await getAgent(skillConfig.agentId);
    if (!agent) {
      return {
        success: false,
        tradesExecuted: 0,
        trades: [],
        errors: ['Agent not found'],
      };
    }
    
    // Check usage limits
    const usageCheck = await checkUsageLimit(agent.id, agent.tier, 'signals');
    if (!usageCheck.allowed) {
      return {
        success: false,
        tradesExecuted: 0,
        trades: [],
        errors: [usageCheck.reason || 'Usage limit exceeded'],
      };
    }
    
    // Fetch signals from Zigmav2
    const signals = await fetchZigmav2Signals({
      category: skillConfig.params.category,
      minEdge: skillConfig.params.minEdge,
      minConfidence: skillConfig.params.minConfidence,
      limit: skillConfig.params.limit || 50,
    });
    
    if (signals.length === 0) {
      console.log(`[Executor] No signals from Zigmav2 for ${skill.metadata.id}`);
      return {
        success: true,
        tradesExecuted: 0,
        trades: [],
      };
    }
    
    console.log(`[Executor] Got ${signals.length} signals from Zigmav2`);
    
    // Execute skill logic
    const context: SkillExecutionContext = {
      agentId: agent.id,
      config: skillConfig,
      signals,
    };
    
    const result = await skill.execute(context);
    
    // Execute trades on Polymarket if any were generated
    if (result.success && result.trades.length > 0) {
      console.log(`[Executor] Executing ${result.trades.length} trades for ${skill.metadata.id}`);
      
      for (const trade of result.trades) {
        try {
          const tradeResult = await executeTrade({
            agentId: agent.id,
            marketId: trade.marketId,
            side: trade.side,
            amount: trade.amount,
            price: 0.5, // Use actual price from signal
            skillId: skill.metadata.id,
          });
          
          if (tradeResult.success) {
            console.log(`[Executor] Trade executed: ${trade.marketId} ${trade.side}`);
            
            // Send notification
            await notifyTradeExecuted(agent.id, {
              marketId: trade.marketId,
              side: trade.side,
              amount: trade.amount,
              price: 0.5,
            });
          } else {
            console.error(`[Executor] Trade failed: ${tradeResult.error}`);
          }
        } catch (error) {
          console.error(`[Executor] Trade execution error:`, error);
        }
      }
    }
    
    // Increment usage
    if (result.tradesExecuted > 0) {
      await incrementUsage(agent.id, 'signals');
      await incrementUsage(agent.id, 'trade');
    }
    
    const duration = Date.now() - startTime;
    console.log(`[Executor] Skill ${skill.metadata.id} completed in ${duration}ms: ${result.tradesExecuted} trades`);
    
    return result;
  } catch (error) {
    console.error(`[Executor] Skill execution failed:`, error);
    return {
      success: false,
      tradesExecuted: 0,
      trades: [],
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

/**
 * Execute multiple skills for an agent
 */
export async function executeSkills(
  skills: Array<{ skill: Skill; config: SkillConfig }>
): Promise<SkillExecutionResult[]> {
  const results: SkillExecutionResult[] = [];
  
  for (const { skill, config } of skills) {
    if (!config.enabled) {
      continue;
    }
    
    const result = await executeSkill(skill, config);
    results.push(result);
  }
  
  return results;
}

/**
 * Execute all enabled skills for an agent and return trade count
 */
export async function executeSkillsAndTrade(agentId: string): Promise<{
  totalTrades: number;
  skillResults: SkillExecutionResult[];
}> {
  try {
    const { getDatabase } = await import('../../database/client.js');
    const { getSkill } = await import('../registry.js');
    const db = getDatabase();
    
    // Get enabled skills for agent
    const { data: skillConfigs } = await db
      .from('skill_configs')
      .select('*')
      .eq('agent_id', agentId)
      .eq('enabled', true);
    
    if (!skillConfigs || skillConfigs.length === 0) {
      return { totalTrades: 0, skillResults: [] };
    }
    
    // Execute each skill
    const skillsToExecute = skillConfigs
      .map(config => {
        const skill = getSkill(config.skill_id);
        return skill ? { skill, config } : null;
      })
      .filter((item): item is { skill: Skill; config: SkillConfig } => item !== null);
    
    const results = await executeSkills(skillsToExecute);
    
    // Count total trades
    const totalTrades = results.reduce((sum, r) => sum + r.tradesExecuted, 0);
    
    return { totalTrades, skillResults: results };
  } catch (error) {
    console.error('[Executor] executeSkillsAndTrade error:', error);
    return { totalTrades: 0, skillResults: [] };
  }
}

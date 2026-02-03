/**
 * High Conviction Filter Skill
 * Only trades Zigmav2's highest confidence signals
 */

import type { Skill, SkillExecutionContext, SkillExecutionResult } from '../types.js';

const HIGH_CONVICTION_SKILL: Skill = {
  metadata: {
    id: 'high-conviction',
    name: 'High Conviction Filter',
    description: 'Only trades Zigmav2\'s highest confidence signals (>85% confidence, >5% edge)',
    difficulty: 'Beginner',
    category: 'Filter',
    requiredTier: 'FREE',
    defaultConfig: {
      minConfidence: 0.85,
      minEdge: 0.05,
      maxTradesPerRun: 3,
      maxPositionSize: 0.05, // 5% of bankroll
    },
  },
  
  async execute(context: SkillExecutionContext): Promise<SkillExecutionResult> {
    const { signals, config } = context;
    const params = config.params;
    
    // Filter signals by confidence and edge
    const highConfidenceSignals = signals.filter(signal => 
      signal.confidence >= (params.minConfidence || 0.85) &&
      signal.edge >= (params.minEdge || 0.05) &&
      signal.tier !== 'NO_TRADE'
    );
    
    if (highConfidenceSignals.length === 0) {
      return {
        success: true,
        tradesExecuted: 0,
        trades: [],
      };
    }
    
    // Sort by confidence * edge (composite score)
    highConfidenceSignals.sort((a, b) => {
      const scoreA = a.confidence * a.edge;
      const scoreB = b.confidence * b.edge;
      return scoreB - scoreA;
    });
    
    // Take top N signals
    const maxTrades = params.maxTradesPerRun || 3;
    const topSignals = highConfidenceSignals.slice(0, maxTrades);
    
    // Generate trades
    const trades = topSignals.map(signal => {
      // Use Zigmav2's Kelly sizing, capped at maxPositionSize
      const positionSize = Math.min(
        signal.kelly || 0.03,
        params.maxPositionSize || 0.05
      );
      
      return {
        marketId: signal.marketId,
        side: signal.action === 'BUY YES' ? 'YES' as const : 'NO' as const,
        amount: positionSize,
        reason: `High conviction: ${(signal.confidence * 100).toFixed(1)}% confidence, ${(signal.edge * 100).toFixed(1)}% edge`,
      };
    });
    
    console.log(`[High Conviction] Filtered ${signals.length} → ${topSignals.length} high conviction signals`);
    
    return {
      success: true,
      tradesExecuted: trades.length,
      trades,
    };
  },
  
  validateConfig(config: Record<string, any>): boolean {
    if (config.minConfidence && (config.minConfidence < 0 || config.minConfidence > 1)) {
      return false;
    }
    if (config.minEdge && (config.minEdge < 0 || config.minEdge > 1)) {
      return false;
    }
    if (config.maxTradesPerRun && config.maxTradesPerRun < 1) {
      return false;
    }
    if (config.maxPositionSize && (config.maxPositionSize < 0 || config.maxPositionSize > 1)) {
      return false;
    }
    return true;
  },
};

export default HIGH_CONVICTION_SKILL;

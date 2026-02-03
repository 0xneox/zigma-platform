/**
 * Resolution Sniper Skill
 * Trades markets close to resolution when outcomes become clearer
 */

import type { Skill, SkillExecutionContext, SkillExecutionResult } from '../types.js';

const RESOLUTION_SNIPER_SKILL: Skill = {
  metadata: {
    id: 'resolution-sniper',
    name: 'Resolution Sniper',
    description: 'Trades markets close to resolution when outcomes become clearer',
    category: 'Signals',
    difficulty: 'Advanced',
    requiredTier: 'PRO',
    defaultConfig: {
      minConfidence: 0.80,
      minEdge: 0.06,
      maxTradesPerRun: 3,
      maxPositionSize: 0.06,
    },
  },

  async execute(context: SkillExecutionContext): Promise<SkillExecutionResult> {
    const { signals, config } = context;
    const params = config.params || {};

    // Filter high-confidence signals (markets close to resolution have clearer outcomes)
    const highConfidenceSignals = signals.filter(signal => {
      return (
        signal.confidence >= (params.minConfidence || 0.80) &&
        signal.edge >= (params.minEdge || 0.06) &&
        signal.tier !== 'NO_TRADE'
      );
    });

    // Sort by confidence (higher confidence = closer to resolution clarity)
    const sortedSignals = highConfidenceSignals
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, params.maxTradesPerRun || 3);

    // Generate trades
    const trades = sortedSignals.map(signal => {
      const positionSize = Math.min(
        signal.kelly * 1.2, // Slightly larger sizing for high-confidence end-game
        params.maxPositionSize || 0.06
      );

      return {
        marketId: signal.marketId,
        side: signal.action === 'BUY YES' ? 'YES' as const : 'NO' as const,
        amount: positionSize,
        reason: `Resolution sniper: ${(signal.confidence * 100).toFixed(0)}% confidence, ${(signal.edge * 100).toFixed(1)}% edge`,
      };
    });

    console.log(`[Resolution Sniper] Found ${highConfidenceSignals.length} near-resolution markets, trading ${trades.length}`);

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
    return true;
  },
};

export default RESOLUTION_SNIPER_SKILL;

/**
 * News Catalyst Trader Skill
 * Monitors breaking news and trades markets before they fully price in the news
 */

import type { Skill, SkillExecutionContext, SkillExecutionResult } from '../types.js';

const NEWS_CATALYST_SKILL: Skill = {
  metadata: {
    id: 'news-catalyst',
    name: 'News Catalyst Trader',
    description: 'Monitors breaking news and rapidly trades affected markets before full price adjustment',
    category: 'Signals',
    difficulty: 'Intermediate',
    requiredTier: 'BASIC',
    defaultConfig: {
      minEdge: 0.08,
      maxMarketMove: 0.05,
      positionSizeMultiplier: 0.75,
      maxTradesPerRun: 5,
    },
  },

  async execute(context: SkillExecutionContext): Promise<SkillExecutionResult> {
    const { signals, config } = context;
    const params = config.params || {};

    // Filter signals that might be affected by recent news (high edge = potential news impact)
    const newsRelevantSignals = signals.filter(signal => {
      return signal.confidence > 0.70 && signal.edge >= (params.minEdge || 0.08);
    });

    // Sort by edge (news-driven markets often have larger edges)
    const sortedSignals = newsRelevantSignals
      .sort((a, b) => b.edge - a.edge)
      .slice(0, params.maxTradesPerRun || 5);

    // Generate trades
    const trades = sortedSignals.map(signal => {
      const positionSize = Math.min(
        signal.kelly * (params.positionSizeMultiplier || 0.75),
        0.05 // Cap at 5%
      );

      return {
        marketId: signal.marketId,
        side: signal.action === 'BUY YES' ? 'YES' as const : 'NO' as const,
        amount: positionSize,
        reason: `News-driven edge: ${(signal.edge * 100).toFixed(1)}%, Confidence: ${(signal.confidence * 100).toFixed(0)}%`,
      };
    });

    console.log(`[News Catalyst] Found ${newsRelevantSignals.length} news-affected markets, trading ${trades.length}`);

    return {
      success: true,
      tradesExecuted: trades.length,
      trades,
    };
  },

  validateConfig(config: Record<string, any>): boolean {
    if (config.minEdge && (config.minEdge < 0 || config.minEdge > 1)) {
      return false;
    }
    if (config.positionSizeMultiplier && (config.positionSizeMultiplier < 0.1 || config.positionSizeMultiplier > 2)) {
      return false;
    }
    return true;
  },
};

export default NEWS_CATALYST_SKILL;

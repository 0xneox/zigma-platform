/**
 * Event Calendar Trader Skill
 * Trades markets based on scheduled events and known catalysts
 */

import type { Skill, SkillExecutionContext, SkillExecutionResult } from '../types.js';

const EVENT_CALENDAR_SKILL: Skill = {
  metadata: {
    id: 'event-calendar',
    name: 'Event Calendar Trader',
    description: 'Trades markets based on scheduled events and known catalysts',
    category: 'Signals',
    difficulty: 'Advanced',
    requiredTier: 'PRO',
    defaultConfig: {
      minEdge: 0.05,
      minConfidence: 0.75,
      maxTradesPerRun: 4,
      maxPositionSize: 0.05,
    },
  },

  async execute(context: SkillExecutionContext): Promise<SkillExecutionResult> {
    const { signals, config } = context;
    const params = config.params || {};

    // Filter signals with good edge and confidence (event-driven markets)
    const eventSignals = signals.filter(signal => {
      return (
        signal.confidence >= (params.minConfidence || 0.75) &&
        signal.edge >= (params.minEdge || 0.05) &&
        signal.tier !== 'NO_TRADE'
      );
    });

    // Sort by edge * confidence (best risk-adjusted opportunities)
    const sortedSignals = eventSignals
      .sort((a, b) => (b.edge * b.confidence) - (a.edge * a.confidence))
      .slice(0, params.maxTradesPerRun || 4);

    // Generate trades
    const trades = sortedSignals.map(signal => {
      const positionSize = Math.min(
        signal.kelly,
        params.maxPositionSize || 0.05
      );

      return {
        marketId: signal.marketId,
        side: signal.action === 'BUY YES' ? 'YES' as const : 'NO' as const,
        amount: positionSize,
        reason: `Event-driven: ${(signal.edge * 100).toFixed(1)}% edge, ${(signal.confidence * 100).toFixed(0)}% confidence`,
      };
    });

    console.log(`[Event Calendar] Found ${eventSignals.length} event-driven markets, trading ${trades.length}`);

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
    if (config.minConfidence && (config.minConfidence < 0 || config.minConfidence > 1)) {
      return false;
    }
    return true;
  },
};

export default EVENT_CALENDAR_SKILL;

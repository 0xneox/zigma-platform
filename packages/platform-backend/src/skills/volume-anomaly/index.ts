/**
 * Volume Anomaly Detector Skill
 * Detects unusual volume spikes indicating smart money movement
 */

import type { Skill, SkillExecutionContext, SkillExecutionResult } from '../types.js';

const VOLUME_ANOMALY_SKILL: Skill = {
  metadata: {
    id: 'volume-anomaly',
    name: 'Volume Anomaly Detector',
    description: 'Detects unusual volume spikes that indicate smart money is moving',
    category: 'Analytics',
    difficulty: 'Intermediate',
    requiredTier: 'BASIC',
    defaultConfig: {
      minVolumeMultiplier: 3.0,
      minEdge: 0.05,
      maxTradesPerRun: 5,
      maxPositionSize: 0.04,
    },
  },

  async execute(context: SkillExecutionContext): Promise<SkillExecutionResult> {
    const { signals, config } = context;
    const params = config.params || {};

    // Filter signals with high liquidity (proxy for volume)
    const volumeSignals = signals.filter(signal => {
      return signal.liquidity > 10000 && signal.edge >= (params.minEdge || 0.05);
    });

    // Sort by liquidity (higher liquidity = more volume)
    const sortedSignals = volumeSignals
      .sort((a, b) => b.liquidity - a.liquidity)
      .slice(0, params.maxTradesPerRun || 5);

    // Generate trades
    const trades = sortedSignals.map(signal => {
      const positionSize = Math.min(
        signal.kelly,
        params.maxPositionSize || 0.04
      );

      return {
        marketId: signal.marketId,
        side: signal.action === 'BUY YES' ? 'YES' as const : 'NO' as const,
        amount: positionSize,
        reason: `Volume anomaly: $${(signal.liquidity / 1000).toFixed(0)}K liquidity, ${(signal.edge * 100).toFixed(1)}% edge`,
      };
    });

    console.log(`[Volume Anomaly] Found ${volumeSignals.length} high-volume markets, trading ${trades.length}`);

    return {
      success: true,
      tradesExecuted: trades.length,
      trades,
    };
  },

  validateConfig(config: Record<string, any>): boolean {
    if (config.minVolumeMultiplier && config.minVolumeMultiplier < 1) {
      return false;
    }
    if (config.minEdge && (config.minEdge < 0 || config.minEdge > 1)) {
      return false;
    }
    return true;
  },
};

export default VOLUME_ANOMALY_SKILL;

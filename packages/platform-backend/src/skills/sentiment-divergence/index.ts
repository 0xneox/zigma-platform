/**
 * Sentiment Divergence Skill
 * Trades when social sentiment diverges from Zigmav2 analysis
 */

import type { Skill, SkillExecutionContext, SkillExecutionResult } from '../types.js';
import { getSocialSentiment } from './sentiment-analyzer.js';

const SENTIMENT_DIVERGENCE_SKILL: Skill = {
  metadata: {
    id: 'sentiment-divergence',
    name: 'Sentiment Divergence',
    description: 'Trades against crowd when social sentiment diverges from Zigmav2 LLM analysis',
    difficulty: 'Advanced',
    category: 'Sentiment',
    requiredTier: 'PRO',
    defaultConfig: {
      minEdge: 0.05,
      minConfidence: 0.75,
      maxTradesPerRun: 3,
      maxPositionSize: 0.04,
      divergenceThreshold: 0.30, // 30% divergence required
    },
  },
  
  async execute(context: SkillExecutionContext): Promise<SkillExecutionResult> {
    const { signals, config } = context;
    const params = config.params;
    
    // Filter high-confidence signals
    const candidateSignals = signals.filter(signal => 
      signal.confidence >= (params.minConfidence || 0.75) &&
      signal.edge >= (params.minEdge || 0.05)
    );
    
    if (candidateSignals.length === 0) {
      return {
        success: true,
        tradesExecuted: 0,
        trades: [],
      };
    }
    
    const trades: Array<{
      marketId: string;
      side: 'YES' | 'NO';
      amount: number;
      reason: string;
    }> = [];
    
    // Analyze sentiment divergence for each signal
    for (const signal of candidateSignals) {
      // Get social sentiment
      const sentiment = await getSocialSentiment(signal.question);
      
      if (!sentiment) continue;
      
      // Calculate divergence between sentiment and Zigmav2
      const zigmaProbability = signal.zigmaOdds / 100;
      const sentimentProbability = sentiment.score; // -1 to 1, convert to 0-1
      const normalizedSentiment = (sentimentProbability + 1) / 2;
      
      const divergence = Math.abs(zigmaProbability - normalizedSentiment);
      
      // Only trade if divergence is significant
      if (divergence < (params.divergenceThreshold || 0.30)) continue;
      
      // Trade AGAINST sentiment (contrarian)
      // If sentiment is bullish but Zigmav2 is bearish, trust Zigmav2
      const side = signal.action.includes('YES') ? 'YES' as const : 'NO' as const;
      
      const positionSize = Math.min(
        signal.kelly || 0.03,
        params.maxPositionSize || 0.04
      );
      
      trades.push({
        marketId: signal.marketId,
        side,
        amount: positionSize,
        reason: `Sentiment divergence: Social=${(normalizedSentiment * 100).toFixed(0)}%, Zigmav2=${(zigmaProbability * 100).toFixed(0)}% (${(divergence * 100).toFixed(0)}% diff). Contrarian trade: ${(signal.confidence * 100).toFixed(0)}% confidence, ${(signal.edge * 100).toFixed(1)}% edge`,
      });
      
      if (trades.length >= (params.maxTradesPerRun || 3)) {
        break;
      }
    }
    
    console.log(`[Sentiment Divergence] Analyzed ${candidateSignals.length} signals, executing ${trades.length} contrarian trades`);
    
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
    if (config.divergenceThreshold && (config.divergenceThreshold < 0 || config.divergenceThreshold > 1)) {
      return false;
    }
    return true;
  },
};

export default SENTIMENT_DIVERGENCE_SKILL;

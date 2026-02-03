/**
 * Correlation Arbitrage Skill
 * Finds mispriced correlated markets with Zigmav2 validation
 */

import type { Skill, SkillExecutionContext, SkillExecutionResult } from '../types.js';

const CORRELATION_ARB_SKILL: Skill = {
  metadata: {
    id: 'correlation-arb',
    name: 'Correlation Arbitrage',
    description: 'Finds mispriced correlated markets, validated by Zigmav2 LLM',
    difficulty: 'Advanced',
    category: 'Arb',
    requiredTier: 'PRO',
    defaultConfig: {
      minEdge: 0.03,
      minConfidence: 0.70,
      maxTradesPerRun: 3,
      maxPositionSize: 0.03,
      correlationThreshold: 0.80, // 80% correlation required
    },
  },
  
  async execute(context: SkillExecutionContext): Promise<SkillExecutionResult> {
    const { signals, config } = context;
    const params = config.params;
    
    // Find correlated market pairs
    const correlations = findCorrelatedMarkets(signals);
    
    if (correlations.length === 0) {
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
    
    // Analyze each correlation for arbitrage
    for (const corr of correlations) {
      if (corr.correlation < (params.correlationThreshold || 0.80)) continue;
      
      const signal1 = signals.find(s => s.marketId === corr.market1);
      const signal2 = signals.find(s => s.marketId === corr.market2);
      
      if (!signal1 || !signal2) continue;
      
      // Check if Zigmav2 confirms edge on both
      if (signal1.edge < (params.minEdge || 0.03)) continue;
      if (signal2.edge < (params.minEdge || 0.03)) continue;
      
      // Calculate arbitrage opportunity
      const arbOpportunity = calculateArbOpportunity(signal1, signal2, corr);
      
      if (!arbOpportunity) continue;
      
      // Execute both legs of the arb
      const positionSize = Math.min(
        signal1.kelly || 0.02,
        params.maxPositionSize || 0.03
      );
      
      trades.push({
        marketId: signal1.marketId,
        side: arbOpportunity.side1,
        amount: positionSize,
        reason: `Correlation arb: ${corr.correlation.toFixed(2)} correlation. Zigmav2 edge: ${(signal1.edge * 100).toFixed(1)}%`,
      });
      
      trades.push({
        marketId: signal2.marketId,
        side: arbOpportunity.side2,
        amount: positionSize,
        reason: `Correlation arb (leg 2): ${corr.correlation.toFixed(2)} correlation. Zigmav2 edge: ${(signal2.edge * 100).toFixed(1)}%`,
      });
      
      if (trades.length >= (params.maxTradesPerRun || 3)) {
        break;
      }
    }
    
    console.log(`[Correlation Arb] Found ${correlations.length} correlations, executing ${trades.length} trades`);
    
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
    if (config.correlationThreshold && (config.correlationThreshold < 0 || config.correlationThreshold > 1)) {
      return false;
    }
    return true;
  },
};

/**
 * Find correlated markets
 */
function findCorrelatedMarkets(signals: any[]): Array<{
  market1: string;
  market2: string;
  correlation: number;
  type: string;
}> {
  const correlations: Array<{
    market1: string;
    market2: string;
    correlation: number;
    type: string;
  }> = [];
  
  // Look for obvious correlations in questions
  for (let i = 0; i < signals.length; i++) {
    for (let j = i + 1; j < signals.length; j++) {
      const q1 = signals[i].question.toLowerCase();
      const q2 = signals[j].question.toLowerCase();
      
      // Same category = potential correlation
      if (signals[i].category === signals[j].category) {
        // Check for related keywords
        const keywords1 = extractKeywords(q1);
        const keywords2 = extractKeywords(q2);
        
        const overlap = keywords1.filter(k => keywords2.includes(k)).length;
        const correlation = overlap / Math.max(keywords1.length, keywords2.length);
        
        if (correlation > 0.5) {
          correlations.push({
            market1: signals[i].marketId,
            market2: signals[j].marketId,
            correlation,
            type: signals[i].category,
          });
        }
      }
    }
  }
  
  return correlations.sort((a, b) => b.correlation - a.correlation);
}

/**
 * Extract keywords from question
 */
function extractKeywords(question: string): string[] {
  const stopWords = ['will', 'the', 'be', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'by'];
  return question
    .toLowerCase()
    .split(/\s+/)
    .filter(word => word.length > 3 && !stopWords.includes(word));
}

/**
 * Calculate arbitrage opportunity
 */
function calculateArbOpportunity(signal1: any, signal2: any, corr: any): {
  side1: 'YES' | 'NO';
  side2: 'YES' | 'NO';
  expectedProfit: number;
} | null {
  // Simplified: If both have positive edge, trade in direction of edge
  const side1 = signal1.action.includes('YES') ? 'YES' as const : 'NO' as const;
  const side2 = signal2.action.includes('YES') ? 'YES' as const : 'NO' as const;
  
  const expectedProfit = (signal1.edge + signal2.edge) / 2;
  
  if (expectedProfit < 0.02) return null;
  
  return {
    side1,
    side2,
    expectedProfit,
  };
}

export default CORRELATION_ARB_SKILL;

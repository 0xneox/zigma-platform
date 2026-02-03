/**
 * Whale Validator Skill
 * Copies top traders only when Zigmav2 confirms edge
 */

import type { Skill, SkillExecutionContext, SkillExecutionResult } from '../types.js';
import { getWhalePositions } from './whale-tracker.js';

const WHALE_VALIDATOR_SKILL: Skill = {
  metadata: {
    id: 'whale-validator',
    name: 'Whale Validator',
    description: 'Copies top Polymarket traders only when Zigmav2 LLM confirms the edge',
    difficulty: 'Intermediate',
    category: 'Copy',
    requiredTier: 'BASIC',
    defaultConfig: {
      minEdge: 0.03,
      minConfidence: 0.70,
      maxTradesPerRun: 5,
      copyPercentage: 0.10, // Copy 10% of whale's position size
      whaleWallets: [
        // Top Polymarket traders (placeholder addresses)
        '0x1234567890123456789012345678901234567890',
        '0x2345678901234567890123456789012345678901',
      ],
      requireZigmaAgreement: true, // Must agree with Zigmav2
    },
  },
  
  async execute(context: SkillExecutionContext): Promise<SkillExecutionResult> {
    const { signals, config } = context;
    const params = config.params;
    
    // Get whale positions
    const whalePositions = await getWhalePositions(params.whaleWallets || []);
    
    if (whalePositions.length === 0) {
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
    
    // For each whale position, check if Zigmav2 also sees edge
    for (const whalePos of whalePositions) {
      // Find corresponding Zigmav2 signal
      const zigmaSignal = signals.find(s => s.marketId === whalePos.marketId);
      
      if (!zigmaSignal) continue;
      
      // Check if Zigmav2 agrees with whale's direction
      const whaleDirection = whalePos.side;
      const zigmaDirection = zigmaSignal.action.includes('YES') ? 'YES' : 'NO';
      
      const agreement = whaleDirection === zigmaDirection;
      
      // If requireZigmaAgreement is true, only copy when both agree
      if (params.requireZigmaAgreement && !agreement) {
        console.log(`[Whale Validator] Skipping ${whalePos.marketId}: Whale=${whaleDirection}, Zigmav2=${zigmaDirection}`);
        continue;
      }
      
      // Check Zigmav2's edge and confidence
      if (zigmaSignal.edge < (params.minEdge || 0.03)) continue;
      if (zigmaSignal.confidence < (params.minConfidence || 0.70)) continue;
      
      // Calculate position size (copy % of whale's size)
      const copyPercentage = params.copyPercentage || 0.10;
      const positionSize = Math.min(
        whalePos.size * copyPercentage,
        0.05 // Max 5% of bankroll
      );
      
      trades.push({
        marketId: whalePos.marketId,
        side: whaleDirection,
        amount: positionSize,
        reason: `Whale ${whalePos.whale.slice(0, 8)}... holds ${whalePos.side} position ($${whalePos.size.toLocaleString()}). Zigmav2 confirms: ${(zigmaSignal.confidence * 100).toFixed(0)}% confidence, ${(zigmaSignal.edge * 100).toFixed(1)}% edge`,
      });
      
      if (trades.length >= (params.maxTradesPerRun || 5)) {
        break;
      }
    }
    
    console.log(`[Whale Validator] Found ${whalePositions.length} whale positions, executing ${trades.length} trades`);
    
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
    if (config.copyPercentage && (config.copyPercentage < 0 || config.copyPercentage > 1)) {
      return false;
    }
    if (config.whaleWallets && !Array.isArray(config.whaleWallets)) {
      return false;
    }
    return true;
  },
};

export default WHALE_VALIDATOR_SKILL;

/**
 * Crypto Oracle Skill
 * Trades crypto price markets with real-time price data + Zigmav2 validation
 */

import type { Skill, SkillExecutionContext, SkillExecutionResult } from '../types.js';
import { getCryptoPrice, getCryptoPrices } from './price-client.js';

const CRYPTO_ORACLE_SKILL: Skill = {
  metadata: {
    id: 'crypto-oracle',
    name: 'Crypto Oracle',
    description: 'Trades crypto price markets with real-time data + Zigmav2 LLM validation',
    difficulty: 'Beginner',
    category: 'Crypto',
    requiredTier: 'FREE',
    defaultConfig: {
      minEdge: 0.05,
      minConfidence: 0.75,
      maxTradesPerRun: 5,
      maxPositionSize: 0.05,
      cryptos: ['bitcoin', 'ethereum', 'solana'], // CoinGecko IDs
      priceThreshold: 0.02, // 2% away from target = tradeable
    },
  },
  
  async execute(context: SkillExecutionContext): Promise<SkillExecutionResult> {
    const { signals, config } = context;
    const params = config.params;
    
    // Filter for crypto category signals
    const cryptoSignals = signals.filter(signal => 
      signal.category === 'CRYPTO' &&
      signal.confidence >= (params.minConfidence || 0.75) &&
      signal.edge >= (params.minEdge || 0.05)
    );
    
    if (cryptoSignals.length === 0) {
      return {
        success: true,
        tradesExecuted: 0,
        trades: [],
      };
    }
    
    // Get current crypto prices
    const cryptoIds = params.cryptos || ['bitcoin', 'ethereum', 'solana'];
    const prices = await getCryptoPrices(cryptoIds);
    
    const trades: Array<{
      marketId: string;
      side: 'YES' | 'NO';
      amount: number;
      reason: string;
    }> = [];
    
    // Analyze each signal
    for (const signal of cryptoSignals) {
      // Extract crypto and target price from question
      const cryptoInfo = extractCryptoInfo(signal.question);
      if (!cryptoInfo) continue;
      
      const currentPrice = prices[cryptoInfo.cryptoId];
      if (!currentPrice) continue;
      
      // Calculate distance to target
      const distancePercent = Math.abs(currentPrice - cryptoInfo.targetPrice) / cryptoInfo.targetPrice;
      
      // If close to target (within threshold) and Zigmav2 confirms edge
      if (distancePercent <= (params.priceThreshold || 0.02)) {
        const side = currentPrice < cryptoInfo.targetPrice ? 'YES' : 'NO';
        const positionSize = Math.min(
          signal.kelly || 0.03,
          params.maxPositionSize || 0.05
        );
        
        trades.push({
          marketId: signal.marketId,
          side,
          amount: positionSize,
          reason: `${cryptoInfo.crypto} at $${currentPrice.toLocaleString()}, ${(distancePercent * 100).toFixed(1)}% from target. Zigmav2: ${(signal.confidence * 100).toFixed(0)}% confidence, ${(signal.edge * 100).toFixed(1)}% edge`,
        });
      }
      
      if (trades.length >= (params.maxTradesPerRun || 5)) {
        break;
      }
    }
    
    console.log(`[Crypto Oracle] Analyzed ${cryptoSignals.length} crypto signals, executing ${trades.length} trades`);
    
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
    if (config.priceThreshold && (config.priceThreshold < 0 || config.priceThreshold > 1)) {
      return false;
    }
    return true;
  },
};

/**
 * Extract crypto info from market question
 * e.g., "Will Bitcoin hit $100,000 by March 2025?" → { crypto: 'Bitcoin', cryptoId: 'bitcoin', targetPrice: 100000 }
 */
function extractCryptoInfo(question: string): {
  crypto: string;
  cryptoId: string;
  targetPrice: number;
} | null {
  const cryptoMap: Record<string, string> = {
    'bitcoin': 'bitcoin',
    'btc': 'bitcoin',
    'ethereum': 'ethereum',
    'eth': 'ethereum',
    'solana': 'solana',
    'sol': 'solana',
  };
  
  // Find crypto mention
  const lowerQuestion = question.toLowerCase();
  let cryptoId: string | null = null;
  let crypto: string | null = null;
  
  for (const [key, id] of Object.entries(cryptoMap)) {
    if (lowerQuestion.includes(key)) {
      cryptoId = id;
      crypto = key.charAt(0).toUpperCase() + key.slice(1);
      break;
    }
  }
  
  if (!cryptoId || !crypto) return null;
  
  // Extract target price (e.g., "$100,000" or "$100k")
  const priceMatch = question.match(/\$([0-9,]+(?:k|K)?)/);
  if (!priceMatch) return null;
  
  let targetPrice = priceMatch[1].replace(/,/g, '');
  if (targetPrice.toLowerCase().endsWith('k')) {
    targetPrice = targetPrice.slice(0, -1);
    targetPrice = (parseFloat(targetPrice) * 1000).toString();
  }
  
  return {
    crypto,
    cryptoId,
    targetPrice: parseFloat(targetPrice),
  };
}

export default CRYPTO_ORACLE_SKILL;

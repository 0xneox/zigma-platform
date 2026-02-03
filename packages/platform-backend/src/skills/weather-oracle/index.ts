/**
 * Weather Oracle Skill
 * Trades weather markets with NOAA data + Zigmav2 validation
 */

import type { Skill, SkillExecutionContext, SkillExecutionResult } from '../types.js';
import { getCityTemperature, extractLocation } from './noaa-client.js';

const WEATHER_ORACLE_SKILL: Skill = {
  metadata: {
    id: 'weather-oracle',
    name: 'Weather Oracle',
    description: 'Trades weather markets with NOAA forecast data + Zigmav2 LLM validation',
    difficulty: 'Beginner',
    category: 'Weather',
    requiredTier: 'FREE',
    defaultConfig: {
      minEdge: 0.05,
      minConfidence: 0.75,
      maxTradesPerRun: 5,
      maxPositionSize: 0.05,
      temperatureThreshold: 2, // Within 2°F of target = tradeable
    },
  },
  
  async execute(context: SkillExecutionContext): Promise<SkillExecutionResult> {
    const { signals, config } = context;
    const params = config.params;
    
    // Filter for weather category signals
    const weatherSignals = signals.filter(signal => 
      signal.category === 'WEATHER' &&
      signal.confidence >= (params.minConfidence || 0.75) &&
      signal.edge >= (params.minEdge || 0.05)
    );
    
    if (weatherSignals.length === 0) {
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
    
    // Analyze each signal
    for (const signal of weatherSignals) {
      // Extract location and target temperature from question
      const weatherInfo = extractWeatherInfo(signal.question);
      if (!weatherInfo) continue;
      
      // Get NOAA forecast
      const forecastTemp = await getCityTemperature(weatherInfo.location);
      if (!forecastTemp) continue;
      
      // Check if forecast is close to target
      const tempDiff = Math.abs(forecastTemp - weatherInfo.targetTemp);
      const threshold = params.temperatureThreshold || 2;
      
      // If NOAA forecast is close to target AND Zigmav2 confirms edge
      if (tempDiff <= threshold) {
        const side = forecastTemp >= weatherInfo.targetTemp ? 'YES' : 'NO';
        const positionSize = Math.min(
          signal.kelly || 0.03,
          params.maxPositionSize || 0.05
        );
        
        trades.push({
          marketId: signal.marketId,
          side,
          amount: positionSize,
          reason: `NOAA forecast: ${forecastTemp}°F in ${weatherInfo.location}, target: ${weatherInfo.targetTemp}°F (${tempDiff}°F diff). Zigmav2: ${(signal.confidence * 100).toFixed(0)}% confidence, ${(signal.edge * 100).toFixed(1)}% edge`,
        });
      }
      
      if (trades.length >= (params.maxTradesPerRun || 5)) {
        break;
      }
    }
    
    console.log(`[Weather Oracle] Analyzed ${weatherSignals.length} weather signals, executing ${trades.length} trades`);
    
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
    if (config.temperatureThreshold && config.temperatureThreshold < 0) {
      return false;
    }
    return true;
  },
};

/**
 * Extract weather info from market question
 * e.g., "Will the temperature in New York be above 32°F on Jan 15?" 
 */
function extractWeatherInfo(question: string): {
  location: string;
  targetTemp: number;
} | null {
  const lowerQuestion = question.toLowerCase();
  
  // Extract location
  const location = extractLocation(question);
  if (!location) return null;
  
  // Extract temperature target
  const tempMatch = question.match(/(\d+)\s*°?\s*f/i);
  if (!tempMatch) return null;
  
  const targetTemp = parseInt(tempMatch[1]);
  
  return {
    location,
    targetTemp,
  };
}

export default WEATHER_ORACLE_SKILL;

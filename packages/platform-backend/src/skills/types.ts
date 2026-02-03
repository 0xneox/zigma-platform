/**
 * Skill Types
 */

import type { Signal } from '@zigma/shared';

export type SkillDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type SkillCategory = 'Crypto' | 'Weather' | 'Copy' | 'Arb' | 'Sentiment' | 'Filter' | 'Signals' | 'Analytics';

export interface SkillConfig {
  skillId: string;
  agentId: string;
  enabled: boolean;
  schedule?: string; // Cron expression
  params: Record<string, any>;
}

export interface SkillMetadata {
  id: string;
  name: string;
  description: string;
  difficulty: SkillDifficulty;
  category: SkillCategory;
  requiredTier: 'FREE' | 'BASIC' | 'PRO' | 'WHALE';
  defaultConfig: Record<string, any>;
}

export interface SkillExecutionContext {
  agentId: string;
  config: SkillConfig;
  signals: Signal[]; // From Zigmav2
}

export interface SkillExecutionResult {
  success: boolean;
  tradesExecuted: number;
  skillId?: string;
  trades: Array<{
    marketId: string;
    side: 'YES' | 'NO';
    amount: number;
    reason: string;
  }>;
  errors?: string[];
}

export interface Skill {
  metadata: SkillMetadata;
  
  /**
   * Execute skill logic
   */
  execute: (context: SkillExecutionContext) => Promise<SkillExecutionResult>;
  
  /**
   * Validate skill configuration
   */
  validateConfig: (config: Record<string, any>) => boolean;
}

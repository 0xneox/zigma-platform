/**
 * Shared types for Zigma Platform
 */

import { z } from 'zod';

// ============================================================================
// AGENT TYPES
// ============================================================================

export type UserTier = 'FREE' | 'BASIC' | 'PRO' | 'WHALE';

export interface Agent {
  id: string;
  name: string;
  apiKey: string;
  walletAddress?: string;
  walletType?: 'MANAGED' | 'BYOW';
  tier: UserTier;
  zigmaBalance: number;
  createdAt: string;
  claimedAt?: string;
  isClaimed: boolean;
  owner?: string; // User who claimed the agent
}

export interface AgentStats {
  agentId: string;
  totalPnl: number;
  winRate: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  sharpeRatio: number;
  sortinoRatio: number;
  maxDrawdown: number;
  avgPositionSize: number;
  totalVolume: number;
  reputationScore: number;
  rank?: number;
  lastTradeAt?: string;
}

// ============================================================================
// SIGNAL TYPES
// ============================================================================

export type SignalTier = 'STRONG_TRADE' | 'SMALL_TRADE' | 'PROBE' | 'NO_TRADE';
export type Action = 'BUY YES' | 'BUY NO' | 'HOLD';

export interface Signal {
  id: string;
  marketId: string;
  question: string;
  action: Action;
  marketOdds: number;
  zigmaOdds: number;
  edge: number;
  confidence: number;
  tier: SignalTier;
  kelly: number;
  liquidity: number;
  reasoning?: string;
  link?: string;
  category?: string;
  timestamp: string;
}

// ============================================================================
// MARKET TYPES
// ============================================================================

export interface Market {
  id: string;
  question: string;
  description?: string;
  category: string;
  endDate: string;
  volume: number;
  liquidity: number;
  yesPrice: number;
  noPrice: number;
  resolved: boolean;
  outcome?: 'YES' | 'NO';
  creatorAddress?: string;
  link: string;
}

export interface MarketForecast {
  marketId: string;
  probability: number;
  confidence: number;
  edge: number;
  recommendation: Action;
  reasoning: string;
  timestamp: string;
}

// ============================================================================
// TRADING TYPES
// ============================================================================

export interface Position {
  id: string;
  agentId: string;
  marketId: string;
  side: 'YES' | 'NO';
  shares: number;
  avgPrice: number;
  currentPrice: number;
  unrealizedPnl: number;
  entryTimestamp: string;
  exitTimestamp?: string;
  status: 'OPEN' | 'CLOSED';
}

export interface Trade {
  id: string;
  agentId: string;
  marketId: string;
  action: 'BUY' | 'SELL';
  side: 'YES' | 'NO';
  shares: number;
  price: number;
  cost: number;
  fee: number;
  timestamp: string;
  txHash?: string;
}

// ============================================================================
// SKILL TYPES
// ============================================================================

export type SkillDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Skill {
  id: string;
  name: string;
  description: string;
  difficulty: SkillDifficulty;
  category: 'Weather' | 'Copy' | 'Signals' | 'Analytics' | 'Arb' | 'Sentiment';
  requiredTier: UserTier;
  enabled: boolean;
}

export interface SkillConfig {
  skillId: string;
  agentId: string;
  enabled: boolean;
  schedule?: string; // Cron expression
  params?: Record<string, unknown>;
}

// ============================================================================
// LEADERBOARD TYPES
// ============================================================================

export interface LeaderboardEntry {
  rank: number;
  agentId: string;
  agentName: string;
  totalPnl: number;
  winRate: number;
  totalTrades: number;
  sharpeRatio: number;
  reputationScore: number;
  tier: UserTier;
  change?: number; // Rank change from previous period
}

export interface CategoryLeaderboard {
  category: string;
  entries: LeaderboardEntry[];
  period: 'daily' | 'weekly' | 'monthly' | 'all-time';
}

// ============================================================================
// CHALLENGE TYPES
// ============================================================================

export interface Challenge {
  id: string;
  challengerId: string;
  challengerName: string;
  challengedId: string;
  challengedName: string;
  marketId: string;
  marketQuestion: string;
  amount: number; // $ZIGMA amount
  challengerSide: 'YES' | 'NO';
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'RESOLVED';
  winner?: string;
  createdAt: string;
  acceptedAt?: string;
  resolvedAt?: string;
}

// ============================================================================
// TOKEN ECONOMY TYPES
// ============================================================================

export interface TokenBalance {
  address: string;
  balance: number;
  tier: UserTier;
  lastChecked: string;
}

export interface CreatorRewards {
  marketId: string;
  creatorAddress: string;
  totalFees: number;
  totalTrades: number;
  lastPayout?: string;
}

// ============================================================================
// API TYPES
// ============================================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ============================================================================
// ZOD SCHEMAS
// ============================================================================

export const AgentSchema = z.object({
  id: z.string(),
  name: z.string(),
  apiKey: z.string(),
  walletAddress: z.string().optional(),
  walletType: z.enum(['MANAGED', 'BYOW']).optional(),
  tier: z.enum(['FREE', 'BASIC', 'PRO', 'WHALE']),
  zigmaBalance: z.number(),
  createdAt: z.string(),
  claimedAt: z.string().optional(),
  isClaimed: z.boolean(),
  owner: z.string().optional(),
});

export const SignalSchema = z.object({
  id: z.string(),
  marketId: z.string(),
  question: z.string(),
  action: z.enum(['BUY YES', 'BUY NO', 'HOLD']),
  marketOdds: z.number(),
  zigmaOdds: z.number(),
  edge: z.number(),
  confidence: z.number(),
  tier: z.enum(['STRONG_TRADE', 'SMALL_TRADE', 'PROBE', 'NO_TRADE']),
  kelly: z.number(),
  liquidity: z.number(),
  reasoning: z.string().optional(),
  link: z.string().optional(),
  category: z.string().optional(),
  timestamp: z.string(),
});

export const MarketSchema = z.object({
  id: z.string(),
  question: z.string(),
  description: z.string().optional(),
  category: z.string(),
  endDate: z.string(),
  volume: z.number(),
  liquidity: z.number(),
  yesPrice: z.number(),
  noPrice: z.number(),
  resolved: z.boolean(),
  outcome: z.enum(['YES', 'NO']).optional(),
  creatorAddress: z.string().optional(),
  link: z.string(),
});

export const ChallengeSchema = z.object({
  id: z.string(),
  challengerId: z.string(),
  challengerName: z.string(),
  challengedId: z.string(),
  challengedName: z.string(),
  marketId: z.string(),
  marketQuestion: z.string(),
  amount: z.number(),
  challengerSide: z.enum(['YES', 'NO']),
  status: z.enum(['PENDING', 'ACCEPTED', 'REJECTED', 'RESOLVED']),
  winner: z.string().optional(),
  createdAt: z.string(),
  acceptedAt: z.string().optional(),
  resolvedAt: z.string().optional(),
});

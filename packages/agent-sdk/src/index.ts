/**
 * Zigma Platform Agent SDK
 * 
 * OpenClaw-style SDK for AI agents to trade on Zigma Platform
 */

export { ZigmaClient } from './client.js';
export type { ZigmaClientConfig } from './client.js';

// Re-export shared types for convenience
export type {
  Agent,
  Signal,
  Market,
  Position,
  Trade,
  Challenge,
  LeaderboardEntry,
  UserTier,
  Action,
  SignalTier,
} from '@zigma/shared';

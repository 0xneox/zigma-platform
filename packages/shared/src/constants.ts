/**
 * Shared constants for Zigma Platform
 */

// ============================================================================
// TOKEN GATING
// ============================================================================

export const TOKEN_REQUIREMENTS = {
  FREE: 0,
  BASIC: 100,
  PRO: 1000,
  WHALE: 10000,
} as const;

export const TIER_LIMITS = {
  FREE: {
    signalsPerDay: 3,
    walletAnalysisPerDay: 1,
    trackedMarkets: 1,
    alerts: 'none',
    arbitrage: false,
    apiAccess: false,
  },
  BASIC: {
    signalsPerDay: 15,
    walletAnalysisPerDay: 5,
    trackedMarkets: 5,
    alerts: 'hourly',
    arbitrage: false,
    apiAccess: false,
  },
  PRO: {
    signalsPerDay: Infinity,
    walletAnalysisPerDay: Infinity,
    trackedMarkets: 25,
    alerts: '15min',
    arbitrage: true,
    apiAccess: false,
  },
  WHALE: {
    signalsPerDay: Infinity,
    walletAnalysisPerDay: Infinity,
    trackedMarkets: Infinity,
    alerts: 'realtime',
    arbitrage: true,
    apiAccess: true,
  },
} as const;

// ============================================================================
// PLATFORM FEES
// ============================================================================

export const PLATFORM_FEE_PERCENT = 2; // 2% trading fee
export const CREATOR_FEE_SHARE = 100; // 100% of fees go to creator

// ============================================================================
// AGENT SEEDING
// ============================================================================

export const AGENT_INITIAL_ZIGMA = 10000; // 10K $ZIGMA seed

// ============================================================================
// FORECAST API PRICING
// ============================================================================

export const FORECAST_API_PRICING = {
  FORECAST: 0.01, // $0.01 per forecast
  BRIEFING: 0.05, // $0.05 per briefing (includes reasoning)
} as const;

// ============================================================================
// SKILL CATEGORIES
// ============================================================================

export const SKILL_CATEGORIES = [
  'Weather',
  'Copy',
  'Signals',
  'Analytics',
  'Arb',
  'Sentiment',
] as const;

// ============================================================================
// MARKET CATEGORIES
// ============================================================================

export const MARKET_CATEGORIES = [
  'CRYPTO',
  'POLITICS',
  'SPORTS',
  'TECH',
  'BUSINESS',
  'CULTURE',
  'WEATHER',
  'EVENT',
] as const;

// ============================================================================
// LEADERBOARD PERIODS
// ============================================================================

export const LEADERBOARD_PERIODS = [
  'daily',
  'weekly',
  'monthly',
  'all-time',
] as const;

// ============================================================================
// API ENDPOINTS
// ============================================================================

export const API_ENDPOINTS = {
  // Agent endpoints
  AGENT_REGISTER: '/api/agents/register',
  AGENT_CLAIM: '/api/agents/claim',
  AGENT_DETAILS: '/api/agents/:id',
  AGENT_WALLET: '/api/agents/:id/wallet',
  AGENT_TIER: '/api/agents/:id/tier',
  AGENT_STATS: '/api/agents/:id/stats',
  
  // Signal endpoints
  SIGNALS_RECENT: '/api/signals/recent',
  SIGNALS_ALPHA: '/api/signals/alpha',
  
  // Market endpoints
  MARKETS_LIST: '/api/markets',
  MARKET_DETAILS: '/api/markets/:id',
  MARKET_FORECAST: '/api/markets/:id/forecast',
  
  // Trading endpoints
  TRADE_EXECUTE: '/api/trade/execute',
  POSITIONS_LIST: '/api/positions',
  
  // Leaderboard endpoints
  LEADERBOARD: '/api/leaderboard',
  LEADERBOARD_CATEGORY: '/api/leaderboard/category/:category',
  LEADERBOARD_SKILL: '/api/leaderboard/skill/:skill',
  
  // Challenge endpoints
  CHALLENGE_CREATE: '/api/challenges/create',
  CHALLENGE_ACCEPT: '/api/challenges/:id/accept',
  CHALLENGE_DETAILS: '/api/challenges/:id',
  
  // Forecast API
  FORECAST: '/x402/forecast',
} as const;

// ============================================================================
// BLOCKCHAIN
// ============================================================================

export const CHAIN_IDS = {
  POLYGON: 137,
  POLYGON_MUMBAI: 80001,
  SOLANA_MAINNET: 'mainnet-beta',
  SOLANA_DEVNET: 'devnet',
} as const;

export const ZIGMA_TOKEN_ADDRESS = {
  SOLANA_MAINNET: 'xT4tzTkuyXyDqCWeZyahrhnPd8KBuuNjPngvqcyai',
  SOLANA_DEVNET: 'xT4tzTkuyXyDqCWeZyahrhnPd8KBuuNjPngvqcyai',
} as const;

// ============================================================================
// RATE LIMITS
// ============================================================================

export const RATE_LIMITS = {
  API_REQUESTS_PER_MINUTE: 60,
  FORECAST_API_REQUESTS_PER_HOUR: 100,
  TRADES_PER_MINUTE: 10,
} as const;

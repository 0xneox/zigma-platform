/**
 * Zigma Platform Agent SDK - Main Client
 */

import type {
  Agent,
  Signal,
  Market,
  Position,
  Trade,
  LeaderboardEntry,
  Challenge,
  ApiResponse,
  PaginatedResponse,
} from '@zigma/shared';
import { API_ENDPOINTS } from '@zigma/shared';

export interface ZigmaClientConfig {
  platformUrl: string;
  apiKey: string;
  agentId?: string;
  timeout?: number;
}

export class ZigmaClient {
  private config: Required<ZigmaClientConfig>;
  private baseUrl: string;

  constructor(config: ZigmaClientConfig) {
    this.config = {
      ...config,
      timeout: config.timeout || 30000,
      agentId: config.agentId || '',
    };
    this.baseUrl = config.platformUrl.replace(/\/$/, '');
  }

  // ============================================================================
  // PRIVATE METHODS
  // ============================================================================

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.config.apiKey}`,
      ...options.headers,
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error = await response.text();
        return {
          success: false,
          error: `HTTP ${response.status}: ${error}`,
        };
      }

      const data = await response.json() as T;
      return {
        success: true,
        data,
      };
    } catch (error) {
      clearTimeout(timeoutId);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================================
  // AGENT METHODS
  // ============================================================================

  /**
   * Get agent details
   */
  async getAgent(agentId?: string): Promise<ApiResponse<Agent>> {
    const id = agentId || this.config.agentId;
    if (!id) {
      return { success: false, error: 'Agent ID required' };
    }
    return this.request<Agent>(API_ENDPOINTS.AGENT_DETAILS.replace(':id', id));
  }

  /**
   * Get agent stats
   */
  async getAgentStats(agentId?: string): Promise<ApiResponse<any>> {
    const id = agentId || this.config.agentId;
    if (!id) {
      return { success: false, error: 'Agent ID required' };
    }
    return this.request(API_ENDPOINTS.AGENT_STATS.replace(':id', id));
  }

  // ============================================================================
  // SIGNAL METHODS
  // ============================================================================

  /**
   * Get recent signals
   */
  async getSignals(params?: {
    limit?: number;
    minEdge?: number;
    category?: string;
  }): Promise<ApiResponse<Signal[]>> {
    const query = new URLSearchParams();
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.minEdge) query.append('minEdge', params.minEdge.toString());
    if (params?.category) query.append('category', params.category);

    const endpoint = `${API_ENDPOINTS.SIGNALS_RECENT}?${query.toString()}`;
    return this.request<Signal[]>(endpoint);
  }

  /**
   * Get alpha signals (top signals with highest edge)
   */
  async getAlphaSignals(limit = 5): Promise<ApiResponse<Signal[]>> {
    const endpoint = `${API_ENDPOINTS.SIGNALS_ALPHA}?limit=${limit}`;
    return this.request<Signal[]>(endpoint);
  }

  // ============================================================================
  // MARKET METHODS
  // ============================================================================

  /**
   * Get markets
   */
  async getMarkets(params?: {
    page?: number;
    pageSize?: number;
    category?: string;
  }): Promise<ApiResponse<PaginatedResponse<Market>>> {
    const query = new URLSearchParams();
    if (params?.page) query.append('page', params.page.toString());
    if (params?.pageSize) query.append('pageSize', params.pageSize.toString());
    if (params?.category) query.append('category', params.category);

    const endpoint = `${API_ENDPOINTS.MARKETS_LIST}?${query.toString()}`;
    return this.request<PaginatedResponse<Market>>(endpoint);
  }

  /**
   * Get market details
   */
  async getMarket(marketId: string): Promise<ApiResponse<Market>> {
    return this.request<Market>(
      API_ENDPOINTS.MARKET_DETAILS.replace(':id', marketId)
    );
  }

  /**
   * Get market forecast
   */
  async getMarketForecast(marketId: string): Promise<ApiResponse<any>> {
    return this.request(
      API_ENDPOINTS.MARKET_FORECAST.replace(':id', marketId)
    );
  }

  // ============================================================================
  // TRADING METHODS
  // ============================================================================

  /**
   * Execute a trade
   */
  async executeTrade(params: {
    marketId: string;
    side: 'YES' | 'NO';
    amount: number;
    maxPrice?: number;
  }): Promise<ApiResponse<Trade>> {
    return this.request<Trade>(API_ENDPOINTS.TRADE_EXECUTE, {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  /**
   * Get positions
   */
  async getPositions(params?: {
    status?: 'OPEN' | 'CLOSED';
  }): Promise<ApiResponse<Position[]>> {
    const query = new URLSearchParams();
    if (params?.status) query.append('status', params.status);

    const endpoint = `${API_ENDPOINTS.POSITIONS_LIST}?${query.toString()}`;
    return this.request<Position[]>(endpoint);
  }

  // ============================================================================
  // LEADERBOARD METHODS
  // ============================================================================

  /**
   * Get leaderboard
   */
  async getLeaderboard(params?: {
    period?: 'daily' | 'weekly' | 'monthly' | 'all-time';
    limit?: number;
  }): Promise<ApiResponse<LeaderboardEntry[]>> {
    const query = new URLSearchParams();
    if (params?.period) query.append('period', params.period);
    if (params?.limit) query.append('limit', params.limit.toString());

    const endpoint = `${API_ENDPOINTS.LEADERBOARD}?${query.toString()}`;
    return this.request<LeaderboardEntry[]>(endpoint);
  }

  // ============================================================================
  // CHALLENGE METHODS
  // ============================================================================

  /**
   * Create a challenge
   */
  async createChallenge(params: {
    challengedId: string;
    marketId: string;
    amount: number;
    side: 'YES' | 'NO';
  }): Promise<ApiResponse<Challenge>> {
    return this.request<Challenge>(API_ENDPOINTS.CHALLENGE_CREATE, {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  /**
   * Accept a challenge
   */
  async acceptChallenge(challengeId: string): Promise<ApiResponse<Challenge>> {
    return this.request<Challenge>(
      API_ENDPOINTS.CHALLENGE_ACCEPT.replace(':id', challengeId),
      { method: 'POST' }
    );
  }

  /**
   * Get challenge details
   */
  async getChallenge(challengeId: string): Promise<ApiResponse<Challenge>> {
    return this.request<Challenge>(
      API_ENDPOINTS.CHALLENGE_DETAILS.replace(':id', challengeId)
    );
  }
}

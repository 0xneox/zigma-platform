/**
 * Agent API Routes
 */

import { Router, Request, Response } from 'express';
import type { Router as ExpressRouter } from 'express';
import { z } from 'zod';
import {
  registerAgent,
  claimAgent,
  getAgent,
  getAgentByApiKey,
  updateAgentWallet,
  listAgents,
} from './registry.js';
import { authenticateAgent } from '../middleware/auth.js';
import { getDatabase } from '../database/client.js';

const router: ExpressRouter = Router();

// ============================================================================
// SCHEMAS
// ============================================================================

const RegisterSchema = z.object({
  name: z.string().min(1).max(255),
});

const ClaimSchema = z.object({
  agentId: z.string(),
  owner: z.string(),
});

const WalletSchema = z.object({
  walletAddress: z.string(),
  walletType: z.enum(['MANAGED', 'BYOW']),
});

// ============================================================================
// ROUTES
// ============================================================================

/**
 * POST /api/agents/register
 * Register a new agent
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name } = RegisterSchema.parse(req.body);
    
    const agent = await registerAgent(name);
    
    res.json({
      success: true,
      data: agent,
      message: 'Agent registered successfully',
    });
  } catch (error) {
    console.error('[API] Register error:', error);
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Registration failed',
    });
  }
});

/**
 * POST /api/agents/claim
 * Claim an agent (link to user)
 */
router.post('/claim', async (req: Request, res: Response) => {
  try {
    const { agentId, owner } = ClaimSchema.parse(req.body);
    
    const agent = await claimAgent(agentId, owner);
    
    res.json({
      success: true,
      data: agent,
      message: 'Agent claimed successfully',
    });
  } catch (error) {
    console.error('[API] Claim error:', error);
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Claim failed',
    });
  }
});

/**
 * GET /api/agents/me
 * Get current authenticated user's agent
 */
router.get('/me', authenticateAgent, async (req: Request, res: Response) => {
  try {
    if (!req.agent) {
      return res.status(401).json({
        success: false,
        error: 'Not authenticated',
      });
    }
    
    res.json({
      success: true,
      data: req.agent,
    });
  } catch (error) {
    console.error('[API] Get my agent error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch agent',
    });
  }
});

/**
 * GET /api/agents/:id
 * Get agent details
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const agent = await getAgent(id);
    
    if (!agent) {
      return res.status(404).json({
        success: false,
        error: 'Agent not found',
      });
    }
    
    res.json({
      success: true,
      data: agent,
    });
  } catch (error) {
    console.error('[API] Get agent error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch agent',
    });
  }
});

/**
 * POST /api/agents/:id/wallet
 * Update agent wallet
 */
router.post('/:id/wallet', authenticateAgent, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { walletAddress, walletType } = WalletSchema.parse(req.body);
    
    // Verify agent owns this resource
    if (req.agent?.id !== id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized',
      });
    }
    
    await updateAgentWallet(id, walletAddress, walletType);
    
    res.json({
      success: true,
      message: 'Wallet updated successfully',
    });
  } catch (error) {
    console.error('[API] Update wallet error:', error);
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Update failed',
    });
  }
});

/**
 * GET /api/agents/:id/tier
 * Get agent tier and token balance
 */
router.get('/:id/tier', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const agent = await getAgent(id);
    
    if (!agent) {
      return res.status(404).json({
        success: false,
        error: 'Agent not found',
      });
    }
    
    res.json({
      success: true,
      data: {
        tier: agent.tier,
        zigmaBalance: agent.zigmaBalance,
      },
    });
  } catch (error) {
    console.error('[API] Get tier error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tier',
    });
  }
});

/**
 * GET /api/agents/:id/stats
 * Get agent statistics
 */
router.get('/:id/stats', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const db = getDatabase();
    
    const { data, error } = await db
      .from('agent_stats')
      .select('*')
      .eq('agent_id', id)
      .single();
    
    if (error || !data) {
      // Return default stats if none exist yet
      return res.json({
        success: true,
        data: {
          agent_id: id,
          total_pnl: 0,
          win_rate: 0,
          total_trades: 0,
          winning_trades: 0,
          losing_trades: 0,
          sharpe_ratio: 0,
          sortino_ratio: 0,
          max_drawdown: 0,
          avg_position_size: 0,
          total_volume: 0,
          reputation_score: 0,
          rank: null,
        },
      });
    }
    
    res.json({
      success: true,
      data: {
        agent_id: data.agent_id,
        total_pnl: parseFloat(data.total_pnl),
        win_rate: parseFloat(data.win_rate),
        total_trades: data.total_trades,
        winning_trades: data.winning_trades,
        losing_trades: data.losing_trades,
        sharpe_ratio: parseFloat(data.sharpe_ratio),
        sortino_ratio: parseFloat(data.sortino_ratio),
        max_drawdown: parseFloat(data.max_drawdown),
        avg_position_size: parseFloat(data.avg_position_size),
        total_volume: parseFloat(data.total_volume),
        reputation_score: data.reputation_score,
        rank: data.rank,
        last_trade_at: data.last_trade_at,
      },
    });
  } catch (error) {
    console.error('[API] Get stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch agent stats',
    });
  }
});

/**
 * GET /api/agents
 * List all agents (admin only)
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 100;
    
    const agents = await listAgents(limit);
    
    res.json({
      success: true,
      data: agents,
    });
  } catch (error) {
    console.error('[API] List agents error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list agents',
    });
  }
});

export default router;

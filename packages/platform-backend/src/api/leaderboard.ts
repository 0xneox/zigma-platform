/**
 * Leaderboard API Routes
 */

import { Router, Request, Response } from 'express';
import type { Router as ExpressRouter } from 'express';
import { getDatabase } from '../database/client.js';

const router: ExpressRouter = Router();

/**
 * GET /api/leaderboard
 * Get agent leaderboard
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const period = (req.query.period as string) || 'all-time';
    const limit = parseInt(req.query.limit as string) || 100;
    
    const db = getDatabase();
    
    const { data, error } = await db
      .from('agent_stats')
      .select(`
        agent_id,
        agents!inner(name, wallet_address, tier),
        total_pnl,
        win_rate,
        total_trades,
        winning_trades,
        losing_trades,
        sharpe_ratio,
        sortino_ratio,
        reputation_score,
        rank,
        last_trade_at
      `)
      .order('rank', { ascending: true })
      .limit(limit);
    
    if (error) {
      throw error;
    }
    
    res.json({
      success: true,
      data: data || [],
      period,
    });
  } catch (error) {
    console.error('[API] Leaderboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leaderboard',
    });
  }
});

/**
 * GET /api/leaderboard/category/:category
 * Get leaderboard by category
 */
router.get('/category/:category', async (req: Request, res: Response) => {
  try {
    const { category } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;
    
    const db = getDatabase();
    
    // For now, return all agents
    // TODO: Filter by category when we track category-specific stats
    const { data, error } = await db
      .from('agent_stats')
      .select(`
        agent_id,
        agents!inner(name, wallet_address, tier),
        total_pnl,
        win_rate,
        total_trades,
        reputation_score,
        rank
      `)
      .order('rank', { ascending: true })
      .limit(limit);
    
    if (error) {
      throw error;
    }
    
    res.json({
      success: true,
      data: data || [],
      category,
    });
  } catch (error) {
    console.error('[API] Category leaderboard error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch category leaderboard',
    });
  }
});

export default router;

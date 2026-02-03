/**
 * Signals API Routes
 * Fetches signals from Zigmav2 Oracle and serves them to agents
 */

import { Router, Request, Response } from 'express';
import type { Router as ExpressRouter } from 'express';
import config from '../config.js';

const router: ExpressRouter = Router();

/**
 * GET /api/signals
 * Fetch current signals from Zigmav2 Oracle
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    console.log('[Signals] Fetching signals from oracle:', config.ZIGMA_API_URL);
    
    const response = await fetch(`${config.ZIGMA_API_URL}/api/v1/signals`, {
      headers: {
        'x-api-key': config.ZIGMA_API_KEY,
      },
    });
    
    if (!response.ok) {
      throw new Error(`Oracle returned ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json() as any[];
    const signals = Array.isArray(data) ? data : [];
    
    console.log(`[Signals] ✅ Fetched ${signals.length} signals from oracle`);
    
    res.json({
      success: true,
      data: signals,
      metadata: {
        source: 'zigmav2-oracle',
        timestamp: new Date().toISOString(),
        count: signals.length,
      },
    });
  } catch (error) {
    console.error('[Signals] ❌ Failed to fetch signals:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch signals',
      metadata: {
        source: 'zigmav2-oracle',
        timestamp: new Date().toISOString(),
      },
    });
  }
});

/**
 * GET /api/signals/:marketId
 * Get signal for specific market
 */
router.get('/:marketId', async (req: Request, res: Response) => {
  try {
    const { marketId } = req.params;
    
    console.log('[Signals] Fetching signal for market:', marketId);
    
    const response = await fetch(`${config.ZIGMA_API_URL}/api/v1/signals`, {
      headers: {
        'x-api-key': config.ZIGMA_API_KEY,
      },
    });
    
    if (!response.ok) {
      throw new Error(`Oracle returned ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json() as any[];
    const signals = Array.isArray(data) ? data : [];
    const signal = signals.find((s: any) => s.marketId === marketId);
    
    if (!signal) {
      return res.status(404).json({
        success: false,
        error: 'Signal not found for this market',
      });
    }
    
    console.log(`[Signals] ✅ Found signal for market ${marketId}`);
    
    res.json({
      success: true,
      data: signal,
      metadata: {
        source: 'zigmav2-oracle',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('[Signals] ❌ Failed to fetch signal:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch signal',
    });
  }
});

export default router;

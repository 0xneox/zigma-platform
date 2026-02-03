/**
 * Activity API Routes
 * Real-time agent trading activity
 */

import { Router, Request, Response } from 'express';
import type { Router as ExpressRouter } from 'express';

const router: ExpressRouter = Router();

// In-memory activity store (replace with database in production)
interface TradeActivity {
  id: string;
  agent: string;
  action: 'bought' | 'sold';
  side: 'YES' | 'NO';
  amount: number;
  market: string;
  skill?: string;
  timestamp: string;
}

const activities: TradeActivity[] = [];
const MAX_ACTIVITIES = 1000;

/**
 * GET /api/activity/recent
 * Get recent trading activity
 */
router.get('/recent', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const recentActivities = activities.slice(0, Math.min(limit, activities.length));
    
    res.json({
      success: true,
      activities: recentActivities,
      total: activities.length,
    });
  } catch (error) {
    console.error('[Activity API] Error fetching recent activity:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch activity',
    });
  }
});

/**
 * POST /api/activity
 * Add new activity (internal use)
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const activity: TradeActivity = {
      id: `activity_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      agent: req.body.agent,
      action: req.body.action,
      side: req.body.side,
      amount: req.body.amount,
      market: req.body.market,
      skill: req.body.skill,
      timestamp: new Date().toISOString(),
    };
    
    // Add to beginning of array
    activities.unshift(activity);
    
    // Keep only MAX_ACTIVITIES
    if (activities.length > MAX_ACTIVITIES) {
      activities.splice(MAX_ACTIVITIES);
    }
    
    // Broadcast to WebSocket clients
    broadcastActivity(activity);
    
    res.json({
      success: true,
      activity,
    });
  } catch (error) {
    console.error('[Activity API] Error adding activity:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add activity',
    });
  }
});

/**
 * Broadcast activity to WebSocket clients
 */
function broadcastActivity(activity: TradeActivity) {
  // This will be called by WebSocket handler
  // For now, just log
  console.log('[Activity] New activity:', activity);
}

// Export for use in other modules
export { activities, TradeActivity };
export default router;

/**
 * Wallet API Routes
 */

import { Router, Request, Response } from 'express';
import type { Router as ExpressRouter } from 'express';
import { z } from 'zod';
import {
  createPlatformWallet,
  getWalletBalance,
  isValidAddress,
  isValidPrivateKey,
} from './polygon.js';
import { updateAgentWallet } from '../agents/registry.js';
import { authenticateAgent } from '../middleware/auth.js';
import { checkAndUpdateTier } from '../token-gating/tier-calculator.js';
import { updateAgentTier } from './solana-balance.js';

const router: ExpressRouter = Router();

// ============================================================================
// SCHEMAS
// ============================================================================

const CreateWalletSchema = z.object({
  type: z.enum(['MANAGED', 'BYOW']),
  privateKey: z.string().optional(), // Required for BYOW
  solanaWallet: z.string().optional(), // For $ZIGMA balance checks
});

// ============================================================================
// ROUTES
// ============================================================================

/**
 * POST /api/wallets/create
 * Create wallet for agent (platform-managed or BYOW)
 */
router.post('/create', authenticateAgent, async (req: Request, res: Response) => {
  try {
    const { type, privateKey, solanaWallet } = CreateWalletSchema.parse(req.body);
    const agent = req.agent!;
    
    let walletAddress: string;
    
    if (type === 'MANAGED') {
      // Create platform-managed wallet
      const wallet = createPlatformWallet();
      walletAddress = wallet.address;
      
      // Store encrypted private key in database
      await updateAgentWallet(agent.id, walletAddress, 'MANAGED');
      
      console.log(`[Wallet] Created platform-managed wallet for ${agent.id}`);
    } else {
      // BYOW - validate and store
      if (!privateKey) {
        return res.status(400).json({
          success: false,
          error: 'Private key required for BYOW',
        });
      }
      
      if (!isValidPrivateKey(privateKey)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid private key',
        });
      }
      
      // Derive address from private key
      const { Wallet } = await import('ethers');
      const wallet = new Wallet(privateKey);
      walletAddress = wallet.address;
      
      await updateAgentWallet(agent.id, walletAddress, 'BYOW');
      
      console.log(`[Wallet] Registered BYOW wallet for ${agent.id}`);
    }
    
    // Check and update tier if Solana wallet provided
    let tierInfo = { tier: agent.tier, balance: agent.zigmaBalance };
    if (solanaWallet) {
      tierInfo = await updateAgentTier(agent.id, solanaWallet);
    }
    
    res.json({
      success: true,
      data: {
        walletAddress,
        walletType: type,
        tier: tierInfo.tier,
        zigmaBalance: tierInfo.balance,
      },
      message: 'Wallet created successfully',
    });
  } catch (error) {
    console.error('[API] Create wallet error:', error);
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Wallet creation failed',
    });
  }
});

/**
 * GET /api/wallets/balance
 * Get wallet balance
 */
router.get('/balance', authenticateAgent, async (req: Request, res: Response) => {
  try {
    const agent = req.agent!;
    
    if (!agent.walletAddress) {
      return res.status(404).json({
        success: false,
        error: 'No wallet configured',
      });
    }
    
    // Get MATIC balance
    const maticBalance = await getWalletBalance(agent.walletAddress);
    
    // Get USDC balance (Polygon USDC address)
    const usdcAddress = '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174';
    const usdcBalance = await getWalletBalance(agent.walletAddress, usdcAddress);
    
    res.json({
      success: true,
      data: {
        address: agent.walletAddress,
        matic: maticBalance,
        usdc: usdcBalance,
      },
    });
  } catch (error) {
    console.error('[API] Get balance error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch balance',
    });
  }
});

/**
 * POST /api/wallets/update-tier
 * Update tier based on Solana wallet $ZIGMA balance
 */
router.post('/update-tier', authenticateAgent, async (req: Request, res: Response) => {
  try {
    const { solanaWallet } = z.object({ solanaWallet: z.string() }).parse(req.body);
    const agent = req.agent!;
    
    const tierInfo = await updateAgentTier(agent.id, solanaWallet);
    
    res.json({
      success: true,
      data: {
        tier: tierInfo.tier,
        zigmaBalance: tierInfo.balance,
      },
      message: 'Tier updated successfully',
    });
  } catch (error) {
    console.error('[API] Update tier error:', error);
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Tier update failed',
    });
  }
});

export default router;

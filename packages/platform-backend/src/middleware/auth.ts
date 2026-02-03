/**
 * Authentication Middleware
 */

import { Request, Response, NextFunction } from 'express';
import type { Agent } from '@zigma/shared';
import { getAgentByApiKey } from '../agents/registry.js';
import { validateMagicToken } from '../lib/magic.js';
import { getOrCreateAgentForUser } from '../agents/auto-register.js';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      agent?: Agent;
      user?: {
        publicAddress: string;
        email?: string;
        issuer?: string;
      };
    }
  }
}

/**
 * Authenticate agent by API key OR Magic.link token
 */
export async function authenticateAgent(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: 'Missing or invalid authorization header',
      });
      return;
    }
    
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    // Try API key first (starts with 'zgm_')
    if (token.startsWith('zgm_')) {
      const agent = await getAgentByApiKey(token);
      
      if (!agent) {
        res.status(401).json({
          success: false,
          error: 'Invalid API key',
        });
        return;
      }
      
      req.agent = agent;
      next();
      return;
    }
    
    // Try Magic.link DID token
    const magicResult = await validateMagicToken(token);
    
    if (!magicResult.valid || !magicResult.metadata || !magicResult.metadata.publicAddress) {
      res.status(401).json({
        success: false,
        error: magicResult.error || 'Invalid authentication token',
      });
      return;
    }
    
    // Get or create agent for this user
    const agent = await getOrCreateAgentForUser(
      magicResult.metadata.publicAddress,
      magicResult.metadata.issuer ?? undefined
    );
    
    req.agent = agent;
    req.user = {
      publicAddress: magicResult.metadata.publicAddress,
      email: magicResult.metadata.email ?? undefined,
      issuer: magicResult.metadata.issuer ?? undefined,
    };
    
    next();
  } catch (error) {
    console.error('[Auth] Authentication error:', error);
    res.status(500).json({
      success: false,
      error: 'Authentication failed',
    });
  }
}

/**
 * Optional authentication (doesn't fail if no auth)
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const apiKey = authHeader.substring(7);
      const agent = await getAgentByApiKey(apiKey);
      
      if (agent) {
        req.agent = agent;
      }
    }
    
    next();
  } catch (error) {
    // Continue without auth
    next();
  }
}

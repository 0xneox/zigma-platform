/**
 * X402 Payment Protocol Middleware
 * Charges $ZIGMA tokens for API usage
 */

import { Request, Response, NextFunction } from 'express';
import { getDatabase } from '../database/client.js';

// Pricing in $ZIGMA tokens
export const PRICING = {
  SIGNAL_ACCESS: 0.001,      // Per signal fetched
  SKILL_EXECUTION: 0.01,     // Per skill run
  TRADE_EXECUTION: 0.001,    // 0.1% of trade size
  API_CALL: 0.0001,          // Per API call
};

interface X402Request extends Request {
  agent?: any;
  x402Cost?: number;
}

/**
 * Charge for API usage
 */
export async function chargeX402(
  agentId: string,
  amount: number,
  description: string
): Promise<{ success: boolean; newBalance: number; error?: string }> {
  const db = getDatabase();

  try {
    // Get current balance
    const { data: agent, error: fetchError } = await db
      .from('agents')
      .select('zigma_balance')
      .eq('id', agentId)
      .single();

    if (fetchError || !agent) {
      return { success: false, newBalance: 0, error: 'Agent not found' };
    }

    const currentBalance = parseFloat(agent.zigma_balance) || 0;

    // Check sufficient balance
    if (currentBalance < amount) {
      return {
        success: false,
        newBalance: currentBalance,
        error: `Insufficient $ZIGMA balance. Required: ${amount}, Available: ${currentBalance}`,
      };
    }

    // Deduct amount
    const newBalance = currentBalance - amount;

    const { error: updateError } = await db
      .from('agents')
      .update({ zigma_balance: newBalance })
      .eq('id', agentId);

    if (updateError) {
      return { success: false, newBalance: currentBalance, error: 'Failed to update balance' };
    }

    // Record transaction
    await db.from('transactions').insert({
      agent_id: agentId,
      type: 'DEBIT',
      amount: amount,
      description: description,
      timestamp: new Date().toISOString(),
    });

    console.log(`[X402] Charged ${amount} $ZIGMA to ${agentId}: ${description}`);

    return { success: true, newBalance };
  } catch (error) {
    console.error('[X402] Charge error:', error);
    return { success: false, newBalance: 0, error: 'Payment processing failed' };
  }
}

/**
 * Middleware to charge for API calls
 */
export function x402Middleware(cost: number, description: string) {
  return async (req: X402Request, res: Response, next: NextFunction) => {
    const agent = req.agent;

    if (!agent) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    // Charge for API usage
    const result = await chargeX402(agent.id, cost, description);

    if (!result.success) {
      return res.status(402).json({
        success: false,
        error: result.error,
        code: 'INSUFFICIENT_BALANCE',
        required: cost,
        balance: result.newBalance,
      });
    }

    // Store cost in request for logging
    req.x402Cost = cost;

    // Add balance to response headers
    res.setHeader('X-Zigma-Balance', result.newBalance.toString());
    res.setHeader('X-Zigma-Charged', cost.toString());

    next();
  };
}

/**
 * Charge for skill execution
 */
export async function chargeSkillExecution(
  agentId: string,
  skillId: string
): Promise<{ success: boolean; error?: string }> {
  const result = await chargeX402(
    agentId,
    PRICING.SKILL_EXECUTION,
    `Skill execution: ${skillId}`
  );
  return { success: result.success, error: result.error };
}

/**
 * Charge for trade execution
 */
export async function chargeTradeExecution(
  agentId: string,
  tradeSize: number
): Promise<{ success: boolean; error?: string }> {
  const fee = tradeSize * PRICING.TRADE_EXECUTION;
  const result = await chargeX402(
    agentId,
    fee,
    `Trade execution fee (${tradeSize} USDC)`
  );
  return { success: result.success, error: result.error };
}

/**
 * Refund on failed execution
 */
export async function refundX402(
  agentId: string,
  amount: number,
  reason: string
): Promise<void> {
  const db = getDatabase();

  try {
    // Get current balance
    const { data: agent } = await db
      .from('agents')
      .select('zigma_balance')
      .eq('id', agentId)
      .single();

    if (!agent) return;

    const newBalance = parseFloat(agent.zigma_balance) + amount;

    // Add refund
    await db
      .from('agents')
      .update({ zigma_balance: newBalance })
      .eq('id', agentId);

    // Record transaction
    await db.from('transactions').insert({
      agent_id: agentId,
      type: 'CREDIT',
      amount: amount,
      description: `Refund: ${reason}`,
      timestamp: new Date().toISOString(),
    });

    console.log(`[X402] Refunded ${amount} $ZIGMA to ${agentId}: ${reason}`);
  } catch (error) {
    console.error('[X402] Refund error:', error);
  }
}

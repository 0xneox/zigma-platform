/**
 * Polymarket CLOB Trade Executor
 * Real trade execution on Polymarket
 */

import { ClobClient } from '@polymarket/clob-client';
import { Wallet } from 'ethers';
import { getDatabase } from '../database/client.js';
import { chargeTradeExecution, refundX402 } from '../payments/x402-middleware.js';
import config from '../config.js';

interface TradeParams {
  agentId: string;
  marketId: string;
  side: 'YES' | 'NO';
  amount: number; // USDC amount
  price: number; // 0-1
  skillId?: string;
}

interface TradeResult {
  success: boolean;
  orderId?: string;
  txHash?: string;
  error?: string;
  filled?: number;
}

/**
 * Initialize CLOB client for agent
 */
async function getClobClient(agentId: string): Promise<ClobClient | null> {
  const db = getDatabase();

  try {
    // Get agent's wallet private key
    const { data: agent } = await db
      .from('agents')
      .select('wallet_address, wallet_type, encrypted_key')
      .eq('id', agentId)
      .single();

    if (!agent || !agent.wallet_address) {
      console.error('[CLOB] Agent has no wallet configured');
      return null;
    }

    // For BYOW, we don't store private keys - user must sign externally
    if (agent.wallet_type === 'BYOW') {
      console.error('[CLOB] BYOW not supported for autonomous trading');
      return null;
    }

    // Decrypt private key (platform-managed wallet)
    const privateKey = decryptPrivateKey(agent.encrypted_key);
    
    // Create wallet from private key
    const wallet = new Wallet(privateKey);

    // Initialize CLOB client (cast wallet to any due to ethers version mismatch)
    const client = new ClobClient(
      config.POLYMARKET_CLOB_API || 'https://clob.polymarket.com',
      137, // Polygon mainnet
      wallet as any
    );

    return client;
  } catch (error) {
    console.error('[CLOB] Failed to initialize client:', error);
    return null;
  }
}

/**
 * Execute trade on Polymarket
 */
export async function executeTrade(params: TradeParams): Promise<TradeResult> {
  const { agentId, marketId, side, amount, price, skillId } = params;

  console.log(`[CLOB] Executing trade: ${agentId} ${side} ${amount} USDC @ ${price} on ${marketId}`);

  try {
    // Charge X402 fee
    const feeResult = await chargeTradeExecution(agentId, amount);
    if (!feeResult.success) {
      return {
        success: false,
        error: `Payment failed: ${feeResult.error}`,
      };
    }

    // Get CLOB client
    const client = await getClobClient(agentId);
    if (!client) {
      await refundX402(agentId, amount * 0.001, 'CLOB client initialization failed');
      return {
        success: false,
        error: 'Failed to initialize CLOB client',
      };
    }

    // Get token ID for the market side
    const tokenId = await getTokenId(marketId, side);
    if (!tokenId) {
      await refundX402(agentId, amount * 0.001, 'Invalid market or token ID');
      return {
        success: false,
        error: 'Invalid market or token ID',
      };
    }

    // Calculate shares to buy
    const shares = Math.floor(amount / price);

    // Create order
    const order = await client.createOrder({
      tokenID: tokenId,
      price: price,
      size: shares,
      side: 'BUY' as any, // CLOB client Side type
      feeRateBps: 0,
    });

    // Submit order
    const result = await client.postOrder(order);

    if (!result.success) {
      await refundX402(agentId, amount * 0.001, 'Order submission failed');
      return {
        success: false,
        error: result.error || 'Order submission failed',
      };
    }

    // Record trade in database
    const db = getDatabase();
    await db.from('trades').insert({
      id: `trade-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      agent_id: agentId,
      market_id: marketId,
      action: 'BUY',
      side: side,
      shares: shares,
      price: price,
      cost: amount,
      fee: amount * 0.001,
      timestamp: new Date().toISOString(),
      tx_hash: result.orderID,
      skill_id: skillId,
      status: 'PENDING',
    });

    console.log(`[CLOB] Trade executed: Order ${result.orderID}`);

    return {
      success: true,
      orderId: result.orderID,
      filled: shares,
    };
  } catch (error) {
    console.error('[CLOB] Trade execution error:', error);
    await refundX402(agentId, amount * 0.001, 'Trade execution failed');
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get token ID for market side
 */
async function getTokenId(marketId: string, side: 'YES' | 'NO'): Promise<string | null> {
  try {
    // Fetch market data from Polymarket API
    const response = await fetch(`https://clob.polymarket.com/markets/${marketId}`);
    if (!response.ok) return null;

    const market = await response.json() as any;
    return side === 'YES' ? market.tokens[0].token_id : market.tokens[1].token_id;
  } catch (error) {
    console.error('[CLOB] Failed to fetch token ID:', error);
    return null;
  }
}

/**
 * Check order status
 */
export async function checkOrderStatus(
  agentId: string,
  orderId: string
): Promise<{ filled: boolean; shares?: number }> {
  try {
    const client = await getClobClient(agentId);
    if (!client) return { filled: false };

    const order = await client.getOrder(orderId);
    
    return {
      filled: order.status === 'FILLED',
      shares: order.size_matched ? parseInt(order.size_matched) : 0,
    };
  } catch (error) {
    console.error('[CLOB] Failed to check order status:', error);
    return { filled: false };
  }
}

/**
 * Close position
 */
export async function closePosition(
  agentId: string,
  marketId: string,
  side: 'YES' | 'NO',
  shares: number
): Promise<TradeResult> {
  console.log(`[CLOB] Closing position: ${agentId} ${shares} shares of ${side} on ${marketId}`);

  try {
    const client = await getClobClient(agentId);
    if (!client) {
      return { success: false, error: 'Failed to initialize CLOB client' };
    }

    const tokenId = await getTokenId(marketId, side);
    if (!tokenId) {
      return { success: false, error: 'Invalid market or token ID' };
    }

    // Create sell order at market price
    const order = await client.createOrder({
      tokenID: tokenId,
      price: 0.5, // Market order approximation
      size: shares,
      side: 'SELL' as any, // CLOB client Side type
      feeRateBps: 0,
    });

    const result = await client.postOrder(order);

    if (!result.success) {
      return { success: false, error: 'Failed to close position' };
    }

    console.log(`[CLOB] Position closed: Order ${result.orderID}`);

    return {
      success: true,
      orderId: result.orderID,
    };
  } catch (error) {
    console.error('[CLOB] Close position error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Decrypt private key (implement based on your encryption method)
 */
function decryptPrivateKey(encryptedKey: string): string {
  // TODO: Implement proper decryption
  // For now, assuming keys are stored encrypted with AES-256
  // You should use a proper key management system in production
  const crypto = require('crypto');
  const algorithm = 'aes-256-cbc';
  const key = Buffer.from(config.ENCRYPTION_KEY || '', 'hex');
  const iv = Buffer.alloc(16, 0);
  
  try {
    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    let decrypted = decipher.update(encryptedKey, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('[CLOB] Decryption failed:', error);
    return '';
  }
}

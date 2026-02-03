/**
 * WhatsApp/Telegram Notification System
 * Sends real-time alerts to users
 */

import config from '../config.js';
import { getDatabase } from '../database/client.js';

interface Notification {
  type: 'TRADE_EXECUTED' | 'POSITION_CLOSED' | 'SKILL_EXECUTION' | 'EXECUTION_SUMMARY' | 'BALANCE_LOW';
  message: string;
  data?: any;
}

/**
 * Send notification to agent's owner
 */
export async function sendNotification(
  agentId: string,
  notification: Notification
): Promise<void> {
  const db = getDatabase();

  try {
    // Get agent's notification preferences
    const { data: agent } = await db
      .from('agents')
      .select('owner, metadata')
      .eq('id', agentId)
      .single();

    if (!agent || !agent.metadata) {
      console.log(`[Notifications] No notification config for ${agentId}`);
      return;
    }

    const metadata = agent.metadata as any;
    const { whatsapp, telegram, email } = metadata.notifications || {};

    // Send to all configured channels
    if (whatsapp) {
      await sendWhatsApp(whatsapp, notification);
    }

    if (telegram) {
      await sendTelegram(telegram, notification);
    }

    if (email) {
      await sendEmail(email, notification);
    }

    // Store notification in database
    await db.from('notifications').insert({
      agent_id: agentId,
      type: notification.type,
      message: notification.message,
      data: notification.data,
      timestamp: new Date().toISOString(),
      sent: true,
    });

    console.log(`[Notifications] Sent ${notification.type} to ${agentId}`);
  } catch (error) {
    console.error('[Notifications] Failed to send:', error);
  }
}

/**
 * Send WhatsApp message via Twilio
 */
async function sendWhatsApp(phoneNumber: string, notification: Notification): Promise<void> {
  try {
    const TWILIO_ACCOUNT_SID = config.TWILIO_ACCOUNT_SID;
    const TWILIO_AUTH_TOKEN = config.TWILIO_AUTH_TOKEN;
    const TWILIO_WHATSAPP_NUMBER = config.TWILIO_WHATSAPP_NUMBER;

    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN) {
      console.log('[WhatsApp] Twilio not configured');
      return;
    }

    const message = formatNotificationMessage(notification);

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          From: `whatsapp:${TWILIO_WHATSAPP_NUMBER}`,
          To: `whatsapp:${phoneNumber}`,
          Body: message,
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`WhatsApp API error: ${response.statusText}`);
    }

    console.log(`[WhatsApp] Message sent to ${phoneNumber}`);
  } catch (error) {
    console.error('[WhatsApp] Send error:', error);
  }
}

/**
 * Send Telegram message
 */
async function sendTelegram(chatId: string, notification: Notification): Promise<void> {
  try {
    const TELEGRAM_BOT_TOKEN = config.TELEGRAM_BOT_TOKEN;

    if (!TELEGRAM_BOT_TOKEN) {
      console.log('[Telegram] Bot token not configured');
      return;
    }

    const message = formatNotificationMessage(notification);

    const response = await fetch(
      `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'Markdown',
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Telegram API error: ${response.statusText}`);
    }

    console.log(`[Telegram] Message sent to ${chatId}`);
  } catch (error) {
    console.error('[Telegram] Send error:', error);
  }
}

/**
 * Send email notification
 */
async function sendEmail(email: string, notification: Notification): Promise<void> {
  try {
    // TODO: Implement email sending via SendGrid/AWS SES
    console.log(`[Email] Would send to ${email}: ${notification.message}`);
  } catch (error) {
    console.error('[Email] Send error:', error);
  }
}

/**
 * Format notification message
 */
function formatNotificationMessage(notification: Notification): string {
  const emoji = {
    TRADE_EXECUTED: '💰',
    POSITION_CLOSED: '✅',
    SKILL_EXECUTION: '⚡',
    EXECUTION_SUMMARY: '📊',
    BALANCE_LOW: '⚠️',
  };

  const icon = emoji[notification.type] || '🔔';

  let message = `${icon} *Zigma Alert*\n\n${notification.message}`;

  // Add data details
  if (notification.data) {
    if (notification.data.pnl !== undefined) {
      const pnlSign = notification.data.pnl >= 0 ? '+' : '';
      message += `\n\nPnL: ${pnlSign}$${notification.data.pnl.toFixed(2)}`;
    }

    if (notification.data.marketId) {
      message += `\nMarket: ${notification.data.marketId}`;
    }

    if (notification.data.side) {
      message += `\nSide: ${notification.data.side}`;
    }
  }

  message += `\n\n_Powered by Zigma Platform_`;

  return message;
}

/**
 * Send trade execution notification
 */
export async function notifyTradeExecuted(
  agentId: string,
  trade: {
    marketId: string;
    side: 'YES' | 'NO';
    amount: number;
    price: number;
  }
): Promise<void> {
  await sendNotification(agentId, {
    type: 'TRADE_EXECUTED',
    message: `Trade executed: ${trade.side} @ ${trade.price}`,
    data: trade,
  });
}

/**
 * Send position closed notification
 */
export async function notifyPositionClosed(
  agentId: string,
  position: {
    marketId: string;
    side: 'YES' | 'NO';
    pnl: number;
  }
): Promise<void> {
  await sendNotification(agentId, {
    type: 'POSITION_CLOSED',
    message: `Position closed: ${position.side}`,
    data: position,
  });
}

/**
 * Send low balance warning
 */
export async function notifyLowBalance(
  agentId: string,
  balance: number
): Promise<void> {
  await sendNotification(agentId, {
    type: 'BALANCE_LOW',
    message: `Low $ZIGMA balance: ${balance.toFixed(2)} tokens remaining`,
    data: { balance },
  });
}

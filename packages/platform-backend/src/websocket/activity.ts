/**
 * WebSocket Handler for Live Activity Feed
 */

import WebSocket, { WebSocketServer } from 'ws';
import { Server } from 'http';
import { activities, TradeActivity } from '../api/activity.js';

let wss: WebSocketServer | null = null;
const clients = new Set<WebSocket.WebSocket>();

/**
 * Initialize WebSocket server for activity feed
 */
export function initActivityWebSocket(server: Server) {
  wss = new WebSocketServer({ 
    server,
    path: '/ws/activity'
  });

  wss.on('connection', (ws: WebSocket.WebSocket) => {
    console.log('[WebSocket] New client connected to activity feed');
    clients.add(ws);

    // Send recent activities on connection
    const recentActivities = activities.slice(0, 20);
    ws.send(JSON.stringify({
      type: 'initial',
      activities: recentActivities,
    }));

    ws.on('close', () => {
      console.log('[WebSocket] Client disconnected from activity feed');
      clients.delete(ws);
    });

    ws.on('error', (error: Error) => {
      console.error('[WebSocket] Error:', error);
      clients.delete(ws);
    });
  });

  console.log('[WebSocket] Activity feed initialized at /ws/activity');
}

/**
 * Broadcast new activity to all connected clients
 */
export function broadcastActivity(activity: TradeActivity) {
  const message = JSON.stringify(activity);
  
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
  
  console.log(`[WebSocket] Broadcasted activity to ${clients.size} clients`);
}

/**
 * Get number of connected clients
 */
export function getConnectedClients(): number {
  return clients.size;
}

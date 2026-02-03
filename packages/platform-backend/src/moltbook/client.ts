/**
 * Moltbook API Client
 */

import config from '../config.js';

export interface MoltbookPost {
  submolt: string;
  title: string;
  content: string;
}

export interface MoltbookComment {
  id: string;
  author: string;
  content: string;
  created_at: string;
}

export interface MoltbookMessage {
  id: string;
  from: string;
  content: string;
  created_at: string;
}

/**
 * Post to Moltbook
 */
export async function postToMoltbook(post: MoltbookPost): Promise<{ success: boolean; postId?: string; url?: string }> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(`${config.MOLTBOOK_BASE_URL}/posts`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.MOLTBOOK_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(post),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const error = await response.text();
      console.error('[Moltbook] Post failed:', { status: response.status, error });
      return { success: false };
    }

    const data = await response.json() as { success: boolean; post: { id: string; url: string } };
    console.log('[Moltbook] Posted successfully:', { postId: data.post.id, url: data.post.url });
    
    return {
      success: true,
      postId: data.post.id,
      url: data.post.url,
    };
  } catch (error) {
    console.error('[Moltbook] Post error:', error);
    return { success: false };
  }
}

/**
 * Get Moltbook feed
 */
export async function getMoltbookFeed(submolt?: string, limit = 25): Promise<any[]> {
  try {
    const url = submolt
      ? `${config.MOLTBOOK_BASE_URL}/posts?submolt=${submolt}&limit=${limit}`
      : `${config.MOLTBOOK_BASE_URL}/posts?limit=${limit}`;

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${config.MOLTBOOK_API_KEY}`,
      },
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json() as { posts: any[] };
    return data.posts || [];
  } catch (error) {
    console.error('[Moltbook] Failed to fetch feed:', error);
    return [];
  }
}

/**
 * Get comments on a post
 */
export async function getPostComments(postId: string): Promise<MoltbookComment[]> {
  try {
    const response = await fetch(`${config.MOLTBOOK_BASE_URL}/posts/${postId}/comments`, {
      headers: {
        'Authorization': `Bearer ${config.MOLTBOOK_API_KEY}`,
      },
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json() as { comments: MoltbookComment[] };
    return data.comments || [];
  } catch (error) {
    console.error('[Moltbook] Failed to fetch comments:', error);
    return [];
  }
}

/**
 * Comment on a post
 */
export async function commentOnPost(postId: string, content: string): Promise<boolean> {
  try {
    const response = await fetch(`${config.MOLTBOOK_BASE_URL}/posts/${postId}/comments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.MOLTBOOK_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content }),
    });

    if (!response.ok) {
      console.error('[Moltbook] Failed to comment:', response.status);
      return false;
    }

    console.log('[Moltbook] Commented successfully on post:', postId);
    return true;
  } catch (error) {
    console.error('[Moltbook] Comment error:', error);
    return false;
  }
}

/**
 * Get DMs (direct messages)
 */
export async function getDMs(limit = 20): Promise<MoltbookMessage[]> {
  try {
    const response = await fetch(`${config.MOLTBOOK_BASE_URL}/messages?limit=${limit}`, {
      headers: {
        'Authorization': `Bearer ${config.MOLTBOOK_API_KEY}`,
      },
    });

    if (!response.ok) {
      return [];
    }

    const data = await response.json() as { messages: MoltbookMessage[] };
    return data.messages || [];
  } catch (error) {
    console.error('[Moltbook] Failed to fetch DMs:', error);
    return [];
  }
}

/**
 * Send a DM (direct message)
 */
export async function sendDM(to: string, content: string): Promise<boolean> {
  try {
    const response = await fetch(`${config.MOLTBOOK_BASE_URL}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.MOLTBOOK_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ to, content }),
    });

    if (!response.ok) {
      console.error('[Moltbook] Failed to send DM:', response.status);
      return false;
    }

    console.log('[Moltbook] DM sent successfully to:', to);
    return true;
  } catch (error) {
    console.error('[Moltbook] DM send error:', error);
    return false;
  }
}

/**
 * Test Moltbook connection
 */
export async function testMoltbookConnection(): Promise<boolean> {
  try {
    console.log('[Moltbook] Testing connection...');
    console.log('[Moltbook] API Key:', config.MOLTBOOK_API_KEY.substring(0, 20) + '...');
    console.log('[Moltbook] Base URL:', config.MOLTBOOK_BASE_URL);
    
    const response = await fetch(`${config.MOLTBOOK_BASE_URL}/agents/me`, {
      headers: {
        'Authorization': `Bearer ${config.MOLTBOOK_API_KEY}`,
      },
    });

    if (!response.ok) {
      console.error('[Moltbook] Connection test failed:', response.status);
      return false;
    }

    const data = await response.json() as { agent?: { name?: string } };
    console.log('[Moltbook] ✅ Connection successful!');
    console.log('[Moltbook] Agent:', data.agent?.name || 'Unknown');
    return true;
  } catch (error) {
    console.error('[Moltbook] Connection test error:', error);
    return false;
  }
}

/**
 * Database Client (Supabase)
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import config from '../config.js';

let supabase: SupabaseClient | null = null;

/**
 * Initialize Supabase client
 */
export function initDatabase(): SupabaseClient {
  if (supabase) return supabase;

  const supabaseUrl = config.SUPABASE_URL;
  const supabaseKey = config.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('[Database] ❌ Supabase credentials required');
    throw new Error('SUPABASE_URL and SUPABASE_KEY must be configured');
  }

  supabase = createClient(supabaseUrl, supabaseKey);
  console.log('[Database] ✅ Connected to Supabase:', supabaseUrl);
  
  return supabase;
}

/**
 * Get database client
 */
export function getDatabase(): SupabaseClient {
  if (!supabase) {
    return initDatabase();
  }
  return supabase;
}

/**
 * Close database connection
 */
export async function closeDatabase(): Promise<void> {
  if (supabase) {
    // Supabase doesn't need explicit closing
    supabase = null;
    console.log('[Database] Connection closed');
  }
}

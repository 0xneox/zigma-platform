/**
 * Platform Backend Configuration
 */

import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from root .env (two levels up from src/)
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const ConfigSchema = z.object({
  // Server
  PORT: z.string().default('3002'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // Moltbook
  MOLTBOOK_API_KEY: z.string(),
  MOLTBOOK_BASE_URL: z.string().default('https://www.moltbook.com/api/v1'),
  MOLTBOOK_PROFILE_URL: z.string().optional(),
  MOLTBOOK_CLAIM_URL: z.string().optional(),
  
  // Zigma Core API
  ZIGMA_API_URL: z.string().default('https://api.zigma.pro'),
  ZIGMA_API_KEY: z.string(),
  
  // Database
  DATABASE_URL: z.string(),
  SUPABASE_URL: z.string(),
  SUPABASE_KEY: z.string(),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  
  // Blockchain
  SOLANA_RPC_URL: z.string().default('https://api.mainnet-beta.solana.com'),
  ZIGMA_TOKEN_ADDRESS: z.string().optional(),
  POLYGON_RPC_URL: z.string().default('https://polygon-rpc.com'),
  POLYMARKET_CLOB_API: z.string().default('https://clob.polymarket.com'),
  
  // Auth
  JWT_SECRET: z.string(),
  MAGIC_SECRET_KEY: z.string(),
  
  // Forecast API
  X402_ENABLED: z.string().default('false'),
  X402_BASE_USDC_ADDRESS: z.string().optional(),
  
  // Notifications
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_WHATSAPP_NUMBER: z.string().optional(),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  
  // Encryption
  ENCRYPTION_KEY: z.string().optional(),
});

export type Config = z.infer<typeof ConfigSchema>;

let config: Config;

try {
  config = ConfigSchema.parse(process.env);
} catch (error) {
  console.error('❌ Configuration validation failed:');
  if (error instanceof z.ZodError) {
    error.errors.forEach(err => {
      console.error(`  - ${err.path.join('.')}: ${err.message}`);
    });
  }
  process.exit(1);
}

export default config;

export const isDevelopment = config.NODE_ENV === 'development';
export const isProduction = config.NODE_ENV === 'production';
export const isTest = config.NODE_ENV === 'test';

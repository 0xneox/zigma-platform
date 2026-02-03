-- ============================================================================
-- PRODUCTION TABLES - Transactions, Notifications, Encrypted Wallets
-- ============================================================================
-- Execute this in Supabase SQL Editor for production deployment
-- ============================================================================

-- ============================================================================
-- TRANSACTIONS TABLE (X402 Payment Tracking)
-- ============================================================================
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_id VARCHAR(255) REFERENCES agents(id) ON DELETE CASCADE,
  type VARCHAR(20) CHECK (type IN ('DEBIT', 'CREDIT')) NOT NULL,
  amount DECIMAL(20, 8) NOT NULL,
  description TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  metadata JSONB,
  balance_after DECIMAL(20, 8)
);

CREATE INDEX IF NOT EXISTS idx_transactions_agent ON transactions(agent_id);
CREATE INDEX IF NOT EXISTS idx_transactions_timestamp ON transactions(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);

-- ============================================================================
-- NOTIFICATIONS TABLE (WhatsApp/Telegram Alerts)
-- ============================================================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  agent_id VARCHAR(255) REFERENCES agents(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  message TEXT NOT NULL,
  data JSONB,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  sent BOOLEAN DEFAULT FALSE,
  read BOOLEAN DEFAULT FALSE,
  channel VARCHAR(20) CHECK (channel IN ('WHATSAPP', 'TELEGRAM', 'EMAIL', 'PUSH'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_agent ON notifications(agent_id);
CREATE INDEX IF NOT EXISTS idx_notifications_timestamp ON notifications(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_sent ON notifications(sent);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);

-- ============================================================================
-- ADD ENCRYPTED WALLET STORAGE TO AGENTS
-- ============================================================================
ALTER TABLE agents ADD COLUMN IF NOT EXISTS encrypted_key TEXT;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS wallet_created_at TIMESTAMP;

-- ============================================================================
-- ADD NOTIFICATION PREFERENCES TO AGENTS METADATA
-- ============================================================================
-- Notification preferences stored in metadata JSONB:
-- {
--   "notifications": {
--     "whatsapp": "+1234567890",
--     "telegram": "123456789",
--     "email": "user@example.com",
--     "enabled": true
--   }
-- }

-- ============================================================================
-- ADD TRADE STATUS TRACKING
-- ============================================================================
ALTER TABLE trades ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'FILLED', 'CANCELLED', 'FAILED'));
ALTER TABLE trades ADD COLUMN IF NOT EXISTS filled_at TIMESTAMP;
ALTER TABLE trades ADD COLUMN IF NOT EXISTS error_message TEXT;

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================
SELECT 
  'Production tables created successfully!' as message,
  COUNT(*) FILTER (WHERE table_name = 'transactions') as transactions_table,
  COUNT(*) FILTER (WHERE table_name = 'notifications') as notifications_table
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('transactions', 'notifications');

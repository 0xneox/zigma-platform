-- Migration: Add user_id to agents table to link with Supabase auth.users
-- This allows agents to be associated with authenticated users

-- Add user_id column to agents table
ALTER TABLE agents ADD COLUMN IF NOT EXISTS user_id UUID;

-- Create foreign key constraint to auth.users (Supabase auth table)
-- Note: This assumes Supabase auth schema is available
-- If agents table already has data, this will allow NULL user_id initially
ALTER TABLE agents 
  ADD CONSTRAINT fk_agents_user_id 
  FOREIGN KEY (user_id) 
  REFERENCES auth.users(id) 
  ON DELETE SET NULL;

-- Create index for faster lookups by user_id
CREATE INDEX IF NOT EXISTS idx_agents_user_id ON agents(user_id);

-- Optional: Update existing agents to link with users by wallet address
-- This will only work if you have a users table with wallet_address column
-- Uncomment if needed:
-- UPDATE agents a
-- SET user_id = u.id
-- FROM users u
-- WHERE a.wallet_address = u.wallet_address
-- AND a.user_id IS NULL;

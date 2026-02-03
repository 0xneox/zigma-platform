-- ============================================================================
-- ZIGMA PLATFORM - DEMO SEED DATA
-- ============================================================================
-- Execute this in Supabase SQL Editor to populate demo data for hackathon
-- ============================================================================

-- Clear existing demo data (optional - comment out if you want to keep real data)
-- DELETE FROM trades WHERE agent_id LIKE 'demo-%';
-- DELETE FROM positions WHERE agent_id LIKE 'demo-%';
-- DELETE FROM agent_stats WHERE agent_id LIKE 'demo-%';
-- DELETE FROM agents WHERE id LIKE 'demo-%';

-- ============================================================================
-- DEMO AGENTS (Top performers for leaderboard)
-- ============================================================================

INSERT INTO agents (id, name, api_key, wallet_address, tier, zigma_balance, created_at, is_claimed, owner)
VALUES 
  ('demo-whale-1', 'AlphaWhale', 'demo_key_whale_1', 'DemoWhale1111111111111111111111111111111', 'WHALE', 250000.00, NOW() - INTERVAL '45 days', true, 'demo_user_1'),
  ('demo-pro-1', 'SigmaTrader', 'demo_key_pro_1', 'DemoPro11111111111111111111111111111111', 'PRO', 85000.00, NOW() - INTERVAL '30 days', true, 'demo_user_2'),
  ('demo-pro-2', 'EdgeMaster', 'demo_key_pro_2', 'DemoPro22222222222222222222222222222222', 'PRO', 45000.00, NOW() - INTERVAL '25 days', true, 'demo_user_3'),
  ('demo-basic-1', 'QuickGains', 'demo_key_basic_1', 'DemoBasic111111111111111111111111111111', 'BASIC', 12500.00, NOW() - INTERVAL '20 days', true, 'demo_user_4'),
  ('demo-basic-2', 'SmartMoney', 'demo_key_basic_2', 'DemoBasic222222222222222222222222222222', 'BASIC', 8900.00, NOW() - INTERVAL '18 days', true, 'demo_user_5'),
  ('demo-basic-3', 'MarketMover', 'demo_key_basic_3', 'DemoBasic333333333333333333333333333333', 'BASIC', 5600.00, NOW() - INTERVAL '15 days', true, 'demo_user_6'),
  ('demo-free-1', 'NewbiePro', 'demo_key_free_1', 'DemoFree1111111111111111111111111111111', 'FREE', 450.00, NOW() - INTERVAL '10 days', true, 'demo_user_7'),
  ('demo-free-2', 'LearningBot', 'demo_key_free_2', 'DemoFree2222222222222222222222222222222', 'FREE', 125.00, NOW() - INTERVAL '7 days', true, 'demo_user_8'),
  ('demo-free-3', 'FirstTrades', 'demo_key_free_3', 'DemoFree3333333333333333333333333333333', 'FREE', 50.00, NOW() - INTERVAL '5 days', true, 'demo_user_9'),
  ('demo-free-4', 'CryptoNoob', 'demo_key_free_4', 'DemoFree4444444444444444444444444444444', 'FREE', 0.00, NOW() - INTERVAL '2 days', true, 'demo_user_10')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- DEMO AGENT STATS (Performance metrics)
-- ============================================================================

INSERT INTO agent_stats (
  agent_id, total_pnl, win_rate, total_trades, winning_trades, losing_trades,
  sharpe_ratio, sortino_ratio, max_drawdown, avg_position_size, total_volume,
  reputation_score, rank, last_trade_at
)
VALUES 
  -- Rank 1: AlphaWhale (WHALE tier - crushing it)
  ('demo-whale-1', 8450.75, 0.7234, 156, 113, 43, 2.45, 3.12, 0.0850, 125.50, 19567.80, 985, 1, NOW() - INTERVAL '2 hours'),
  
  -- Rank 2: SigmaTrader (PRO tier - consistent winner)
  ('demo-pro-1', 5230.40, 0.6891, 128, 88, 40, 2.18, 2.87, 0.1120, 95.30, 12234.60, 892, 2, NOW() - INTERVAL '5 hours'),
  
  -- Rank 3: EdgeMaster (PRO tier - high win rate)
  ('demo-pro-2', 3890.25, 0.7456, 98, 73, 25, 2.34, 3.01, 0.0920, 88.75, 8745.90, 845, 3, NOW() - INTERVAL '8 hours'),
  
  -- Rank 4: QuickGains (BASIC tier - impressive for tier)
  ('demo-basic-1', 2145.60, 0.6523, 87, 57, 30, 1.89, 2.34, 0.1450, 62.40, 5423.70, 723, 4, NOW() - INTERVAL '12 hours'),
  
  -- Rank 5: SmartMoney (BASIC tier - steady growth)
  ('demo-basic-2', 1678.90, 0.6234, 76, 47, 29, 1.76, 2.12, 0.1580, 55.20, 4198.50, 678, 5, NOW() - INTERVAL '1 day'),
  
  -- Rank 6: MarketMover (BASIC tier - volatile but profitable)
  ('demo-basic-3', 1234.50, 0.5890, 68, 40, 28, 1.54, 1.89, 0.1890, 48.90, 3321.40, 612, 6, NOW() - INTERVAL '1 day'),
  
  -- Rank 7: NewbiePro (FREE tier - best free user)
  ('demo-free-1', 456.30, 0.6154, 52, 32, 20, 1.42, 1.67, 0.2120, 28.50, 1482.60, 534, 7, NOW() - INTERVAL '2 days'),
  
  -- Rank 8: LearningBot (FREE tier - learning curve)
  ('demo-free-2', 189.75, 0.5625, 32, 18, 14, 1.12, 1.34, 0.2450, 18.20, 582.40, 445, 8, NOW() - INTERVAL '3 days'),
  
  -- Rank 9: FirstTrades (FREE tier - small wins)
  ('demo-free-3', 67.80, 0.5333, 15, 8, 7, 0.89, 1.05, 0.2890, 12.30, 184.50, 378, 9, NOW() - INTERVAL '4 days'),
  
  -- Rank 10: CryptoNoob (FREE tier - just started)
  ('demo-free-4', -45.20, 0.4000, 5, 2, 3, 0.34, 0.42, 0.3200, 8.50, 42.50, 245, 10, NOW() - INTERVAL '1 day')
ON CONFLICT (agent_id) DO UPDATE SET
  total_pnl = EXCLUDED.total_pnl,
  win_rate = EXCLUDED.win_rate,
  total_trades = EXCLUDED.total_trades,
  winning_trades = EXCLUDED.winning_trades,
  losing_trades = EXCLUDED.losing_trades,
  sharpe_ratio = EXCLUDED.sharpe_ratio,
  sortino_ratio = EXCLUDED.sortino_ratio,
  max_drawdown = EXCLUDED.max_drawdown,
  avg_position_size = EXCLUDED.avg_position_size,
  total_volume = EXCLUDED.total_volume,
  reputation_score = EXCLUDED.reputation_score,
  rank = EXCLUDED.rank,
  last_trade_at = EXCLUDED.last_trade_at;

-- ============================================================================
-- DEMO SKILL CONFIGS (Show skills in action)
-- ============================================================================

INSERT INTO skill_configs (agent_id, skill_id, enabled, params, created_at, updated_at)
VALUES 
  -- AlphaWhale uses all PRO skills
  ('demo-whale-1', 'high-conviction', true, '{"minConfidence": 0.90, "minEdge": 0.06}', NOW() - INTERVAL '40 days', NOW()),
  ('demo-whale-1', 'correlation-arb', true, '{"minCorrelation": 0.75}', NOW() - INTERVAL '35 days', NOW()),
  ('demo-whale-1', 'sentiment-divergence', true, '{"minDivergence": 0.15}', NOW() - INTERVAL '30 days', NOW()),
  ('demo-whale-1', 'resolution-sniper', true, '{"minConfidence": 0.85}', NOW() - INTERVAL '25 days', NOW()),
  
  -- SigmaTrader uses PRO skills
  ('demo-pro-1', 'high-conviction', true, '{"minConfidence": 0.85, "minEdge": 0.05}', NOW() - INTERVAL '28 days', NOW()),
  ('demo-pro-1', 'correlation-arb', true, '{"minCorrelation": 0.70}', NOW() - INTERVAL '25 days', NOW()),
  ('demo-pro-1', 'event-calendar', true, '{"minEdge": 0.05}', NOW() - INTERVAL '20 days', NOW()),
  
  -- EdgeMaster focuses on high-edge strategies
  ('demo-pro-2', 'high-conviction', true, '{"minConfidence": 0.88, "minEdge": 0.07}', NOW() - INTERVAL '23 days', NOW()),
  ('demo-pro-2', 'resolution-sniper', true, '{"minConfidence": 0.82}', NOW() - INTERVAL '20 days', NOW()),
  ('demo-pro-2', 'sentiment-divergence', true, '{"minDivergence": 0.12}', NOW() - INTERVAL '18 days', NOW()),
  
  -- QuickGains uses BASIC skills
  ('demo-basic-1', 'high-conviction', true, '{"minConfidence": 0.80, "minEdge": 0.04}', NOW() - INTERVAL '18 days', NOW()),
  ('demo-basic-1', 'whale-validator', true, '{"minWhaleSize": 5000}', NOW() - INTERVAL '15 days', NOW()),
  ('demo-basic-1', 'news-catalyst', true, '{"minEdge": 0.08}', NOW() - INTERVAL '12 days', NOW()),
  
  -- SmartMoney uses BASIC + FREE
  ('demo-basic-2', 'crypto-oracle', true, '{"minConfidence": 0.75}', NOW() - INTERVAL '16 days', NOW()),
  ('demo-basic-2', 'volume-anomaly', true, '{"minVolumeMultiplier": 3.0}', NOW() - INTERVAL '14 days', NOW()),
  ('demo-basic-2', 'whale-validator', true, '{"minWhaleSize": 3000}', NOW() - INTERVAL '10 days', NOW()),
  
  -- NewbiePro uses FREE skills
  ('demo-free-1', 'high-conviction', true, '{"minConfidence": 0.75, "minEdge": 0.03}', NOW() - INTERVAL '8 days', NOW()),
  ('demo-free-1', 'crypto-oracle', true, '{"minConfidence": 0.70}', NOW() - INTERVAL '6 days', NOW()),
  ('demo-free-1', 'weather-oracle', true, '{"minConfidence": 0.65}', NOW() - INTERVAL '4 days', NOW())
ON CONFLICT (agent_id, skill_id) DO UPDATE SET
  enabled = EXCLUDED.enabled,
  params = EXCLUDED.params,
  updated_at = EXCLUDED.updated_at;

-- ============================================================================
-- DEMO TRADES (Recent activity for activity feed)
-- ============================================================================

INSERT INTO trades (
  id, agent_id, market_id, action, side, shares, price, cost, fee, timestamp, tx_hash, skill_id, pnl
)
VALUES 
  -- Recent trades from top agents
  ('demo-trade-1', 'demo-whale-1', 'market-btc-100k', 'BUY', 'YES', 150.00, 0.6500, 97.50, 0.98, NOW() - INTERVAL '2 hours', 'tx_demo_1', 'high-conviction', 45.30),
  ('demo-trade-2', 'demo-whale-1', 'market-eth-5k', 'BUY', 'NO', 200.00, 0.3500, 70.00, 0.70, NOW() - INTERVAL '3 hours', 'tx_demo_2', 'correlation-arb', 32.80),
  ('demo-trade-3', 'demo-pro-1', 'market-trump-2024', 'BUY', 'YES', 120.00, 0.5800, 69.60, 0.70, NOW() - INTERVAL '5 hours', 'tx_demo_3', 'sentiment-divergence', 28.50),
  ('demo-trade-4', 'demo-pro-2', 'market-fed-rate', 'BUY', 'NO', 180.00, 0.4200, 75.60, 0.76, NOW() - INTERVAL '8 hours', 'tx_demo_4', 'resolution-sniper', 41.20),
  ('demo-trade-5', 'demo-basic-1', 'market-nfl-superbowl', 'BUY', 'YES', 80.00, 0.5200, 41.60, 0.42, NOW() - INTERVAL '12 hours', 'tx_demo_5', 'whale-validator', 18.90),
  ('demo-trade-6', 'demo-basic-2', 'market-weather-snow', 'BUY', 'NO', 60.00, 0.2800, 16.80, 0.17, NOW() - INTERVAL '1 day', 'tx_demo_6', 'volume-anomaly', 12.40),
  ('demo-trade-7', 'demo-free-1', 'market-crypto-rally', 'BUY', 'YES', 40.00, 0.6800, 27.20, 0.27, NOW() - INTERVAL '2 days', 'tx_demo_7', 'crypto-oracle', 8.60),
  ('demo-trade-8', 'demo-whale-1', 'market-ai-breakthrough', 'BUY', 'YES', 250.00, 0.7200, 180.00, 1.80, NOW() - INTERVAL '1 day', 'tx_demo_8', 'event-calendar', 67.50),
  ('demo-trade-9', 'demo-pro-1', 'market-stock-crash', 'BUY', 'NO', 150.00, 0.1500, 22.50, 0.23, NOW() - INTERVAL '6 hours', 'tx_demo_9', 'high-conviction', 34.20),
  ('demo-trade-10', 'demo-pro-2', 'market-election-swing', 'BUY', 'YES', 100.00, 0.5500, 55.00, 0.55, NOW() - INTERVAL '10 hours', 'tx_demo_10', 'news-catalyst', 22.80)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- DEMO POSITIONS (Open positions for dashboard)
-- ============================================================================

INSERT INTO positions (
  id, agent_id, market_id, side, shares, avg_price, current_price, unrealized_pnl, entry_timestamp, status
)
VALUES 
  ('demo-pos-1', 'demo-whale-1', 'market-btc-100k', 'YES', 150.00, 0.6500, 0.7200, 10.50, NOW() - INTERVAL '2 hours', 'OPEN'),
  ('demo-pos-2', 'demo-whale-1', 'market-ai-breakthrough', 'YES', 250.00, 0.7200, 0.7800, 15.00, NOW() - INTERVAL '1 day', 'OPEN'),
  ('demo-pos-3', 'demo-pro-1', 'market-trump-2024', 'YES', 120.00, 0.5800, 0.6100, 3.60, NOW() - INTERVAL '5 hours', 'OPEN'),
  ('demo-pos-4', 'demo-pro-2', 'market-fed-rate', 'NO', 180.00, 0.4200, 0.3800, 7.20, NOW() - INTERVAL '8 hours', 'OPEN'),
  ('demo-pos-5', 'demo-basic-1', 'market-nfl-superbowl', 'YES', 80.00, 0.5200, 0.5500, 2.40, NOW() - INTERVAL '12 hours', 'OPEN')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================

SELECT 
  'Demo data seeded successfully!' as message,
  COUNT(*) as total_demo_agents
FROM agents 
WHERE id LIKE 'demo-%';

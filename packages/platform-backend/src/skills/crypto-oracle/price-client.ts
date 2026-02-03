/**
 * Crypto Price Client
 * Fetch real-time crypto prices from CoinGecko
 */

const COINGECKO_API = 'https://api.coingecko.com/api/v3';

interface CoinGeckoPrice {
  [coinId: string]: {
    usd: number;
  };
}

/**
 * Get current price for a single crypto
 */
export async function getCryptoPrice(coinId: string): Promise<number | null> {
  try {
    const response = await fetch(
      `${COINGECKO_API}/simple/price?ids=${coinId}&vs_currencies=usd`
    );
    
    if (!response.ok) {
      console.error(`[CoinGecko] API error: ${response.status}`);
      return null;
    }
    
    const data = await response.json() as CoinGeckoPrice;
    return data[coinId]?.usd || null;
  } catch (error) {
    console.error(`[CoinGecko] Failed to fetch price for ${coinId}:`, error);
    return null;
  }
}

/**
 * Get current prices for multiple cryptos
 */
export async function getCryptoPrices(coinIds: string[]): Promise<Record<string, number>> {
  try {
    const ids = coinIds.join(',');
    const response = await fetch(
      `${COINGECKO_API}/simple/price?ids=${ids}&vs_currencies=usd`
    );
    
    if (!response.ok) {
      console.error(`[CoinGecko] API error: ${response.status}`);
      return {};
    }
    
    const data = await response.json() as CoinGeckoPrice;
    
    const prices: Record<string, number> = {};
    for (const coinId of coinIds) {
      if (data[coinId]?.usd) {
        prices[coinId] = data[coinId].usd;
      }
    }
    
    return prices;
  } catch (error) {
    console.error('[CoinGecko] Failed to fetch prices:', error);
    return {};
  }
}

/**
 * Get price change percentage (24h)
 */
export async function getPriceChange24h(coinId: string): Promise<number | null> {
  try {
    const response = await fetch(
      `${COINGECKO_API}/simple/price?ids=${coinId}&vs_currencies=usd&include_24hr_change=true`
    );
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json() as Record<string, { usd_24h_change?: number }>;
    return data[coinId]?.usd_24h_change || null;
  } catch (error) {
    console.error(`[CoinGecko] Failed to fetch 24h change for ${coinId}:`, error);
    return null;
  }
}

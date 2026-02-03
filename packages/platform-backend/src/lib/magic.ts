/**
 * Magic.link Admin SDK Client
 */

import { Magic } from '@magic-sdk/admin';
import config from '../config.js';

let magicInstance: Magic | null = null;

/**
 * Get Magic.link admin instance
 */
export function getMagic(): Magic {
  if (!magicInstance) {
    magicInstance = new Magic(config.MAGIC_SECRET_KEY);
    console.log('[Magic] ✅ Admin SDK initialized');
  }
  return magicInstance;
}

/**
 * Validate Magic.link DID token
 */
export async function validateMagicToken(didToken: string) {
  try {
    const magic = getMagic();
    magic.token.validate(didToken);
    const metadata = await magic.users.getMetadataByToken(didToken);
    return {
      valid: true,
      metadata,
    };
  } catch (error) {
    console.error('[Magic] Token validation failed:', error);
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Invalid token',
    };
  }
}

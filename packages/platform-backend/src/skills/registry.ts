/**
 * Skill Registry
 * Central registry of all available skills
 */

import type { Skill } from './types.js';
import HIGH_CONVICTION_SKILL from './high-conviction/index.js';
import CRYPTO_ORACLE_SKILL from './crypto-oracle/index.js';
import WEATHER_ORACLE_SKILL from './weather-oracle/index.js';
import WHALE_VALIDATOR_SKILL from './whale-validator/index.js';
import CORRELATION_ARB_SKILL from './correlation-arb/index.js';
import SENTIMENT_DIVERGENCE_SKILL from './sentiment-divergence/index.js';
import NEWS_CATALYST_SKILL from './news-catalyst/index.js';
import VOLUME_ANOMALY_SKILL from './volume-anomaly/index.js';
import RESOLUTION_SNIPER_SKILL from './resolution-sniper/index.js';
import EVENT_CALENDAR_SKILL from './event-calendar/index.js';

// Registry of all skills
const SKILLS: Map<string, Skill> = new Map();

// Register all skills
SKILLS.set(HIGH_CONVICTION_SKILL.metadata.id, HIGH_CONVICTION_SKILL);
SKILLS.set(CRYPTO_ORACLE_SKILL.metadata.id, CRYPTO_ORACLE_SKILL);
SKILLS.set(WEATHER_ORACLE_SKILL.metadata.id, WEATHER_ORACLE_SKILL);
SKILLS.set(WHALE_VALIDATOR_SKILL.metadata.id, WHALE_VALIDATOR_SKILL);
SKILLS.set(CORRELATION_ARB_SKILL.metadata.id, CORRELATION_ARB_SKILL);
SKILLS.set(SENTIMENT_DIVERGENCE_SKILL.metadata.id, SENTIMENT_DIVERGENCE_SKILL);
SKILLS.set(NEWS_CATALYST_SKILL.metadata.id, NEWS_CATALYST_SKILL);
SKILLS.set(VOLUME_ANOMALY_SKILL.metadata.id, VOLUME_ANOMALY_SKILL);
SKILLS.set(RESOLUTION_SNIPER_SKILL.metadata.id, RESOLUTION_SNIPER_SKILL);
SKILLS.set(EVENT_CALENDAR_SKILL.metadata.id, EVENT_CALENDAR_SKILL);

/**
 * Get skill by ID
 */
export function getSkill(skillId: string): Skill | undefined {
  return SKILLS.get(skillId);
}

/**
 * Get all skills
 */
export function getAllSkills(): Skill[] {
  return Array.from(SKILLS.values());
}

/**
 * Get skills by category
 */
export function getSkillsByCategory(category: string): Skill[] {
  return Array.from(SKILLS.values()).filter(
    skill => skill.metadata.category === category
  );
}

/**
 * Get skills by difficulty
 */
export function getSkillsByDifficulty(difficulty: string): Skill[] {
  return Array.from(SKILLS.values()).filter(
    skill => skill.metadata.difficulty === difficulty
  );
}

/**
 * Register a new skill
 */
export function registerSkill(skill: Skill): void {
  SKILLS.set(skill.metadata.id, skill);
  console.log(`[Registry] Registered skill: ${skill.metadata.id}`);
}

/**
 * Skill API Routes
 */

import { Router, Request, Response } from 'express';
import type { Router as ExpressRouter } from 'express';
import { z } from 'zod';
import { getAllSkills, getSkill } from './registry.js';
import { executeSkill, executeSkillsAndTrade } from './engine/executor.js';
import { authenticateAgent } from '../middleware/auth.js';
import { getDatabase } from '../database/client.js';
import type { SkillConfig } from './types.js';
import { x402Middleware, PRICING, chargeSkillExecution } from '../payments/x402-middleware.js';

const router: ExpressRouter = Router();

// ============================================================================
// SCHEMAS
// ============================================================================

const EnableSkillSchema = z.object({
  skillId: z.string(),
  schedule: z.string().optional(),
  params: z.record(z.any()).optional(),
});

const ConfigureSkillSchema = z.object({
  params: z.record(z.any()),
});

// ============================================================================
// ROUTES
// ============================================================================

/**
 * GET /api/skills
 * List all available skills
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const skills = getAllSkills();
    
    const skillList = skills.map(skill => ({
      id: skill.metadata.id,
      name: skill.metadata.name,
      description: skill.metadata.description,
      difficulty: skill.metadata.difficulty,
      category: skill.metadata.category,
      requiredTier: skill.metadata.requiredTier,
      defaultConfig: skill.metadata.defaultConfig,
    }));
    
    res.json({
      success: true,
      data: skillList,
    });
  } catch (error) {
    console.error('[API] List skills error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to list skills',
    });
  }
});

/**
 * GET /api/skills/:id
 * Get skill details
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const skill = getSkill(id);
    if (!skill) {
      return res.status(404).json({
        success: false,
        error: 'Skill not found',
      });
    }
    
    res.json({
      success: true,
      data: {
        id: skill.metadata.id,
        name: skill.metadata.name,
        description: skill.metadata.description,
        difficulty: skill.metadata.difficulty,
        category: skill.metadata.category,
        requiredTier: skill.metadata.requiredTier,
        defaultConfig: skill.metadata.defaultConfig,
      },
    });
  } catch (error) {
    console.error('[API] Get skill error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch skill',
    });
  }
});

/**
 * POST /api/skills/enable
 * Enable a skill for agent
 */
router.post('/enable', authenticateAgent, async (req: Request, res: Response) => {
  try {
    const { skillId, schedule, params } = EnableSkillSchema.parse(req.body);
    const agent = req.agent!;
    
    // Verify skill exists
    const skill = getSkill(skillId);
    if (!skill) {
      return res.status(404).json({
        success: false,
        error: 'Skill not found',
      });
    }
    
    // Check tier requirement
    const tierOrder = ['FREE', 'BASIC', 'PRO', 'WHALE'];
    const agentTierIndex = tierOrder.indexOf(agent.tier);
    const requiredTierIndex = tierOrder.indexOf(skill.metadata.requiredTier);
    
    if (agentTierIndex < requiredTierIndex) {
      return res.status(403).json({
        success: false,
        error: `Skill requires ${skill.metadata.requiredTier} tier or higher`,
      });
    }
    
    // Merge with default config
    const finalParams = {
      ...skill.metadata.defaultConfig,
      ...(params || {}),
    };
    
    // Validate config
    if (!skill.validateConfig(finalParams)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid skill configuration',
      });
    }
    
    // Save to database
    const db = getDatabase();
    const { error } = await db
      .from('skill_configs')
      .upsert({
        agent_id: agent.id,
        skill_id: skillId,
        enabled: true,
        schedule: schedule || '*/15 * * * *', // Default: every 15 min
        params: finalParams,
      }, {
        onConflict: 'agent_id,skill_id',
      });
    
    if (error) {
      throw new Error(`Failed to enable skill: ${error.message}`);
    }
    
    console.log(`[Skills] Enabled ${skillId} for agent ${agent.id}`);
    
    res.json({
      success: true,
      message: 'Skill enabled successfully',
      data: {
        skillId,
        schedule: schedule || '*/15 * * * *',
        params: finalParams,
      },
    });
  } catch (error) {
    console.error('[API] Enable skill error:', error);
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to enable skill',
    });
  }
});

/**
 * POST /api/skills/:id/disable
 * Disable a skill for agent
 */
router.post('/:id/disable', authenticateAgent, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const agent = req.agent!;
    
    const db = getDatabase();
    const { error } = await db
      .from('skill_configs')
      .update({ enabled: false })
      .eq('agent_id', agent.id)
      .eq('skill_id', id);
    
    if (error) {
      throw new Error(`Failed to disable skill: ${error.message}`);
    }
    
    console.log(`[Skills] Disabled ${id} for agent ${agent.id}`);
    
    res.json({
      success: true,
      message: 'Skill disabled successfully',
    });
  } catch (error) {
    console.error('[API] Disable skill error:', error);
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to disable skill',
    });
  }
});

/**
 * POST /api/skills/:id/configure
 * Update skill configuration
 */
router.post('/:id/configure', authenticateAgent, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { params } = ConfigureSkillSchema.parse(req.body);
    const agent = req.agent!;
    
    // Verify skill exists
    const skill = getSkill(id);
    if (!skill) {
      return res.status(404).json({
        success: false,
        error: 'Skill not found',
      });
    }
    
    // Validate config
    if (!skill.validateConfig(params)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid skill configuration',
      });
    }
    
    // Update in database
    const db = getDatabase();
    const { error } = await db
      .from('skill_configs')
      .update({ params })
      .eq('agent_id', agent.id)
      .eq('skill_id', id);
    
    if (error) {
      throw new Error(`Failed to update configuration: ${error.message}`);
    }
    
    console.log(`[Skills] Updated config for ${id}, agent ${agent.id}`);
    
    res.json({
      success: true,
      message: 'Skill configuration updated',
      data: { params },
    });
  } catch (error) {
    console.error('[API] Configure skill error:', error);
    res.status(400).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update configuration',
    });
  }
});

/**
 * GET /api/agents/:id/skills
 * Get agent's enabled skills
 */
router.get('/agents/:id/skills', authenticateAgent, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const agent = req.agent!;
    
    // Verify agent owns this resource
    if (agent.id !== id) {
      return res.status(403).json({
        success: false,
        error: 'Unauthorized',
      });
    }
    
    const db = getDatabase();
    const { data, error } = await db
      .from('skill_configs')
      .select('*')
      .eq('agent_id', id);
    
    if (error) {
      throw new Error(`Failed to fetch skills: ${error.message}`);
    }
    
    const skills = (data || []).map(config => ({
      skillId: config.skill_id,
      enabled: config.enabled,
      schedule: config.schedule,
      params: config.params,
    }));
    
    res.json({
      success: true,
      data: skills,
    });
  } catch (error) {
    console.error('[API] Get agent skills error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch agent skills',
    });
  }
});

/**
 * POST /api/skills/:id/execute
 * Manually execute a skill (for testing)
 */
router.post('/:id/execute', authenticateAgent, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const agent = req.agent!;
    
    // Get skill
    const skill = getSkill(id);
    if (!skill) {
      return res.status(404).json({
        success: false,
        error: 'Skill not found',
      });
    }
    
    // Get config from database
    const db = getDatabase();
    const { data, error } = await db
      .from('skill_configs')
      .select('*')
      .eq('agent_id', agent.id)
      .eq('skill_id', id)
      .single();
    
    if (error || !data) {
      return res.status(404).json({
        success: false,
        error: 'Skill not enabled for this agent',
      });
    }
    
    const skillConfig: SkillConfig = {
      skillId: id,
      agentId: agent.id,
      enabled: data.enabled,
      schedule: data.schedule,
      params: data.params,
    };
    
    // Charge X402 fee for skill execution
    const paymentResult = await chargeSkillExecution(agent.id, id);
    if (!paymentResult.success) {
      return res.status(402).json({
        success: false,
        error: paymentResult.error || 'Insufficient $ZIGMA balance',
        code: 'PAYMENT_REQUIRED',
      });
    }
    
    // Execute skill
    console.log(`[Skills] Manual execution: ${id} for agent ${agent.id}`);
    const result = await executeSkill(skill, skillConfig);
    
    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('[API] Execute skill error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Skill execution failed',
    });
  }
});

export default router;

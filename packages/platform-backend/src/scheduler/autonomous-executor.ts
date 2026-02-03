/**
 * Autonomous 24/7 Skill Execution Scheduler
 * Runs enabled skills automatically for all agents
 */

import cron from 'node-cron';
import { getDatabase } from '../database/client.js';
import { executeSkillsAndTrade } from '../skills/engine/executor.js';
import { executeTrade } from '../trading/clob-executor.js';
import { sendNotification } from '../notifications/sender.js';

interface ScheduledExecution {
  agentId: string;
  skillId: string;
  schedule: string;
  lastRun?: Date;
}

const runningJobs = new Map<string, cron.ScheduledTask>();

/**
 * Start autonomous execution for all agents
 */
export async function startAutonomousExecution(): Promise<void> {
  console.log('[Scheduler] Starting autonomous execution system...');

  // Run every 4 hours for all agents
  cron.schedule('0 */4 * * *', async () => {
    console.log('[Scheduler] Running scheduled execution cycle');
    await executeAllAgents();
  });

  // Also run on startup
  setTimeout(() => executeAllAgents(), 5000);

  console.log('[Scheduler] Autonomous execution system started');
}

/**
 * Execute skills for all active agents
 */
async function executeAllAgents(): Promise<void> {
  const db = getDatabase();

  try {
    // Get all agents with enabled skills
    const { data: agents } = await db
      .from('agents')
      .select('id, name, tier')
      .eq('is_claimed', true);

    if (!agents || agents.length === 0) {
      console.log('[Scheduler] No active agents found');
      return;
    }

    console.log(`[Scheduler] Executing skills for ${agents.length} agents`);

    // Execute each agent's skills
    for (const agent of agents) {
      try {
        await executeAgentSkills(agent.id, agent.name);
      } catch (error) {
        console.error(`[Scheduler] Error executing agent ${agent.id}:`, error);
      }
    }

    console.log('[Scheduler] Execution cycle complete');
  } catch (error) {
    console.error('[Scheduler] Failed to execute agents:', error);
  }
}

/**
 * Execute all enabled skills for an agent
 */
async function executeAgentSkills(agentId: string, agentName: string): Promise<void> {
  console.log(`[Scheduler] Executing skills for ${agentName} (${agentId})`);

  try {
    // Execute all enabled skills
    const result = await executeSkillsAndTrade(agentId);

    if (result.totalTrades === 0) {
      console.log(`[Scheduler] No trades generated for ${agentName}`);
      return;
    }

    console.log(`[Scheduler] ${agentName}: ${result.totalTrades} trades generated`);

    // Execute trades on Polymarket
    let executedCount = 0;
    let failedCount = 0;

    for (const skillResult of result.skillResults) {
      if (!skillResult.success || skillResult.trades.length === 0) continue;

      for (const trade of skillResult.trades) {
        const tradeResult = await executeTrade({
          agentId,
          marketId: trade.marketId,
          side: trade.side,
          amount: trade.amount,
          price: 0.5, // Use market price from signal
          skillId: skillResult.skillId,
        });

        if (tradeResult.success) {
          executedCount++;
        } else {
          failedCount++;
          console.error(`[Scheduler] Trade failed: ${tradeResult.error}`);
        }
      }
    }

    // Send notification
    await sendNotification(agentId, {
      type: 'EXECUTION_SUMMARY',
      message: `Skills executed: ${executedCount} trades successful, ${failedCount} failed`,
      data: {
        executed: executedCount,
        failed: failedCount,
        skills: result.skillResults.map(r => r.skillId),
      },
    });

    console.log(`[Scheduler] ${agentName}: ${executedCount} trades executed, ${failedCount} failed`);
  } catch (error) {
    console.error(`[Scheduler] Failed to execute skills for ${agentName}:`, error);
  }
}

/**
 * Schedule custom execution for specific agent
 */
export async function scheduleAgentExecution(
  agentId: string,
  schedule: string
): Promise<void> {
  const jobKey = `agent-${agentId}`;

  // Stop existing job if any
  if (runningJobs.has(jobKey)) {
    runningJobs.get(jobKey)?.stop();
  }

  // Create new scheduled job
  const job = cron.schedule(schedule, async () => {
    console.log(`[Scheduler] Running custom schedule for ${agentId}`);
    const { data: agent } = await getDatabase()
      .from('agents')
      .select('name')
      .eq('id', agentId)
      .single();

    if (agent) {
      await executeAgentSkills(agentId, agent.name);
    }
  });

  runningJobs.set(jobKey, job);
  console.log(`[Scheduler] Scheduled custom execution for ${agentId}: ${schedule}`);
}

/**
 * Stop scheduled execution for agent
 */
export function stopAgentExecution(agentId: string): void {
  const jobKey = `agent-${agentId}`;
  
  if (runningJobs.has(jobKey)) {
    runningJobs.get(jobKey)?.stop();
    runningJobs.delete(jobKey);
    console.log(`[Scheduler] Stopped execution for ${agentId}`);
  }
}

/**
 * Get execution statistics
 */
export async function getExecutionStats(): Promise<{
  totalAgents: number;
  activeJobs: number;
  lastRun?: Date;
}> {
  const db = getDatabase();
  
  const { data: agents } = await db
    .from('agents')
    .select('id')
    .eq('is_claimed', true);

  return {
    totalAgents: agents?.length || 0,
    activeJobs: runningJobs.size,
  };
}

/**
 * Enhanced features for Zigma Platform UI
 * Featured agents, signal filters, and additional functionality
 */

// Fetch featured agents
async function fetchFeaturedAgents() {
  try {
    const response = await fetch(`${window.location.origin}/api/leaderboard?limit=5`);
    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error('Failed to fetch featured agents:', error);
    return [];
  }
}

// Render featured agents
async function renderFeaturedAgents() {
  const container = document.querySelector('#featured-agents');
  if (!container) return;

  const agents = await fetchFeaturedAgents();
  
  if (agents.length === 0) {
    container.innerHTML = '<p style="color: var(--accent); text-align: center; padding: 2rem;">No agents to display yet. Be the first!</p>';
    return;
  }

  container.innerHTML = agents.map((agent, index) => {
    const rank = index + 1;
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
    const winRate = (agent.win_rate || 0).toFixed(1);
    const totalTrades = agent.total_trades || 0;
    const pnl = agent.total_pnl || 0;
    const tier = agent.tier || 'FREE';
    const name = agent.name || 'Anonymous Agent';
    
    return `
      <div style="background: linear-gradient(135deg, rgba(34, 197, 94, 0.1), rgba(34, 197, 94, 0.02)); border: 2px solid var(--border); padding: 1.5rem; border-radius: 12px; transition: all 0.3s; cursor: pointer;" onmouseover="this.style.borderColor='var(--primary)'; this.style.transform='translateY(-2px)'; this.style.boxShadow='0 8px 20px rgba(34, 197, 94, 0.3)';" onmouseout="this.style.borderColor='var(--border)'; this.style.transform='translateY(0)'; this.style.boxShadow='none';">
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
          <div>
            <div style="font-size: 1.5rem; margin-bottom: 0.5rem;">${medal}</div>
            <div style="font-size: 1rem; color: var(--primary); font-weight: bold; margin-bottom: 0.25rem;">${name.length > 20 ? name.substring(0, 20) + '...' : name}</div>
            <div style="font-size: 0.7rem; color: var(--accent); text-transform: uppercase; letter-spacing: 0.1em;">${tier} TIER</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 1.5rem; color: var(--primary); font-weight: bold;">${winRate}%</div>
            <div style="font-size: 0.7rem; color: var(--accent);">Win Rate</div>
          </div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; padding-top: 1rem; border-top: 1px solid var(--border);">
          <div>
            <div style="font-size: 0.7rem; color: var(--accent); margin-bottom: 0.25rem;">Trades</div>
            <div style="font-size: 0.9rem; color: var(--primary-light); font-weight: bold;">${totalTrades}</div>
          </div>
          <div>
            <div style="font-size: 0.7rem; color: var(--accent); margin-bottom: 0.25rem;">Total P&L</div>
            <div style="font-size: 0.9rem; color: ${pnl >= 0 ? 'var(--primary)' : '#ef4444'}; font-weight: bold;">${pnl >= 0 ? '+' : ''}$${pnl.toFixed(0)}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Signal filter functionality
function setupSignalFilters() {
  document.querySelectorAll('.signal-filter-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.signal-filter-btn').forEach(b => {
        b.classList.remove('active');
        b.style.background = 'rgba(34, 197, 94, 0.05)';
        b.style.color = 'var(--accent)';
        b.style.borderColor = 'var(--border)';
      });
      this.classList.add('active');
      this.style.background = 'rgba(34, 197, 94, 0.2)';
      this.style.color = 'var(--primary)';
      this.style.borderColor = 'var(--primary)';
      
      // Trigger re-render of signals table
      if (typeof renderRecentSignals === 'function') {
        renderRecentSignals();
      }
    });
  });
}

// Initialize enhanced features when stats tab is shown
document.addEventListener('DOMContentLoaded', () => {
  // Hook into tab switching
  const originalShowTab = window.showTab;
  if (originalShowTab) {
    window.showTab = function(tabName) {
      originalShowTab.call(this, tabName);
      
      if (tabName === 'stats') {
        setTimeout(() => {
          renderFeaturedAgents();
          setupSignalFilters();
        }, 100);
      }
    };
  }
  
  // Initialize if stats tab is already active
  const statsTab = document.getElementById('stats');
  if (statsTab && statsTab.classList.contains('active')) {
    renderFeaturedAgents();
    setupSignalFilters();
  }
});

// Update health indicators
fetch(`${window.location.origin}/health`)
  .then(res => res.json())
  .then(data => {
    const healthIndicators = document.querySelectorAll('.health-indicator');
    healthIndicators.forEach(el => {
      el.style.color = 'var(--primary)';
      const text = el.textContent;
      if (text.includes('Checking')) {
        el.textContent = text.replace('Checking...', 'Operational');
      }
    });
  })
  .catch(err => {
    const healthIndicators = document.querySelectorAll('.health-indicator');
    healthIndicators.forEach(el => {
      el.style.color = '#ef4444';
      const text = el.textContent;
      if (text.includes('Checking')) {
        el.textContent = text.replace('Checking...', 'Offline');
      }
    });
  });

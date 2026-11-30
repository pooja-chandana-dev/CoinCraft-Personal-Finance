/**
 * Module 1: Smart Budget Simulator (50-30-20 & Custom Modes + Chart.js + SQLite Sync).
 */
window.CoinCraftBudget = (() => {
  let mode = '50-30-20';
  let savedBudgets = [];
  let donutChart = null;
  let barChart = null;

  const els = {};

  function cacheElements() {
    els.income = document.getElementById('budget-income-input');
    els.planName = document.getElementById('budget-plan-name');
    els.needsSlider = document.getElementById('budget-needs-slider');
    els.needsInput = document.getElementById('budget-needs-input');
    els.wantsSlider = document.getElementById('budget-wants-slider');
    els.wantsInput = document.getElementById('budget-wants-input');
    els.savingsSlider = document.getElementById('budget-savings-slider');
    els.savingsInput = document.getElementById('budget-savings-input');
    els.needsPct = document.getElementById('budget-needs-pct');
    els.wantsPct = document.getElementById('budget-wants-pct');
    els.savingsPct = document.getElementById('budget-savings-pct');
    els.targetNeeds = document.getElementById('target-needs-pct');
    els.targetWants = document.getElementById('target-wants-pct');
    els.targetSavings = document.getElementById('target-savings-pct');
    els.customBox = document.getElementById('custom-targets-box');
    els.modeBenchBtn = document.getElementById('budget-mode-benchmark');
    els.modeCustomBtn = document.getElementById('budget-mode-custom');
    els.totalAllocated = document.getElementById('budget-total-allocated');
    els.balanceValue = document.getElementById('budget-balance-value');
    els.balanceLabel = document.getElementById('budget-balance-label');
    els.guidanceText = document.getElementById('budget-guidance-text');
    els.guidanceBox = document.getElementById('budget-guidance-box');
    els.savedList = document.getElementById('saved-budgets-list');
  }

  function getTargets() {
    if (mode === '50-30-20') {
      return { needs: 50, wants: 30, savings: 20 };
    }
    return {
      needs: Number(els.targetNeeds.value) || 0,
      wants: Number(els.targetWants.value) || 0,
      savings: Number(els.targetSavings.value) || 0,
    };
  }

  function syncSliderMax() {
    const income = Math.max(1000, Number(els.income.value) || 60000);
    [els.needsSlider, els.wantsSlider, els.savingsSlider].forEach((slider) => {
      slider.max = String(Math.round(income * 1.2));
    });
  }

  function updateView() {
    const { t, formatINR } = window.CoinCraftI18n;
    const income = Math.max(1, Number(els.income.value) || 0);
    const needs = Math.max(0, Number(els.needsInput.value) || 0);
    const wants = Math.max(0, Number(els.wantsInput.value) || 0);
    const savings = Math.max(0, Number(els.savingsInput.value) || 0);

    const needsPct = Math.round((needs / income) * 1000) / 10;
    const wantsPct = Math.round((wants / income) * 1000) / 10;
    const savingsPct = Math.round((savings / income) * 1000) / 10;

    els.needsPct.textContent = `${needsPct.toFixed(1)}%`;
    els.wantsPct.textContent = `${wantsPct.toFixed(1)}%`;
    els.savingsPct.textContent = `${savingsPct.toFixed(1)}%`;

    const allocated = needs + wants + savings;
    const diff = income - allocated;
    els.totalAllocated.textContent = formatINR(allocated);

    if (diff > 0) {
      els.balanceLabel.textContent = t('budget.surplusText');
      els.balanceValue.textContent = `+${formatINR(diff)}`;
      els.balanceValue.className = 'font-display text-xl font-bold text-emeraldcc mt-1 tabular-nums';
    } else if (diff < 0) {
      els.balanceLabel.textContent = t('budget.deficitText');
      els.balanceValue.textContent = `-${formatINR(Math.abs(diff))}`;
      els.balanceValue.className = 'font-display text-xl font-bold text-crimsoncc mt-1 tabular-nums';
    } else {
      els.balanceLabel.textContent = t('budget.balancedText');
      els.balanceValue.textContent = formatINR(0);
      els.balanceValue.className = 'font-display text-xl font-bold text-navy mt-1 tabular-nums';
    }

    const targets = getTargets();

    // Plain-language guidance
    if (diff < 0) {
      els.guidanceText.textContent = t('budget.guidanceDeficit', { amount: formatINR(Math.abs(diff)) });
      els.guidanceBox.className = 'cc-card p-5 border-l-4 border-l-crimsoncc';
    } else if (savingsPct < targets.savings) {
      els.guidanceText.textContent = t('budget.guidanceLowSavings', { pct: savingsPct.toFixed(1), target: targets.savings });
      els.guidanceBox.className = 'cc-card p-5 border-l-4 border-l-ambercc';
    } else if (wantsPct > targets.wants) {
      els.guidanceText.textContent = t('budget.guidanceHighWants', { pct: wantsPct.toFixed(1), target: targets.wants });
      els.guidanceBox.className = 'cc-card p-5 border-l-4 border-l-ambercc';
    } else if (needsPct > targets.needs + 10) {
      els.guidanceText.textContent = t('budget.guidanceHighNeeds', { pct: needsPct.toFixed(1) });
      els.guidanceBox.className = 'cc-card p-5 border-l-4 border-l-navy';
    } else {
      els.guidanceText.textContent = t('budget.guidanceHealthy', { pct: savingsPct.toFixed(1) });
      els.guidanceBox.className = 'cc-card p-5 border-l-4 border-l-emeraldcc';
    }

    renderCharts([needs, wants, savings], [needsPct, wantsPct, savingsPct], [targets.needs, targets.wants, targets.savings]);
  }

  function renderCharts(amounts, actualPcts, targetPcts) {
    const { t } = window.CoinCraftI18n;
    const labels = [t('budget.needsShort'), t('budget.wantsShort'), t('budget.savingsShort')];

    const donutCanvas = document.getElementById('budget-donut-chart');
    if (donutCanvas && window.Chart) {
      if (donutChart) donutChart.destroy();
      donutChart = new Chart(donutCanvas, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{
            data: amounts,
            backgroundColor: ['#0F2942', '#B8860B', '#1E6F5C'],
            borderWidth: 2,
            borderColor: '#FFFFFF',
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
          },
        },
      });
    }

    const barCanvas = document.getElementById('budget-bar-chart');
    if (barCanvas && window.Chart) {
      if (barChart) barChart.destroy();
      barChart = new Chart(barCanvas, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            { label: t('budget.chartActual'), data: actualPcts, backgroundColor: '#1E6F5C', borderRadius: 6 },
            { label: t('budget.chartTarget'), data: targetPcts, backgroundColor: '#CBD5E1', borderRadius: 6 },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, max: 100, ticks: { callback: (v) => `${v}%`, font: { size: 10 } } },
            x: { ticks: { font: { size: 11 } } },
          },
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
          },
        },
      });
    }
  }

  function setMode(newMode) {
    mode = newMode === 'custom' ? 'custom' : '50-30-20';
    if (mode === 'custom') {
      els.customBox.classList.remove('hidden');
      els.modeCustomBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-navy text-white shadow-sm transition';
      els.modeBenchBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-navy transition';
    } else {
      els.customBox.classList.add('hidden');
      els.modeBenchBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-navy text-white shadow-sm transition';
      els.modeCustomBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-navy transition';
    }
    updateView();
  }

  function applyPlanToInputs(plan) {
    els.planName.value = plan.plan_name;
    els.income.value = plan.monthly_income;
    syncSliderMax();
    els.needsInput.value = plan.needs_amount;
    els.needsSlider.value = plan.needs_amount;
    els.wantsInput.value = plan.wants_amount;
    els.wantsSlider.value = plan.wants_amount;
    els.savingsInput.value = plan.savings_amount;
    els.savingsSlider.value = plan.savings_amount;
    els.targetNeeds.value = plan.target_needs_pct;
    els.targetWants.value = plan.target_wants_pct;
    els.targetSavings.value = plan.target_savings_pct;
    setMode(plan.mode);
  }

  function renderOverviewSnapshot() {
    const { t, formatINR } = window.CoinCraftI18n;
    const nameEl = document.getElementById('overview-budget-name');
    const metaEl = document.getElementById('overview-budget-meta');
    if (!nameEl || !metaEl) return;

    if (!savedBudgets.length) {
      nameEl.textContent = '—';
      metaEl.textContent = t('overview.snapshotNoBudget');
      return;
    }
    const latest = savedBudgets[0];
    nameEl.textContent = latest.plan_name;
    metaEl.textContent = `${t('overview.snapshotIncome')}: ${formatINR(latest.monthly_income)} · ${t('overview.snapshotSavings')}: ${formatINR(latest.savings_amount)}`;
  }

  function renderSavedBudgets() {
    const { t, formatINR } = window.CoinCraftI18n;
    renderOverviewSnapshot();
    if (!els.savedList) return;

    if (!savedBudgets.length) {
      els.savedList.innerHTML = `<p class="text-xs text-slate-500">${t('budget.noSavedPlans')}</p>`;
      return;
    }

    els.savedList.innerHTML = savedBudgets.map((plan) => `
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <p class="text-sm font-semibold text-navy truncate">${escapeHtml(plan.plan_name)}</p>
          <p class="text-xs text-slate-500 tabular-nums">${formatINR(plan.monthly_income)} · ${plan.mode}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" data-load-budget="${plan.id}" class="px-2.5 py-1 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-navy-soft transition">${t('budget.loadPlan')}</button>
          <button type="button" data-delete-budget="${plan.id}" class="px-2.5 py-1 rounded-lg border border-red-200 text-crimsoncc text-xs font-semibold hover:bg-red-50 transition">${t('budget.deletePlan')}</button>
        </div>
      </div>
    `).join('');

    els.savedList.querySelectorAll('[data-load-budget]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-load-budget'));
        const found = savedBudgets.find((b) => b.id === id);
        if (found) {
          applyPlanToInputs(found);
          window.CoinCraftApp.showToast(t('alarms.toastBudgetLoaded'));
        }
      });
    });

    els.savedList.querySelectorAll('[data-delete-budget]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = Number(btn.getAttribute('data-delete-budget'));
        const res = await fetch(`/api/budgets/${id}`, { method: 'DELETE' });
        if (res.ok) {
          window.CoinCraftApp.showToast(t('alarms.toastBudgetDeleted'));
          await fetchBudgets(false);
        }
      });
    });
  }

  async function fetchBudgets(loadLatest = false) {
    try {
      const res = await fetch('/api/budgets');
      if (!res.ok) return;
      const data = await res.json();
      savedBudgets = data.budgets || [];
      if (loadLatest && savedBudgets.length > 0) {
        applyPlanToInputs(savedBudgets[0]);
      }
      renderSavedBudgets();
    } catch (err) {
      console.error('Failed to fetch budgets:', err);
    }
  }

  async function saveBudget() {
    const { t } = window.CoinCraftI18n;
    const targets = getTargets();
    const payload = {
      plan_name: els.planName.value.trim() || 'Monthly Salary Plan',
      monthly_income: Number(els.income.value) || 0,
      needs_amount: Number(els.needsInput.value) || 0,
      wants_amount: Number(els.wantsInput.value) || 0,
      savings_amount: Number(els.savingsInput.value) || 0,
      mode,
      target_needs_pct: targets.needs,
      target_wants_pct: targets.wants,
      target_savings_pct: targets.savings,
    };

    const res = await fetch('/api/budgets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      window.CoinCraftApp.showToast(t('alarms.toastBudgetSaved'));
      await fetchBudgets(false);
    }
  }

  function bindPair(slider, input) {
    slider.addEventListener('input', () => {
      input.value = slider.value;
      updateView();
    });
    input.addEventListener('input', () => {
      slider.value = input.value;
      updateView();
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function init() {
    cacheElements();
    bindPair(els.needsSlider, els.needsInput);
    bindPair(els.wantsSlider, els.wantsInput);
    bindPair(els.savingsSlider, els.savingsInput);

    els.income.addEventListener('input', () => {
      syncSliderMax();
      updateView();
    });
    [els.targetNeeds, els.targetWants, els.targetSavings].forEach((inp) => {
      inp.addEventListener('input', updateView);
    });
    els.modeBenchBtn.addEventListener('click', () => setMode('50-30-20'));
    els.modeCustomBtn.addEventListener('click', () => setMode('custom'));
    document.getElementById('save-budget-btn')?.addEventListener('click', saveBudget);

    window.CoinCraftI18n.onChange(() => {
      updateView();
      renderSavedBudgets();
    });

    fetchBudgets(true);
    updateView();
  }

  return { init, refreshCharts: updateView };
})();

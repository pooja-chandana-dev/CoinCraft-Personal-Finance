/**
 * Module 4: Credit & Credit Card Knowledge Hub + 'Minimum Amount Due' Trap Simulator.
 */
window.CoinCraftCredit = (() => {
  let trapChart = null;

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function renderKnowledgeCards() {
    const { t } = window.CoinCraftI18n;
    const factorsGrid = document.getElementById('credit-factors-grid');
    const habitsGrid = document.getElementById('credit-habits-grid');
    const factors = t('credit.factors');
    const habits = t('credit.habits');

    if (factorsGrid && Array.isArray(factors)) {
      factorsGrid.innerHTML = factors.map((f) => `
        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <span class="inline-block px-2.5 py-0.5 rounded-full bg-navy text-goldcc-light text-xs font-bold tabular-nums">${escapeHtml(f.weight)}</span>
          <h4 class="font-display font-bold text-sm text-navy">${escapeHtml(f.title)}</h4>
          <p class="text-xs text-slate-600 leading-relaxed">${escapeHtml(f.desc)}</p>
        </div>
      `).join('');
    }

    if (habitsGrid && Array.isArray(habits)) {
      habitsGrid.innerHTML = habits.map((h) => `
        <div class="cc-card p-5 space-y-2 border-t-2 border-t-navy">
          <h4 class="font-display font-bold text-base text-navy">${escapeHtml(h.title)}</h4>
          <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(h.desc)}</p>
        </div>
      `).join('');
    }
  }

  function simulateRepayment(initialBalance, apr, mode, param) {
    const monthlyRate = apr / 100 / 12;
    let balance = initialBalance;
    let totalInterest = 0;
    let months = 0;
    const series = [Math.round(balance)];
    const maxMonths = 120; // cap 10 years for chart legibility

    while (balance > 1 && months < maxMonths) {
      months += 1;
      const interest = balance * monthlyRate;
      totalInterest += interest;
      let dueWithInterest = balance + interest;

      let payment;
      if (mode === 'min') {
        // Indian issuers typically charge max(5% of balance, ₹200)
        payment = Math.max(200, dueWithInterest * (param / 100));
      } else {
        payment = param;
      }

      if (payment >= dueWithInterest) {
        balance = 0;
      } else {
        balance = dueWithInterest - payment;
      }
      series.push(Math.round(balance));
    }

    return { months, totalInterest, series, capped: balance > 1 };
  }

  function formatDuration(months, capped) {
    const { t } = window.CoinCraftI18n;
    if (capped) return t('credit.tenPlusYears');
    if (months < 12) return t('credit.monthsUnit', { n: months });
    const y = Math.floor(months / 12);
    const m = months % 12;
    return t('credit.yearsMonthsUnit', { y, m });
  }

  function updateTrapSimulator() {
    const { t, formatINR } = window.CoinCraftI18n;
    const balance = Number(document.getElementById('trap-balance-slider').value) || 50000;
    const apr = Number(document.getElementById('trap-apr-slider').value) || 40;
    const minPct = Number(document.getElementById('trap-mindue-slider').value) || 5;
    const fixedPay = Number(document.getElementById('trap-fixed-slider').value) || 10000;

    document.getElementById('trap-balance-val').textContent = formatINR(balance);
    document.getElementById('trap-apr-val').textContent = `${apr}%`;
    document.getElementById('trap-mindue-val').textContent = `${minPct}%`;
    document.getElementById('trap-fixed-val').textContent = formatINR(fixedPay);

    const minSim = simulateRepayment(balance, apr, 'min', minPct);
    const fixedSim = simulateRepayment(balance, apr, 'fixed', fixedPay);

    document.getElementById('trap-min-months').textContent = formatDuration(minSim.months, minSim.capped);
    document.getElementById('trap-min-interest').textContent = `${t('interest.interestShare')}: ${formatINR(minSim.totalInterest)}`;
    document.getElementById('trap-fixed-months').textContent = formatDuration(fixedSim.months, fixedSim.capped);
    document.getElementById('trap-fixed-interest').textContent = `${t('interest.interestShare')}: ${formatINR(fixedSim.totalInterest)}`;

    const saved = Math.max(0, minSim.totalInterest - fixedSim.totalInterest);
    document.getElementById('trap-interest-saved').textContent = formatINR(saved);

    const maxLen = Math.max(minSim.series.length, fixedSim.series.length);
    const labels = [];
    const minPadded = [];
    const fixedPadded = [];
    for (let i = 0; i < maxLen; i += 1) {
      labels.push(`${i}m`);
      minPadded.push(i < minSim.series.length ? minSim.series[i] : 0);
      fixedPadded.push(i < fixedSim.series.length ? fixedSim.series[i] : 0);
    }

    const canvas = document.getElementById('credit-trap-chart');
    if (canvas && window.Chart) {
      if (trapChart) trapChart.destroy();
      trapChart = new Chart(canvas, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: t('credit.curveMinDue'),
              data: minPadded,
              borderColor: '#DC2626',
              backgroundColor: 'rgba(220, 38, 38, 0.1)',
              fill: true,
              tension: 0.2,
              pointRadius: 0,
              borderWidth: 2.5,
            },
            {
              label: t('credit.curveFixed'),
              data: fixedPadded,
              borderColor: '#1E6F5C',
              backgroundColor: 'rgba(30, 111, 92, 0.1)',
              fill: true,
              tension: 0.2,
              pointRadius: 0,
              borderWidth: 2.5,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          scales: {
            y: { beginAtZero: true, ticks: { callback: (v) => formatINR(v), font: { size: 10 } } },
            x: { ticks: { maxTicksLimit: 10, font: { size: 10 } } },
          },
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
          },
        },
      });
    }
  }

  function init() {
    ['trap-balance-slider', 'trap-apr-slider', 'trap-mindue-slider', 'trap-fixed-slider'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', updateTrapSimulator);
    });
    window.CoinCraftI18n.onChange(() => {
      renderKnowledgeCards();
      updateTrapSimulator();
    });
    renderKnowledgeCards();
    updateTrapSimulator();
  }

  return { init, refreshCharts: updateTrapSimulator };
})();

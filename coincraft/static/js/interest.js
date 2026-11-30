/**
 * Module 2: Simple vs. Compound Interest Explorer & Loan EMI Planner.
 */
window.CoinCraftInterest = (() => {
  let growthChart = null;
  let emiChart = null;
  let tenureUnit = 'years';
  let lastComputedEmi = 16251;
  let lastComputedMonths = 36;

  function updateExplorer() {
    const { t, formatINR } = window.CoinCraftI18n;
    const P = Number(document.getElementById('ci-principal-slider').value) || 100000;
    const rate = Number(document.getElementById('ci-rate-slider').value) || 10;
    const years = Number(document.getElementById('ci-years-slider').value) || 10;
    const freq = Number(document.getElementById('ci-freq-select').value) || 12;

    document.getElementById('ci-principal-val').textContent = formatINR(P);
    document.getElementById('ci-rate-val').textContent = `${rate}%`;
    document.getElementById('ci-years-val').textContent = String(years);

    const labels = [];
    const principalSeries = [];
    const simpleSeries = [];
    const compoundSeries = [];

    const r = rate / 100;
    for (let y = 0; y <= years; y += 1) {
      labels.push(y === 0 ? '0' : t('interest.yearLabel', { n: y }));
      principalSeries.push(P);
      simpleSeries.push(Math.round(P * (1 + r * y)));
      compoundSeries.push(Math.round(P * Math.pow(1 + r / freq, freq * y)));
    }

    const finalSI = simpleSeries[simpleSeries.length - 1];
    const finalCI = compoundSeries[compoundSeries.length - 1];
    const diff = finalCI - finalSI;

    document.getElementById('ci-si-total').textContent = formatINR(finalSI);
    document.getElementById('ci-si-interest').textContent = `${t('interest.siInterestOnly')}: ${formatINR(finalSI - P)}`;
    document.getElementById('ci-ci-total').textContent = formatINR(finalCI);
    document.getElementById('ci-ci-interest').textContent = `${t('interest.ciInterestOnly')}: ${formatINR(finalCI - P)}`;
    document.getElementById('ci-diff-total').textContent = `+${formatINR(diff)}`;

    const canvas = document.getElementById('interest-growth-chart');
    if (canvas && window.Chart) {
      if (growthChart) growthChart.destroy();
      growthChart = new Chart(canvas, {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: t('interest.chartCompound'),
              data: compoundSeries,
              borderColor: '#1E6F5C',
              backgroundColor: 'rgba(30, 111, 92, 0.12)',
              fill: true,
              tension: 0.25,
              borderWidth: 2.5,
            },
            {
              label: t('interest.chartSimple'),
              data: simpleSeries,
              borderColor: '#0F2942',
              borderDash: [5, 5],
              tension: 0.1,
              borderWidth: 2,
            },
            {
              label: t('interest.chartPrincipal'),
              data: principalSeries,
              borderColor: '#B8860B',
              borderWidth: 1.5,
              pointRadius: 0,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          scales: {
            y: { ticks: { callback: (val) => formatINR(val), font: { size: 10 } } },
            x: { ticks: { maxTicksLimit: 8, font: { size: 10 } } },
          },
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
          },
        },
      });
    }
  }

  function updateEmiPlanner() {
    const { t, formatINR } = window.CoinCraftI18n;
    const P = Number(document.getElementById('emi-amount-slider').value) || 500000;
    const annualRate = Number(document.getElementById('emi-rate-slider').value) || 10.5;
    const rawTenure = Math.max(1, Number(document.getElementById('emi-tenure-input').value) || 3);
    const months = tenureUnit === 'years' ? rawTenure * 12 : rawTenure;

    document.getElementById('emi-amount-val').textContent = formatINR(P);
    document.getElementById('emi-rate-val').textContent = `${annualRate}%`;

    const monthlyRate = annualRate / 12 / 100;
    let emi;
    if (monthlyRate === 0) {
      emi = P / months;
    } else {
      const factor = Math.pow(1 + monthlyRate, months);
      emi = (P * monthlyRate * factor) / (factor - 1);
    }

    const totalPay = emi * months;
    const totalInterest = Math.max(0, totalPay - P);

    lastComputedEmi = Math.round(emi);
    lastComputedMonths = months;

    document.getElementById('emi-monthly-val').textContent = formatINR(emi);
    document.getElementById('emi-total-interest').textContent = formatINR(totalInterest);
    document.getElementById('emi-total-payment').textContent = formatINR(totalPay);

    const pPct = totalPay > 0 ? (P / totalPay) * 100 : 100;
    const iPct = 100 - pPct;
    document.getElementById('emi-bar-principal').style.width = `${pPct.toFixed(1)}%`;
    document.getElementById('emi-bar-interest').style.width = `${iPct.toFixed(1)}%`;
    document.getElementById('emi-pct-principal').textContent = `${pPct.toFixed(1)}%`;
    document.getElementById('emi-pct-interest').textContent = `${iPct.toFixed(1)}%`;

    const canvas = document.getElementById('emi-breakdown-chart');
    if (canvas && window.Chart) {
      if (emiChart) emiChart.destroy();
      emiChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
          labels: [t('interest.principalShare'), t('interest.interestShare')],
          datasets: [{
            data: [Math.round(P), Math.round(totalInterest)],
            backgroundColor: ['#0F2942', '#D97706'],
            borderWidth: 2,
            borderColor: '#FFFFFF',
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } },
          },
        },
      });
    }
  }

  function switchSubtab(target) {
    const expBtn = document.getElementById('interest-subtab-explorer');
    const emiBtn = document.getElementById('interest-subtab-emi');
    const expPanel = document.getElementById('interest-panel-explorer');
    const emiPanel = document.getElementById('interest-panel-emi');

    if (target === 'emi') {
      expPanel.classList.add('hidden');
      emiPanel.classList.remove('hidden');
      emiBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-navy text-white shadow-sm transition';
      expBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-navy transition';
      updateEmiPlanner();
    } else {
      emiPanel.classList.add('hidden');
      expPanel.classList.remove('hidden');
      expBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-navy text-white shadow-sm transition';
      emiBtn.className = 'px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-navy transition';
      updateExplorer();
    }
  }

  function setTenureUnit(unit) {
    const slider = document.getElementById('emi-tenure-slider');
    const input = document.getElementById('emi-tenure-input');
    const btnY = document.getElementById('emi-unit-years');
    const btnM = document.getElementById('emi-unit-months');

    if (unit === 'months' && tenureUnit !== 'months') {
      tenureUnit = 'months';
      const months = Math.min(360, (Number(input.value) || 3) * 12);
      slider.max = '360';
      slider.value = String(months);
      input.value = String(months);
      btnM.className = 'px-2.5 py-1 rounded text-xs font-semibold bg-navy text-white';
      btnY.className = 'px-2.5 py-1 rounded text-xs font-semibold text-slate-600';
    } else if (unit === 'years' && tenureUnit !== 'years') {
      tenureUnit = 'years';
      const yrs = Math.max(1, Math.min(30, Math.round((Number(input.value) || 36) / 12)));
      slider.max = '30';
      slider.value = String(yrs);
      input.value = String(yrs);
      btnY.className = 'px-2.5 py-1 rounded text-xs font-semibold bg-navy text-white';
      btnM.className = 'px-2.5 py-1 rounded text-xs font-semibold text-slate-600';
    }
    updateEmiPlanner();
  }

  function init() {
    document.getElementById('interest-subtab-explorer').addEventListener('click', () => switchSubtab('explorer'));
    document.getElementById('interest-subtab-emi').addEventListener('click', () => switchSubtab('emi'));

    ['ci-principal-slider', 'ci-rate-slider', 'ci-years-slider', 'ci-freq-select'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', updateExplorer);
    });

    ['emi-amount-slider', 'emi-rate-slider'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', updateEmiPlanner);
    });

    const tSlider = document.getElementById('emi-tenure-slider');
    const tInput = document.getElementById('emi-tenure-input');
    tSlider.addEventListener('input', () => { tInput.value = tSlider.value; updateEmiPlanner(); });
    tInput.addEventListener('input', () => { tSlider.value = tInput.value; updateEmiPlanner(); });

    document.getElementById('emi-unit-years').addEventListener('click', () => setTenureUnit('years'));
    document.getElementById('emi-unit-months').addEventListener('click', () => setTenureUnit('months'));

    document.getElementById('emi-create-alarm-btn').addEventListener('click', () => {
      const title = document.getElementById('emi-loan-name').value.trim() || 'Planned Loan EMI';
      window.CoinCraftAlarms.openCreateModalPrefilled({
        title,
        lender_name: 'Bank / NBFC',
        emi_amount: lastComputedEmi,
        remaining_tenure_months: lastComputedMonths,
        due_day: 5,
        advance_alert_days: 4,
      });
    });

    window.CoinCraftI18n.onChange(() => {
      updateExplorer();
      updateEmiPlanner();
    });

    updateExplorer();
    updateEmiPlanner();
  }

  return { init, refreshCharts: () => { updateExplorer(); updateEmiPlanner(); } };
})();

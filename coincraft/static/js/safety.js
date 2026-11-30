/**
 * Module 3: Digital Payment Safety Lab & 6-Scenario 'Spot the Scam' Sandbox.
 */
window.CoinCraftSafety = (() => {
  let currentIndex = 0;
  let score = 0;
  let answeredMap = {}; // id -> { chosenScam: bool, correct: bool }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function renderGuides() {
    const { t } = window.CoinCraftI18n;
    const grid = document.getElementById('safety-guides-grid');
    if (!grid) return;
    const guides = t('safety.guides');
    if (!Array.isArray(guides)) return;

    grid.innerHTML = guides.map((g, idx) => `
      <div class="cc-card p-5 space-y-2.5 border-t-2 ${idx % 2 === 0 ? 'border-t-emeraldcc' : 'border-t-goldcc'}">
        <span class="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-navy-pale text-navy">${escapeHtml(g.tag)}</span>
        <h4 class="font-display font-bold text-base text-navy">${escapeHtml(g.title)}</h4>
        <p class="text-sm text-slate-600 leading-relaxed">${escapeHtml(g.body)}</p>
      </div>
    `).join('');
  }

  function renderSandbox() {
    const { t } = window.CoinCraftI18n;
    const body = document.getElementById('scam-sandbox-body');
    const scoreEl = document.getElementById('scam-score');
    const scenarios = t('safety.scenarios');
    if (!body || !Array.isArray(scenarios)) return;

    const total = scenarios.length;
    if (scoreEl) scoreEl.textContent = `${score} / ${total}`;

    if (currentIndex >= total) {
      body.innerHTML = `
        <div class="p-6 rounded-2xl bg-emeraldcc-pale border border-emeraldcc/30 text-center space-y-3">
          <div class="w-12 h-12 mx-auto rounded-full bg-emeraldcc text-white flex items-center justify-center text-xl font-bold">✓</div>
          <h4 class="font-display text-xl font-bold text-navy">${escapeHtml(t('safety.completedTitle'))}</h4>
          <p class="text-sm text-slate-700 max-w-lg mx-auto">${escapeHtml(t('safety.completedMsg', { score, total }))}</p>
          <button type="button" id="scam-play-again-btn" class="px-5 py-2.5 rounded-xl bg-navy text-white text-xs font-semibold hover:bg-navy-soft transition">${escapeHtml(t('safety.btnReset'))}</button>
        </div>
      `;
      document.getElementById('scam-play-again-btn')?.addEventListener('click', resetSandbox);
      return;
    }

    const sc = scenarios[currentIndex];
    const answered = answeredMap[sc.id];

    const verdictHtml = answered ? `
      <div class="p-4 rounded-xl border ${answered.correct ? 'bg-emeraldcc-pale border-emeraldcc/40 text-emeraldcc' : 'bg-red-50 border-red-200 text-crimsoncc'} space-y-1.5">
        <p class="text-xs font-bold uppercase tracking-wider">
          ${escapeHtml(answered.correct ? t('safety.verdictCorrect') : t('safety.verdictWrong'))}
        </p>
        <p class="text-sm text-slate-800 leading-relaxed">${escapeHtml(sc.explanation)}</p>
        <div class="pt-2">
          <button type="button" id="scam-next-btn" class="px-4 py-2 rounded-xl bg-navy text-white text-xs font-semibold hover:bg-navy-soft transition">
            ${escapeHtml(t('safety.btnNext'))} →
          </button>
        </div>
      </div>
    ` : `
      <div class="flex flex-wrap gap-3 pt-1">
        <button type="button" id="scam-choose-safe" class="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-emeraldcc hover:bg-emeraldcc-hover text-white text-sm font-semibold shadow-sm transition">
          ✓ ${escapeHtml(t('safety.btnSafe'))}
        </button>
        <button type="button" id="scam-choose-scam" class="flex-1 min-w-[160px] py-2.5 px-4 rounded-xl bg-crimsoncc hover:bg-red-700 text-white text-sm font-semibold shadow-sm transition">
          ⚠ ${escapeHtml(t('safety.btnScam'))}
        </button>
      </div>
    `;

    body.innerHTML = `
      <div class="flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>${escapeHtml(t('safety.scenarioProgress', { current: currentIndex + 1, total }))}</span>
        <div class="flex gap-1">
          ${scenarios.map((item, i) => {
            const ans = answeredMap[item.id];
            let cls = 'bg-slate-200';
            if (ans) cls = ans.correct ? 'bg-emeraldcc' : 'bg-crimsoncc';
            else if (i === currentIndex) cls = 'bg-navy';
            return `<span class="w-5 h-1.5 rounded-full ${cls}"></span>`;
          }).join('')}
        </div>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <span class="px-2.5 py-1 rounded-lg bg-navy text-white text-[11px] font-bold uppercase tracking-wider">${escapeHtml(sc.channel)}</span>
          <span class="text-xs font-mono text-slate-600">${escapeHtml(sc.sender)}</span>
        </div>
        <h4 class="font-display font-bold text-base text-navy">${escapeHtml(sc.subject)}</h4>
        <p class="text-sm text-slate-700 bg-white p-4 rounded-xl border border-slate-200 leading-relaxed">${escapeHtml(sc.message)}</p>
      </div>

      ${verdictHtml}
    `;

    document.getElementById('scam-choose-safe')?.addEventListener('click', () => handleAnswer(sc, false));
    document.getElementById('scam-choose-scam')?.addEventListener('click', () => handleAnswer(sc, true));
    document.getElementById('scam-next-btn')?.addEventListener('click', () => {
      currentIndex += 1;
      renderSandbox();
    });
  }

  function handleAnswer(scenario, chosenScam) {
    if (answeredMap[scenario.id]) return;
    const correct = chosenScam === Boolean(scenario.isScam);
    if (correct) score += 1;
    answeredMap[scenario.id] = { chosenScam, correct };
    renderSandbox();
  }

  function resetSandbox() {
    currentIndex = 0;
    score = 0;
    answeredMap = {};
    renderSandbox();
  }

  function init() {
    document.getElementById('scam-reset-btn')?.addEventListener('click', resetSandbox);
    window.CoinCraftI18n.onChange(() => {
      renderGuides();
      renderSandbox();
    });
    renderGuides();
    renderSandbox();
  }

  return { init };
})();

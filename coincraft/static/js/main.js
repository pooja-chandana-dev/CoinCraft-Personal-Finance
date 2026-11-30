/**
 * CoinCraft Application Bootstrap, View Navigation, Header Bell & Toasts.
 */
window.CoinCraftApp = (() => {
  let toastTimer = null;

  function switchTab(tabName) {
    document.querySelectorAll('.module-view').forEach((section) => {
      section.classList.add('hidden');
    });
    const target = document.getElementById(`view-${tabName}`);
    if (target) {
      target.classList.remove('hidden');
    }

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      if (btn.getAttribute('data-tab') === tabName) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Resize/refresh Chart.js instances cleanly when hidden tabs become visible
    if (tabName === 'budget') window.CoinCraftBudget.refreshCharts();
    if (tabName === 'interest') window.CoinCraftInterest.refreshCharts();
    if (tabName === 'credit') window.CoinCraftCredit.refreshCharts();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showToast(message) {
    const toast = document.getElementById('cc-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, 3200);
  }

  function initNavigation() {
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
    });
    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-jump-tab')));
    });
    document.getElementById('brand-home-btn')?.addEventListener('click', () => switchTab('overview'));

    const bellBtn = document.getElementById('bell-btn');
    const bellDropdown = document.getElementById('bell-dropdown');
    bellBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      bellDropdown.classList.toggle('hidden');
    });
    document.addEventListener('click', (e) => {
      if (bellDropdown && !bellDropdown.contains(e.target) && e.target !== bellBtn) {
        bellDropdown.classList.add('hidden');
      }
    });
    document.getElementById('bell-view-all-btn')?.addEventListener('click', () => {
      bellDropdown.classList.add('hidden');
      switchTab('alarms');
    });
  }

  async function boot() {
    await window.CoinCraftI18n.init();
    initNavigation();
    window.CoinCraftWelcome.init();
    window.CoinCraftBudget.init();
    window.CoinCraftInterest.init();
    window.CoinCraftSafety.init();
    window.CoinCraftCredit.init();
    window.CoinCraftAlarms.init();
  }

  document.addEventListener('DOMContentLoaded', boot);

  return { switchTab, showToast };
})();

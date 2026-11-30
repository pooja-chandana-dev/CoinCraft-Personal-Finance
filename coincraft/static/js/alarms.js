/**
 * Module 5: Smart EMI & Interest Alarm Reminder System (Full-Stack + Drawer + Banner + Bell).
 */
window.CoinCraftAlarms = (() => {
  let alarms = [];
  let activeDrawerAlarmId = null;
  let notifiedSessionIds = new Set();

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function formatCountdownBadge(alarm) {
    const { t } = window.CoinCraftI18n;
    if (alarm.is_paid_current_cycle) {
      return { text: t('alarms.badgePaid'), cls: 'bg-emeraldcc-pale text-emeraldcc border border-emeraldcc/25' };
    }
    if (alarm.days_until_due === 0) {
      return { text: t('alarms.badgeDueToday'), cls: 'bg-red-100 text-crimsoncc border border-red-200' };
    }
    if (alarm.days_until_due === 1) {
      return { text: t('header.dueTomorrow'), cls: 'bg-amber-100 text-amber-900 border border-amber-300' };
    }
    if (alarm.is_due_soon) {
      return { text: t('alarms.badgeDueInDays', { days: alarm.days_until_due }), cls: 'bg-amber-100 text-amber-900 border border-amber-300' };
    }
    return { text: t('alarms.badgeUpcoming', { days: alarm.days_until_due }), cls: 'bg-slate-100 text-slate-700 border border-slate-200' };
  }

  function renderProactiveBannerAndBell() {
    const { t, formatINR } = window.CoinCraftI18n;
    const dueSoon = alarms.filter((a) => a.is_due_soon);

    const banner = document.getElementById('emi-warning-banner');
    const bannerText = document.getElementById('emi-banner-text');
    const badge = document.getElementById('bell-badge');
    const navDot = document.getElementById('nav-alarm-dot');
    const bellList = document.getElementById('bell-dropdown-list');

    if (dueSoon.length > 0) {
      const top = dueSoon[0];
      if (dueSoon.length === 1) {
        if (top.days_until_due === 0) {
          bannerText.textContent = t('banner.upcomingToday', {
            title: top.title,
            lender: top.lender_name,
            amount: formatINR(top.emi_amount),
            date: top.next_due_date,
          });
        } else {
          bannerText.textContent = t('banner.upcomingSingle', {
            title: top.title,
            lender: top.lender_name,
            amount: formatINR(top.emi_amount),
            days: top.days_until_due,
            date: top.next_due_date,
          });
        }
      } else {
        bannerText.textContent = t('banner.upcomingMultiple', {
          count: dueSoon.length,
          title: top.title,
          amount: formatINR(top.emi_amount),
          days: top.days_until_due,
        });
      }

      banner.classList.remove('hidden');
      badge.textContent = String(dueSoon.length);
      badge.classList.remove('hidden');
      navDot?.classList.remove('hidden');

      bellList.innerHTML = dueSoon.map((a) => `
        <button type="button" data-bell-alarm="${a.id}" class="w-full text-left px-4 py-3 hover:bg-amber-50/70 transition flex items-center justify-between gap-2">
          <div>
            <p class="text-sm font-semibold text-navy">${escapeHtml(a.title)}</p>
            <p class="text-xs text-slate-500">${escapeHtml(a.lender_name)} · ${a.next_due_date}</p>
          </div>
          <div class="text-right shrink-0">
            <p class="text-sm font-bold text-navy tabular-nums">${formatINR(a.emi_amount)}</p>
            <p class="text-[11px] font-bold text-ambercc">${a.days_until_due === 0 ? t('header.dueToday') : t('header.dueInDays', { days: a.days_until_due })}</p>
          </div>
        </button>
      `).join('');

      bellList.querySelectorAll('[data-bell-alarm]').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.getElementById('bell-dropdown').classList.add('hidden');
          openDrawer(Number(btn.getAttribute('data-bell-alarm')));
        });
      });

      triggerBrowserNotificationIfPermitted(dueSoon);
    } else {
      banner.classList.add('hidden');
      badge.classList.add('hidden');
      navDot?.classList.add('hidden');
      bellList.innerHTML = `<div class="px-4 py-5 text-center text-xs text-slate-500">${escapeHtml(t('header.noUrgentAlerts'))}</div>`;
    }
  }

  function triggerBrowserNotificationIfPermitted(dueSoon) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const { t, formatINR } = window.CoinCraftI18n;
    dueSoon.forEach((a) => {
      const key = `${a.id}-${a.active_period}`;
      if (!notifiedSessionIds.has(key)) {
        notifiedSessionIds.add(key);
        new Notification(`CoinCraft: ${a.title}`, {
          body: `${formatINR(a.emi_amount)} · ${a.days_until_due === 0 ? t('header.dueToday') : t('header.dueInDays', { days: a.days_until_due })}`,
        });
      }
    });
  }

  function renderOverviewSnapshot() {
    const { t, formatINR } = window.CoinCraftI18n;
    const titleEl = document.getElementById('overview-emi-title');
    const metaEl = document.getElementById('overview-emi-meta');
    const cardEl = document.getElementById('overview-emi-card');
    if (!titleEl || !metaEl || !cardEl) return;

    if (!alarms.length) {
      titleEl.textContent = '—';
      metaEl.textContent = t('overview.snapshotNoEmi');
      cardEl.onclick = () => window.CoinCraftApp.switchTab('alarms');
      return;
    }
    const next = alarms[0];
    titleEl.textContent = `${next.title} (${formatINR(next.emi_amount)})`;
    metaEl.textContent = next.is_paid_current_cycle
      ? `${t('overview.snapshotPaid')} · ${next.next_due_date}`
      : `${next.days_until_due === 0 ? t('header.dueToday') : t('header.dueInDays', { days: next.days_until_due })} · ${next.next_due_date}`;
    cardEl.onclick = () => openDrawer(next.id);
  }

  function renderAlarmsList() {
    const { t, formatINR } = window.CoinCraftI18n;
    renderProactiveBannerAndBell();
    renderOverviewSnapshot();

    const totalOutflow = alarms.reduce((sum, a) => sum + Number(a.emi_amount || 0), 0);
    const dueSoonCount = alarms.filter((a) => a.is_due_soon).length;
    const paidCount = alarms.filter((a) => a.is_paid_current_cycle).length;

    document.getElementById('alarms-stat-total').textContent = formatINR(totalOutflow);
    document.getElementById('alarms-stat-duesoon').textContent = String(dueSoonCount);
    document.getElementById('alarms-stat-paid').textContent = String(paidCount);

    const listEl = document.getElementById('alarms-list');
    if (!listEl) return;

    if (!alarms.length) {
      listEl.innerHTML = `<div class="md:col-span-2 cc-card p-8 text-center text-sm text-slate-500">${escapeHtml(t('alarms.emptyState'))}</div>`;
      return;
    }

    listEl.innerHTML = alarms.map((a) => {
      const badge = formatCountdownBadge(a);
      const borderClass = a.is_due_soon
        ? 'border-l-4 border-l-ambercc'
        : (a.is_paid_current_cycle ? 'border-l-4 border-l-emeraldcc' : '');

      return `
        <div data-alarm-card="${a.id}" class="cc-card cc-card-hover ${borderClass} p-5 cursor-pointer flex flex-col justify-between gap-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="font-display font-bold text-base text-navy">${escapeHtml(a.title)}</h3>
              <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(a.lender_name)}</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${badge.cls}">${escapeHtml(badge.text)}</span>
          </div>

          <div class="flex items-end justify-between border-t border-slate-100 pt-3">
            <div>
              <p class="font-display text-xl font-bold text-navy tabular-nums">${formatINR(a.emi_amount)}<span class="text-xs font-normal text-slate-500">/mo</span></p>
              <p class="text-xs text-slate-500 mt-0.5 tabular-nums">${a.next_due_date} · ${escapeHtml(t('alarms.remainingTenureShort', { months: a.effective_remaining_months }))}</p>
            </div>
            <span class="text-xs font-semibold text-emeraldcc">${escapeHtml(t('alarms.alertWindowShort', { days: a.advance_alert_days }))} →</span>
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-alarm-card]').forEach((card) => {
      card.addEventListener('click', () => openDrawer(Number(card.getAttribute('data-alarm-card'))));
    });
  }

  function openDrawer(alarmId) {
    const { t, formatINR } = window.CoinCraftI18n;
    const alarm = alarms.find((a) => a.id === alarmId);
    if (!alarm) return;
    activeDrawerAlarmId = alarm.id;

    const badge = formatCountdownBadge(alarm);
    document.getElementById('drawer-title').textContent = alarm.title;
    document.getElementById('drawer-lender').textContent = alarm.lender_name;
    const pill = document.getElementById('drawer-status-pill');
    pill.textContent = badge.text;
    pill.className = `inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${badge.cls}`;

    document.getElementById('drawer-emi').textContent = formatINR(alarm.emi_amount);
    document.getElementById('drawer-countdown').textContent = alarm.days_until_due === 0
      ? t('header.dueToday')
      : t('header.dueInDays', { days: alarm.days_until_due });
    document.getElementById('drawer-next-due').textContent = alarm.next_due_date;
    document.getElementById('drawer-tenure').textContent = t('alarms.remainingTenureShort', { months: alarm.effective_remaining_months });
    document.getElementById('drawer-commitment').textContent = formatINR(alarm.total_remaining_commitment);
    document.getElementById('drawer-window').textContent = t('alarms.alertWindowShort', { days: alarm.advance_alert_days });
    document.getElementById('drawer-cycle').textContent = alarm.active_period;

    const paidBtn = document.getElementById('drawer-toggle-paid-btn');
    if (alarm.is_paid_current_cycle) {
      paidBtn.textContent = t('alarms.unmarkPaidBtn');
      paidBtn.className = 'w-full py-2.5 px-4 rounded-xl border border-emeraldcc text-emeraldcc bg-emeraldcc-pale hover:bg-emerald-100 text-sm font-semibold transition';
    } else {
      paidBtn.textContent = t('alarms.markPaidBtn');
      paidBtn.className = 'w-full py-2.5 px-4 rounded-xl bg-emeraldcc hover:bg-emeraldcc-hover text-white text-sm font-semibold shadow-sm transition';
    }

    document.getElementById('emi-drawer-backdrop').classList.remove('hidden');
  }

  function closeDrawer() {
    activeDrawerAlarmId = null;
    document.getElementById('emi-drawer-backdrop').classList.add('hidden');
  }

  function openModal(alarm = null) {
    const { t } = window.CoinCraftI18n;
    const isEdit = Boolean(alarm && alarm.id);
    document.getElementById('alarm-modal-title').textContent = isEdit ? t('alarms.modalEditTitle') : t('alarms.modalAddTitle');
    document.getElementById('alarm-edit-id').value = isEdit ? String(alarm.id) : '';
    document.getElementById('alarm-title-input').value = alarm?.title || '';
    document.getElementById('alarm-lender-input').value = alarm?.lender_name || '';
    document.getElementById('alarm-amount-input').value = alarm?.emi_amount || '';
    document.getElementById('alarm-dueday-input').value = alarm?.due_day || 5;
    document.getElementById('alarm-tenure-input').value = alarm?.remaining_tenure_months || 12;
    document.getElementById('alarm-window-input').value = alarm?.advance_alert_days || 4;
    document.getElementById('alarm-modal-backdrop').classList.remove('hidden');
  }

  function openCreateModalPrefilled(prefill) {
    openModal({ ...prefill, id: null });
  }

  function closeModal() {
    document.getElementById('alarm-modal-backdrop').classList.add('hidden');
  }

  async function fetchAlarms() {
    try {
      const res = await fetch('/api/alarms');
      if (!res.ok) return;
      const data = await res.json();
      alarms = data.alarms || [];
      renderAlarmsList();
      if (activeDrawerAlarmId) {
        const refreshed = alarms.find((a) => a.id === activeDrawerAlarmId);
        if (refreshed) openDrawer(refreshed.id);
        else closeDrawer();
      }
    } catch (err) {
      console.error('Failed to fetch alarms:', err);
    }
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    const { t } = window.CoinCraftI18n;
    const editId = document.getElementById('alarm-edit-id').value;
    const payload = {
      title: document.getElementById('alarm-title-input').value.trim(),
      lender_name: document.getElementById('alarm-lender-input').value.trim(),
      emi_amount: Number(document.getElementById('alarm-amount-input').value),
      due_day: Number(document.getElementById('alarm-dueday-input').value),
      remaining_tenure_months: Number(document.getElementById('alarm-tenure-input').value),
      advance_alert_days: Number(document.getElementById('alarm-window-input').value),
    };

    const url = editId ? `/api/alarms/${editId}` : '/api/alarms';
    const method = editId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      closeModal();
      window.CoinCraftApp.showToast(t(editId ? 'alarms.toastUpdated' : 'alarms.toastCreated'));
      await fetchAlarms();
      if (!editId) window.CoinCraftApp.switchTab('alarms');
    }
  }

  async function togglePaidCurrent() {
    if (!activeDrawerAlarmId) return;
    const { t } = window.CoinCraftI18n;
    const res = await fetch(`/api/alarms/${activeDrawerAlarmId}/toggle-paid`, { method: 'PATCH' });
    if (res.ok) {
      const data = await res.json();
      window.CoinCraftApp.showToast(data.alarm.is_paid_current_cycle ? t('alarms.toastPaid') : t('alarms.toastUnpaid'));
      await fetchAlarms();
    }
  }

  async function deleteActiveAlarm() {
    if (!activeDrawerAlarmId) return;
    const { t } = window.CoinCraftI18n;
    if (!window.confirm(t('alarms.confirmDelete'))) return;
    const res = await fetch(`/api/alarms/${activeDrawerAlarmId}`, { method: 'DELETE' });
    if (res.ok) {
      closeDrawer();
      window.CoinCraftApp.showToast(t('alarms.toastDeleted'));
      await fetchAlarms();
    }
  }

  function updateNotifyButtonLabel() {
    const { t } = window.CoinCraftI18n;
    const btn = document.getElementById('browser-notify-btn');
    if (!btn) return;
    if ('Notification' in window && Notification.permission === 'granted') {
      btn.textContent = t('header.browserAlertsEnabled');
    } else {
      btn.textContent = t('header.enableBrowserAlerts');
    }
  }

  function init() {
    document.getElementById('open-create-alarm-btn')?.addEventListener('click', () => openModal());
    document.getElementById('close-alarm-modal-btn')?.addEventListener('click', closeModal);
    document.getElementById('cancel-alarm-modal-btn')?.addEventListener('click', closeModal);
    document.getElementById('alarm-form')?.addEventListener('submit', handleFormSubmit);

    document.getElementById('close-drawer-btn')?.addEventListener('click', closeDrawer);
    document.getElementById('emi-drawer-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'emi-drawer-backdrop') closeDrawer();
    });
    document.getElementById('drawer-toggle-paid-btn')?.addEventListener('click', togglePaidCurrent);
    document.getElementById('drawer-edit-btn')?.addEventListener('click', () => {
      const alarm = alarms.find((a) => a.id === activeDrawerAlarmId);
      if (alarm) {
        closeDrawer();
        openModal(alarm);
      }
    });
    document.getElementById('drawer-delete-btn')?.addEventListener('click', deleteActiveAlarm);

    document.getElementById('emi-banner-review-btn')?.addEventListener('click', () => {
      const dueSoon = alarms.filter((a) => a.is_due_soon);
      if (dueSoon.length > 0) openDrawer(dueSoon[0].id);
      else window.CoinCraftApp.switchTab('alarms');
    });

    document.getElementById('browser-notify-btn')?.addEventListener('click', async () => {
      if (!('Notification' in window)) return;
      await Notification.requestPermission();
      updateNotifyButtonLabel();
      const dueSoon = alarms.filter((a) => a.is_due_soon);
      triggerBrowserNotificationIfPermitted(dueSoon);
    });

    window.CoinCraftI18n.onChange(() => {
      updateNotifyButtonLabel();
      renderAlarmsList();
      if (activeDrawerAlarmId) openDrawer(activeDrawerAlarmId);
    });

    updateNotifyButtonLabel();
    fetchAlarms();
  }

  return { init, fetchAlarms, openCreateModalPrefilled };
})();

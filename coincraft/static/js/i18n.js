/**
 * CoinCraft Bilingual Localization Engine (English <-> Hindi) & INR Formatter.
 */
window.CoinCraftI18n = (() => {
  const dictionaries = {};
  let currentLang = localStorage.getItem('coincraft_lang') || 'en';
  const listeners = new Set();

  async function loadLanguage(lang) {
    if (!dictionaries[lang]) {
      const response = await fetch(`/static/locales/${lang}.json`, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`Failed to load locale ${lang}`);
      }
      dictionaries[lang] = await response.json();
    }
  }

  function t(keyPath, vars = {}) {
    const dict = dictionaries[currentLang] || dictionaries.en || {};
    const parts = keyPath.split('.');
    let value = dict;
    for (const part of parts) {
      if (value && typeof value === 'object' && part in value) {
        value = value[part];
      } else {
        value = undefined;
        break;
      }
    }
    if (value === undefined) return keyPath;
    if (typeof value === 'string') {
      return value.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
    }
    return value;
  }

  function formatINR(amount) {
    const num = Number(amount) || 0;
    return '₹' + Math.round(num).toLocaleString('en-IN');
  }

  function applyDomTranslations() {
    document.documentElement.lang = currentLang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const translated = t(key);
      if (typeof translated === 'string') {
        el.textContent = translated;
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      const translated = t(key);
      if (typeof translated === 'string') {
        el.setAttribute('placeholder', translated);
      }
    });

    const btnEn = document.getElementById('lang-en');
    const btnHi = document.getElementById('lang-hi');
    if (btnEn && btnHi) {
      if (currentLang === 'en') {
        btnEn.className = 'px-2.5 py-1.5 rounded-md text-xs font-semibold transition bg-white text-navy shadow-sm';
        btnHi.className = 'px-2.5 py-1.5 rounded-md text-xs font-semibold transition text-slate-200 hover:text-white';
      } else {
        btnHi.className = 'px-2.5 py-1.5 rounded-md text-xs font-semibold transition bg-white text-navy shadow-sm';
        btnEn.className = 'px-2.5 py-1.5 rounded-md text-xs font-semibold transition text-slate-200 hover:text-white';
      }
    }
  }

  async function setLanguage(lang) {
    const normalized = lang === 'hi' ? 'hi' : 'en';
    await loadLanguage(normalized);
    currentLang = normalized;
    localStorage.setItem('coincraft_lang', currentLang);
    applyDomTranslations();
    listeners.forEach((cb) => cb(currentLang));
  }

  async function init() {
    await loadLanguage('en');
    if (currentLang !== 'en') {
      await loadLanguage(currentLang);
    }
    applyDomTranslations();
    document.getElementById('lang-en')?.addEventListener('click', () => setLanguage('en'));
    document.getElementById('lang-hi')?.addEventListener('click', () => setLanguage('hi'));
  }

  function onChange(cb) {
    listeners.add(cb);
  }

  function getLang() {
    return currentLang;
  }

  return { init, setLanguage, t, formatINR, onChange, getLang };
})();

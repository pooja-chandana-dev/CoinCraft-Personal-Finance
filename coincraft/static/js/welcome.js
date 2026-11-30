/**
 * Welcome Hero & Rotating Money-Saving Quote Card.
 */
window.CoinCraftWelcome = (() => {
  let activeQuote = null;

  function renderQuote() {
    if (!activeQuote) return;
    const lang = window.CoinCraftI18n.getLang();
    const textEl = document.getElementById('quote-text');
    const authorEl = document.getElementById('quote-author');
    const catEl = document.getElementById('quote-category');

    if (textEl) {
      textEl.textContent = lang === 'hi' ? activeQuote.text_hi : activeQuote.text_en;
    }
    if (authorEl) {
      authorEl.textContent = `— ${lang === 'hi' ? activeQuote.author_hi : activeQuote.author_en}`;
    }
    if (catEl) {
      catEl.textContent = activeQuote.category || 'wisdom';
    }
  }

  async function fetchRandomQuote() {
    try {
      const excludeParam = activeQuote?.id ? `?exclude_id=${activeQuote.id}` : '';
      const res = await fetch(`/api/quotes/random${excludeParam}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.quote) {
        activeQuote = data.quote;
        renderQuote();
      }
    } catch (err) {
      console.error('Failed to fetch quote:', err);
    }
  }

  function init() {
    document.getElementById('cycle-quote-btn')?.addEventListener('click', fetchRandomQuote);
    window.CoinCraftI18n.onChange(renderQuote);
    fetchRandomQuote();
  }

  return { init, renderQuote };
})();

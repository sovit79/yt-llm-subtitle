// Copies the Solana donation address on the help page.
(function () {
  try {
    const verEl = document.getElementById('helpVersion');
    const mv = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) ? chrome.runtime.getManifest().version : '';
    if (verEl && mv) verEl.textContent = `v${mv}`;
  } catch (e) {
    /* ignore */
  }
  const btn = document.getElementById('helpCopySol');
  const addrEl = document.getElementById('helpSolAddr');
  if (!btn || !addrEl) return;
  btn.addEventListener('click', async function () {
    const addr = String(addrEl.textContent || '').trim();
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(addr);
        ok = true;
      }
    } catch (e) {
      ok = false;
    }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = addr;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (e) {
        ok = false;
      }
    }
    const old = btn.textContent;
    const tr = (globalThis.YTSubI18n && globalThis.YTSubI18n.t) ? globalThis.YTSubI18n.t : (x) => x;
    btn.textContent = ok ? tr('복사됨!') : tr('길게 눌러 복사');
    setTimeout(function () {
      btn.textContent = old || tr('복사');
    }, 1600);
  });
})();

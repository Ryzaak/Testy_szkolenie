document.addEventListener('submit', e => { const t = e.target.dataset.pytaj; if (t && !confirm(t)) e.preventDefault(); });
let zmiany = false; document.addEventListener('input', () => zmiany = true); document.addEventListener('submit', e => { if (!e.defaultPrevented) zmiany = false; });
addEventListener('beforeunload', e => { if (zmiany) e.preventDefault(); });

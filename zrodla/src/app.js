const $ = (s, o = document) => o.querySelector(s), $$ = (s, o = document) => [...o.querySelectorAll(s)];
const root = document.documentElement, cichy = matchMedia('(prefers-reduced-motion:reduce)').matches;
const bez3d = () => { root.classList.add('bez3d'); };
const ok3d = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
const widac = (el, f, m = '0px') => new IntersectionObserver(e => f(e[0].isIntersecting), { rootMargin: m }).observe(el);

/* ---- treści z panelu ---- */
let dane = { firma: {} };
const treść = fetch('dane/strona.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject()).then(d => {
  dane = d; const f = d.firma || {};
  for (const e of $$('[data-t]')) { const t = d.teksty?.[e.dataset.t]; if (t && t !== e.textContent) e.textContent = t; }
  if (f.nazwa) $$('[data-firma=nazwa]').forEach(e => e.textContent = f.nazwa);
  const ad = $('#adres'), dod = (t, h) => { const e = document.createElement(h ? 'a' : 'span'); e.textContent = t; if (h) e.href = h; ad.append(e); };
  if (f.telefon) dod(f.telefon, 'tel:' + f.telefon.replace(/[^\d+]/g, ''));
  if (f.email) dod(f.email, 'mailto:' + f.email);
  if (f.adres) dod(f.adres); if (f.obszar) dod(f.obszar); if (f.godziny) dod(f.godziny);
  if (/^https:\/\//.test(f.facebook || '')) dod('Facebook', f.facebook); if (/^https:\/\//.test(f.instagram || '')) dod('Instagram', f.instagram);
  $('#stopDane').textContent = [f.adres, f.nip && 'NIP ' + f.nip].filter(Boolean).join(', ');
  if (Array.isArray(d.faq)) { const w = $('#faq'); w.replaceChildren(...d.faq.map(q => { const a = document.createElement('details'), s = document.createElement('summary'), p = document.createElement('p'); s.textContent = q.p; p.textContent = q.o; a.append(s, p); return a; })); }
  const g = (d.realizacje || []).filter(x => /^zdjecia\/[\w.-]+$/.test(x.plik));
  if (g.length) {
    $$('[data-tylko=realizacje]').forEach(e => e.hidden = false);
    $('#galeria').append(...g.map(x => { const b = document.createElement('button'), i = new Image; b.type = 'button'; i.src = x.plik; i.loading = 'lazy'; i.alt = x.opis || 'Realizacja'; if (x.w) { i.width = x.w; i.height = x.h; i.style.height = 'auto'; } b.append(i); if (x.opis) { const s = document.createElement('span'); s.textContent = x.opis; b.append(s); } b.onclick = () => { const l = $('#lupa'); $('img', l).src = x.plik; $('img', l).alt = i.alt; $('p', l).textContent = x.opis || ''; l.showModal(); }; return b; }));
  }
}).catch(() => {});
$('#lupa').onclick = e => { if (e.target === e.currentTarget || e.target.dataset.zamknij !== undefined) e.currentTarget.close(); };

/* ---- menu ---- */
const gora = $('#gora'), mb = $('.menu-b');
const menu = o => { gora.classList.toggle('otw', o); mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Zamknij' : 'Menu'; };
mb.onclick = () => menu(!gora.classList.contains('otw')); $('#menu').onclick = e => { if (e.target.closest('a')) menu(false); };
addEventListener('keydown', e => { if (e.key === 'Escape' && gora.classList.contains('otw')) { menu(false); mb.focus(); } });

/* ---- film ---- */
const sek = $('#film'), kadr = $('.kadr'), sceny = $$('.s'), postep = () => Math.min(1, Math.max(0, scrollY / Math.max(1, sek.offsetHeight - innerHeight)));
let film, p = postep(), widocznyFilm = true, mx = 0, my = 0, cmx = 0, cmy = 0;
function napisy(p) {
  for (const s of sceny) {
    const a = +s.dataset.od, b = +s.dataset.do, w = .018, k = Math.min(1, Math.max(0, Math.min((p - a) / w, (b - p) / w)));
    s.style.opacity = k; s.style.transform = cichy ? '' : `translateY(${(p < (a + b) / 2 ? 1 : -1) * (1 - k) * 28}px)`; s.classList.toggle('on', k > .02);
  }
  const noc = p > .835; kadr.classList.toggle('noc', noc); gora.classList.toggle('noc', noc);
  gora.classList.toggle('pelna', scrollY > sek.offsetHeight - 60);
  const m = Math.round((340 + p * 930) / 5) * 5; $('#zegar').textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; $('#wsk').style.width = p * 100 + '%';
}
let gra = 0; const stop = () => { if (gra) { cancelAnimationFrame(gra); gra = 0; root.style.scrollBehavior = ''; } };
$('#graj').onclick = () => {
  stop(); root.style.scrollBehavior = 'auto'; const kon = sek.offsetHeight - innerHeight, od = scrollY; let t0;
  const krok = t => { t0 ??= t; const x = Math.min(1, (t - t0) / 42000); scrollTo(0, od + (kon - od) * x); gra = x < 1 ? requestAnimationFrame(krok) : (root.style.scrollBehavior = '', 0); }; gra = requestAnimationFrame(krok);
};
for (const z of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(z, stop, { passive: true });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !cichy) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });

/* ---- konfigurator ---- */
const TYP = {
  altana: { n: 'Altana', o: 'Dach dwuspadowy, balustrada z trzech stron i miejsce na stół. Otwarta od frontu.', L: [3, 8, 4.8], W: [2.6, 5, 3.4], H: [2.2, 3, 2.45], d: 'Pokrycie dachu', p: true },
  wiata: { n: 'Wiata', o: 'Na samochód, drewno lub sprzęt. Jednospadowy dach odprowadza wodę do tyłu, a tylna ściana z desek osłania od wiatru.', L: [3, 9, 5.8], W: [2.6, 6.5, 3.6], H: [2.1, 3, 2.3], d: 'Pokrycie dachu', p: false },
  pergola: { n: 'Taras z pergolą', o: 'Podłoga z desek i lekka konstrukcja nad nią. Listwy dają cień w południe, można po nich puścić winorośl.', L: [3, 9, 5], W: [2.4, 5, 3.4], H: [2.2, 3, 2.5], d: 'Listwy zacieniające', p: true },
  domek: { n: 'Domek szkieletowy', o: 'Szkielet z drewna konstrukcyjnego, który potem ociepla się i obudowuje. Tu widać go tak, jak wygląda w połowie budowy.', L: [4, 10, 6], W: [3, 7, 4.4], H: [2.6, 3.4, 2.9], d: 'Pokrycie dachu', p: null },
  wiezba: { n: 'Więźba dachowa', o: 'Krokwie, płatwie, słupy i jętki na murowanych ścianach. Wymiary dotyczą budynku liczonego po murze.', L: [5, 14, 8], W: [4, 10, 6.4], H: [2.2, 3.4, 2.5], d: 'Deskowanie i pokrycie', p: null },
};
const pl = (x, d) => x.toLocaleString('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d });
let typ = 'altana', konf, T3; const pole = ['L', 'W', 'H'];
const param = () => ({ L: +$('#L').value, W: +$('#W').value, H: +$('#H').value, dach: $('#dach').checked, podloga: TYP[typ].p === null ? true : $('#podloga').checked });
const kolor = () => $('[name=kolor]:checked').value;
function przelicz(animuj) {
  const a = param(); for (const k of pole) $('#o' + k).textContent = pl(a[k], k === 'H' ? 2 : 1) + ' m';
  $('#wP').textContent = pl(a.L * a.W, 1) + ' m²'; if (!T3) return;
  const s = T3.podsumuj(konf ? konf.buduj(typ, a, kolor(), animuj && !cichy) : T3.TYPY[typ](a)); $('#wV').textContent = pl(s.m3, 2) + ' m³'; $('#wN').textContent = s.n;
}
function wybierz(t) {
  typ = t; const d = TYP[t]; $$('[data-typ]').forEach(b => b.setAttribute('aria-pressed', b.dataset.typ === t)); $('#opis').textContent = d.o; $('#nDach').textContent = d.d;
  for (const k of pole) { const e = $('#' + k);[e.min, e.max] = d[k]; e.value = d[k][2]; } $('#lPod').hidden = d.p === null; $('#podloga').checked = !!d.p; $('#dach').checked = t !== 'wiezba'; $('#model').setAttribute('aria-label', 'Model 3D: ' + d.n); przelicz(true);
}
$$('[data-typ]').forEach(b => b.onclick = () => { wybierz(b.dataset.typ); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: cichy ? 'auto' : 'smooth' }); });
let plan = 0; $('#ustaw').addEventListener('input', () => { if (!plan) plan = requestAnimationFrame(() => { plan = 0; przelicz(false); }); });
const pokazProjekt = t => { $('#projekt').hidden = !t; $('#projekt p').textContent = t; $('#projektPole').value = t; };
const doForm = () => { $('#kontakt').scrollIntoView(); setTimeout(() => $('[name=imie]').focus({ preventScroll: true }), cichy ? 0 : 700); };
$('#wyslijProjekt').onclick = () => { const a = param(), d = TYP[typ]; pokazProjekt(`${d.n}, ${pl(a.L, 1)} × ${pl(a.W, 1)} m, wysokość ${pl(a.H, 2)} m, ${d.d.toLowerCase()}: ${a.dach ? 'tak' : 'nie'}${d.p === null ? '' : `, podłoga: ${a.podloga ? 'tak' : 'nie'}`}, kolor: ${$('[name=kolor]:checked').parentElement.textContent.trim().toLowerCase()}`); doForm(); };
$('#usunProjekt').onclick = () => pokazProjekt(''); wybierz('altana');

/* ---- złącza ---- */
const ZO = {
  czop: 'Koniec słupa zwęża się w czop i wchodzi w gniazdo belki. Drewniany kołek nie pozwala mu wyjść. Tak łączy się słupy z płatwiami.',
  ogon: 'Końcówka rozszerza się jak ogon jaskółki, więc belki nie da się wyciągnąć w bok. Wchodzi tylko od góry. Dobra do belek stropowych i ściągów.',
  zamek: 'Z każdej belki znika połowa grubości, a obie zostają na jednym poziomie. Prosta i mocna tam, gdzie belki się krzyżują.',
};
let zl, zlId = 'czop'; const zlacz = id => { zlId = id; $$('[data-zl]').forEach(b => b.setAttribute('aria-pressed', b.dataset.zl === id)); $('#zlOpis').textContent = ZO[id]; zl?.pokaz(id); };
$$('[data-zl]').forEach(b => b.onclick = () => zlacz(b.dataset.zl)); $('#roz').oninput = e => { if (zl) zl.rozC = e.target.value / 100; }; zlacz('czop');

/* ---- 3D ---- */
if (!ok3d) { bez3d(); import('./timber.js').then(m => { T3 = m; przelicz(); }); }
else {
  napisy(p); let vK = false, vZ = false, blad = false;
  import('./film.js').then(m => { film = new m.Film($('#scena')); window.__film = film; film.rozmiar(); film.rysuj(p, 0); kadr.classList.add('gotowa'); }).catch(e => { console.error(e); blad = true; bez3d(); });
  widac(sek, v => widocznyFilm = v);
  const wars = () => import('./warsztat.js'); let zal = 0;
  widac($('#budujemy'), async v => { if (v && !zal) { zal = 1; const [w, t] = await Promise.all([wars(), import('./timber.js')]); T3 = t; konf = new w.Konfigurator($('#model')); przelicz(true); } }, '60% 0px');
  widac($('#model'), v => vK = v); widac($('#zlacze'), v => vZ = v);
  widac($('#zlacza'), async v => { if (v && !zl) { const w = await wars(); if (!zl) { zl = new w.Zlacza($('#zlacze')); zl.roz = zl.rozC = $('#roz').value / 100; zlacz(zlId); } } }, '50% 0px');
  const petla = t => {
    requestAnimationFrame(petla); if (blad) { gora.classList.toggle('pelna', scrollY > 40); return; }
    const cel = postep(); p += (cel - p) * (cichy ? 1 : .11); if (Math.abs(cel - p) < 1e-5) p = cel;
    if (window.__p !== undefined) p = window.__p;
    if (widocznyFilm) { cmx += (mx - cmx) * .05; cmy += (my - cmy) * .05; film?.rysuj(p, cichy ? 0 : t, cmx, -cmy); } napisy(p);
    if (vK && konf) konf.rysuj(t); if (vZ && zl) zl.rysuj();
  }; requestAnimationFrame(petla);
}
if (!ok3d) addEventListener('scroll', () => gora.classList.toggle('pelna', scrollY > 40), { passive: true });

/* ---- formularz ---- */
const fo = $('#formularz'), stan = $('#stan'), powiedz = (t, zle) => { stan.textContent = t; stan.classList.toggle('zle', !!zle); };
fo.onsubmit = async e => {
  e.preventDefault(); const zle = [...fo.elements].filter(x => x.willValidate && !x.checkValidity()); [...fo.elements].forEach(x => x.setAttribute?.('aria-invalid', zle.includes(x)));
  if (zle.length) { const n = { imie: 'imię i nazwisko', email: 'poprawny adres e-mail', wiadomosc: 'wiadomość', zgoda: 'zgodę pod formularzem' }; powiedz('Uzupełnij: ' + zle.map(x => n[x.name] || x.name).join(', ') + '.', 1); zle[0].focus(); return; }
  const b = $('[type=submit]', fo); b.disabled = true; powiedz('Wysyłam…');
  try {
    const r = await fetch(fo.action, { method: 'POST', body: new FormData(fo), headers: { Accept: 'application/json' } }), typT = r.headers.get('content-type') || '';
    if (!typT.includes('json')) throw 'brakPHP'; const o = await r.json();
    if (o.ok) { fo.reset(); pokazProjekt(''); powiedz(`Zapytanie wysłane, numer ${o.numer}.`); const a = document.createElement('a'); a.href = o.link; a.textContent = 'Otwórz swoje zapytanie'; stan.append('\n', a, '\nZapisz ten link: tam zobaczysz odpowiedź i status.'); }
    else powiedz(o.blad || 'Nie udało się wysłać. Spróbuj ponownie za chwilę.', 1);
  } catch (x) {
    powiedz(x === 'brakPHP' ? 'To wersja pokazowa i formularz jeszcze nie wysyła wiadomości.' + (dane.firma?.email ? ' Napisz na ' + dane.firma.email + '.' : '') : 'Brak połączenia. Sprawdź internet i wyślij jeszcze raz, treść zostaje w formularzu.', 1);
  }
  b.disabled = false;
};

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// GitHub Pages nie uruchamia PHP, więc w podglądzie nie pokazujemy wejść do paneli
if (location.hostname.endsWith('.github.io')) $$('footer a[href^="panel"]').forEach(a => a.hidden = true);

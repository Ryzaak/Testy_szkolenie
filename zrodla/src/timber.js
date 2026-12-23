// Generator konstrukcji: z wymiarów powstaje lista elementów (początek, koniec, przekrój w metrach).
const V = (x, y, z) => [x, y, z];

class Lista {
  constructor() { this.p = []; }
  add(stage, kind, a, b, w, h, o = {}) { this.p.push({ stage, kind, a, b, w, h, ...o }); }
  drewno(stage, a, b, w, h, o) { this.add(stage, 'wood', a, b, w, h, o); }
}
const osie = (L, max) => { const n = Math.max(1, Math.ceil(L / max)); return Array.from({ length: n + 1 }, (_, i) => -L / 2 + (L * i) / n); };

function stopa(l, x, z, y = 0) {
  l.add(0, 'stone', V(x, y - .3, z), V(x, y + .06, z), .38, .38, { tint: 0xa9adab });
  l.add(0, 'stone', V(x, y + .06, z), V(x, y + .2, z), .09, .09, { tint: 0x59636a });
}
function podloga(l, L, W, y, stage = 5) {
  for (const x of osie(L - .1, .6)) l.drewno(stage, V(x, y - .09, -W / 2), V(x, y - .09, W / 2), .06, .12);
  const n = Math.floor(W / .146), k = Math.max(1, Math.round(L / 3));
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const z = -W / 2 + (i + .5) * (W / n), s = L / k;
    l.drewno(stage, V(-L / 2 + j * s + .004, y - .015, z), V(-L / 2 + (j + 1) * s - .004, y - .015, z), W / n - .007, .028, { board: 1 });
  }
}
// Połacie dwuspadowe, kalenica wzdłuż X
function dachDwuspadowy(l, o) {
  const { L, W, H, kat = 38, okapX = .4, okapZ = .45, krok = .75, krycie = true, sh = .15, kal = true, laty = false } = o;
  const t = Math.tan(kat * Math.PI / 180), Y = z => H + .05 + (W / 2 - Math.abs(z)) * t;
  const ze = W / 2 + okapZ, c = Math.cos(kat * Math.PI / 180), s = Math.sin(kat * Math.PI / 180);
  if (kal) l.drewno(3, V(-L / 2 - okapX, Y(0) - .17, 0), V(L / 2 + okapX, Y(0) - .17, 0), .1, .18);
  for (const x of osie(L + okapX * 2 - .1, krok)) for (const d of [1, -1])
    l.drewno(3, V(x, Y(ze), d * ze), V(x, Y(.012), d * .012), .07, sh);
  const dl = ze / c, X = L / 2 + okapX + .06;
  const pt = (d, u, off) => { const z = ze - u * c; return V(0, Y(ze) + u * s + off * c, d * (z + off * s)); };
  if (krycie || laty) for (const d of [1, -1]) {
    const up = V(0, c, d * s), kr = laty && !krycie ? .34 : .152, n = Math.floor(dl / kr);
    for (let i = 0; i <= n; i++) {
      const q = pt(d, Math.min(dl - .02, i * kr + .06), sh / 2 + .012);
      l.drewno(4, V(-X, q[1], q[2]), V(X, q[1], q[2]), laty && !krycie ? .05 : .145, laty && !krycie ? .04 : .022, { up, board: 1 });
    }
    if (krycie) {
      const rz = .26, m = Math.ceil(dl / rz), seg = Math.ceil(X * 2 / .62), sz = X * 2 / seg;
      for (let i = 0; i < m; i++) for (let j = -1; j < seg; j++) {
        const x0 = Math.max(-X, -X + (j + (i % 2 ? .5 : 1)) * sz), x1 = Math.min(X, -X + (j + (i % 2 ? 1.5 : 2)) * sz);
        if (x1 - x0 < .05) continue;
        const q = pt(d, Math.min(dl - .06, i * rz + .12), sh / 2 + .05);
        const tilt = .05, up2 = V(0, Math.cos(kat * Math.PI / 180 - tilt), d * Math.sin(kat * Math.PI / 180 - tilt));
        l.add(4, 'roof', V(x0 + .004, q[1], q[2]), V(x1 - .004, q[1], q[2]), .31, .022, { up: up2 });
      }
    }
  }
  if (krycie) for (const d of [1, -1]) l.add(4, 'roof', V(-X, Y(0) + sh / 2 / c + .075, d * .075), V(X, Y(0) + sh / 2 / c + .075, d * .075), .22, .025, { up: V(0, c, d * s) });
  return { Y, t };
}
function mieczeX(l, x, z, y, d, r = .62) { l.drewno(2, V(x, y - r, z), V(x + d * r, y, z), .08, .1); }
function mieczeZ(l, x, z, y, d, r = .62) { l.drewno(2, V(x, y - r, z), V(x, y, z + d * r), .08, .1); }

export function altana({ L, W, H, dach = true, podloga: pod = true, meble = false }) {
  const l = new Lista(), xs = osie(L, 3.2), y0 = pod ? .34 : .2;
  xs.forEach((x, i) => {
    for (const z of [-W / 2, W / 2]) {
      stopa(l, x, z);
      l.drewno(1, V(x, .2, z), V(x, H - .16, z), .14, .14);
      if (i < xs.length - 1) mieczeX(l, x, z, H - .14, 1);
      if (i > 0) mieczeX(l, x, z, H - .14, -1);
      mieczeZ(l, x, z, H - .14, z > 0 ? -1 : 1);
    }
    l.drewno(2, V(x, H - .07, -W / 2 + .07), V(x, H - .07, W / 2 - .07), .12, .16);
  });
  for (const z of [-W / 2, W / 2]) l.drewno(2, V(-L / 2 - .4, H - .08, z), V(L / 2 + .4, H - .08, z), .14, .16);
  const { Y } = dachDwuspadowy(l, { L, W, H, krycie: dach });
  for (const x of [xs[0], xs[xs.length - 1]]) l.drewno(3, V(x, H + .01, 0), V(x, Y(0) - .26, 0), .12, .12);
  if (pod) podloga(l, L + .16, W + .16, y0);
  // balustrada: tył i boki, krzyżulce w każdym polu
  const pole = (a, b) => {
    const m = (p, y, k = 0) => V(p[0] + (b[0] - a[0]) * k, y, p[1] + (b[1] - a[1]) * k), A = [a[0], a[1]];
    l.drewno(5, m(A, y0 + .92), m(A, y0 + .92, 1), .1, .06);
    l.drewno(5, m(A, y0 + .14), m(A, y0 + .14, 1), .07, .07);
    l.drewno(5, m(A, y0 + .17, .03), m(A, y0 + .89, .97), .05, .06);
    l.drewno(5, m(A, y0 + .89, .03), m(A, y0 + .17, .97), .045, .055);
  };
  for (let i = 0; i < xs.length - 1; i++) pole([xs[i] + .07, -W / 2], [xs[i + 1] - .07, -W / 2]);
  for (const x of [xs[0], xs[xs.length - 1]]) pole([x, -W / 2 + .07], [x, W / 2 - .07]);
  if (meble) {
    const dt = Math.min(2.4, L * .5);
    for (let i = 0; i < 5; i++) l.drewno(5, V(-dt / 2, y0 + .74, -.34 + i * .165), V(dt / 2, y0 + .74, -.34 + i * .165), .155, .045, { board: 1 });
    for (const sx of [-1, 1]) {
      const x = sx * (dt / 2 - .35);
      l.drewno(5, V(x, y0, -.38), V(x, y0 + .7, .3), .08, .08); l.drewno(5, V(x + .082, y0, .38), V(x + .082, y0 + .7, -.3), .08, .08);
      l.drewno(5, V(x, y0 + .68, -.4), V(x, y0 + .68, .4), .08, .06);
      for (const sz of [-1, 1]) l.drewno(5, V(x, y0, sz * .82), V(x, y0 + .41, sz * .82), .26, .07);
    }
    for (const sz of [-1, 1]) for (const k of [-.08, .08]) l.drewno(5, V(-dt / 2, y0 + .43, sz * .82 + k), V(dt / 2, y0 + .43, sz * .82 + k), .15, .045, { board: 1 });
  }
  return l.p;
}

export function wiata({ L, W, H, dach = true, podloga: pod = false }) {
  const l = new Lista(), xs = osie(L, 3.1), sp = .12, yp = H + W * sp;
  const Y = z => H + (z + W / 2) * sp;
  xs.forEach((x, i) => {
    for (const [z, h] of [[-W / 2, H], [W / 2, yp]]) {
      stopa(l, x, z); l.drewno(1, V(x, .2, z), V(x, h - .18, z), .14, .14);
      if (i < xs.length - 1) mieczeX(l, x, z, h - .16, 1, .7);
      if (i > 0) mieczeX(l, x, z, h - .16, -1, .7);
    }
  });
  for (const [z, h] of [[-W / 2, H], [W / 2, yp]]) l.drewno(2, V(-L / 2 - .35, h - .09, z), V(L / 2 + .35, h - .09, z), .14, .18);
  for (const x of osie(L + .6, .7)) l.drewno(3, V(x, Y(-W / 2 - .4) + .07, -W / 2 - .4), V(x, Y(W / 2 + .5) + .07, W / 2 + .5), .07, .16);
  if (dach) {
    const n = Math.floor((W + .9) / .152), up = V(0, 1, -sp);
    for (let i = 0; i <= n; i++) { const z = -W / 2 - .38 + i * .152; l.drewno(4, V(-L / 2 - .38, Y(z) + .163, z), V(L / 2 + .38, Y(z) + .163, z), .146, .022, { up, board: 1 }); }
    const m = Math.ceil((L + .8) / .5);
    for (let i = 0; i < m; i++) { const x = -L / 2 - .4 + (i + .5) * (L + .8) / m; l.add(4, 'roof', V(x, Y(-W / 2 - .45) + .19, -W / 2 - .45), V(x, Y(W / 2 + .55) + .19, W / 2 + .55), (L + .8) / m - .01, .02); l.add(4, 'roof', V(x - (L + .8) / m / 2, Y(-W / 2 - .45) + .21, -W / 2 - .45), V(x - (L + .8) / m / 2, Y(W / 2 + .55) + .21, W / 2 + .55), .03, .045); }
  }
  for (let y = .4; y < H - .75; y += .13) l.drewno(5, V(-L / 2, y, -W / 2 - .085), V(L / 2, y, -W / 2 - .085), .022, .095, { board: 1 });
  if (pod) podloga(l, L + .16, W + .16, .34);
  return l.p;
}

export function pergola({ L, W, H, dach = true, podloga: pod = true }) {
  const l = new Lista(), xs = osie(L, 3.6);
  for (const x of xs) for (const z of [-W / 2, W / 2]) {
    stopa(l, x, z); l.drewno(1, V(x, .2, z), V(x, H, z), .14, .14);
    if (x < L / 2 - .1) mieczeX(l, x, z, H - .18, 1, .5);
    if (x > -L / 2 + .1) mieczeX(l, x, z, H - .18, -1, .5);
  }
  for (const z of [-W / 2, W / 2]) for (const k of [-.095, .095]) l.drewno(2, V(-L / 2 - .5, H - .1, z + k), V(L / 2 + .5, H - .1, z + k), .045, .2);
  for (const x of osie(L + .4, .62)) l.drewno(3, V(x, H + .07, -W / 2 - .5), V(x, H + .07, W / 2 + .5), .06, .15);
  if (dach) { const n = Math.round((W + .7) / .2); for (let i = 0; i <= n; i++) { const z = -W / 2 - .35 + i * (W + .7) / n; l.drewno(4, V(-L / 2 - .4, H + .17, z), V(L / 2 + .4, H + .17, z), .045, .05, { board: 1 }); } }
  if (pod) podloga(l, L + 1, W + 1, .34);
  return l.p;
}

export function domek({ L, W, H, dach = true, podloga: pod = true }) {
  const l = new Lista(), y0 = .34, kat = 40, t = Math.tan(kat * Math.PI / 180), g = .145;
  for (const x of osie(L - .3, 2.4)) for (const z of osie(W - .3, 2.4)) stopa(l, x, z, .02);
  podloga(l, L, W, y0, 1);
  const top = H, slup = (P, u, a, b) => l.drewno(2, P(u, a), P(u, b), .045, g);
  const sciana = (P, D, otw, szczyt) => {
    l.drewno(1, P(-D / 2, y0 + .022), P(D / 2, y0 + .022), g, .045);
    for (const k of [.022, .067]) l.drewno(2, P(-D / 2, top - k), P(D / 2, top - k), g, .045);
    const pis = u => { const o = otw.find(o => u > o.a - .03 && u < o.b + .03); return o; };
    const us = osie(D - .05, .6);
    for (const u of us) { const o = pis(u); if (!o) slup(P, u, y0 + .045, top - .09); else { if (o.d > y0 + .1) slup(P, u, y0 + .045, o.d - .045); if (o.g < top - .3) slup(P, u, o.g + .16, top - .09); } }
    for (const o of otw) {
      for (const u of [o.a - .025, o.b + .025]) slup(P, u, y0 + .045, top - .09);
      l.drewno(2, P(o.a, o.g + .08), P(o.b, o.g + .08), g, .16);
      if (o.d > y0 + .1) l.drewno(2, P(o.a, o.d - .022), P(o.b, o.d - .022), g, .045);
    }
    if (szczyt) for (const u of us) { const h = top + (D / 2 - Math.abs(u)) * t - .05; if (h - top > .15) slup(P, u, top, h); }
  };
  const od = (a, w, d, g) => ({ a: a - w / 2, b: a + w / 2, d: y0 + d, g: Math.min(y0 + g, top - .28) });
  const zw = z => (u, y) => V(u, y, z), xw = x => (u, y) => V(x, y, u);
  sciana(zw(W / 2 - .073), L, [od(-L * .2, Math.min(1.5, L * .3), 0, 2.1), od(L * .27, Math.min(1.1, L * .22), .9, 2.1)]);
  sciana(zw(-W / 2 + .073), L, [od(0, Math.min(1.2, L * .3), .9, 2.1)]);
  sciana(xw(-L / 2 + .073), W - .29, [], 1); sciana(xw(L / 2 - .073), W - .29, [od(0, Math.min(1.2, W * .35), .9, 2.1)], 1);
  dachDwuspadowy(l, { L, W, H: top, kat, krok: .62, okapX: .3, okapZ: .35, sh: .17, krycie: dach });
  for (const x of osie(L - .8, 1.3)) l.drewno(3, V(x, top + W * .2 * t, -W * .3), V(x, top + W * .2 * t, W * .3), .045, .14);
  if (pod) for (let i = 0; i < 2; i++) l.drewno(5, V(-L * .2 - .8, .2 - i * .12, W / 2 + .2 + i * .28), V(-L * .2 + .8, .2 - i * .12, W / 2 + .2 + i * .28), .27, .05, { board: 1 });
  return l.p;
}

export function wiezba({ L, W, H, dach = false }) {
  const l = new Lista(), m = .24, h = Math.max(1, H - 1.3), kat = 40, t = Math.tan(kat * Math.PI / 180);
  const rz = Math.round(h / .24), hr = h / rz;
  for (let i = 0; i < rz; i++) {
    const y = (i + .5) * hr, bl = (P, D, o) => { const n = Math.max(1, Math.round(D / .6)); for (let j = -1; j < n; j++) { const a = Math.max(-D / 2, -D / 2 + (j + (o ? .5 : 1)) * D / n), b = Math.min(D / 2, -D / 2 + (j + (o ? 1.5 : 2)) * D / n); if (b - a > .03) l.add(0, 'stone', P(a + .005, y), P(b - .005, y), m, hr - .01, { tint: 0xc9c6bd }); } };
    for (const z of [-1, 1]) bl((u, y) => V(u, y, z * (W / 2 - m / 2)), L, i % 2);
    for (const x of [-1, 1]) bl((u, y) => V(x * (L / 2 - m / 2), y, u), W - 2 * m, i % 2);
  }
  for (const z of [-1, 1]) l.drewno(1, V(-L / 2 - .1, h + .07, z * (W / 2 - .1)), V(L / 2 + .1, h + .07, z * (W / 2 - .1)), .14, .14);
  const { Y } = dachDwuspadowy(l, { L, W: W - .2, H: h + .12, kat, krok: .85, okapX: .3, okapZ: .6, sh: .18, krycie: dach, laty: true });
  const zp = W * .24, yp = Y(zp) - .1;
  for (const z of [-1, 1]) l.drewno(2, V(-L / 2 - .2, yp - .09, z * zp), V(L / 2 + .2, yp - .09, z * zp), .14, .18);
  for (const x of osie(L - .3, 3)) {
    l.drewno(1, V(x, h + .07, -W / 2 + .2), V(x, h + .07, W / 2 - .2), .14, .16);
    for (const z of [-1, 1]) { l.drewno(2, V(x, h + .15, z * zp), V(x, yp - .18, z * zp), .14, .14); for (const d of [-1, 1]) if (Math.abs(x + d * .6) < L / 2) mieczeX(l, x, z * zp, yp - .16, d, .55); }
  }
  for (const x of osie(L + .5, .85)) if (yp + .3 < Y(0) - .3) l.drewno(3, V(x + .06, yp + .05, -zp - .1), V(x + .06, yp + .05, zp + .1), .05, .15);
  return l.p;
}

export const TYPY = { altana, wiata, pergola, domek, wiezba };
export function podsumuj(parts) {
  let m3 = 0, mb = 0, n = 0;
  for (const p of parts) if (p.kind === 'wood') { const d = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]); m3 += d * p.w * p.h; mb += d; n++; }
  return { m3, mb, n };
}

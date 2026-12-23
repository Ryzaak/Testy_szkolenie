import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Konstrukcja, renderer, sloje, KOLORY } from './mesh.js';
import { TYPY } from './timber.js';

function studio(canvas, cien = .3) {
  const r = renderer(canvas, true), s = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 200);
  s.add(new T.HemisphereLight(0xffffff, 0xb9a98c, 2.3));
  const d = new T.DirectionalLight(0xfff1dc, 3); d.position.set(9, 14, 10); d.castShadow = true; d.shadow.mapSize.setScalar(2048); d.shadow.bias = -.0004; d.shadow.normalBias = .03; s.add(d);
  const z = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: cien, color: 0x1d3140 })); z.rotation.x = -Math.PI / 2; z.receiveShadow = true; s.add(z);
  const o = new OrbitControls(cam, canvas); o.enableZoom = false; o.enablePan = false; o.enableDamping = true; o.maxPolarAngle = 1.52; o.minPolarAngle = .5; canvas.style.touchAction = 'pan-y';
  const st = { r, s, cam, d, z, o, w: 0, h: 0, brudny: 4 };
  o.addEventListener('change', () => st.brudny = 2);
  st.rozmiar = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === st.w && h === st.h)) return; st.w = w; st.h = h; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); st.brudny = 2; return true; };
  return st;
}

export class Konfigurator {
  constructor(canvas) { this.st = studio(canvas); this.st.cam.position.set(7, 4, 9); this.start = 0; }
  buduj(typ, par, kolor, animuj) {
    const st = this.st; this.k?.usun();
    const parts = TYPY[typ](par).filter(p => p.kind !== 'stone' || p.b[1] > 0).map(p => p.kind === 'stone' && p.a[1] < 0 ? { ...p, a: [p.a[0], 0, p.a[2]] } : p); this.k = new Konstrukcja(parts, KOLORY[kolor]); st.s.add(this.k); this.par = par;
    this.max = Math.max(...this.k.el.map(e => e.dom.pos.y)); this.kadr(animuj);
    this.start = animuj ? performance.now() : 0; if (animuj) this.klatka(0);
    st.brudny = 3; return parts;
  }
  kadr(reset) {
    const { L, W } = this.par, st = this.st, R = Math.hypot(L + 1.2, W + 1.2, this.max + .3) / 2, f = T.MathUtils.degToRad(st.cam.fov / 2), dist = R / Math.sin(Math.min(f, Math.atan(Math.tan(f) * st.cam.aspect))) * .93;
    const kier = st.cam.position.clone().sub(st.o.target); if (reset) kier.set(.72, .34, .95);
    st.o.target.set(0, this.max * .47, 0); st.cam.position.copy(st.o.target).add(kier.setLength(dist));
    const c = st.d.shadow.camera, q = R + 1.5; Object.assign(c, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 50 }); c.updateProjectionMatrix(); st.o.update();
  }
  klatka(t) {
    const v = new T.Vector3; let kon = true;
    for (const e of this.k.el) { const x = T.MathUtils.clamp((t - e.p.stage * 170 - (e.i % 23) * 9) / 420, 0, 1), s = 1 - Math.pow(1 - x, 4); if (x < 1) kon = false; v.copy(e.dom.pos); v.y += (1 - s) * (e.p.stage ? 1.6 : 0); this.k.ustaw(e, v, e.dom.q, x > 0 || !e.p.stage ? e.dom.s : ZERO); }
    this.k.gotowe(); return kon;
  }
  rysuj(ms) {
    const st = this.st; if (st.rozmiar() && this.k) this.kadr(); st.o.update();
    if (this.start) { if (this.klatka(ms - this.start)) this.start = 0; st.brudny = 2; }
    if (st.brudny > 0) { st.brudny--; st.r.render(st.s, st.cam); }
  }
}
const ZERO = new T.Vector3(.0001, .0001, .0001);

/* ---------- złącza ---------- */
// włókna: 'x' | 'y' | 'z' – kierunek słojów
function uv(g, wl, f = 0) {
  const P = g.attributes.position, N = g.attributes.normal, U = new Float32Array(P.count * 2), i3 = { x: 0, y: 1, z: 2 }[wl];
  for (let i = 0; i < P.count; i++) {
    const p = [P.getX(i), P.getY(i), P.getZ(i)], n = [N.getX(i), N.getY(i), N.getZ(i)].map(Math.abs), a = n.indexOf(Math.max(...n)), in2 = [0, 1, 2].filter(k => k !== i3 && k !== a)[0], in1 = [0, 1, 2].filter(k => k !== i3)[0];
    U[i * 2] = a === i3 ? p[in1] * .12 + f : p[i3] / 1.7 + f; U[i * 2 + 1] = (a === i3 ? p[in2] : p[in2]) / .55 + f * 1.7;
  }
  g.setAttribute('uv', new T.BufferAttribute(U, 2)); return g;
}
const kl = (x0, x1, y0, y1, z0, z1) => new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const wyt = (pts, y0, y1) => { const s = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))); return new T.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0); };
const kolek = (x, y, z, L, os = 'z') => { const g = new T.CylinderGeometry(.018, .016, L, 14); if (os === 'z') g.rotateX(Math.PI / 2); return g.translate(x, y, z); };
const ZL = {
  czop: { // słup z czopem + belka z gniazdem + kołek
    czesci: [
      { wl: 'y', kol: 0xe3ab68, g: [kl(-.1, .1, -.75, -.1, -.1, .1), kl(-.085, .085, -.1, .1, -.032, .032)], ruch: [0, -.42, 0] },
      { wl: 'x', kol: 0xf0c78c, g: [kl(-.75, -.087, -.1, .1, -.1, .1), kl(.087, .75, -.1, .1, -.1, .1), kl(-.087, .087, -.1, .1, .034, .1), kl(-.087, .087, -.1, .1, -.1, -.034)], ruch: [0, .16, 0] },
      { wl: 'z', kol: 0x9c6435, g: [kolek(0, 0, .02, .27)], ruch: [0, .16, .5] },
    ], cam: [1.3, .55, 1.9], y: -.2,
  },
  ogon: { // jaskółczy ogon
    czesci: [
      { wl: 'x', kol: 0xf0c78c, g: [kl(-.75, .75, -.1, 0, -.1, .1), wyt([[-.75, -.1], [-.095, -.1], [-.06, .1], [-.75, .1]], 0, .1), wyt([[.095, -.1], [.75, -.1], [.75, .1], [.06, .1]], 0, .1)], ruch: [0, -.1, 0] },
      { wl: 'z', kol: 0xe3ab68, g: [wyt([[-.093, -.1], [.093, -.1], [.058, .1], [-.058, .1]], .001, .1), kl(-.1, .1, -.1, .1, .102, .85)], ruch: [0, .42, 0] },
    ], cam: [1.35, 1.25, 1.75], y: .02,
  },
  zamek: { // nakładka krzyżowa
    czesci: [
      { wl: 'x', kol: 0xf0c78c, g: [kl(-.8, .8, -.1, 0, -.1, .1), kl(-.8, -.102, 0, .1, -.1, .1), kl(.102, .8, 0, .1, -.1, .1)], ruch: [0, -.12, 0] },
      { wl: 'z', kol: 0xe3ab68, g: [kl(-.1, .1, .001, .1, -.8, .8), kl(-.1, .1, -.1, 0, -.8, -.102), kl(-.1, .1, -.1, 0, .102, .8)], ruch: [0, .4, 0] },
      { wl: 'y', kol: 0x9c6435, g: [kolek(0, .02, 0, .25, 'y')], ruch: [0, .85, 0] },
    ], cam: [1.5, 1.25, 1.6], y: .02,
  },
};
export class Zlacza {
  constructor(canvas) { this.st = studio(canvas, .28); this.st.z.position.y = -.95; this.st.cam.fov = 34; this.st.cam.updateProjectionMatrix(); this.roz = 1; this.rozC = 1; }
  pokaz(id) {
    const st = this.st, z = ZL[id]; if (this.g) this.g.removeFromParent(); this.g = new T.Group; this.cz = z.czesci.map((c, ci) => {
      const gr = new T.Group, m = new T.MeshStandardMaterial({ map: sloje(), color: c.kol, roughness: .78 });
      c.g.forEach(g => { const q = new T.Mesh(uv(g.index ? g.toNonIndexed() : g, c.wl, ci * .31), m); q.castShadow = q.receiveShadow = true; gr.add(q); }); this.g.add(gr); return { gr, r: c.ruch };
    });
    st.s.add(this.g); st.d.position.set(2.5, 4, 2.2); Object.assign(st.d.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: .5, far: 12 }); st.d.shadow.camera.updateProjectionMatrix(); st.d.shadow.normalBias = .006;
    st.z.position.y = id === 'czop' ? -1.2 : -.42;
    this.y = z.y; this.kam = z.cam; this.kadr(true); st.brudny = 3; this.ost = null;
  }
  kadr(reset) { const st = this.st, k = st.cam.position.clone().sub(st.o.target); if (reset) k.set(...this.kam); const f = st.cam.aspect < 1 ? 1.12 / st.cam.aspect : 1.05; st.o.target.set(0, this.y, 0); st.cam.position.copy(st.o.target).add(k.setLength(2.75 * f)); st.o.update(); }
  rysuj() {
    const st = this.st; if (st.rozmiar() && this.g) this.kadr(); st.o.update(); this.roz += (this.rozC - this.roz) * .16;
    if (this.g && this.ost !== this.roz) { if (Math.abs(this.rozC - this.roz) < .0005) this.roz = this.rozC; this.ost = this.roz; for (const c of this.cz) c.gr.position.set(...c.r.map(v => v * this.roz)); st.brudny = 2; }
    if (st.brudny > 0) { st.brudny--; st.r.render(st.s, st.cam); }
  }
}

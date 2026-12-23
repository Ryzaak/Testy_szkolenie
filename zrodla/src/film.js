import * as T from 'three';
import { altana } from './timber.js';
import { Konstrukcja, losowe, renderer } from './mesh.js';

const K = h => new T.Color(h), { lerp, clamp, smoothstep } = T.MathUtils;
// Pory dnia: p, niebo góra, horyzont, słońce (kolor, moc), światło otoczenia, trawa
const PORY = [
  [0, 0x9db9cd, 0xf6d9c4, 0xffc9a0, 1.5, 1.5, 0x7f9277],
  [.16, 0x86b7d8, 0xe4eef0, 0xffe6c4, 2.7, 1.9, 0x7f9a58],
  [.45, 0x74afd9, 0xdcebf1, 0xfff6e6, 3.4, 2.1, 0x7d9b50],
  [.68, 0x8db6cf, 0xf6dcae, 0xffdc9e, 3.2, 1.8, 0x879648],
  [.8, 0x7f93b4, 0xf5b071, 0xffa35a, 2.6, 1.3, 0x75803f],
  [.88, 0x33456d, 0xd9805d, 0xff8648, .9, .75, 0x444f35],
  [.95, 0x101e36, 0x35496a, 0x8fa9d8, .4, .42, 0x25322b],
  [1, 0x0c1829, 0x24374f, 0x8fa9d8, .4, .38, 0x1e2b27],
].map(a => ({ p: a[0], g: K(a[1]), h: K(a[2]), s: K(a[3]), m: a[4], o: a[5], t: K(a[6]) }));
const ETAPY = { 1: [.12, .24], 2: [.27, .41], 3: [.44, .56], 4: [.565, .7], 5: [.72, .84] };
// kamera: p, pozycja, cel
const KAM = [
  [0, 8.6, 1.7, 10.4, .6, 1.5, 0], [.14, 7.6, 1.3, 8.6, .2, 1.3, 0], [.26, 6.2, 1.5, 7, 0, 1.6, 0],
  [.36, 5.4, 2.5, 5.6, 1.1, 2.1, .7], [.46, 1.5, 4.2, 9.2, 0, 2.4, 0], [.58, -6.6, 5.2, 8, 0, 2.5, 0],
  [.68, -8.8, 5, 6.6, 0, 2.4, 0], [.78, -4.6, 2, 8.6, 0, 1.7, 0], [.88, -1.6, 1.9, 11.4, 0, 1.75, 0], [1, 1.2, 1.7, 11, 0, 1.8, 0],
];
const posC = new T.CatmullRomCurve3(KAM.map(k => new T.Vector3(k[1], k[2], k[3])), false, 'centripetal');
const celC = new T.CatmullRomCurve3(KAM.map(k => new T.Vector3(k[4], k[5], k[6])), false, 'centripetal');
const kamT = p => { let i = 0; while (i < KAM.length - 2 && p > KAM[i + 1][0]) i++; return (i + clamp((p - KAM[i][0]) / (KAM[i + 1][0] - KAM[i][0]), 0, 1)) / (KAM.length - 1); };

export class Film {
  constructor(canvas) {
    this.c = canvas; this.r = renderer(canvas); this.maly = innerWidth < 800;
    const s = this.sc = new T.Scene(); s.fog = new T.Fog(0xffffff, 18, 80);
    this.cam = new T.PerspectiveCamera(38, 1, .1, 200);
    this.p = -1; this.cel = 0;
    // niebo
    this.nm = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { g: { value: K(0) }, h: { value: K(0) }, sl: { value: new T.Vector3 }, sk: { value: K(0) }, noc: { value: 0 } },
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform vec3 g,h,sl,sk;uniform float noc;
      float H(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453);}
      void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 c=mix(h,g,1.-pow(1.-min(1.,y*1.9),2.2));
      float a=max(dot(d,normalize(sl)),0.);c+=sk*(pow(a,900.)*1.2+pow(a,24.)*.22+pow(a,5.)*.08)*(1.-noc);
      vec3 q=floor(d*150.);float st=H(q);vec3 f=fract(d*150.)-.5;c+=step(.9965,st)*smoothstep(.45,.05,length(f))*noc*smoothstep(.05,.3,y)*(.35+.65*H(q+7.));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
    });
    const nb = new T.Mesh(new T.SphereGeometry(120, 32, 20), this.nm); nb.frustumCulled = false; this.niebo = nb; s.add(nb);
    // światła
    this.hemi = new T.HemisphereLight(0xffffff, 0x6d6a4c, 1); s.add(this.hemi);
    const d = this.sun = new T.DirectionalLight(0xffffff, 1); d.castShadow = true; d.shadow.mapSize.setScalar(this.maly ? 1024 : 2048);
    Object.assign(d.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 5, far: 60 }); d.shadow.bias = -.0004; d.shadow.normalBias = .025; s.add(d, d.target);
    this.teren(); this.budowa(); this.lampki();
  }
  teren() {
    const r = losowe(11), g = new T.PlaneGeometry(220, 220, 90, 90); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, wys = this.wys = (x, z) => { const d = Math.hypot(x, z), k = smoothstep(d, 11, 45); return k * (Math.sin(x * .07 + 1) * 1.5 + Math.cos(z * .09) * 1.3 + 1.2 + Math.max(0, -z) * .02); };
    for (let i = 0; i < P.count; i++) P.setY(i, wys(P.getX(i), P.getZ(i)) - .02);
    g.computeVertexNormals();
    this.ziemia = new T.MeshStandardMaterial({ roughness: 1 }); const m = new T.Mesh(g, this.ziemia); m.receiveShadow = true; this.sc.add(m);
    // trawa
    const n = this.maly ? 9000 : 26000, tg = new T.BufferGeometry();
    tg.setAttribute('position', new T.Float32BufferAttribute([-.012, 0, 0, .012, 0, 0, .008, .55, .05, -.008, .55, .05, 0, 1, .2], 3));
    tg.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]); tg.setAttribute('normal', new T.Float32BufferAttribute(Array(5).fill([0, 1, 0]).flat(), 3));
    this.czas = { value: 0 };
    this.trawaM = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 1 });
    this.trawaM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); s.uniforms.czas = this.czas; s.vertexShader = 'uniform float czas;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 o=instanceMatrix[3].xyz; transformed.z+=position.y*position.y*.35*(sin(czas*1.3+o.x*.6+o.z*.4)+.4*sin(czas*3.1+o.x*2.));`); };
    const tr = new T.InstancedMesh(tg, this.trawaM, n), o = new T.Object3D, c = new T.Color;
    for (let i = 0; i < n;) {
      const a = r() * 7, R = 1 + Math.pow(r(), .8) * 19, x = Math.cos(a) * R, z = Math.sin(a) * R;
      if (Math.abs(x) < 3.1 && Math.abs(z) < 2.3) continue;
      o.position.set(x, wys(x, z) - .02, z); o.rotation.set(0, r() * 7, 0); const h = (.1 + r() * .17) * (.7 + .5 * Math.sin(x * 1.3) * Math.cos(z * 1.1) + .3); o.scale.set(1.3, h, h); o.updateMatrix();
      tr.setMatrixAt(i, o.matrix); c.setScalar(.72 + r() * .42); c.r *= 1 + r() * .22; tr.setColorAt(i++, c);
    }
    tr.receiveShadow = true; tr.frustumCulled = false; this.sc.add(tr);
    // świerki
    const stoz = [], war = 7;
    for (let k = 0; k < war; k++) { const y = .16 + k * .125, ra = .2 * (1 - k / war) + .03, cg = new T.ConeGeometry(ra, .23, 9, 1, true).toNonIndexed(); cg.rotateY(k * 1.7); cg.translate(0, y + .06, 0); stoz.push(cg); }
    const ps = [], ns = []; stoz.forEach(x => { x.computeVertexNormals(); ps.push(...x.attributes.position.array); ns.push(...x.attributes.normal.array); });
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); sg.setAttribute('normal', new T.Float32BufferAttribute(ns, 3));
    const ile = 520, st = new T.InstancedMesh(sg, new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide }), ile);
    for (let i = 0; i < ile; i++) {
      const a = r() * Math.PI * 2, R = 52 + Math.pow(r(), .8) * 30, x = Math.cos(a) * R, z = Math.sin(a) * R, h = 4.5 + r() * 5;
      o.position.set(x, wys(x, z) - .5, z); o.rotation.set(0, r() * 7, (r() - .5) * .05); o.scale.set(h * (.9 + r() * .3), h, h * (.9 + r() * .3)); o.updateMatrix(); st.setMatrixAt(i, o.matrix);
      c.setHex(0x3c5a44).multiplyScalar(.7 + r() * .6); st.setColorAt(i, c);
    }
    st.frustumCulled = false; this.sc.add(st);
  }
  budowa() {
    const parts = altana({ L: 5.2, W: 3.6, H: 2.55, meble: true }), k = this.k = new Konstrukcja(parts), r = losowe(5); this.sc.add(k);
    const stos = (el, x, z, B, obr) => {
      el.sort((a, b) => b.p.stage - a.p.stage || b.p.h * b.p.w - a.p.h * a.p.w || b.dom.s.x - a.dom.s.x);
      let y = .12, off = 0, hm = 0, kon = 0; const q0 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), obr), v = new T.Vector3;
      for (const e of el) {
        const sz = Math.max(e.dom.s.y, e.dom.s.z), h = Math.min(e.dom.s.y, e.dom.s.z), len = e.dom.s.x, par = len < B.L / 2 ? 2 : 1;
        if (off + sz > B.W) { off = 0; y += hm + .012; hm = 0; kon = 0; }
        const lx = par === 2 ? (kon ? 1 : -1) * (B.L / 4) : (r() - .5) * .16; hm = Math.max(hm, h);
        v.set(lx, y + h / 2, off + sz / 2 - B.W / 2).applyAxisAngle(new T.Vector3(0, 1, 0), obr);
        const q = q0.clone(); if (e.dom.s.y > e.dom.s.z) q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2));
        e.stos = { pos: new T.Vector3(x + v.x, v.y, z + v.z), q };
        if (par === 2 && !kon) kon = 1; else { kon = 0; off += sz + .008; }
      }
    };
    const w = k.el.filter(e => e.p.kind === 'wood'), da = k.el.filter(e => e.p.kind === 'roof');
    stos(w.filter(e => !e.p.board), 4.9, 1.5, { L: 6.2, W: 1.25 }, 1.25);
    stos(w.filter(e => e.p.board), -4.9, 1.1, { L: 6.2, W: 1.2 }, 1.75);
    // gonty na palecie: osobne słupki
    da.sort((a, b) => a.dom.pos.y - b.dom.pos.y); const wK = 6;
    da.slice().reverse().forEach((e, i) => { const kol = i % (wK * 2), y = Math.floor(i / (wK * 2)); e.stos = { pos: new T.Vector3(-3.6 + (kol % wK) * .64 - .3, .12 + y * .024 + .012, -4.2 + Math.floor(kol / wK) * .36), q: new T.Quaternion() }; if (e.dom.s.x > 1) e.stos.pos.set(-2.1, .2 + .025 * (da.length / 12), -4.75); });
    // legary pod stosami
    const leg = new T.MeshStandardMaterial({ color: 0x9b7a55, roughness: 1 });
    for (const [x, z, o] of [[4.9, 1.5, 1.25], [-4.9, 1.1, 1.75]]) for (const u of [-2, 0, 2]) { const m = new T.Mesh(new T.BoxGeometry(.1, .12, 1.3), leg); m.position.set(x + Math.cos(o) * u, .05, z - Math.sin(o) * u); m.rotation.y = o; m.castShadow = true; this.sc.add(m); }
    // kolejność montażu
    for (const s in ETAPY) {
      const g = k.el.filter(e => e.p.stage == s); const [a, b] = ETAPY[s];
      g.sort((m, n) => s == 4 ? (m.p.kind === n.p.kind ? m.dom.pos.y - n.dom.pos.y || m.dom.pos.x - n.dom.pos.x : m.p.kind === 'wood' ? -1 : 1) : s == 5 ? (m.dom.pos.y - n.dom.pos.y) : m.dom.pos.x - n.dom.pos.x);
      const tr = (b - a) * .38; g.forEach((e, i) => { e.t0 = a + (b - a - tr) * (g.length > 1 ? i / (g.length - 1) : 0); e.t1 = e.t0 + tr; e.luk = 1.3 + r() * 1.3; });
    }
  }
  lampki() {
    this.zar = new T.MeshBasicMaterial({ color: 0xffd08a, toneMapped: false }); const pts = [];
    const bok = (a, b, n) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n; pts.push(new T.Vector3(lerp(a[0], b[0], t), 2.36 - Math.sin(t * Math.PI * 3 % Math.PI) * .13, lerp(a[1], b[1], t))); } };
    bok([-2.6, 1.72], [2.6, 1.72], 15); bok([-2.52, -1.7], [-2.52, 1.7], 9); bok([2.52, -1.7], [2.52, 1.7], 9);
    const im = this.zar3 = new T.InstancedMesh(new T.SphereGeometry(.032, 10, 8), this.zar, pts.length), m = new T.Matrix4; pts.forEach((p, i) => im.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z))); im.frustumCulled = false; this.sc.add(im);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,205,130,.75)'); gr.addColorStop(.25, 'rgba(255,180,90,.25)'); gr.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.blask = new T.Points(new T.BufferGeometry().setFromPoints(pts), new T.PointsMaterial({ map: new T.CanvasTexture(c), size: .5, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, toneMapped: false, fog: false })); this.sc.add(this.blask);
    this.sw = [[0, 2.3, .2], [-1.7, 2.1, 1.2], [1.7, 2.1, 1.2]].map(([x, y, z]) => { const l = new T.PointLight(0xffb060, 0, 11, 1.6); l.position.set(x, y, z); this.sc.add(l); return l; });
  }
  rozmiar() {
    const w = this.c.clientWidth, h = this.c.clientHeight; if (!w || (w === this.w && h === this.h)) return; this.w = w; this.h = h;
    this.r.setSize(w, h, false); const pion = w / h < .85;
    this.cam.aspect = w / h; this.cam.fov = pion ? 58 : w / h < 1.3 ? 48 : 38;
    // kadr przesunięty, żeby tekst miał czyste niebo
    this.cam.setViewOffset(w, h, pion ? 0 : -w * .17, pion ? -h * .2 : -h * .07, w, h); this.cam.updateProjectionMatrix(); this.p = -1;
  }
  ustaw(p) {
    if (Math.abs(p - this.p) < 1e-5) return; this.p = p;
    let i = 0; while (i < PORY.length - 2 && p > PORY[i + 1].p) i++;
    const A = PORY[i], B = PORY[i + 1], t = clamp((p - A.p) / (B.p - A.p), 0, 1), u = this.nm.uniforms;
    u.g.value.lerpColors(A.g, B.g, t); u.h.value.lerpColors(A.h, B.h, t); u.sk.value.lerpColors(A.s, B.s, t); u.noc.value = smoothstep(p, .87, .97);
    this.sc.fog.color.copy(u.h.value); this.sun.color.copy(u.sk.value); this.sun.intensity = lerp(A.m, B.m, t); this.hemi.intensity = lerp(A.o, B.o, t);
    this.hemi.color.copy(u.g.value).lerp(K(0xffffff), .55); this.ziemia.color.lerpColors(A.t, B.t, t).multiplyScalar(.62); this.trawaM.color.lerpColors(A.t, B.t, t);
    const kat = lerp(-.45, 2.75, Math.min(p / .9, 1)), el = Math.max(.13, Math.sin(clamp(p / .88, 0, 1) * Math.PI) * .95 + .1);
    const sl = new T.Vector3(Math.cos(kat) * 1, el, Math.sin(kat) * .75 + .15).normalize(); if (p > .9) sl.set(-.5, .8, .4).normalize(); u.sl.value.copy(sl); this.sun.position.copy(sl).multiplyScalar(30);
    const n = smoothstep(p, .83, .93); this.zar.color.setHex(0xffd08a).multiplyScalar(lerp(.25, 1.2, n)); this.blask.material.opacity = n; this.sw.forEach((l, i) => l.intensity = n * (i ? 7 : 15)); this.zar3.visible = this.blask.visible = p > .8;
    // montaż
    const pos = new T.Vector3, q = new T.Quaternion;
    for (const e of this.k.el) {
      if (!e.stos || e.t0 === undefined) continue;
      const x = clamp((p - e.t0) / (e.t1 - e.t0), 0, 1); if (e.x === x) continue; e.x = x;
      const s = x * x * (3 - 2 * x), hy = 1 - Math.pow(1 - x, 3);
      pos.lerpVectors(e.stos.pos, e.dom.pos, s); pos.y = lerp(e.stos.pos.y, e.dom.pos.y, hy) + Math.sin(x * Math.PI) * e.luk * .6;
      q.slerpQuaternions(e.stos.q, e.dom.q, smoothstep(x, .1, .85)); this.k.ustaw(e, pos, q, e.dom.s);
    }
    this.k.gotowe();
    const kt = kamT(p); posC.getPoint(kt, this.cam.position); celC.getPoint(kt, this._c ||= new T.Vector3);
  }
  rysuj(p, ms, mx = 0, my = 0) {
    this.rozmiar(); this.ustaw(p); this.czas.value = ms / 1000;
    const kt = kamT(p); posC.getPoint(kt, this.cam.position); this.cam.position.x += mx * .35; this.cam.position.y += my * .18; this.cam.lookAt(this._c);
    this.niebo.position.copy(this.cam.position); this.r.render(this.sc, this.cam);
  }
}

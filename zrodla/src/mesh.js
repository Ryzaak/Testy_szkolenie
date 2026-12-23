import * as T from 'three';

export function losowe(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

let slojeTex;
export function sloje() {
  if (slojeTex) return slojeTex;
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = losowe(7), im = g.createImageData(S, S);
  const seki = Array.from({ length: 3 }, () => [r() * S, r() * S, 5 + r() * 7]);
  const fala = (x, k, f) => Math.sin(x / S * Math.PI * 2 * k + f);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let d = y + fala(x, 1, 0) * 7 + fala(x, 2, 2) * 3, ciemny = 0;
    for (const [sx, sy, R] of seki) {
      let dx = Math.abs(x - sx); dx = Math.min(dx, S - dx); let dy = y - sy; if (dy > S / 2) dy -= S; if (dy < -S / 2) dy += S;
      const q = Math.hypot(dx / 3.2, dy); d += Math.sign(dy || 1) * 16 * Math.exp(-(q * q) / (R * R * 6));
      ciemny = Math.max(ciemny, 1 - T.MathUtils.smoothstep(Math.hypot(dx / 1.5, dy), R * .55, R));
    }
    const u = d / S * Math.PI * 2, sl = Math.sin(u * 17 + Math.sin(u * 3) * 2.2), s2 = Math.sin(u * 41 + 1);
    let v = 232 - Math.pow(Math.max(0, sl), 3) * 34 - Math.max(0, s2) * 13 + (r() - .5) * 13;
    v *= 1 - ciemny * .3;
    const i = (y * S + x) * 4; im.data[i] = v; im.data[i + 1] = v * (.955 - ciemny * .1); im.data[i + 2] = v * (.88 - ciemny * .18); im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  slojeTex = new T.CanvasTexture(c); slojeTex.wrapS = slojeTex.wrapT = T.RepeatWrapping; slojeTex.colorSpace = T.SRGBColorSpace; slojeTex.anisotropy = 8;
  return slojeTex;
}

// Słoje liczone w metrach, wzdłuż elementu, żeby się nie rozciągały na długich belkach
function materialDrewna() {
  const m = new T.MeshStandardMaterial({ map: sloje(), roughness: .82 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
    #ifdef USE_INSTANCING
      vec3 sk = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vec3 q = position * sk; float ziarno = float(gl_InstanceID);
      vec2 w = abs(normal.x) > .5 ? q.zy * vec2(.35, 1.) : (abs(normal.y) > .5 ? q.xz : q.xy);
      vMapUv = vec2(w.x / 1.7, w.y / .42) + fract(vec2(ziarno * .37, ziarno * .611));
    #endif`);
  };
  return m;
}
const BOX = new T.BoxGeometry(1, 1, 1);
export const KOLORY = { swierk: 0xe9b877, miod: 0xc98540, orzech: 0x7d5133, grafit: 0x5b5f61 };

const vx = new T.Vector3, vy = new T.Vector3, vz = new T.Vector3, ref = new T.Vector3, mm = new T.Matrix4;
export function poza(p) {
  const a = new T.Vector3(...p.a), b = new T.Vector3(...p.b), len = a.distanceTo(b);
  vx.copy(b).sub(a).normalize();
  if (p.up) ref.set(...p.up); else ref.set(0, 1, 0);
  if (Math.abs(vx.dot(ref)) > .98) ref.set(1, 0, 0);
  vz.crossVectors(vx, ref).normalize(); vy.crossVectors(vz, vx).normalize();
  mm.makeBasis(vx, vy, vz);
  return { pos: a.add(b).multiplyScalar(.5), q: new T.Quaternion().setFromRotationMatrix(mm), s: new T.Vector3(len, p.h, p.w) };
}

export class Konstrukcja extends T.Group {
  constructor(parts, kolor = KOLORY.swierk, dachKolor = 0x3b444a) {
    super();
    const r = losowe(3), c = new T.Color(); this.el = []; this.siatki = {};
    const grupy = { wood: [], roof: [], stone: [] };
    for (const p of parts) grupy[p.kind].push(p);
    for (const k in grupy) {
      const g = grupy[k]; if (!g.length) continue;
      const mat = k === 'wood' ? materialDrewna() : new T.MeshStandardMaterial({ roughness: k === 'roof' ? .7 : .9 });
      // lampki pod dachem nie mogą prześwitywać między gontami
      if (k === 'roof') mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('NUM_POINT_LIGHTS > 0', '0 > 1')); };
      const im = new T.InstancedMesh(BOX, mat, g.length);
      im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
      g.forEach((p, i) => {
        c.setHex(k === 'wood' ? kolor : k === 'roof' ? dachKolor : p.tint);
        const j = k === 'wood' ? .86 + r() * .22 : k === 'roof' ? .75 + r() * .5 : .94 + r() * .1; c.multiplyScalar(j);
        im.setColorAt(i, c); this.el.push({ p, im, i, dom: poza(p) });
      });
      this.siatki[k] = im; this.add(im);
    }
    this.zloz();
  }
  ustaw(e, pos, q, s) { mm.compose(pos, q, s); e.im.setMatrixAt(e.i, mm); }
  zloz() { for (const e of this.el) this.ustaw(e, e.dom.pos, e.dom.q, e.dom.s); this.gotowe(); }
  gotowe() { for (const k in this.siatki) this.siatki[k].instanceMatrix.needsUpdate = true; }
  usun() { for (const k in this.siatki) { this.siatki[k].material.dispose(); this.siatki[k].dispose(); } this.removeFromParent(); }
}

export function renderer(canvas, alpha) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(max-width:800px)').matches ? 1.5 : 1.75));
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
  r.toneMapping = T.ACESFilmicToneMapping;
  return r;
}

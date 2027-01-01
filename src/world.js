// The IBILL journey: through a gateway, across the Emirates, over a sea of ledgers and data, into Kerala.
// Everything is drawn from code. No models or pictures are downloaded.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Vector3, Matrix4, Quaternion, Euler, Shape, Path, ShapeGeometry, ExtrudeGeometry, PlaneGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, CapsuleGeometry, SphereGeometry,
  TubeGeometry, BufferGeometry, BufferAttribute, InstancedBufferAttribute, CatmullRomCurve3, Mesh, InstancedMesh, TorusGeometry, Points, Object3D, ShaderMaterial, CanvasTexture, SRGBColorSpace, DoubleSide, BackSide, AdditiveBlending, LinearSRGBColorSpace
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const rnd = (s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0) >>> 0) / 4294967296)(20117);
const R = (a, b) => a + (b - a) * rnd(), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const hex = h => new Color().setHex(h, LinearSRGBColorSpace); // colours are painted as written, with no tone mapping
const roadX = z => Math.sin(z * .021) * 2.6 * smooth(-4, -40, z);

const FOG = `uniform vec3 uFog; uniform vec3 uGlow; uniform vec3 uSun; uniform float uFogD; uniform float uT;
vec3 haze(vec3 c, vec3 w){ vec3 v=w-cameraPosition; float d=length(v); float f=1.-exp(-pow(d*uFogD,1.55)); float s=pow(max(dot(v/d,uSun),0.),6.); return mix(c, mix(uFog,uGlow,s*.75), f); }
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }`;

// ---- shapes -------------------------------------------------------------------------------------------------------
const paint = (g, c, glow = 0) => { // one colour per vertex, and how much it glows
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 4), k = hex(c);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b, glow], i * 4); g.setAttribute('tint', new BufferAttribute(a, 4)); return g;
};
const box = (w, h, d, x, y, z, c, glow) => paint(new BoxGeometry(w, h, d).translate(x, y, z), c, glow);
function gatePath(w, h, base, P = Shape, r = 1.05) { // a plain gateway with rounded top corners
  const s = new P(), x = w / 2, top = base + h; s.moveTo(-x, base); s.lineTo(-x, top - r); s.absarc(-x + r, top - r, r, Math.PI, Math.PI / 2, true); s.lineTo(x - r, top); s.absarc(x - r, top - r, r, Math.PI / 2, 0, true); s.lineTo(x, base); return s;
}
function palm({ h = 6, lean = 0, fronds = 13, len = 3, drop = 1.5, trunk = .2, leaf = 0x2f7d86, bark = 0x5a4a45 }) {
  const parts = [], top = new Vector3(lean, h, 0), curve = new CatmullRomCurve3([new Vector3(0, 0, 0), new Vector3(lean * .12, h * .4, 0), new Vector3(lean * .5, h * .78, 0), top]);
  parts.push(paint(new TubeGeometry(curve, 7, trunk, 5), bark));
  const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let f = 0; f < fronds; f++) {
    const an = f / fronds * Math.PI * 2 + R(-.2, .2), up = R(.15, 1.15), L = len * R(.85, 1.12), dir = new Vector3(Math.cos(an), 0, Math.sin(an)), side = new Vector3(-dir.z, 0, dir.x), at = t => top.clone().addScaledVector(dir, L * t * (1 - .12 * t)).add(new Vector3(0, up * t * 1.6 - drop * 1.7 * t * t, 0)), n = 11;
    for (let i = 0; i < n; i++) {
      const a = at(i / n), b = at((i + 1) / n), w = L * .27 * Math.sin(Math.PI * (.12 + .82 * (i / n))) ;
      for (const s of [-1, 1]) { const tip = b.clone().addScaledVector(side, s * w).addScaledVector(dir, L * .07); tip.y -= w * .55; tri(a.toArray(), a.clone().lerp(b, .8).toArray(), tip.toArray()); }
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals(); parts.push(paint(g, leaf));
  return mergeGeometries(parts);
}
function windHouse() { // the old Gulf house with its wind tower
  const c = 0xb58d6c, d = 0x3a2c33, w = 0xffc98a, p = [box(5, 2.6, 4.4, 0, 1.3, 0, c), box(5.3, .22, 4.7, 0, 2.68, 0, 0xc79f7b), box(3, 1.4, 2.6, 1.1, 3.4, -.5, c), box(1.7, 6.4, 1.7, -1.5, 3.2, -.9, 0xbf9774), box(2, .2, 2, -1.5, 6.5, -.9, 0xd2ab86)];
  for (const s of [-1, 1]) { for (const k of [-.42, 0, .42]) { p.push(box(.26, 1.7, .06, -1.5 + k, 5.35, -.9 + s * .86, d), box(.06, 1.7, .26, -1.5 + s * .86, 5.35, -.9 + k, d)); } p.push(box(.07, .07, 3, -1.5 + s * .45, 4.1, -.9, 0x4a3530), box(3, .07, .07, -1.5, 4.45, -.9 + s * .45, 0x4a3530)); }
  for (const x of [-1.6, 0, 1.6]) p.push(box(.5, .95, .06, x, 1.35, 2.21, w, 1)); for (const z of [-1.1, 1]) p.push(box(.06, .95, .5, 2.51, 1.35, z, w, 1), box(.06, .95, .5, -2.51, 1.35, z, w, 1));
  p.push(box(.4, .6, .06, .6, 3.4, .81, w, 1), box(.4, .6, .06, 1.7, 3.4, .81, w, 1)); return mergeGeometries(p);
}
function keralaHouse() { // deep tiled roof, veranda and lamps
  const roof = (w, d, h, y, c) => { const e = [[-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d]], r = [[-w * .45, y + h, 0], [w * .45, y + h, 0]], t = [e[0], e[1], r[1], e[0], r[1], r[0], e[2], e[3], r[0], e[2], r[0], r[1], e[1], e[2], r[1], e[3], e[0], r[0]].flat(), g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(t), 3)); g.computeVertexNormals(); return paint(g, c); };
  const wall = 0xcfc6b6, w = 0xffd08c, p = [box(5.6, .3, 4.6, 0, .15, 0, 0x6d6a72), box(4.4, 2, 3.2, 0, 1.3, -.2, wall), roof(3.5, 2.9, 1.7, 2.1, 0x9a4b38), box(2.6, .9, 1.8, 0, 3.5, -.1, wall), roof(1.9, 1.5, 1.15, 3.85, 0xa8553f)];
  for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) p.push(box(.13, 1.9, .13, x, 1.2, 2.05, 0x6b4636)); for (const x of [-1.4, 0, 1.4]) p.push(box(.55, 1, .06, x, 1.35, 1.42, w, 1)); for (const x of [-.6, .6]) p.push(box(.4, .4, .06, x, 3.5, .82, w, 1)); return mergeGeometries(p);
}
function tower(h) { // a stepped supertall made of three wings
  const p = []; for (let i = 0; i < 9; i++) { const y0 = h * (i / 9.6), H = h * .88 - y0, r = 3.5 * Math.pow(1 - i / 9, .75) + .35; for (let k = 0; k < 3; k++) if ((i + k) % 3 !== 2 || i < 1) p.push(new BoxGeometry(r * 1.05, H * (.4 + .2 * ((i + k) % 3)), 1.35).translate(r * .52, y0 * .6 + H * (.2 + .1 * ((i + k) % 3)), 0).rotateY(k * Math.PI * 2 / 3 + .3)); }
  p.push(new CylinderGeometry(.75, 1.5, h * .8, 6).translate(0, h * .4, 0), new CylinderGeometry(.05, .55, h * .32, 6).translate(0, h * .93, 0)); return mergeGeometries(p.map(g => g.toNonIndexed()));
}
function twist(h) { const g = new BoxGeometry(4.6, h, 4.6, 4, 40, 4).translate(0, h / 2, 0), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), t = y / h * 1.55, k = 1 - y / h * .14, x = a.getX(i) * k, z = a.getZ(i) * k; a.setXYZ(i, x * Math.cos(t) - z * Math.sin(t), y, x * Math.sin(t) + z * Math.cos(t)); } return g; }
function ringSegments(R0, r0, depth) { // the eight-part ring of the IBILL logo
  const out = [], col = [0x0a5bc4, 0x1f7fd8, 0x9aa2cf, 0xb7c4e6, 0x8fb3e6, 0x4c86d6, 0x1c6fd0, 0x0e63c8];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .07, b = a + Math.PI / 4 - .14, s = new Shape(); s.absarc(0, 0, R0, a, b, false); s.absarc(0, 0, r0, b, a, true); out.push(paint(new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 }), col[i], .85)); }
  return mergeGeometries(out);
}
// ---- drawings on the floating sheets ------------------------------------------------------------------------------
function sheet(kind) {
  const c = document.createElement('canvas'); c.width = 384; c.height = 256; const g = c.getContext('2d'), blue = '#46b9ff', ice = '#d8edff', dim = 'rgba(150,200,255,.38)', bar = (x, y, w, h, f, r = 4) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  bar(0, 0, 384, 256, 'rgba(14,44,104,.62)', 22); g.strokeStyle = 'rgba(150,210,255,.75)'; g.lineWidth = 3; g.beginPath(); g.roundRect(2, 2, 380, 252, 21); g.stroke(); for (const i of [0, 1, 2]) bar(22 + i * 16, 20, 9, 9, i ? dim : blue, 5);
  if (kind === 0) { [.35, .5, .42, .66, .58, .8, .95].forEach((h, i) => bar(30 + i * 48, 226 - h * 160, 30, h * 160, i > 4 ? blue : 'rgba(120,180,255,.55)', 6)); }
  if (kind === 1) { for (let i = 0; i < 6; i++) { const y = 56 + i * 31; bar(28, y, 90 + (i * 37) % 70, 9, dim); bar(214, y, 52, 9, 'rgba(120,180,255,.5)'); bar(296, y, 60, 9, i === 5 ? '#ffcf96' : ice); g.fillStyle = 'rgba(150,200,255,.2)'; g.fillRect(28, y + 19, 328, 1.5); } }
  if (kind === 2) { const w = [[0, 80, 1], [22, 130, 0], [22, 90, 2], [44, 150, 0], [44, 60, 1], [22, 40, 2], [0, 30, 1]]; w.forEach(([x, l, k], i) => { bar(30 + x, 54 + i * 26, l, 10, [dim, blue, '#ffcf96'][k]); bar(40 + x + l, 54 + i * 26, 46 + i * 9 % 50, 10, dim); }); }
  if (kind === 3) { for (let i = 0; i < 8; i++) { g.beginPath(); g.strokeStyle = i < 5 ? blue : dim; g.lineWidth = 26; g.arc(122, 144, 66, i * Math.PI / 4 + .06, (i + 1) * Math.PI / 4 - .06); g.stroke(); } for (let i = 0; i < 4; i++) { bar(226, 84 + i * 36, 14, 14, i ? dim : blue); bar(250, 86 + i * 36, 100 - i * 14, 10, i ? dim : ice); } }
  const t = new CanvasTexture(c); t.anisotropy = 4; return t;
}

const buildings = (mat, inst) => mat(`${inst ? 'attribute float seed;' : 'uniform float seed;'} varying vec3 q; varying vec3 n; varying vec3 w; flat varying float sd; varying float hy; void main(){ mat4 M=modelMatrix${inst ? '*instanceMatrix' : ''}; vec3 sc=vec3(length(M[0].xyz),length(M[1].xyz),length(M[2].xyz)); q=position*sc; hy=q.y; n=normalize(mat3(M)*(normal/sc)); w=(M*vec4(position,1.)).xyz; sd=seed; vec3 a=abs(normal); q=vec3(a.x>a.z?q.z:q.x,q.y,a.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    `varying vec3 q; varying vec3 n; varying vec3 w; flat varying float sd; varying float hy; void main(){ float l=dot(normalize(n),normalize(vec3(uSun.x*3.+.5,.35,-.5)))*.5+.5; vec3 c=mix(vec3(.028,.065,.17),vec3(.2,.36,.66),pow(l,2.)); c+=vec3(.05,.12,.26)*smoothstep(0.,40.,hy);
      if(q.z<.5){ vec2 p=vec2(q.x*1.25+sd*7.,q.y*1.05); vec2 f=fwidth(p); vec2 i=floor(p); vec2 g=abs(fract(p)-.5); float m=(1.-smoothstep(.3-f.x,.3+f.x,g.x))*(1.-smoothstep(.27-f.y,.27+f.y,g.y)); float h=hash(i+sd*31.); float on=smoothstep(.48,.62,h+.05*sin(uT*.5+h*40.)); vec3 k=mix(vec3(.45,.78,1.),vec3(1.,.78,.48),step(.66,hash(i*1.7+sd))); float far=smoothstep(.45,1.2,max(f.x,f.y)); c+=mix(k*on*m,vec3(.62,.75,.85)*.16,far)*(.55+.5*h); }
      gl_FragColor=vec4(haze(c,w),1.); }`, inst ? {} : { seed: { value: .37 } });

// ---- world --------------------------------------------------------------------------------------------------------
export function createWorld(canvas, { small = false, mirror = false } = {}) {
  const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false }); gl.outputColorSpace = LinearSRGBColorSpace;
  const scene = new Scene(), cam = new PerspectiveCamera(46, 1, .1, 900);
  const U = { uT: { value: 0 }, uFog: { value: new Color() }, uGlow: { value: new Color() }, uSun: { value: new Vector3(.25, .07, -1).normalize() }, uFogD: { value: .009 } };
  const mat = (vertexShader, fragmentShader, uniforms = {}, o = {}) => new ShaderMaterial({ vertexShader, fragmentShader: FOG + fragmentShader, uniforms: { ...U, ...uniforms }, ...o });
  const add = (g, m, x = 0, y = 0, z = 0) => { const o = new Mesh(g, m); o.position.set(x, y, z); scene.add(o); return o; };
  const sets = (g, m, list) => { const o = new InstancedMesh(g, m, list.length), M = new Matrix4(), q = new Quaternion(), e = new Euler(); list.forEach((v, i) => { M.compose(new Vector3(v.x, v.y || 0, v.z), q.setFromEuler(e.set(0, v.r || 0, 0)), new Vector3(...(v.s?.length ? v.s : [v.s || 1, v.s || 1, v.s || 1]))); o.setMatrixAt(i, M); }); o.frustumCulled = false; scene.add(o); return o; };

  // sky and stars
  const SK = { uTop: { value: hex(0x040817) }, uMid: { value: new Color() }, uHor: { value: new Color() } };
  const sky = add(new SphereGeometry(600, 32, 20), mat('varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    `uniform vec3 uTop,uMid,uHor; varying vec3 d; void main(){ vec3 n=normalize(d); float h=n.y; vec3 c=mix(uFog,uHor,smoothstep(-.02,.035,h)); c=mix(c,uMid,smoothstep(.02,.24,h)); c=mix(c,uTop,smoothstep(.16,.68,h)); float s=max(dot(n,uSun),0.); c+=uGlow*(pow(s,9.)*.3+pow(s,60.)*.24)*(1.-smoothstep(.0,.55,h)*.5); c+=(hash(gl_FragCoord.xy)-.5)/140.; gl_FragColor=vec4(c,1.); }`, SK, { side: BackSide, depthWrite: false }));
  sky.renderOrder = 1.5; // after the land, so hidden sky costs nothing
  const starN = small ? 420 : 1100, sp = new Float32Array(starN * 3), ss = new Float32Array(starN); for (let i = 0; i < starN; i++) { const a = R(0, 6.28), y = Math.pow(R(.05, 1), .8), k = Math.sqrt(1 - Math.min(y * y, .99)); sp.set([Math.cos(a) * k * 560, y * 560, Math.sin(a) * k * 560], i * 3); ss[i] = R(.6, 2.3); }
  const sg = new BufferGeometry(); sg.setAttribute('position', new BufferAttribute(sp, 3)); sg.setAttribute('s', new BufferAttribute(ss, 1));
  const stars = new Points(sg, mat('attribute float s; uniform float uT; uniform float uP; varying float a; void main(){ a=(.45+.55*sin(uT*1.2*s+position.x))*smoothstep(60.,300.,position.y); gl_PointSize=s*uP; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(.8,.9,1.)*a*smoothstep(.5,.1,d),1.); }', { uP: { value: 1 } }, { blending: AdditiveBlending, depthWrite: false, transparent: true })); stars.frustumCulled = false; scene.add(stars);

  // land
  const landMat = (o) => mat('varying vec3 w; varying vec3 n; varying float h; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; h=position.y; n=normal; gl_Position=projectionMatrix*viewMatrix*p; }',
    `uniform vec3 uLow,uHigh,uLine; uniform float uK,uRip,uAmt; varying vec3 w; varying vec3 n; varying float h;
    void main(){ vec3 N=normalize(n); float l=clamp(dot(N,normalize(vec3(uSun.x*2.2,.55,-.75)))*.5+.5,0.,1.); l=pow(l,2.2); vec3 c=mix(uLow,uHigh,l);
      float v=mix(h*uK, w.z*.9+w.x*.55+sin(w.x*.35)*1.6+h*1.4, uRip); float f=fwidth(v); float g=abs(fract(v)-.5); float ln=(1.-smoothstep(0.,f*1.5+.02,.5-g))*(1.-smoothstep(.12,.55,f));
      c+=uLine*ln*uAmt*(.35+l); c=haze(c,w); gl_FragColor=vec4(c,1.); }`, { uLow: { value: hex(o.low) }, uHigh: { value: hex(o.high) }, uLine: { value: hex(o.line) }, uK: { value: o.k || 1 }, uRip: { value: o.rip || 0 }, uAmt: { value: o.amt || .5 } }, { side: DoubleSide });
  const land = (w, l, sx, sz, cx, cz, f, m) => { const g = new PlaneGeometry(w, l, sx, sz).rotateX(-Math.PI / 2).translate(cx, 0, cz), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, f(a.getX(i), a.getZ(i))); g.computeVertexNormals(); return add(g, m); };
  const Q = small ? .55 : 1, seg = n => Math.round(n * Q);
  const crest = v => { v = v - Math.floor(v); return v < .68 ? smooth(0, .68, v) : 1 - smooth(.68, 1, v); };
  const dune = (x, z) => { const off = smooth(5, 26, Math.abs(x - roadX(z))), a = crest(x * .028 + z * .013 + Math.sin(z * .05) * .22) * 6.5, b = crest(x * .061 - z * .022 + 3) * 2.2; return (a + b) * off * smooth(-116, -62, z) * (1 - .3 * smooth(-30, 0, z)) - .15; };
  land(260, 118, seg(130), seg(76), 0, -60.6, dune, landMat({ low: 0x101c43, high: 0xc08c63, line: 0xffd9a8, rip: 1, amt: .13 }));
  const ridge = (x, z, s, H) => { let h = 0, f = .018, a = 1; for (let i = 0; i < 4; i++) { h += a * (1 - Math.abs(Math.sin(x * f + s * (i + 1.7)) * Math.cos(z * f * 1.3 + s * i))); f *= 2.05; a *= .48; } return h * H; };
  land(520, 70, seg(150), seg(22), 0, -170, (x, z) => Math.max(-2, (ridge(x, z, 2.1, 17) - 12) * smooth(24, 95, Math.abs(x)) * smooth(0, 1, 1 - Math.abs(z + 170) / 38)) - 1.5, landMat({ low: 0x15275c, high: 0x8f7aa0, line: 0xbfd8ff, k: .38, amt: .1 })); // the Hajar range, either side of the sea
  const hill = (x, z) => { const off = smooth(7, 40, Math.abs(x - roadX(z))), n = (Math.sin(x * .055 + 1.3) + Math.sin(z * .06 + x * .02) + Math.sin(x * .021 - z * .035 + 2) * 1.4 + 2.2) * 4.1, inn = smooth(-186, -214, z), h = n * off * inn, k = 1.05, q = h / k, s = Math.floor(q), t = q - s; return (s + smooth(.35, .95, t)) * k * .72 + h * .28 - .9 + off * inn * .9; };
  land(280, 190, seg(170), seg(130), 0, -278, hill, landMat({ low: 0x08283f, high: 0x3fae93, line: 0xb9ffe2, k: .95, amt: .3 }));
  land(560, 60, seg(130), seg(18), 0, -392, (x, z) => ridge(x, z, 5.3, 15) * smooth(0, 1, 1 - Math.abs(z + 392) / 31) - 9, landMat({ low: 0x0e3560, high: 0x4a9ec0, line: 0xc6f4ff, k: .3, amt: .1 })); // the Western Ghats

  // water: a ledger grid in the middle of the crossing, quiet backwaters in Kerala
  add(new PlaneGeometry(700, 330, 1, 1).rotateX(-Math.PI / 2), mat('varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    `uniform vec3 uHor; varying vec3 w; float grid(vec2 p){ vec2 f=fwidth(p); vec2 g=abs(fract(p-.5)-.5)/f; return (1.-min(min(g.x,g.y),1.))*(1.-smoothstep(.2,.8,max(f.x,f.y))); }
    void main(){ vec3 v=normalize(w-cameraPosition); float r=pow(1.-abs(v.y),5.); float n=sin(w.x*1.7+uT*.8+sin(w.z*.9)*2.)*sin(w.z*2.3-uT*.6+sin(w.x*.6)*2.); vec3 c=mix(vec3(.012,.05,.13),uHor*.75+uFog*.25,r*.8); c+=uGlow*pow(max(n,0.),6.)*.22*r; float s=pow(max(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(uSun.x,0.,uSun.z))),0.),40.); c+=uGlow*s*r*.35*(.6+.4*n);
      float k=smoothstep(-112.,-130.,w.z)*(1.-smoothstep(-188.,-206.,w.z)); vec2 p=vec2(w.x/4.,w.z/4.); float row=floor(p.x); float run=fract(w.z/46.+uT*(.12+.1*hash(vec2(row,3.)))+hash(vec2(row,9.))); c+=vec3(.12,.5,.95)*grid(p)*k*(.35+1.8*pow(run,14.));
      gl_FragColor=vec4(haze(c,w),1.); }`, { uHor: SK.uHor }), 0, -.32, -262);

  // the road: one glowing line that joins both countries
  const rv = [], ru = [], ri = [], rn = 260; for (let i = 0; i <= rn; i++) { const z = 17 - i / rn * 372, x = roadX(z); rv.push(x - .62, .02, z, x + .62, .02, z); ru.push(0, z, 1, z); if (i < rn) { const k = i * 2; ri.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const rg = new BufferGeometry(); rg.setAttribute('position', new BufferAttribute(new Float32Array(rv), 3)); rg.setAttribute('uv', new BufferAttribute(new Float32Array(ru), 2)); rg.setIndex(ri);
  const road = add(rg, mat('varying vec2 u; varying vec3 w; void main(){ u=uv; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', 'varying vec2 u; varying vec3 w; void main(){ float x=abs(u.x-.5)*2.; float e=smoothstep(.72,.9,x)*(1.-smoothstep(.94,1.,x)); float c=1.-smoothstep(.05,.13,x); float p=pow(fract(u.y/18.+uT*.42),9.); vec3 k=vec3(.03,.09,.24)+vec3(.35,.75,1.)*e*.75+mix(vec3(.3,.75,1.),vec3(1.,.82,.55),.35)*c*(.28+p*1.6); gl_FragColor=vec4(haze(k,w),1.); }', {}, { side: DoubleSide })); road.position.y = .06; road.renderOrder = 1;

  // buildings with lit windows
  const bShader = inst => buildings(mat, inst);
  const city = [], seeds = [], place = (n, z0, z1, x0, x1, h0, h1, pow) => { for (let i = 0; i < n; i++) { const z = R(z0, z1), s = i % 2 ? 1 : -1, x = roadX(z) + s * (x0 + (x1 - x0) * Math.pow(rnd(), 1.2)); if (z > -118 && (Math.hypot(x - 19, z + 98) < 11 || Math.hypot(x + 15, z + 92) < 8)) continue; const near = 1 - Math.abs(x) / (x1 + 6), h = h0 + (h1 - h0) * Math.pow(rnd(), pow) * (.35 + near); city.push({ x, y: h / 2 - .4, z, s: [R(2.4, 4.6), h, R(2.4, 4.6)], r: R(-.12, .12) }); seeds.push(rnd()); } };
  place(small ? 80 : 165, -113, -70, 13, 84, 4, 27, 1.7); place(small ? 18 : 34, -300, -268, 26, 70, 5, 15, 1.4);
  const bg = new BoxGeometry(1, 1, 1); bg.setAttribute('seed', new InstancedBufferAttribute(new Float32Array(seeds), 1)); sets(bg, bShader(true), city);
  add(tower(58), bShader(false), 19, -.4, -98); const tw = add(twist(31), bShader(false), -15, -.4, -92); tw.rotation.y = .4;

  // houses, palms and the logo ring share one painted material
  const clay = (amb = 1) => mat('attribute vec4 tint; varying vec4 t; varying vec3 n; varying vec3 w; void main(){ mat4 M=modelMatrix;\n#ifdef USE_INSTANCING\n M=modelMatrix*instanceMatrix;\n#endif\n t=tint; n=normalize(mat3(M)*normal); w=(M*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    `varying vec4 t; varying vec3 n; varying vec3 w; uniform float uA; void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; float l=dot(N,normalize(vec3(uSun.x*3.+.4,.6,-.4)))*.5+.5; vec3 c=t.rgb*mix(vec3(.17,.24,.46),vec3(1.05,.95,.88),pow(l,1.7))*uA; c=mix(c,t.rgb*(1.05+.12*sin(uT*1.4+w.x)),t.a); gl_FragColor=vec4(haze(c,w),1.); }`, { uA: { value: amb } }, { side: DoubleSide });
  const C = clay(), side = (n, z0, z1, a, b, f) => Array.from({ length: n }, (_, i) => { const z = lerp(z0, z1, (i + R(.1, .9)) / n), s = i % 2 ? 1 : -1, x = roadX(z) + s * R(a, b); return { x, z, y: f(x, z), r: s > 0 ? -Math.PI / 2 + R(-.4, .4) : Math.PI / 2 + R(-.4, .4), s: R(.85, 1.2) }; });
  sets(windHouse(), C, side(small ? 12 : 18, -20, -60, 7.5, 17, (x, z) => dune(x, z) - .5));
  sets(palm({ h: 5.2, lean: .3, fronds: 15, len: 2.8, drop: 1.3, trunk: .15, leaf: 0x3a7f8c, bark: 0x6a5040 }), C, [...side(small ? 18 : 34, -16, -114, 5, 11, (x, z) => dune(x, z)), ...side(10, -14, -60, 12, 26, dune)]);
  sets(keralaHouse(), C, side(small ? 11 : 18, -212, -268, 9, 24, (x, z) => hill(x, z) - .15));
  sets(palm({ h: 9.5, lean: 2.2, fronds: 14, len: 3.7, drop: 2, trunk: .13, leaf: 0x2f9a83, bark: 0x7a6658 }), C, [...side(small ? 34 : 74, -198, -285, 6.5, 28, (x, z) => hill(x, z) - .2), ...side(small ? 8 : 18, -200, -290, 26, 52, (x, z) => hill(x, z) - .2)].map(v => ({ ...v, r: R(0, 6.28) })));
  const ring = add(ringSegments(15, 9.4, 1.4), clay(1.1), 0, 25, -352);

  // the crossing: figures rising from the water, and sheets of accounts and code in the air
  const bars = [], bs = []; for (let i = 0; i < (small ? 70 : 150); i++) { const z = -124 - rnd() * 72, s = i % 2 ? 1 : -1, x = Math.round((roadX(z) + s * R(6, 46)) / 2) * 2; bars.push({ x, z: Math.round(z / 2) * 2, y: -.4, s: [1.15, 1, 1.15] }); bs.push(rnd()); }
  const barG = new BoxGeometry(1, 1, 1).translate(0, .5, 0); barG.setAttribute('seed', new InstancedBufferAttribute(new Float32Array(bs), 1));
  sets(barG, mat('attribute float seed; uniform float uT; varying vec3 n; varying vec3 w; varying float y; void main(){ vec4 p=instanceMatrix*vec4(position,1.); float gw=smoothstep(4.,50.,abs(p.x)); float h=(1.2+seed*seed*9.+gw*5.)*(.72+.28*sin(uT*.55+seed*20.)); p.y=-.4+position.y*h; y=position.y; n=normal; w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    'varying vec3 n; varying vec3 w; varying float y; void main(){ float l=.45+.4*max(n.x*sign(uSun.x),0.)+.55*n.y; vec3 c=mix(vec3(.02,.1,.3),vec3(.1,.55,.95),y*y)*(.5+l); c+=vec3(.5,.85,1.)*smoothstep(.965,1.,y)*.6; gl_FragColor=vec4(haze(c,w),1.); }'), bars);
  const tex = [0, 1, 2, 3].map(sheet), sheets = Array.from({ length: small ? 8 : 14 }, (_, i) => { const z = -128 - i * (small ? 9 : 5.2), s = i % 2 ? 1 : -1, x = roadX(z) + s * (5.6 + (i * 7 % 5) * 1.5), w = 4.6 + (i % 3) * .9, m = add(new PlaneGeometry(w, w * .667), mat('varying vec2 u; varying vec3 w; void main(){ u=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', 'uniform sampler2D map; varying vec2 u; varying vec3 w; void main(){ vec2 k=u; if(!gl_FrontFacing) k.x=1.-k.x; vec4 c=texture2D(map,k); float d=distance(w,cameraPosition); gl_FragColor=vec4(c.rgb*1.05,c.a*.92*smoothstep(1.5,7.,d)*(1.-smoothstep(70.,120.,d))); }', { map: { value: tex[i % 4] } }, { transparent: true, side: DoubleSide, depthWrite: false }), x, 4.2 + (i * 5 % 4) * 1.5, z); m.rotation.y = -s * .62; m.userData = { y: m.position.y, k: i * 1.7 }; m.renderOrder = 3; return m; });
  // links between the two shores
  const arcM = mat('varying vec2 u; varying vec3 w; void main(){ u=uv; w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', 'uniform float uO; varying vec2 u; varying vec3 w; void main(){ float p=fract(u.x*1.6-uT*.16+uO); float a=(.13+pow(p,18.))*smoothstep(8.,40.,distance(w,cameraPosition)); a*=smoothstep(0.,.06,u.x)*smoothstep(1.,.94,u.x); gl_FragColor=vec4(mix(vec3(.3,.72,1.),vec3(1.,.86,.62),pow(p,24.))*a,1.); }', { uO: { value: 0 } }, { transparent: true, blending: AdditiveBlending, depthWrite: false });
  for (let i = 0; i < (small ? 5 : 9); i++) { const s = i % 2 ? 1 : -1, x = s * (5 + i * 3.4), m = arcM.clone(); m.uniforms = { ...arcM.uniforms, uO: { value: rnd() } }; add(new TubeGeometry(new CatmullRomCurve3([new Vector3(x * 1.2, 9 + i * 2, -100), new Vector3(x * .9, 22 + i * 1.6, -140), new Vector3(x * .8, 24 + i * 1.4, -185), new Vector3(x * 1.1, 5, -232)]), 70, small ? .09 : .06, 5), m).renderOrder = 2; }
  // drifting dust, so the air has depth
  const dn = small ? 160 : 420, dp = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) dp.set([R(-26, 26), R(.5, 18), R(12, -320)], i * 3); const dg = new BufferGeometry(); dg.setAttribute('position', new BufferAttribute(dp, 3));
  const dust = new Points(dg, mat('uniform float uT; uniform float uP; varying float a; void main(){ vec3 p=position; p.x+=sin(uT*.2+p.z)*1.2; p.y+=sin(uT*.3+p.x)*.5; vec4 m=viewMatrix*vec4(p,1.); a=smoothstep(60.,12.,-m.z)*smoothstep(1.,5.,-m.z); gl_PointSize=min(uP*26./-m.z,7.*uP); gl_Position=projectionMatrix*m; }', 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(mix(vec3(.6,.85,1.),uGlow,.4)*a*.55*smoothstep(.5,0.,d),1.); }', { uP: { value: 1 } }, { transparent: true, blending: AdditiveBlending, depthWrite: false })); dust.frustumCulled = false; dust.renderOrder = 4; scene.add(dust);

  // the gateway
  const AW = 5.9, AH = 7.1, AB = -.6, gate = [], wall = new Shape(); wall.moveTo(-60, -30); wall.lineTo(60, -30); wall.lineTo(60, 40); wall.lineTo(-60, 40); wall.closePath(); wall.holes.push(gatePath(AW, AH, AB, Path));
  const WU = { uA: { value: 1 } };
  gate.push(add(new ShapeGeometry(wall, 40), mat('varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    `varying vec3 w; float ledger(vec2 p){ vec2 f=fwidth(p); vec2 g=abs(fract(p-.5)-.5)/f; float l=1.-min(min(g.x,g.y),1.); vec2 k=floor(p); vec2 q=fract(p); float on=step(.86,hash(k)); float cell=on*step(.16,q.x)*step(q.x,.84)*step(.42,q.y)*step(q.y,.58); return l*.42+cell*.8; }
    void main(){ float d=length((w.xy-vec2(0.,2.8))*vec2(1.,.72)); vec3 c=vec3(.018,.027,.062); c+=vec3(.03,.24,.66)*exp(-pow(max(d-2.2,0.)*.27,1.35))*.72; c+=vec3(.02,.42,.62)*exp(-length((w.xy-vec2(-7.5,-2.6))*vec2(.42,.6)))*.34; c+=ledger(w.xy*vec2(.62,1.1))*vec3(.35,.7,1.)*.12*exp(-pow(max(d-2.,0.)*.26,1.5)); c+=(hash(gl_FragCoord.xy)-.5)/90.; gl_FragColor=vec4(c,1.); }`, WU)));
  const line = (g, y) => { const p = gatePath(AW + g, AH + g * .5, AB, Shape, 1.05 + g * .5).getSpacedPoints(200).map(v => new Vector3(v.x, v.y, 0)); return new TubeGeometry(new CatmullRomCurve3(p), 220, g ? .011 : .035, 6); };
  const glow = (c, a) => mat('varying float y; void main(){ y=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', `varying float y; void main(){ gl_FragColor=vec4(vec3(${c})*${a}*smoothstep(-3.,4.,y),1.); }`, {}, { transparent: true, blending: AdditiveBlending });
  gate.push(add(line(0), glow('.55,.86,1.', '1.'), 0, 0, .03), add(line(.62), glow('.6,.82,1.', '.55'), 0, 0, .02));
  gate.push(add(new PlaneGeometry(120, 24).rotateX(-Math.PI / 2), mat('varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', 'varying vec3 w; void main(){ float ax=max(abs(w.x)-2.6,0.); float z=max(w.z,0.); vec3 c=vec3(.012,.02,.05)+vec3(.03,.2,.55)*exp(-length(vec2(w.x*.2,z*.24)))*.55+vec3(1.,.66,.42)*exp(-ax*(1.6-.08*z)-z*.2)*.42; c+=vec3(.4,.8,1.)*(1.-smoothstep(.0,.05,z))*.35*exp(-abs(w.x)*.12); c+=(hash(gl_FragCoord.xy)-.5)/90.; gl_FragColor=vec4(c,1.); }'), 0, 0, 12));
  const inner = gatePath(AW, AH, AB).getSpacedPoints(120), iv = [], ix = []; inner.forEach((p, i) => { iv.push(p.x, p.y, 0, p.x, p.y, -1.5); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const ig = new BufferGeometry(); ig.setAttribute('position', new BufferAttribute(new Float32Array(iv), 3)); ig.setIndex(ix);
  gate.push(add(ig, mat('varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', 'varying vec3 w; void main(){ float k=smoothstep(0.,-1.5,w.z); gl_FragColor=vec4(mix(vec3(.02,.07,.2),vec3(.3,.62,1.),k*k)*.8,1.); }', {}, { side: DoubleSide })));

  // ---- the camera's route: [moment, position, looking at] ----
  let KEYS; const wide = () => cam.aspect > 1;
  const route = () => { const w = wide(), hx = (mirror ? -1 : 1) * (w ? lerp(-2.0, -2.9, clamp((cam.aspect - 1.2) / .6)) : -.2), hy = w ? 2.9 : 1.05; KEYS = [
    [0, [hx, hy, w ? 12.6 : 16], [hx, hy, 0]], [.055, [hx * .55, 2.7, 7.5], [hx * .4, 3, -8]], [.11, [0, 3, 0], [.4, 3.6, -30]], [.17, [-.4, 3.9, -9], [2.4, 5, -46]],
    [.27, [-1.6, 5, -24], [2.6, 8.5, -78]], [.36, [.8, 7, -44], [5, 14, -96]], [.46, [2.6, 9, -66], [-1, 11, -112]], [.55, [-1, 6.4, -112], [0, 6, -150]],
    [.64, [-1.4, 5.6, -136], [.6, 5.4, -176]], [.73, [1.2, 7.4, -182], [-1.5, 6.4, -226]], [.82, [1.8, 7.6, -211], [-3.4, 6.4, -252]], [.91, [0, 9, -238], [0, 13.5, -300]], [1, [0, 11.5, -262], [0, w ? 19 : 17, -350]]]; };
  // colours of the air along the way: fog, glow of the sun, middle sky, horizon, density
  const AIR = [[0, 0x2b4a92, 0xffb775, 0x153a86, 0xc98f74, .0085], [.3, 0x33508f, 0xffb877, 0x143a88, 0xd39a78, .0078], [.46, 0x2a4f9b, 0xffb27a, 0x11398c, 0x9d8fa8, .0075], [.58, 0x0f3f86, 0x8fd6ff, 0x0b2f78, 0x2f8fd8, .0095], [.74, 0x1b5c86, 0xffe0a6, 0x0d3f7c, 0x6fb9cf, .0088], [1, 0x2a6a92, 0xffd49a, 0x0f3f80, 0x86bccb, .0062]].map(a => [a[0], hex(a[1]), hex(a[2]), hex(a[3]), hex(a[4]), a[5]]);
  const hermite = (k, t) => { // smooth curve through uneven moments
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], p = KEYS[i - 1] || a, n = KEYS[i + 2] || b, d = b[0] - a[0], u = clamp((t - a[0]) / d), u2 = u * u, u3 = u2 * u;
    return a[k].map((v, j) => { const m0 = p === a ? 0 : (b[k][j] - p[k][j]) / (b[0] - p[0]) * d, m1 = n === b ? 0 : (n[k][j] - v) / (n[0] - a[0]) * d; return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[k][j] + (u3 - u2) * m1; });
  };
  let t = 0, mx = 0, my = 0, tmx = 0, tmy = 0, W = 0, H = 0, dpr = 1; const look = new Vector3();
  function pose() {
    const p = hermite(1, t), l = hermite(2, t); cam.position.set(p[0] + mx * .5, p[1] - my * .25, p[2]); look.set(l[0] + mx * .2, l[1], l[2]); cam.lookAt(look);
    let i = 0; while (i < AIR.length - 2 && t > AIR[i + 1][0]) i++; const a = AIR[i], b = AIR[i + 1], u = smooth(a[0], b[0], t); U.uFog.value.lerpColors(a[1], b[1], u); U.uGlow.value.lerpColors(a[2], b[2], u); SK.uMid.value.lerpColors(a[3], b[3], u); SK.uHor.value.lerpColors(a[4], b[4], u); U.uFogD.value = lerp(a[5], b[5], u);
    U.uSun.value.set(lerp(.26, 0, smooth(.6, 1, t)), lerp(.075, .17, smooth(.8, 1, t)), -1).normalize(); sky.position.copy(cam.position); stars.position.copy(cam.position);
    for (const g of gate) g.visible = t < .13; ring.visible = t > .6;
  }
  function draw(now = 0) { const s = now / 1000; U.uT.value = s; mx += (tmx - mx) * .06; my += (tmy - my) * .06; for (const m of sheets) { m.position.y = m.userData.y + Math.sin(s * .6 + m.userData.k) * .35; } ring.rotation.z = s * .06; pose(); gl.render(scene, cam); }
  function resize(w, h, k) { W = w; H = h; dpr = k; gl.setPixelRatio(k); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h > 1 ? 46 : 56; cam.updateProjectionMatrix(); stars.material.uniforms.uP.value = dust.material.uniforms.uP.value = k; route(); }
  const dbg = gl.getContext().getExtension('WEBGL_debug_renderer_info'), chip = dbg ? String(gl.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  return { light: /intel|mali|adreno|powervr|swiftshader|llvmpipe/i.test(chip), draw, resize, set: v => { t = clamp(v); }, mouse: (x, y) => { tmx = x; tmy = y; }, get info() { return gl.info.render; }, dispose: () => gl.dispose() };
}

// The IBILL symbol as a glossy solid, for the About section.
export function createEmblem(canvas) {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true }); gl.outputColorSpace = LinearSRGBColorSpace; const scene = new Scene(), cam = new PerspectiveCamera(34, 1, .1, 50), hub = new Object3D(); scene.add(hub);
  const m = new ShaderMaterial({ uniforms: { uT: { value: 0 } }, side: DoubleSide, vertexShader: 'attribute vec4 tint; varying vec3 n; varying vec3 v; varying vec3 p; varying vec3 c; void main(){ c=tint.rgb; n=normalize(normalMatrix*normal); vec4 q=modelViewMatrix*vec4(position,1.); v=-q.xyz; p=position; gl_Position=projectionMatrix*q; }',
    fragmentShader: 'uniform float uT; varying vec3 n; varying vec3 v; varying vec3 p; varying vec3 c; void main(){ vec3 N=normalize(n); if(!gl_FrontFacing) N=-N; vec3 V=normalize(v); vec3 R=reflect(-V,N); float f=pow(1.-max(dot(N,V),0.),3.); float a=smoothstep(.1,.95,sin(R.y*3.2+R.x*2.4+uT*.5)*.5+.5); vec3 k=mix(vec3(.01,.12,.42),c,smoothstep(-1.4,1.6,p.y+p.x*.4)); k=k*(.5+.55*max(dot(N,normalize(vec3(.4,.8,.7))),0.))+vec3(.25,.62,1.)*a*.38; k+=vec3(1.,.8,.6)*pow(max(dot(R,normalize(vec3(.6,.7,.4))),0.),26.)*.9; k+=vec3(.45,.8,1.)*f*.95; gl_FragColor=vec4(k,1.); }' });
  const ex = (s, d = .42) => { const g = new ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .07, bevelSize: .06, bevelSegments: 5, curveSegments: 44 }).translate(0, 0, -d / 2); return g; }, put = (g, c) => { const o = new Mesh(paint(g, c), m); hub.add(o); return o; };
  const b = new Shape(), Rr = 1.12, a0 = Math.PI * .965, a1 = Math.PI * .575; b.moveTo(-.68, 3.25); b.lineTo(Math.cos(a1) * Rr, Math.sin(a1) * Rr); b.absarc(0, 0, Rr, a1, a0 - Math.PI * 2, true); b.closePath(); const o = new Path(); o.absarc(0, 0, .64, 0, Math.PI * 2, false); b.holes.push(o); const bm = put(ex(b), 0x14a0e8); bm.position.set(.62, -.7, 0);
  const i = new Shape(); i.absarc(0, 0, .3, Math.PI, 0, true); i.bezierCurveTo(.3, -.5, .08, -1.6, 0, -2.05); i.bezierCurveTo(-.08, -1.6, -.3, -.5, -.3, 0); const im = put(ex(i, .3), 0x1288e0); im.position.set(-1.27, .52, 0);
  const ring = new Object3D(), col = [0x1b8fe6, 0x9fb4ea, 0xc7d3f2, 0x9fb4ea, 0x6fa4ea, 0x3d8ae4, 0x1b6fd8, 0x147fe0]; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .09, z = a + Math.PI / 4 - .18, s = new Shape(); s.absarc(0, 0, .33, a, z, false); s.absarc(0, 0, .19, z, a, true); ring.add(new Mesh(paint(new ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -.08), col[k]), m)); } ring.position.set(-1.27, 1.48, 0); hub.add(ring);
  hub.position.y = -.05;
  return { resize(w, h, d) { gl.setPixelRatio(d); gl.setSize(w, h, false); cam.aspect = w / h; cam.position.z = 11 / Math.min(1, cam.aspect * 1.15); cam.updateProjectionMatrix(); }, draw(now, k) { k = clamp(k, -.45, .45); const t = now / 1000; m.uniforms.uT.value = t; hub.rotation.set(.1 + k * .5, Math.sin(t * .5) * .42 + k * 1.1, 0); ring.rotation.z = t * .5; gl.render(scene, cam); } };
}

// ---- the hall of services: a corporate gallery with one exhibit for each service ----------------------
const rbox = (w, h, d, r = .12) => { const s = new Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); const b = Math.min(.035, d / 4); return new ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, b - d / 2); };
const gear = (R0, teeth, d) => { const s = new Shape(), n = teeth * 4; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = i % 4 < 2 ? R0 : R0 * .82; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const h = new Path(); h.absarc(0, 0, R0 * .38, 0, Math.PI * 2); s.holes.push(h); return new ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, -d / 2); };
const C0 = { ice: 0xdcebff, white: 0xf4f9ff, blue: 0x1f97ee, deep: 0x0d4fb4, navy: 0x12306e, sand: 0xf4c08a, sky: 0x7cc7ff, lilac: 0x8b98e0, clay: 0xb0604a, teal: 0x2fa58c };
export function createHall(canvas, { small = false, mirror = false, order = [0], intro = true } = {}) {
  const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.outputColorSpace = LinearSRGBColorSpace; gl.autoClear = false;
  const scene = new Scene(), root = new Object3D(), cam = new PerspectiveCamera(42, 1, .1, 500), M = mirror ? -1 : 1, S = 16; scene.add(root);
  const U = { uT: { value: 0 }, uFog: { value: hex(0x0c2a66) }, uGlow: { value: hex(0xb79db4) }, uSun: { value: new Vector3(.3 * M, .1, -1).normalize() }, uFogD: { value: .0125 } };
  const mat = (vertexShader, fragmentShader, uniforms = {}, o = {}) => new ShaderMaterial({ vertexShader, fragmentShader: FOG + fragmentShader, uniforms: { ...U, ...uniforms }, ...o });
  const n = order.length, first = intro ? 1 : 0, zOf = k => -k * S;
  // polished surfaces: key light, soft window reflections and a cool edge
  const gloss = mat('attribute vec4 tint; varying vec4 c; varying vec3 n; varying vec3 w; void main(){ mat4 M=modelMatrix;\n#ifdef USE_INSTANCING\n M=modelMatrix*instanceMatrix;\n#endif\n c=tint; n=mat3(M)*normal; w=(M*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    'varying vec4 c; varying vec3 n; varying vec3 w; void main(){ vec3 N=normalize(n); vec3 V=normalize(cameraPosition-w); if(dot(N,V)<0.) N=-N; vec3 R=reflect(-V,N); float l=max(dot(N,normalize(vec3(-.45,.75,.6))),0.); float f=pow(1.-max(dot(N,V),0.),3.); vec3 k=c.rgb*(.3+.8*l)+c.rgb*vec3(.1,.3,.6)*max(-N.y*.5+.5,0.)*.3; float s=smoothstep(.55,.62,R.y)*(1.-smoothstep(.8,.9,R.y))*smoothstep(-.9,.2,R.x); k+=vec3(.5,.75,1.)*s*.16; k+=vec3(1.,.93,.85)*pow(max(dot(R,normalize(vec3(-.4,.8,.55))),0.),34.)*.7; k+=vec3(.3,.65,1.)*f*.55; k=mix(k,c.rgb*1.1,c.a); gl_FragColor=vec4(haze(k,w),1.); }', {}, { side: DoubleSide });
  const mesh = (g, m, p = root) => { const o = new Mesh(g, m); p.add(o); return o; };
  // sky and the city outside
  const sky = mesh(new SphereGeometry(300, 24, 16), mat('varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', 'varying vec3 d; void main(){ vec3 v=normalize(d); float h=abs(v.y); vec3 c=mix(mix(uFog,vec3(.74,.5,.42),.62),vec3(.05,.19,.47),smoothstep(.0,.2,h)); c=mix(c,vec3(.012,.026,.075),smoothstep(.12,.6,h)); float s=max(dot(vec3(v.x,h,v.z),uSun),0.); c+=uGlow*(pow(s,8.)*.3+pow(s,70.)*.3); c+=step(.9975,hash(floor(v.xy*260.)))*smoothstep(.2,.5,h)*.5; c+=(hash(gl_FragCoord.xy)-.5)/120.; gl_FragColor=vec4(c,1.); }', {}, { side: BackSide, depthWrite: false })); sky.renderOrder = 2;
  const cN = small ? 70 : 150, cM = new InstancedMesh(new BoxGeometry(1, 1, 1), null, cN), sd = new Float32Array(cN), M4 = new Matrix4(), qt = new Quaternion(); for (let i = 0; i < cN; i++) { const s = i % 2 ? 1 : -1, h = 7 + Math.pow(rnd(), 2) * 34, z = R(14, -(n + 5) * S); M4.compose(new Vector3(s * R(24, 78), h / 2 - 1, z), qt, new Vector3(R(4, 8), h, R(4, 8))); cM.setMatrixAt(i, M4); sd[i] = rnd(); } cM.geometry.setAttribute('seed', new InstancedBufferAttribute(sd, 1)); cM.material = buildings(mat, true); cM.frustumCulled = false; root.add(cM);
  // frames of the hall
  const AW = 12.2, AH = 7.2, frame = gatePath(AW + 1.3, AH + .65, 0, Shape, 1.7); frame.holes.push(gatePath(AW, AH, 0, Path)); const aG = paint(new ExtrudeGeometry(frame, { depth: .9, bevelEnabled: false, curveSegments: 26 }).translate(0, 0, -.45), 0x14377c), arcs = n + 4, aM = new InstancedMesh(aG, gloss, arcs);
  const edge = new CatmullRomCurve3(gatePath(AW - .04, AH - .02, 0).getSpacedPoints(150).map(v => new Vector3(v.x, v.y, .47))), eM = new InstancedMesh(new TubeGeometry(edge, 130, .035, 5), mat('varying vec3 w; void main(){ vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', 'varying vec3 w; void main(){ gl_FragColor=vec4(haze(vec3(.42,.8,1.),w),1.); }'), arcs);
  for (let i = 0; i < arcs; i++) { M4.makeTranslation(0, 0, zOf(i - 1) - 5); aM.setMatrixAt(i, M4); eM.setMatrixAt(i, M4); } aM.frustumCulled = eM.frustumCulled = false; root.add(aM, eM);
  // floor: dark and polished, with the road running through
  const floor = new Mesh(new PlaneGeometry(240, (n + 14) * S).rotateX(-Math.PI / 2).translate(0, 0, -(n / 2) * S), mat('varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    `varying vec3 w; void main(){ vec3 v=normalize(cameraPosition-w); float in0=1.-smoothstep(6.4,6.6,abs(w.x)); vec3 c=mix(vec3(.01,.025,.07),vec3(.014,.036,.095),in0); vec2 g=vec2(w.x/2.2,w.z/2.6); vec2 f=fwidth(g); vec2 q=abs(fract(g-.5)-.5)/f; c+=vec3(.08,.2,.42)*(1.-min(min(q.x,q.y),1.))*.32*in0*(1.-smoothstep(.1,.5,f.y)); float x=abs(abs(w.x)-5.2); c+=vec3(.3,.7,1.)*(1.-smoothstep(.02,.02+fwidth(w.x)*1.5,x))*.9; c+=vec3(.1,.4,.9)*exp(-x*2.6)*.16; float r=abs(w.x+${(.6 * M).toFixed(2)}); float p=pow(fract(-w.z/11.-uT*.3),10.); c+=mix(vec3(.25,.65,1.),vec3(1.,.8,.55),.4)*(1.-smoothstep(.02,.02+fwidth(w.x)*1.5,r))*(.3+1.5*p); float k=.86-.4*pow(1.-abs(v.y),4.); gl_FragColor=vec4(haze(c,w),k); }`, {}, { transparent: true, depthWrite: false })); floor.renderOrder = 3; scene.add(floor);
  // ---- exhibits ----
  const screens = [0, 1, 2, 3].map(sheet), shot = k => mat('varying vec2 u; varying vec3 w; void main(){ u=uv; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', 'uniform sampler2D map; varying vec2 u; varying vec3 w; void main(){ vec4 c=texture2D(map,u); gl_FragColor=vec4(haze(mix(vec3(.02,.07,.2),c.rgb*1.1,c.a),w),1.); }', { map: { value: screens[k] } });
  const make = kind => {
    const g = new Object3D(), parts = [], put = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0, from = [0, 0, 0], glow = 0) => { const o = new Mesh(c === null ? geo : paint(geo, c, glow), c === null ? null : gloss); o.userData = { p: new Vector3(x, y, z), r: [rx, ry, rz], f: new Vector3(...from), q: rnd() * 2 - 1 }; g.add(o); parts.push(o); return o; }, screen = (k, w, h, x, y, z, rx, ry, rz, from) => { const o = put(new PlaneGeometry(w, h), null, x, y, z, rx, ry, rz, from); o.material = shot(k); return o; };
    const coin = (x, y, z, k = 1, f = [0, 2, 0]) => put(new CylinderGeometry(.42 * k, .42 * k, .11 * k, 28), C0.sand, x, y, z, 0, 0, 0, f), stack = (x, z, c) => { for (let i = 0; i < c; i++) coin(x + (i % 2) * .04, .06 + i * .125, z, 1, [R(-1, 1), 1.5 + i * .5, R(-1, 1)]); };
    const lines = (x, y, z, w, c, step, rx, ry, col = C0.sky, from = [0, 0, 1.5]) => { for (let i = 0; i < c; i++) put(new BoxGeometry(w * (i % 3 === 2 ? .6 : 1), .055, .03), i === 0 ? C0.blue : col, x - (i % 3 === 2 ? w * .2 : 0), y - i * step, z, rx, ry, 0, from); };
    if (kind === 0) { // books: open ledger, pen and coins
      for (const s of [-1, 1]) { put(rbox(1.75, 2.35, .16, .08), C0.deep, s * .86, 1.62, -.06, -.5, s * -.22, 0, [s * 2, .5, 0]); put(rbox(1.6, 2.2, .14, .05), C0.white, s * .82, 1.68, .06, -.5, s * -.22, 0, [s * 1.6, 1.4, 0]); for (let i = 0; i < 6; i++) put(new BoxGeometry(i % 3 ? 1.1 : .75, .05, .03), i % 3 ? C0.lilac : C0.blue, s * .82 - (i % 3 ? 0 : .16), 2.32 - i * .24, -.2 + i * .131, -.5, s * -.22, 0, [s, 1.6, 1.4]); }
      put(new CylinderGeometry(.055, .055, 1.7, 12), C0.sand, 1.5, 2.45, .75, .5, 0, -.7, [2, 2, 1]); put(new ConeGeometry(.055, .2, 12).rotateX(Math.PI), C0.navy, .9, 1.76, .43, .5, 0, -.7, [2, 2, 1]); stack(-1.9, .9, 5); stack(-1.25, 1.25, 3); }
    if (kind === 1) { // audit: checked sheet under a magnifier
      put(rbox(2.3, 3, .12, .14), C0.white, -.25, 1.85, -.2, -.12, .18, 0, [-1.5, 1, -1]); for (let i = 0; i < 5; i++) { put(rbox(.3, .3, .06, .06), i < 3 ? C0.blue : C0.sky, -1.02, 2.85 - i * .48, .1 - i * -.05, -.12, .18, 0, [-1.5, 0, 1]); put(new BoxGeometry(1.15, .08, .04), C0.lilac, -.1, 2.85 - i * .48, -.04 + i * .05, -.12, .18, 0, [1.2, 0, 1]); }
      put(new TorusGeometry(.78, .11, 16, 44), C0.deep, .85, 1.75, .75, 0, -.15, 0, [2.4, 1.2, 1]); put(new CylinderGeometry(.72, .72, .03, 40).rotateX(Math.PI / 2), C0.sky, .85, 1.75, .75, 0, -.15, 0, [2.4, 1.2, 1], .25); put(new CapsuleGeometry(.13, .95, 6, 14), C0.sand, 1.62, .82, .87, 0, 0, .68, [2.6, -.4, 1]); for (const [x, h] of [[.55, .4], [.85, .65], [1.15, .9]]) put(rbox(.2, h, .06, .04), C0.white, x, 1.42 + h / 2, .85, 0, -.15, 0, [0, 1.6, 1]); }
    if (kind === 2) { // UAE tax: tower, return and coins
      put(tower(62), C0.sky, .85, 0, -.35, 0, .4, 0, [0, -3.5, 0]).userData.s = .064; for (const [x, h, c] of [[-.15, 1.5, C0.deep], [1.75, 2.1, C0.blue], [.25, 2.3, C0.blue]]) put(rbox(.55, h, .55, .05), c, x, h / 2, -.75, 0, .2, 0, [x, -2.4, 0]); put(rbox(1.5, 2, .1, .1), C0.white, -.95, 1.25, .5, -.1, .32, 0, [-2, .6, .6]); lines(-.95, 1.85, .62, 1, 6, .23, -.1, .32, C0.lilac, [-1.6, 0, 1.4]); put(new CylinderGeometry(.42, .42, .1, 32).rotateX(Math.PI / 2), C0.blue, -.35, .55, .85, 0, .2, 0, [-1, -1, 1.5]); for (const s of [-1, 1]) put(new SphereGeometry(.075, 12, 10), C0.white, -.35 + s * .14, .55 - s * -.14, .93, 0, 0, 0, [-1, -1, 1.8]); put(new BoxGeometry(.05, .46, .05), C0.white, -.35, .55, .93, 0, 0, -.75, [-1, -1, 1.8]); stack(1.55, .9, 6); stack(.85, 1.15, 3); }
    if (kind === 3) { // Indian tax: Kerala house, return and coins
      const h = put(keralaHouse(), C0.white, .55, 0, -.3, 0, -.35, 0, [0, -2.4, 0]); h.geometry = keralaHouse(); h.userData.s = .52; const t = put(palm({ h: 5.6, lean: 1.2, fronds: 12, len: 2.1, drop: 1.2, trunk: .12, leaf: C0.teal, bark: 0x8a7464 }), C0.teal, 2, 0, -1, 0, 0, 0, [1, -3, 0]); t.geometry = palm({ h: 5.6, lean: 1.2, fronds: 12, len: 2.1, drop: 1.2, trunk: .12, leaf: C0.teal, bark: 0x8a7464 }); t.userData.s = .62; put(rbox(1.35, 1.8, .1, .1), C0.white, -1.45, 1.1, .75, -.1, .34, 0, [-2, .6, .6]); lines(-1.45, 1.66, .87, .9, 6, .2, -.1, .34, C0.lilac, [-1.6, 0, 1.4]); stack(-.35, 1.35, 4); stack(.35, 1.5, 7); }
    if (kind === 4) { // advisory: rising steps and an arrow
      for (let i = 0; i < 5; i++) put(rbox(.52, .6 + i * .5, .52, .07), [C0.navy, C0.deep, C0.deep, C0.blue, C0.sky][i], -1.35 + i * .66, (.6 + i * .5) / 2, 0, 0, 0, 0, [0, -2 - i * .4, 0]); const c = new CatmullRomCurve3([new Vector3(-1.75, 1.05, .55), new Vector3(-.6, 1.75, .55), new Vector3(.2, 2.05, .55), new Vector3(1.4, 3.35, .55)]); put(new TubeGeometry(c, 40, .075, 10), C0.sand, 0, 0, 0, 0, 0, 0, [-1.5, 1.5, 1]); put(new ConeGeometry(.24, .5, 20), C0.sand, 1.56, 3.54, .55, 0, 0, -.72, [1.6, 1.6, 1]); put(rbox(1.2, .85, .1, .1), C0.white, -1.35, 2.75, -.1, 0, .25, 0, [-1.6, 1.4, 0]); put(new TorusGeometry(.2, .07, 10, 26), C0.blue, -1.6, 2.75, .02, 0, .25, 0, [-1.6, 1.4, 1]); lines(-1.12, 2.92, .02, .4, 3, .16, 0, .25, C0.lilac, [-1, 1, 1]); }
    if (kind === 5) { // ERP: connected modules on turning gears
      const a = put(gear(1.05, 12, .32), C0.blue, -.35, 1.85, 0, 0, .25, 0, [-1.6, 1, -1]), b = put(gear(.68, 8, .32), C0.sand, 1.08, 2.62, .1, 0, .25, 0, [1.8, 1.4, 0]), d = put(gear(.58, 7, .32), C0.lilac, .95, .98, .25, 0, .25, 0, [1.8, -1, 1]); a.userData.spin = .35; b.userData.spin = -.35 * 12 / 8; d.userData.spin = -.35 * 12 / 7; for (const [x, y, z, c] of [[-1.75, 3.05, .3, C0.white], [-2, .85, .5, C0.sky], [2, 1.85, .4, C0.white]]) { put(rbox(.95, .66, .12, .1), c, x, y, z, 0, .2, 0, [x * .8, 0, 1.4]); put(new BoxGeometry(.55, .06, .03), C0.blue, x, y + .1, z + .09, 0, .2, 0, [x * .8, 0, 2]); put(new BoxGeometry(.55, .06, .03), C0.lilac, x, y - .08, z + .09, 0, .2, 0, [x * .8, 0, 2]); } }
    if (kind === 6) { // mobile apps: two phones
      for (const [x, y, z, ry, rz, k, c] of [[-.62, 1.85, .1, .38, .07, 3, C0.navy], [.88, 1.65, .5, -.22, -.06, 0, C0.white]]) { put(rbox(1.42, 2.85, .16, .24), c, x, y, z, 0, ry, rz, [x * 2.4, .5, -.5]); const w = put(rbox(1.26, 2.66, .03, .2), C0.navy, x + Math.sin(ry) * .09, y, z + Math.cos(ry) * .09, 0, ry, rz, [x * 2.4, .9, .6]); screen(k, 1.1, .74, x + Math.sin(ry) * .125, y + .72, z + Math.cos(ry) * .125, 0, ry, rz, [x, 1.4, 1.6]); screen(k ? 1 : 2, 1.1, .74, x + Math.sin(ry) * .125, y - .12, z + Math.cos(ry) * .125, 0, ry, rz, [x, 0, 2]); put(rbox(1.05, .3, .04, .14), C0.blue, x + Math.sin(ry) * .13, y - .85, z + Math.cos(ry) * .13, 0, ry, rz, [x, -1, 1.6]); } put(rbox(.62, .62, .14, .16), C0.sand, 1.9, 2.95, .2, .1, -.3, .1, [1.5, 1.4, 0]); put(rbox(.5, .5, .14, .14), C0.blue, -1.95, .85, .6, .1, .3, -.1, [-1.5, -1, 0]); }
    if (kind === 7) { // websites and shops: window, cart bag
      put(rbox(3.5, 2.35, .14, .14), C0.white, -.15, 2.05, -.1, 0, .16, 0, [0, 1.6, -1.4]); put(rbox(3.3, .3, .06, .08), C0.deep, -.13, 3, .02, 0, .16, 0, [0, 2.2, .4]); for (const i of [0, 1, 2]) put(new SphereGeometry(.055, 12, 10), [C0.sand, C0.sky, C0.white][i], -1.52 + i * .18, 3, .3 - i * .03, 0, 0, 0, [0, 2.2, 1]); screen(3, 1.75, 1.16, -.78, 2.12, .115, 0, .16, 0, [-1.4, 0, 1.8]); for (let i = 0; i < 4; i++) put(rbox(.62, .56, .07, .07), [C0.sky, C0.lilac, C0.blue, C0.sky][i], .55 + (i % 2) * .74, 2.44 - (i > 1) * .68, -.1 - (i % 2) * .11, 0, .16, 0, [1.4, i > 1 ? -1 : 1, 1.4]); put(rbox(1.15, 1.2, .5, .1), C0.blue, 1.35, .72, .95, 0, -.28, 0, [2, -.6, 1]); put(new TorusGeometry(.27, .05, 10, 24, Math.PI), C0.white, 1.35, 1.32, .95, 0, -.28, 0, [2, .6, 1]); put(new CylinderGeometry(.09, .09, .4, 14), C0.white, -.15, .45, -.1, 0, 0, 0, [0, -1, 0]); put(new CylinderGeometry(.7, .7, .08, 30), C0.sky, -.15, .2, -.1, 0, 0, 0, [0, -1.4, 0]); }
    if (kind === 8) { // billing: invoice rolling out of a terminal, and a card
      put(rbox(2.1, 1.25, 1.1, .2), C0.deep, -.1, .72, 0, -.12, .12, 0, [0, -1.8, 0]); put(rbox(1.7, .1, .3, .04), C0.navy, -.1, 1.33, .1, -.12, .12, 0, [0, -1.4, 0]); put(rbox(1.45, 2.3, .04, .03), C0.white, -.1, 2.42, .02, -.16, .12, 0, [0, 2.4, 0]); lines(-.1, 3.3, .24, 1, 8, .23, -.16, .12, C0.lilac, [0, 1.8, 1.2]); for (let i = 0; i < 6; i++) put(rbox(.3, .2, .08, .05), i === 5 ? C0.sand : C0.sky, -.55 + (i % 3) * .43, .88 - (i > 2) * .3, .62, -.12, .12, 0, [0, 0, 2]); put(rbox(1.5, .95, .06, .1), C0.blue, 1.55, 1.25, .75, -.25, -.4, .16, [2.2, .6, 1]); put(new BoxGeometry(1.46, .16, .07), C0.navy, 1.5, 1.47, .72, -.25, -.4, .16, [2.2, .6, 1.4]); put(rbox(.27, .2, .07, .04), C0.sand, 1.17, 1.05, .63, -.25, -.4, .16, [2.2, .6, 1.6]); stack(-1.75, .7, 4); }
    if (kind === 9) { // trust: a shield
      const s = new Shape(); s.moveTo(0, 1.45); s.bezierCurveTo(.5, 1.2, .9, 1.1, 1.25, 1.08); s.bezierCurveTo(1.3, -.1, .9, -1.05, 0, -1.55); s.bezierCurveTo(-.9, -1.05, -1.3, -.1, -1.25, 1.08); s.bezierCurveTo(-.9, 1.1, -.5, 1.2, 0, 1.45); const e = (d, b) => new ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: .06, bevelSegments: 3, curveSegments: 20 }); put(e(.2, .06), C0.deep, 0, 1.9, -.1, 0, .2, 0, [0, 2, -1.5]); const f = put(e(.12, .02), C0.blue, .03, 1.9, .14, 0, .2, 0, [0, 2, 1.5]); f.userData.s = .82; put(rbox(.24, .75, .14, .07), C0.white, -.28, 1.72, .46, 0, .2, .75, [-1.5, 0, 2]); put(rbox(.24, 1.35, .14, .07), C0.white, .35, 1.95, .34, 0, .2, -.62, [1.5, 0, 2]); stack(-1.6, .7, 3); }
    const base = ringSegments(2.35, 1.95, .05); const r = new Mesh(base, gloss); r.rotation.x = -Math.PI / 2; r.position.y = .02; g.add(r); const ped = new Mesh(paint(new CylinderGeometry(1.86, 1.96, .12, 56).translate(0, 0, 0), C0.navy), gloss); ped.position.y = .02; g.add(ped);
    g.userData = { parts, r }; return g;
  };
  const show = order.map((k, i) => { const g = make(((k % 10) + 10) % 10); g.position.set(2.75 * M, 0, zOf(i + first) - .6); root.add(g); return g; });
  const dn = small ? 90 : 220, dp = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) dp.set([R(-7, 7), R(.3, 7.5), R(8, -(n + 2) * S)], i * 3); const dg = new BufferGeometry(); dg.setAttribute('position', new BufferAttribute(dp, 3)); const dust = new Points(dg, mat('uniform float uT; uniform float uP; varying float a; void main(){ vec3 p=position; p.y+=sin(uT*.3+p.x*3.)*.3; vec4 m=viewMatrix*vec4(p,1.); a=smoothstep(34.,8.,-m.z)*smoothstep(1.,3.,-m.z); gl_PointSize=min(uP*16./-m.z,5.*uP); gl_Position=projectionMatrix*m; }', 'varying float a; void main(){ gl_FragColor=vec4(vec3(.7,.88,1.)*a*.5*smoothstep(.5,0.,length(gl_PointCoord-.5)),1.); }', { uP: { value: 1 } }, { transparent: true, blending: AdditiveBlending, depthWrite: false })); dust.frustumCulled = false; dust.renderOrder = 5; scene.add(dust);
  let t = first, mx = 0, my = 0, tx = 0, ty = 0; const look = new Vector3(), dbg = gl.getContext().getExtension('WEBGL_debug_renderer_info'), chip = dbg ? String(gl.getContext().getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  return {
    light: /intel|mali|adreno|powervr|swiftshader|llvmpipe/i.test(chip), set: v => { t = v; }, mouse: (x, y) => { tx = x; ty = y; }, dispose: () => gl.dispose(),
    resize(w, h, d) { gl.setPixelRatio(d); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dust.material.uniforms.uP.value = d; },
    draw(now = 0) {
      const s = now / 1000, w = cam.aspect > 1; U.uT.value = s; mx += (tx - mx) * .06; my += (ty - my) * .06;
      const u = t - Math.floor(t), sway = Math.sin(u * Math.PI) ** 2, open = intro ? 1 - smooth(0, .9, t) : 0, back = w ? lerp(10.8, 9.5, clamp((cam.aspect - 1.2) / .6)) : 11.2;
      cam.fov = w ? 42 : 50; const cx = (w ? lerp(.05, -.9, sway) : lerp(2.75, -.2, sway)) * M, cy = w ? 2.35 : 2.2; cam.position.set(lerp(cx, 0, open) + mx * .3, lerp(cy, 2.9, open) - my * .15, zOf(t) + back - .6); look.set(lerp(w ? .12 * M : lerp(2.75, 0, sway) * M, 0, open), lerp(w ? 1.9 : -.95, w ? 2.9 : 1.7, open), zOf(t) - 6); cam.updateProjectionMatrix(); cam.lookAt(look); sky.position.set(cam.position.x, 0, cam.position.z);
      show.forEach((g, i) => { const d = i + first - t; g.visible = d > -.75 && d < 3.4; if (!g.visible) return; const a = 1 - smooth(.12, .95, Math.abs(d)), b = 1 - a; g.rotation.y = (Math.sin(s * .45 + i) * .13 - d * .9) * M + mx * .12; g.userData.r.rotation.z = s * .25; for (const o of g.userData.parts) { const q = o.userData, k = q.s || 1; o.position.set(q.p.x + q.f.x * b, q.p.y + q.f.y * b + (a > .5 ? Math.sin(s * .9 + q.q * 3) * .012 : 0), q.p.z + q.f.z * b); o.rotation.set(q.r[0] + q.q * b * 1.2, q.r[1] + q.q * b * 1.6, q.r[2] + (q.spin ? s * q.spin : q.q * b)); o.scale.setScalar(k * (1 - .45 * b)); } });
      gl.clear(); root.scale.y = -1; floor.visible = dust.visible = false; gl.render(scene, cam); gl.clearDepth(); root.scale.y = 1; root.updateMatrixWorld(true); floor.visible = dust.visible = true; sky.visible = false; floor.renderOrder = -1; gl.render(scene, cam); sky.visible = true;
    }
  };
}

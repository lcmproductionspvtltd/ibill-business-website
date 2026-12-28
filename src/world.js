// The IBILL universe: a flight through a galaxy, a starfield behind every section, a carousel of services, and a tour of space cities.
// Everything is generated in code (no 3D model files). Build with: npm run build:3d
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { MathUtils: M, Vector3: V3, Color } = THREE;
const WORKER = typeof document === 'undefined', sheet = () => WORKER ? new OffscreenCanvas(8, 8) : document.createElement('canvas'); // the same code runs in the page or on a thread of its own
// Everything in the scenes is made of the same stuff: dark glass whose edges catch the blue and rose light of the galaxy.
const CLOCK = { value: 0 }, HUE = 'vec3 hue(vec3 p){ float h=.5+.5*sin(p.y*.09+p.x*.1+p.z*.05+t*.25); return mix(vec3(.08,.4,1.),vec3(1.,.2,.58),smoothstep(.5,1.,h)); }';
const matte = ({ vertexColors = false, color = '#ffffff', map = null, emissiveMap = null, side = THREE.FrontSide }) => { const m = new THREE.ShaderMaterial({ vertexColors, side, defines: { ...(map && { FACE: 1 }), ...(emissiveMap && !map && { LAMPS: 1 }) }, uniforms: { tone: { value: new Color(color) }, tex: { value: map || emissiveMap }, t: CLOCK },
  vertexShader: `uniform vec3 tone; varying vec3 N,E,W,C; varying vec2 u; void main(){ mat4 M=modelMatrix;
    #ifdef USE_INSTANCING
    M=M*instanceMatrix;
    #endif
    C=tone;
    #ifdef USE_COLOR
    C*=color;
    #endif
    #ifdef USE_INSTANCING_COLOR
    C*=instanceColor;
    #endif
    vec4 w=M*vec4(position,1.); u=uv; W=w.xyz; N=mat3(M)*normal; E=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float t; uniform sampler2D tex; varying vec3 N,E,W,C; varying vec2 u; ${HUE} void main(){ vec3 n=normalize(N),e=normalize(E); float d=dot(n,e); n*=sign(d); d=abs(d); float top=smoothstep(.8,.97,abs(n.y)),f=pow(1.-d,2.4)*(1.-top*.86),L=dot(C,vec3(.3,.5,.2)),k=max(0.,dot(n,normalize(vec3(-.5,.7,.5))))*(1.-top*.72); vec3 g=hue(W),c=vec3(.004,.007,.022)+g*L*(.05+k*.36)+mix(g,vec3(1.),.35)*pow(k,14.)*L*.5+g*f*.8+g*top*pow(1.-d,5.)*.22;
    #ifdef FACE
    vec3 x=texture2D(tex,u).rgb; c=c*.4+mix(g,vec3(1.),.3)*dot(x,vec3(.33))*1.7;
    #endif
    #ifdef LAMPS
    vec3 x=texture2D(tex,u).rgb; c+=mix(g,vec3(.9,.95,1.),.35)*pow(dot(x,vec3(.33)),1.2)*1.5;
    #endif
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }); m.color = m.uniforms.tone.value; return m; };
const neon = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: CLOCK }, vertexShader: 'varying vec3 W; void main(){ vec4 w=modelMatrix*vec4(position,1.); W=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `uniform float t; varying vec3 W; ${HUE} void main(){ gl_FragColor=vec4(hue(W)*.62+.03,1.); }` });
const own = c => { const k = new Color(c), h = {}; k.getHSL(h); if (h.s > .1) k.setHSL(h.h < .17 || h.h > .88 ? .925 : h.h < .47 ? .76 : Math.min(.64, Math.max(.57, h.h)), Math.max(.75, h.s), h.l); return k; }; // any colour, moved into the galaxy's own range
function skin(c, dark) { // drawn screens, pages and coins get the same light; white pages turn into dark ones
  const x = c.getContext('2d'), W = c.width, H = c.height, keep = sheet(); keep.width = W; keep.height = H; keep.getContext('2d').drawImage(c, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; const all = (op, f) => { x.globalCompositeOperation = op; x.fillStyle = f; x.fillRect(0, 0, W, H); };
  if (dark) { all('difference', '#ffffff'); all('lighten', '#0b1536'); } const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#3a8bff'); g.addColorStop(.55, '#7a78ff'); g.addColorStop(1, '#ff5c9f'); all('color', g); x.globalCompositeOperation = 'destination-in'; x.drawImage(keep, 0, 0); x.globalCompositeOperation = 'source-over'; return c;
}
const V = (x, y, z) => new V3(x, y, z), lane = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const range = (a, b) => a + rnd() * (b - a);
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi);
  return M.lerp(M.lerp(hash(xi, yi), hash(xi + 1, yi), u), M.lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .28 + noise(x * 4.3, y * 4.3) * .17;
const ridge = (x, y) => { let a = .6, s = 0, f = 1; for (let i = 0; i < 4; i++) { s += a * (1 - Math.abs(noise(x * f, y * f) * 2 - 1)); a *= .48; f *= 2.05; } return s; };

/* ---------- geometry helpers: coloured parts merged into single meshes ---------- */
function tint(g, color) {
  g = g.index ? g.toNonIndexed() : g; const c = own(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); if (!g.attributes.normal) g.computeVertexNormals(); return g;
}
const box = (w, h, d, x, y, z, c, ry = 0) => tint(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), c);
const cyl = (r1, r2, h, x, y, z, c, seg = 10) => tint(new THREE.CylinderGeometry(r1, r2, h, seg).translate(x, y, z), c);
const tube = (pts, r, c, seg = 10) => tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 5), c);
const beam = (a, b, r, c) => tint(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, r, 5), c);
function loft(rings, c) { // rings: arrays of V3 with the same length
  const p = [], q = (a, b, d, e) => p.push(...a, ...b, ...d, ...b, ...e, ...d);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < rings[i].length - 1; j++) q(rings[i][j], rings[i + 1][j], rings[i][j + 1], rings[i + 1][j + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return tint(g, c);
}
const solid = (parts, opts = {}) => { const geo = mergeGeometries(parts), m = new THREE.Mesh(geo, matte({ vertexColors: true, side: THREE.DoubleSide, ...opts })); if (geo.attributes.position.count < 36000) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 34), neon)); return m; };
const lit = (parts, k = 2.2) => { const m = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true })); m.material.color.setScalar(k); return m; };

const sway = t => Math.sin(t * .9) * .75; // coins turn both ways, so their faces always read correctly
/* ---------- day and night: glowing things add light at night, and become plain colour by day ---------- */
const DAY = { value: 0 }, glass = [], lines = [];
const air = m => { m.uniforms.day = DAY; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneMinusSrcAlphaFactor;
  const i = m.fragmentShader.lastIndexOf('gl_FragColor=vec4('), j = m.fragmentShader.indexOf(';', i), body = m.fragmentShader.slice(i + 18, j).replace(/,\s*1\.\s*\)$/, ''); m.fragmentShader = 'uniform float day; ' + m.fragmentShader.slice(0, i) + `vec3 O=${body}; gl_FragColor=vec4(O*mix(1.,.62,day),day*clamp(max(O.r,max(O.g,O.b)),0.,1.));` + m.fragmentShader.slice(j + 1); return m; };
/* ---------- glowing points (lamps, stars, windows) ---------- */
function glow(list) {
  const g = new THREE.BufferGeometry(), c = new Color();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(p => [p[0], p[1], p[2]]), 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(list.map(p => p[3]), 1));
  g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap(p => { c.copy(own(p[4])); return [c.r, c.g, c.b]; }), 3));
  const m = air(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { scale: { value: 900 }, time: { value: 0 }, far: { value: 260 }, power: { value: 1 } },
    vertexShader: `attribute float size; attribute vec3 color; uniform float scale,time,far; varying vec3 vC;
      void main(){ vec4 p=modelViewMatrix*vec4(position,1.); float f=1.-smoothstep(far*.45,far,-p.z);
      vC=color*f*(.86+.14*sin(time*2.3+position.x*7.+position.z*3.)); gl_PointSize=min(size*scale/max(1.,-p.z),220.); gl_Position=projectionMatrix*p; }`,
    fragmentShader: `uniform float power; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-d),3.)*.75+smoothstep(.2,.0,d); gl_FragColor=vec4(vC*a*power,1.); }`
  }));
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}

/* ---------- palms ---------- */
function palmGeometry({ h, bend, fronds, len, droop, up, trunk, leaf, leaflets = 13, stiff = 0 }) {
  const top = V(bend, h, 0), pts = [V(0, -1, 0), V(bend * .12, h * .35, 0), V(bend * .48, h * .72, 0), top];
  const wood = tube(pts, .16, trunk, 8), p = [], shade = [], dark = new Color(leaf).multiplyScalar(.55), tipc = new Color(leaf).lerp(new Color('#c2e27c'), .38).multiplyScalar(1.25), sc = new Color();
  { const a = wood.attributes.position, c = wood.attributes.color; for (let i = 0; i < a.count; i++) { const f = Math.exp(-Math.max(0, a.getY(i)) / 3.2); c.setXYZ(i, c.getX(i) * (1 + f * 2.6), c.getY(i) * (1 + f * 1.3), c.getZ(i) * (1 + f * .35)); } }
  for (let i = 0; i < fronds; i++) {
    const a = i / fronds * Math.PI * 2 + range(-.2, .2), l = len * range(.82, 1.1), lift = up * range(.5, 1.25), dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-dir.z, 0, dir.x);
    const at = t => top.clone().addScaledVector(dir, l * t * (1 - .12 * t)).setY(top.y + lift * t - droop * t * t);
    for (let k = 1; k <= leaflets; k++) {
      const t = k / leaflets, b = at(t - .5 / leaflets), b2 = at(Math.min(1, t + .55 / leaflets)), w = len * .3 * Math.sin(Math.PI * Math.pow(t, .7) * .93 + .14);
      for (const s of [-1, 1]) {
        const tip = b2.clone().addScaledVector(side, s * w).addScaledVector(dir, w * .45); tip.y -= w * (stiff ? -.15 : .62);
        p.push(...b, ...b2, ...tip); for (const q of [t * .75, t * .85, Math.min(1, t + .25)]) { sc.lerpColors(dark, tipc, q * (.8 + .2 * Math.sin(i * 2.4))); shade.push(sc.r, sc.g, sc.b); }
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3)); return mergeGeometries([wood, g]);
}
function scatter(geo, spots, rough = .7) {
  const m = new THREE.InstancedMesh(geo, matte({ vertexColors: true, side: THREE.DoubleSide, roughness: rough }), spots.length), o = new THREE.Object3D();
  spots.forEach((s, i) => { o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[4], 0); o.scale.setScalar(s[3]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.frustumCulled = false; return m;
}
/* ---------- the segmented ring from the IBILL logo ---------- */
const RING = ['#8f95ba', '#b7c4ea', '#a9bdf0', '#86a4e6', '#4f86dc', '#1f6fd6', '#0f62cc', '#4a8be0'];
function logoRing(R, r, depth, warm = 0) {
  const g = new THREE.Group(), gap = .085;
  RING.forEach((c, i) => {
    const a0 = Math.PI / 2 - (i + 1) * Math.PI / 4 + gap / 2, a1 = Math.PI / 2 - i * Math.PI / 4 - gap / 2, s = new THREE.Shape();
    s.absarc(0, 0, R, a0, a1, false); s.absarc(0, 0, r, a1, a0, true);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 }), new THREE.MeshBasicMaterial({ color: new Color(c).lerp(new Color('#ffc27a'), warm), transparent: true, fog: false }));
    m.material.color.multiplyScalar(warm ? 1 : .78); m.userData.mid = (a0 + a1) / 2; g.add(m);
  });
  return g;
}
function halo(size, color) {
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), air(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new Color(color) }, k: { value: 1 } },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float k; void main(){ float d=length(u-.5)*2.; gl_FragColor=vec4(c*k*(1.-day*.88)*pow(max(0.,1.-d),2.4),1.); }'
  })));
}

const mist = list => { const g = new THREE.Group(); for (const [x, y, z, w, h, c, k] of list) { const m = halo(1, c); m.material.uniforms.k.value = k; m.scale.set(w, h, 1); m.position.set(x, y, z); g.add(m); } return g; };

const TECH = ['#4fc3ff', '#1c86e8', '#bfe9ff'];
const wires = (list, color, opacity) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); const m = new THREE.LineBasicMaterial({ color: own(color), transparent: true, opacity, depthWrite: false }); lines.push([m, new Color(color)]); return new THREE.LineSegments(g, m); };
/* ---------- the accounting and technology layer of the tour ---------- */
const streamMaterial = (freq, speed) => air(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 1 }, f: { value: freq }, s: { value: speed } },
  vertexShader: 'varying vec2 u; varying float z; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(position,1.); z=-p.z; gl_Position=projectionMatrix*p; }',
  fragmentShader: 'uniform float t,k,f,s; varying vec2 u; varying float z; void main(){ float h=pow(fract(u.x*f-t*s),10.); vec3 c=mix(vec3(.1,.55,1.),vec3(1.,.64,.3),smoothstep(.62,.95,u.x)); gl_FragColor=vec4(c*(.22+h*2.6)*k*(1.-smoothstep(90.,190.,z)),1.); }' }));
const drawn = {}; const panelTexture = (kind, small) => drawn[kind + small] ||= drawPanel(kind, small);
function drawPanel(kind, small) { // simple interface drawings: no invented figures, only shapes and labels
  const W = small ? 384 : 512, c = sheet(); c.width = W; c.height = W * .72; const x = c.getContext('2d'), q = W / 512; x.scale(q, q); x.lineCap = x.lineJoin = 'round';
  const bar = (a, b, w, h, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, Math.min(h / 2, 8)); x.fill(); }, tick = (a, b) => { x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 8, b + 9); x.lineTo(a + 24, b - 9); x.stroke(); }, soft = 'rgba(190,230,255,.55)', dim = 'rgba(120,195,255,.3)';
  x.fillStyle = 'rgba(9,42,88,.86)'; x.beginPath(); x.roundRect(4, 4, 504, 360, 26); x.fill(); x.strokeStyle = '#7fd0ff'; x.lineWidth = 5; x.stroke();
  const title = (t, tag) => { x.fillStyle = '#fff'; x.font = '600 44px "Inter Tight",system-ui,sans-serif'; x.textBaseline = 'middle'; x.fillText(t, 34, 56); if (tag) { x.font = '700 54px "Inter Tight",system-ui,sans-serif'; x.textAlign = 'right'; x.fillStyle = '#ffc478'; x.fillText(tag, 476, 56); x.textAlign = 'left'; } bar(34, 96, 444, 3, dim); };
  const ring = (cx, cy, rad, parts) => { let a = -1.57; for (const [f, col] of parts) { x.strokeStyle = col; x.lineCap = 'butt'; x.lineWidth = 30; x.beginPath(); x.arc(cx, cy, rad, a + .05, a + f * 6.283 - .05); x.stroke(); a += f * 6.283; } x.lineCap = 'round'; };
  if (kind === 'gst' || kind === 'vat') { title(kind === 'gst' ? 'GST return' : 'VAT return', kind === 'gst' ? '₹' : 'AED'); for (let i = 0; i < 4; i++) { bar(34, 126 + i * 50, [170, 130, 190, 150][i], 15, soft); bar(300, 118 + i * 50, 178, 32, dim); bar(314, 129 + i * 50, [90, 120, 70, 110][i], 10, '#8fdcff'); } bar(34, 318, 444, 28, '#2a8df0'); tick(238, 332); }
  if (kind === 'income' || kind === 'corp') { title(kind === 'income' ? 'Income tax' : 'Corporate tax'); ring(140, 226, 76, [[.46, '#5fc6ff'], [.31, '#fff'], [.23, '#ffb765']]); for (let i = 0; i < 3; i++) { x.fillStyle = ['#5fc6ff', '#fff', '#ffb765'][i]; x.beginPath(); x.arc(286, 168 + i * 58, 11, 0, 7); x.fill(); bar(314, 160 + i * 58, [150, 110, 130][i], 16, soft); } }
  if (kind === 'ledger' || kind === 'audit') { title(kind === 'ledger' ? 'Ledger' : 'Audit'); for (let i = 0; i < 5; i++) { bar(34, 122 + i * 46, 444, 34, i % 2 ? 'rgba(120,195,255,.1)' : 'rgba(120,195,255,.2)'); bar(48, 132 + i * 46, [120, 160, 100, 140, 120][i], 13, soft); bar(238, 132 + i * 46, 70, 13, '#5fc6ff'); bar(334, 132 + i * 46, 56, 13, '#ffb765'); tick(432, 138 + i * 46); } }
  if (kind === 'code') { title('</>'); const w = [[60, 90, 120], [90, 150, 60], [90, 70, 170], [120, 200], [90, 110, 80], [60, 140]]; w.forEach((l, i) => { let a = 36 + [0, 34, 34, 68, 34, 0][i]; l.forEach((n, k) => { bar(a, 122 + i * 39, n, 17, ['#5fc6ff', '#fff', '#ffb765'][(i + k) % 3]); a += n + 14; }); }); }
  if (kind === 'app') { title('ERP'); for (let i = 0; i < 6; i++) { const a = 34 + (i % 3) * 152, b = 118 + (i > 2) * 116; bar(a, b, 140, 104, i === 1 ? '#2a8df0' : dim); bar(a + 16, b + 20, 60, 12, '#fff'); if (i % 2) { x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(a + 18, b + 82); x.lineTo(a + 50, b + 60); x.lineTo(a + 76, b + 70); x.lineTo(a + 118, b + 46); x.stroke(); } else [24, 40, 32, 50].forEach((h, k) => bar(a + 18 + k * 27, b + 92 - h, 17, h, '#8fdcff')); } }
  const t = new THREE.CanvasTexture(skin(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function coinStacks(symbol, heights, gap) {
  const c = sheet(); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#e59a3c'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#ffe2ae'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); x.fillStyle = '#fff3d8'; x.font = `700 ${symbol.length > 1 ? 40 : 76}px "Inter Tight",system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(symbol, 64, 68);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const side = matte({ color: '#d98a30', emissive: '#a8560f', emissiveIntensity: .7, roughness: .35, metalness: .6 }), face = matte({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .55, roughness: .4 });
  const n = heights.reduce((a, b) => a + b, 0), g = new THREE.Group(), m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.95, .95, .3, 22), [side, face, face], n), o = new THREE.Object3D(); let i = 0;
  heights.forEach((h, k) => { for (let j = 0; j < h; j++) { o.position.set(k * gap + Math.sin(j * 2.1) * .05, .15 + j * .335, Math.cos(j * 1.7) * .05); o.rotation.y = j * 1.3; o.updateMatrix(); m.setMatrixAt(i++, o.matrix); } });
  m.frustumCulled = false; g.add(m); const top = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, .26, 28).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), [side, face, face]); const l = heights.length - 1; top.position.set(l * gap, heights[l] * .335 + 1.9, 0); g.add(top); g.userData.top = top; return g;
}
function figures(count, area, height) { // digits lifting off the water
  const c = sheet(); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '600 52px "Inter Tight",system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...'0123456789₹%+=01'].forEach((ch, i) => x.fillText(ch, (i % 4) * 64 + 32, (i >> 2) * 64 + 34));
  const pos = [], d = []; for (let i = 0; i < count; i++) { pos.push(range(-area[0], area[0]), 0, range(-area[1], area[1])); d.push(Math.floor(rnd() * 16), rnd(), range(.05, .11), range(.7, 1.3)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('d', new THREE.Float32BufferAttribute(d, 4));
  const m = air(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: new THREE.CanvasTexture(c) }, time: { value: 0 }, scale: { value: 900 }, k: { value: 0 }, H: { value: height } },
    vertexShader: 'attribute vec4 d; uniform float time,scale,H; varying float n,a; void main(){ n=d.x; float l=fract(d.y+time*d.z); a=smoothstep(0.,.12,l)*smoothstep(1.,.6,l); vec4 p=modelViewMatrix*vec4(position+vec3(sin(time*.6+d.y*20.)*.4,l*H,0.),1.); gl_PointSize=d.w*scale*1.15/max(1.,-p.z); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform sampler2D map; uniform float k; varying float n,a; void main(){ vec2 c=vec2(mod(n,4.),floor(n/4.+.01)); vec2 q=(c+gl_PointCoord)/4.; float t=texture2D(map,vec2(q.x,1.-q.y)).a; gl_FragColor=vec4(mix(vec3(.45,.82,1.),vec3(1.,.74,.42),step(.8,fract(n*.37)))*t*a*k,1.); }' }));
  const p = new THREE.Points(g, m); p.frustumCulled = false; return p;
}
/* ---------- the imaginary world of accounts and technology ---------- */
function paperTexture(kind) {
  const calc = kind === 'calc', c = sheet(); c.width = 384; c.height = calc ? 560 : 512; const x = c.getContext('2d'), H = c.height, box2 = (a, b, w, h, f, q = 8) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, q); x.fill(); };
  const text = (t, a, b, f, z) => { x.fillStyle = f; x.font = `600 ${z}px "Inter Tight",system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, a, b); };
  if (calc) {
    x.fillStyle = '#0a2650'; x.fillRect(0, 0, 384, H); box2(28, 28, 328, 112, '#06142c', 16); [40, 64, 52, 84].forEach((h, i) => box2(52 + i * 30, 122 - h, 18, h, i === 3 ? '#ffc478' : '#5fc6ff', 4)); for (let i = 0; i < 3; i++) box2(200, 54 + i * 26, [130, 90, 110][i], 12, '#bfe6ff', 6);
    ['%', '₹', 'AED', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+'].forEach((t, i) => { const a = 28 + (i % 4) * 84, b = 166 + (i >> 2) * 94, op = i % 4 === 3; box2(a, b, 74, 80, op ? '#1c86f2' : i < 4 ? '#e08c38' : '#174785', 16); text(t, a + 37, b + 42, '#fff', t.length > 1 ? 27 : 42); });
  } else if (kind === 'sheet') {
    x.fillStyle = '#eaf5ff'; x.fillRect(0, 0, 384, H); box2(34, 38, 120, 40, '#1b7fe0'); box2(250, 46, 100, 22, '#9cc4ec'); for (let i = 0; i < 6; i++) { box2(34, 128 + i * 50, 170, 16, '#a9c6e4'); box2(270, 128 + i * 50, 80, 16, i % 2 ? '#1b7fe0' : '#6fa9e2'); } box2(34, 440, 316, 34, '#f0a24a');
  } else { // ledger pages: one in rupees, one in dirhams
    const g = x.createLinearGradient(kind === 'in' ? 384 : 0, 0, kind === 'in' ? 0 : 384, 0); g.addColorStop(0, '#5f8fc6'); g.addColorStop(.18, '#cfe4f8'); g.addColorStop(1, '#eaf5ff'); x.fillStyle = g; x.fillRect(0, 0, 384, H); box2(26, 24, 332, 52, '#1467c4', 10); text(kind === 'in' ? '₹' : 'AED', 192, 52, '#fff', 38);
    for (let i = 0; i < 11; i++) { x.fillStyle = 'rgba(40,110,190,.32)'; x.fillRect(26, 118 + i * 34, 332, 2); box2(34, 97 + i * 34, 90 + (i * 37) % 70, 11, '#5f8fc4', 5); box2(236, 97 + i * 34, 48, 11, '#1b7fe0', 5); box2(306, 97 + i * 34, 44, 11, '#e2943c', 5); } x.fillStyle = 'rgba(40,110,190,.4)'; for (const a of [220, 295]) x.fillRect(a, 88, 2, 400);
  }
  const t = new THREE.CanvasTexture(skin(c, kind !== 'calc')); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Small copies of the opening landmarks share the same geometry, so they cost almost nothing to add.
const miniature = (group, cx, cz, k) => { const g = new THREE.Group(), m = group.clone(true), dots = []; m.traverse(o => { if (o.isPoints) dots.push(o); }); dots.forEach(o => o.removeFromParent()); m.position.set(-cx, 0, -cz); g.add(m); g.scale.setScalar(k); return g; };
function floatingIsland(R, land, small) {
  const g = new THREE.Group(), n = Math.round((small ? 200 : 420) * Math.min(1, R / 12)), dust = lane(n, i => { const u = Math.pow(rnd(), .75), arm = i % 3 * 2.094, fall = i % 5 < 3; if (fall) { const d = R * (1.02 - u * .92), a = arm + u * 5.2 + range(-.35, .35); return [Math.cos(a) * d, -R * (.05 + u * 1.15), Math.sin(a) * d, range(.5, 1.5) * R * .07, i % 2 ? '#4f9dff' : '#ff5c9f']; } const d = R * (1.03 + u * .62), a = arm - u * 2.6 + range(-.3, .3); return [Math.cos(a) * d, -R * .03 + range(-.02, .02) * R, Math.sin(a) * d, range(.4, 1.3) * R * .07, i % 3 ? '#4f9dff' : '#ff7fb4']; }), whirl = glow(dust); whirl.userData.spin = .16;
  g.add(solid([cyl(R, R * .97, R * .06, 0, R * .012, 0, '#1b3a78', 48)]), lit([tint(new THREE.TorusGeometry(R * 1.005, R * .011, 6, 64).rotateX(Math.PI / 2), '#5fb0ff'), tint(new THREE.TorusGeometry(R * .93, R * .004, 5, 64).rotateX(Math.PI / 2).translate(0, R * .046, 0), '#ff7fb4')], 1.5), whirl, glow([[0, -R * .35, 0, R * 2.2, '#2a5fd0']])); land.position.y += R * .045; g.add(land); return g;
}
function abacus() { // a gateway in the clouds: one post a glass office, one a wind tower, with beads counting overhead
  const g = new THREE.Group(), W = 50, t = [], e = [], bulbs = [], S = '#c99c69', D = '#3a2416';
  for (let i = 0; i < 7; i++) { const w = 7 - i * .55; t.push(box(6, 3.6, 6, -W / 2, 1.8 + i * 4.300, 0, i % 2 ? '#17406f' : '#1d5290'), box(6.6, .7, 6.6, -W / 2, 3.95 + i * 4.300, 0, '#6fa9e2')); bulbs.push([-W / 2, 4.4 + i * 4.300, w / 2 + .8, 1.8, '#ffc67a']); }
  t.push(box(5.6, 30, 5.6, W / 2, 15, 0, S), box(6.6, .8, 6.6, W / 2, 30.3, 0, '#b88757')); for (let k = 0; k < 3; k++) t.push(box(.9, 6.5, .3, W / 2 - 1.7 + k * 1.7, 25.4, 2.8, D)); for (let k = 0; k < 4; k++) bulbs.push([W / 2 - 1.7 + k * 1.1, 20 - k * 4, 3, 1.8, '#ffc67a']);
  t.push(box(W, 1.6, 2.6, 0, 31, 0, '#17406f'), box(W, 1.2, 2.2, 0, 15.6, 0, '#17406f')); for (const y of [30.1, 31.9, 14.9, 16.3]) e.push(box(W - 5, .14, .14, 0, y, 1.35, TECH[0]));
  const rods = [18.4, 21, 23.6, 26.2, 28.6]; rods.forEach(y => e.push(box(W - 5, .12, .12, 0, y, 0, TECH[2]))); g.add(solid(t, { emissive: '#1a1420' }), lit(e, 1.5), glow(bulbs));
  const N = 9, bead = new THREE.SphereGeometry(1.15, 14, 10).scale(1, 1, 1), m = new THREE.InstancedMesh(bead, matte({ color: '#ffffff', fog: false }), rods.length * N), o = new THREE.Object3D(), c = new Color(); rods.forEach((y, k) => { for (let i = 0; i < N; i++) m.setColorAt(k * N + i, c.set(i === 4 ? '#dceeff' : k % 2 ? '#ffa55a' : '#1488ff').multiplyScalar(i === 4 ? .8 : k % 2 ? 3 : 1.7)); }); m.frustumCulled = false; g.add(m);
  g.userData.count = time => { rods.forEach((y, k) => { const s = (Math.sin(time * (.35 + k * .07) + k * 1.7) * .5 + .5) * N; for (let i = 0; i < N; i++) { const left = -W / 2 + 6 + i * 2.300, right = W / 2 - 5.4 - (N - 1 - i) * 2.300, q = smooth(0, 1, i - s + .5); o.position.set(M.lerp(left, right, q), y, 0); o.scale.set(.82, 1, 1); o.updateMatrix(); m.setMatrixAt(k * N + i, o.matrix); } }); m.instanceMatrix.needsUpdate = true; }; g.userData.count(0); return g;
}
function popUpLedger(india, city) { // an open ledger with both countries standing on its pages
  const g = new THREE.Group(), W = 15, D = 19, page = (kind, s) => { const q = new THREE.PlaneGeometry(W, D, 14, 1).rotateX(-Math.PI / 2).translate(s * W / 2, 0, 0), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const t = Math.abs(a.getX(i)) / W; a.setY(i, Math.sin(Math.min(1, t * 1.25) * Math.PI) * 1.5 * (1 - t * .35) + .35); } return new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: paperTexture(kind), side: THREE.DoubleSide, color: '#b9c9dc' })); };
  const cover = [box(W + 1, .6, D + 1.2, -W / 2 - .5, -.3, 0, '#0c3a78'), box(W + 1, .6, D + 1.2, W / 2 + .5, -.3, 0, '#0c3a78'), box(W, .7, D, -W / 2, .1, 0, '#bcd3ea'), box(W, .7, D, W / 2, .1, 0, '#bcd3ea')], e = [];
  for (const z of [-1, 1]) e.push(box(W * 2 + 2, .16, .16, 0, 0, z * (D / 2 + .62), TECH[0])); for (const x of [-1, 1]) e.push(box(.16, .16, D + 1.2, x * (W + 1), 0, 0, TECH[0]));
  if (india) { const a = miniature(india, -80, -146, .102), b = miniature(city, 73, -138, .125); a.position.set(-7.6, 1.2, -3.5); b.position.set(7.6, 1.2, -3.5); g.add(a, b); } g.add(page('in', -1), page('ae', 1), solid(cover, { emissive: '#0b2347' }), lit(e, 1.5), glow([[0, 5, 0, 26, '#0f4f9a'], [-7.6, 3, 2, 12, '#6b3c12'], [7.6, 3, 2, 12, '#6b3c12']])); return g;
}
function calculator() {
  const g = new THREE.Group(), W = 11, H = 16, e = []; const face = new THREE.Mesh(new THREE.PlaneGeometry(W - .6, H - .6).translate(0, H / 2, .92), new THREE.MeshBasicMaterial({ map: paperTexture('calc'), toneMapped: false })); for (const x of [-1, 1]) e.push(box(.18, H, .18, x * W / 2, H / 2, .9, TECH[0])); for (const y of [0, H]) e.push(box(W, .18, .18, 0, y, .9, TECH[0]));
  g.add(solid([box(W, H, 1.8, 0, H / 2, 0, '#123765')], { emissive: '#0a2040' }), face, lit(e, 1.5), glow([[0, H / 2, 2, 22, '#0f4f9a']])); return g;
}
function processor() { // the chip the city runs on
  const g = new THREE.Group(), t = [box(24, 1.6, 24, 0, .8, 0, '#0d2c58'), box(15, 1.4, 15, 0, 2.2, 0, '#17498c')], e = [], dots = []; for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) { t.push(box(.9, .5, 3, i * 2.5, .5, s * 13.200, '#d9a45a'), box(3, .5, .9, s * 13.200, .5, i * 2.5, '#d9a45a')); const L = 7 + Math.abs(i) * 1.6; e.push(box(.22, .1, L, i * 2.5, .35, s * (14.5 + L / 2), i % 2 ? TECH[0] : '#ffb257'), box(L, .1, .22, s * (14.5 + L / 2), .35, i * 2.5, i % 2 ? TECH[0] : '#ffb257')); dots.push([i * 2.5, .7, s * (14.5 + L), 2.4, i % 2 ? '#7fd8ff' : '#ffc67a'], [s * (14.5 + L), .7, i * 2.5, 2.4, i % 2 ? '#7fd8ff' : '#ffc67a']); }
  for (const s of [-1, 1]) e.push(box(15, .16, .16, 0, 2.95, s * 7.5, TECH[0]), box(.16, .16, 15, s * 7.5, 2.95, 0, TECH[0])); const ring = logoRing(6.2, 4.6, .8); ring.position.y = 13; ring.children.forEach(m => m.material.color.multiplyScalar(1.5)); const beam2 = halo(1, '#2f9bff'); beam2.scale.set(16, 44, 1); beam2.position.y = 10; beam2.material.uniforms.k.value = .55;
  g.add(solid(t, { emissive: '#0a2040' }), lit(e, 1.5), glow([...dots, [0, 4, 0, 34, '#14569f']]), beam2, ring); g.userData.ring = ring; return g;
}
function invoices(n, path, spread, speed) { // sheets that fly along a path like a flock of birds
  const geo = new THREE.PlaneGeometry(1.7, 2.3, 4, 1), a = geo.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.pow(Math.abs(a.getX(i)), 1.6) * .42); const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: paperTexture('sheet'), side: THREE.DoubleSide, color: '#c9dcf0' }), n), o = new THREE.Object3D(), d = Array.from({ length: n }, (_, i) => [i / n, range(-1, 1), range(-1, 1), range(0, 6.3), range(.6, 1.15)]), q = V(), h = V(); m.frustumCulled = false;
  m.userData.fly = time => { d.forEach(([u, sx, sy, f, z], i) => { const t = (u + time * speed) % 1; path.getPoint(t, q); path.getPoint((t + .01) % 1, h); h.sub(q); o.position.set(q.x + sx * spread + Math.sin(time * .7 + f), q.y + sy * spread * .6 + Math.sin(time * 1.1 + f) * .8, q.z + Math.cos(f) * spread * .7); o.rotation.set(-1.05 + Math.sin(time * 1.3 + f) * .3, Math.atan2(-h.x, -h.z), Math.sin(time * 1.7 + f) * .5); o.scale.setScalar(z); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }; return m;
}
/* ---------- the services: nine scenes on one stretch of water ---------- */
function appTexture(kind) {
  const W = kind === 'browser' ? 640 : 320, H = { browser: 400, receipt: 960 }[kind] || 640, c = sheet(); c.width = W; c.height = H; const x = c.getContext('2d'), b = (a, y, w, h, f, q = 10) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, y, w, h, q); x.fill(); };
  const line = (pts, f, w = 6) => { x.strokeStyle = f; x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); };
  if (kind === 'dark') { x.fillStyle = '#0a1f42'; x.fillRect(0, 0, W, H); b(24, 40, 120, 20, '#e8f4ff'); b(24, 84, 272, 168, '#1c78e6', 24); line([[50, 206], [104, 168], [150, 186], [204, 130], [268, 112]], '#fff', 8); for (let i = 0; i < 4; i++) { b(24, 278 + i * 78, 272, 64, '#143666', 18); b(38, 290 + i * 78, 40, 40, ['#4fc3ff', '#ffb257', '#8fdcff', '#5f8cff'][i], 20); b(94, 296 + i * 78, 110, 11, '#cfe6fb'); b(94, 316 + i * 78, 70, 9, '#5f86b4'); b(232, 302 + i * 78, 46, 16, '#4fc3ff', 8); } b(110, 610, 100, 8, '#7fa3cc', 4); }
  if (kind === 'light') { x.fillStyle = '#eef6ff'; x.fillRect(0, 0, W, H); b(24, 40, 150, 20, '#0b2f66'); b(256, 32, 40, 40, '#1c78e6', 20); for (let i = 0; i < 4; i++) { const a = 24 + (i % 2) * 142, y = 98 + (i >> 1) * 142; b(a, y, 130, 128, i === 0 ? '#1c78e6' : '#d5e6f8', 22); b(a + 18, y + 20, 44, 44, i === 0 ? '#fff' : ['', '#ffb257', '#5fb8ff', '#0b56b8'][i], 14); b(a + 18, y + 86, 74, 12, i === 0 ? '#cfe6fb' : '#6f93bb'); } [70, 118, 90, 150, 126, 172].forEach((h, i) => b(32 + i * 45, 590 - h, 28, h, i === 5 ? '#1c78e6' : '#a9cdf2', 8)); }
  if (kind === 'browser') { x.fillStyle = '#eef6ff'; x.fillRect(0, 0, W, H); b(0, 0, W, 46, '#0f3a78', 0); ['#ff8d6b', '#ffc56b', '#6bd6a0'].forEach((f, i) => { x.fillStyle = f; x.beginPath(); x.arc(28 + i * 24, 23, 7, 0, 7); x.fill(); }); b(130, 12, 380, 22, '#2b5d9f', 11); b(28, 72, 250, 26, '#0b2f66'); b(28, 110, 190, 12, '#7d9dc0'); b(28, 140, 110, 34, '#1c78e6', 17); b(330, 68, 282, 122, '#b9d8f7', 18); line([[350, 170], [410, 130], [460, 148], [530, 100], [596, 88]], '#1c78e6', 7); for (let i = 0; i < 4; i++) { const a = 28 + i * 148; b(a, 212, 136, 164, '#fff', 16); b(a + 12, 224, 112, 78, ['#cfe4fa', '#ffe2ba', '#d3efe6', '#d9dcfb'][i], 12); b(a + 44, 240, 48, 46, ['#1c78e6', '#f0963a', '#22a37a', '#5b67d8'][i], 12); b(a + 12, 314, 80, 11, '#5f83ab'); b(a + 12, 342, 56, 20, '#1c78e6', 10); } }
  if (kind === 'receipt') { x.fillStyle = '#f4f9ff'; x.fillRect(0, 0, W, H); for (let k = 0; k < 2; k++) { const o = k * 480; b(90, o + 24, 140, 26, '#0b56b8', 13); for (let i = 0; i < 7; i++) { b(28, o + 84 + i * 36, 130 + (i * 29) % 50, 12, '#7d9dc0', 6); b(236, o + 84 + i * 36, 56, 12, '#0b2f66', 6); } b(28, o + 340, 264, 3, '#7d9dc0', 1); b(28, o + 360, 90, 20, '#0b2f66'); b(196, o + 356, 96, 28, '#1c78e6'); for (let i = 0; i < 34; i++) if ((i * 7) % 5 !== 2) b(34 + i * 7.400, o + 402, i % 3 ? 3 : 5, 52, '#0b2f66', 0); } }
  const t = new THREE.CanvasTexture(skin(c, kind !== 'dark')); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (kind === 'receipt') t.wrapT = THREE.RepeatWrapping; return t;
}
function windowTexture() {
  const W = 256, H = 512, c = sheet(); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#03060d'; x.fillRect(0, 0, W, H);
  for (let r = 0; r < 64; r++) {
    const band = rnd() < .1, dark = rnd() < .14;
    for (let k = 0; k < 32; k++) if (rnd() < (band ? .92 : dark ? .06 : .36)) { x.fillStyle = rnd() < .68 ? `rgba(255,${185 + rnd() * 45 | 0},${110 + rnd() * 60 | 0},${.25 + rnd() * .75})` : `rgba(150,200,255,${.25 + rnd() * .6})`; x.fillRect(k * 8 + 1, r * 8 + 2, 6, 4); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let windowMap;
const towerMaterial = () => { const m = matte({ color: '#31517f', roughness: .72, metalness: .25, emissive: '#ffffff', emissiveMap: windowMap ||= windowTexture(), emissiveIntensity: 1.15, side: THREE.DoubleSide }); glass.push(m); return m; };
function tower(W, H, D, x, z, y = 0) {
  const g = new THREE.BoxGeometry(W, H, D), uv = g.attributes.uv, a = Math.floor(rnd() * 32) / 32, b = Math.floor(rnd() * 64) / 64;
  for (let i = 0; i < 24; i++) { const f = i >> 2, top = f === 2 || f === 3; uv.setXY(i, top ? 0 : a + uv.getX(i) * Math.round((f < 2 ? D : W) * 1.1) / 32, top ? 0 : b + uv.getY(i) * Math.round(H * .8) / 64); }
  return g.translate(x, H / 2 + y, z);
}
const round = (r1, r2, H, x, y, z, seg) => { const g = new THREE.CylinderGeometry(r1, r2, H, seg, 1, true), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(r2 * 7) / 32, uv.getY(i) * Math.round(H * .8) / 64); return g.translate(x, y + H / 2, z); };

// India's side of the scene: a cable bridge, technology towers and a ceremonial arch, drawn in simple shapes.
function lights3(geo) { // floodlit from the ground: warm and bright at the base, cooler towards the top
  const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { const f = Math.exp(-Math.max(0, p.getY(i)) / 26), k = 1.25 + f * 3.1; c.setXYZ(i, c.getX(i) * k * (1.05 + f * .5), c.getY(i) * k * (.95 + f * .06), c.getZ(i) * k * (.95 - f * .42)); }
  return new THREE.Mesh(geo, matte({ vertexColors: true, side: THREE.DoubleSide, fog: false, emissive: '#1c1720' }));
}
function buildIndia() {
  const g = new THREE.Group(), t = [], w = [], e = [], glass = [], deck = [], flat = q => { const n = q.index ? q.toNonIndexed() : q; n.computeVertexNormals(); return n; };
  const pierced = (W, H, D, aw, ah, x, y, z, c) => { const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(-aw / 2, 0); s.lineTo(-aw / 2, ah - aw / 2); s.absarc(0, ah - aw / 2, aw / 2, Math.PI, 0, true); s.lineTo(aw / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.closePath(); return tint(new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false, curveSegments: 14 }).translate(x, y, z - D / 2), c); };
  const Z = -146, sand = '#d9a873', sand2 = '#b9824f', ax = -58, k = .74, at = (q, y) => y * k;
  // arch
  t.push(box(34 * k, 3 * k, 13 * k, ax, 1.5 * k, Z, sand2), pierced(27 * k, 36 * k, 10 * k, 11 * k, 27 * k, ax, 3 * k, Z, sand), box(30 * k, 1.6 * k, 12.5 * k, ax, 39.6 * k, Z, sand2), box(24 * k, 5 * k, 10 * k, ax, 42.6 * k, Z, sand), box(26 * k, k, 11 * k, ax, 45.4 * k, Z, sand2), box(17 * k, 2.6 * k, 8 * k, ax, 47 * k, Z, sand));
  w.push(box(20 * k, .35, .2, ax, 38.6 * k, Z + 6.4 * k, '#ffc67a'), box(22 * k, .3, .2, ax, 45.4 * k, Z + 5.7 * k, '#ffc67a'));
  // cable-stayed bridge
  const cab = []; for (const x of [-136, -112]) { for (const s of [-1, 1]) { deck.push(beam(V(x, 0, Z + 9 + s * 4), V(x, 46, Z + 9 + s * .6), .7, '#c9d8ee')); for (let i = 1; i <= 9; i++) cab.push(x, 44 - i * 1.6, Z + 9, x + s * i * 2.6, 9, Z + 9); } }
  deck.push(box(66, 1.2, 7, -124, 8.4, Z + 9, '#3a567f')); for (const x of [-154, -95]) deck.push(box(1.6, 8.4, 5, x, 4.2, Z + 9, '#3a567f')); for (let i = 0; i < 13; i++) w.push(box(.5, .5, .2, -155 + i * 5.100, 9.6, Z + 12.6, i % 2 ? '#ffc67a' : '#8fdcff'));
  // technology towers: plain, round, linked and stepped
  const T = [[-98, 50, 9, -168, 0], [-86, 66, 9, -172, 1], [-74, 44, 8, -166, 0], [-36, 58, 8, -166, 0], [-24, 70, 8.5, -170, 0], [-12, 46, 9, -164, 1], [-43, 32, 8, -158, 0], [-104, 30, 9, -158, 1], [-148, 34, 9, -172, 0], [-122, 40, 9, -176, 0]];
  T.forEach(([x, h, q, z, c]) => { if (c) { glass.push(round(q * .5, q * .56, h, x, 0, z, 16), round(q * .3, q * .34, h * .12, x, h, z, 12)); return; } glass.push(tower(q, h, q, x, z)); for (const i of [-q / 2, q / 2]) e.push(x + i, 0, z + q / 2, x + i, h, z + q / 2); e.push(x - q / 2, h, z + q / 2, x + q / 2, h, z + q / 2); });
  deck.push(box(6, 2.4, 4, -30, 44, -168, '#5f8fc9'), box(6, 2.4, 4, -30, 30, -168, '#5f8fc9'));
  const palm = palmGeometry({ h: 11, bend: 2.2, fronds: 8, len: 5, droop: 4.2, up: 2.6, trunk: '#7a6550', leaf: '#2f8a55', leaflets: 7 }), spots = [[-92, 0, Z + 6, 1, .4], [-80, 0, Z + 9, 1.2, 2], [-71, 0, Z + 5, .9, 4], [-40, 0, Z + 7, 1.1, 1], [-30, 0, Z + 9, 1.2, 3], [-17, 0, Z + 6, 1, 5], [-8, 0, Z + 8, 1.1, 2.4]];
  deck.push(box(100, .8, 30, -52, .1, Z - 4, '#24466f'));
  const lines = wires(e, '#4fb4ff', .55), ropes = wires(cab, '#bfe6ff', .7); lines.layers.set(1); const glowing = lit(w, 1.25); glowing.material.fog = false;
  g.add(new THREE.Mesh(mergeGeometries(glass.map(flat)), towerMaterial()), lights3(mergeGeometries(t)), solid(deck, { emissive: '#10233f' }), scatter(palm, spots), glowing, lines, ropes, glow([[-86, 76, -172, 3, '#7fd0ff'], [-24, 72, -170, 3, '#ff8a6a'], [-136, 47, Z + 9, 3, '#ffd9a0'], [-112, 47, Z + 9, 3, '#ffd9a0'], [ax, 6, Z + 10, 14, '#5a3010']]));
  return g;
}

const flowMaterial = () => air(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 } },
  vertexShader: 'attribute float o; varying float v; varying vec2 u; void main(){ u=uv; v=o; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform float t,k; varying float v; varying vec2 u; void main(){ float e=smoothstep(0.,.06,u.x)*smoothstep(1.,.94,u.x)*step(u.x,k); float p=fract(u.x*1.5-t*.16+v); float h=pow(p,14.); vec3 c=mix(vec3(.12,.55,1.),vec3(1.,.66,.32),smoothstep(.35,.95,u.x)); gl_FragColor=vec4(c*(.2+h*2.4)*e,1.); }' }));

// The UAE side: a stepped spire, glass towers, wind towers and a fort wall.
function buildCity() {
  const city = new THREE.Group(), geo = [], edges = [], glows = [], flat = g => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
  const rim = (W, H, D, x, z) => { const a = [x - W / 2, x + W / 2], b = [z - D / 2, z + D / 2]; for (const i of a) for (const k of b) edges.push(i, 0, k, i, H, k); for (const k of b) edges.push(a[0], H, k, a[1], H, k); for (const i of a) edges.push(i, H, b[0], i, H, b[1]); };
  const sx = 47, sz = -146; let y = 0;
  [[6.4, 19], [5.3, 17], [4.3, 15], [3.3, 13], [2.3, 11], [1.3, 9]].forEach(([q, h], i) => { geo.push(round(q * .94, q, h, sx, y, sz, 6)); for (let k = 0; k < 3; k++) { const a = k * 2.094 + i * .5; geo.push(round(q * .42, q * .46, h * (.55 + .13 * k), sx + Math.cos(a) * q * .9, y, sz + Math.sin(a) * q * .9, 8)); } y += h; });
  const B = [[25, 23, 7, 0], [33, 38, 7, -8], [59, 47, 8, 4], [68, 60, 7.5, -10], [77, 34, 8, 2], [87, 50, 8, -8], [98, 29, 9, 0], [40, 19, 6, 9], [54, 26, 7, 12], [73, 21, 8, 13], [109, 41, 9, -6], [121, 25, 10, 0]];
  B.forEach(([x, h, w, d], i) => { const z = -142 + d; if (i % 5 === 4) geo.push(round(w * .5, w * .54, h, x, 0, z, 14)); else { geo.push(tower(w, h, w, x, z)); rim(w, h, w, x, z); if (i % 3 === 1) geo.push(tower(w * .6, h * .16, w * .6, x, z, h)); } if (i % 2) glows.push([x, h * 1.17 + 2, z, 2, '#7fd0ff']); });
  // wind towers and a fort wall in front
  const S = '#c99c69', D = '#3a2416', T = [], W2 = [];
  for (const [x, h] of [[31, 13], [43, 16], [62, 12.5]]) { T.push(box(4, h, 4, x, h / 2, -122, S), box(4.6, .5, 4.6, x, h, -122, '#b88757')); for (let k = 0; k < 3; k++) T.push(box(.6, 4.2, .2, x - 1.2 + k * 1.2, h - 2.9, -119.95, D)); }
  for (const [x, w, h] of [[37, 9, 6], [52, 13, 7.5], [68, 9, 5.5]]) { T.push(box(w, h, 7, x, h / 2, -123, S)); for (let a = x - w / 2 + .5; a < x + w / 2; a += 1.5) T.push(box(.75, .9, .6, a, h + .4, -119.8, S)); for (let k = 0; k < w / 2.6 - 1; k++) W2.push(box(.8, 1.500, .1, x - w / 2 + 1.8 + k * 2.6, h * .5, -119.42, '#ffb257')); }
  T.push(box(56, 1.4, 12, 51, -.1, -122, '#8f7050')); for (let i = 0; i < 9; i++) glows.push([26 + i * 6, 2, -116, 4, '#f09a45']);
  city.add(new THREE.Mesh(mergeGeometries(geo.map(flat)), towerMaterial()), solid(T, { roughness: .95 }), lit(W2, 1.4), wires(edges, '#4fb4ff', .5));
  glows.push([sx, y + 5, sz, 5, '#bfe9ff']); city.add(glow(glows));
  return city;
}
// An old Gulf quarter: wind towers, houses and a round watchtower.
function oldTown() {
  const S = '#c99c69', S2 = '#b88757', D = '#3a2416', t = [], w = [];
  const crenel = (x0, x1, y, z, along) => { for (let a = x0; a < x1; a += 1.1) t.push(along ? box(.5, .7, .55, z, y, a, S) : box(.55, .7, .5, a, y, z, S)); };
  const house = (x, z, W, H, Dp) => { t.push(box(W, H, Dp, x, H / 2 + 1, z, rnd() < .5 ? S : S2)); crenel(x - W / 2 + .3, x + W / 2, H + 1.3, z + Dp / 2 - .25); for (let i = 0; i < W / 2.4 - 1; i++) { w.push(box(.6, 1.1, .1, x - W / 2 + 1.7 + i * 2.4, 3, z + Dp / 2 + .03, rnd() < .75 ? '#ffb257' : '#7c4a1d')); t.push(cyl(.08, .08, .9, x - W / 2 + 1.7 + i * 2.4, H + .4, z + Dp / 2 + .3, D, 5)); } };
  const barjeel = (x, z, H) => { t.push(box(3.2, H, 3.2, x, H / 2 + 1, z, S)); for (let i = 0; i < 3; i++) { t.push(box(.5, 3.6, .14, x - .95 + i * .95, H - 1.4, z + 1.6, D), box(.14, 3.6, .5, x - 1.6, H - 1.4, z - .95 + i * .95, D)); } t.push(box(3.7, .35, 3.7, x, H + 1.1, z, S2), box(3.6, .25, 3.6, x, H - 3.6, z, S2)); for (let i = 0; i < 3; i++) t.push(cyl(.07, .07, 5, x, 0, 0, D, 5).translate(0, 0, 0).rotateX(0) && tint(new THREE.CylinderGeometry(.07, .07, 4.8, 5).rotateZ(Math.PI / 2).translate(x, H - 5 + i * 0 - i * 1.3, z + .9), D)); };
  house(18, -396, 11, 5, 9); house(30, -399, 10, 6.4, 9); house(41, -395, 9, 4.6, 8); house(24, -409, 14, 6.6, 8); house(38, -410, 12, 7.4, 8);
  barjeel(22, -399, 13.5); barjeel(34.5, -402, 15.5); barjeel(43, -400, 11.5); barjeel(28, -412, 14.5);
  t.push(cyl(3.1, 4.3, 12, 11, 6, -412, S2, 20), cyl(3.6, 3.2, .8, 11, 12.2, -412, S, 20)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; t.push(box(.8, 1.1, .5, 11 + Math.cos(a) * 3.35, 13.1, -412 + Math.sin(a) * 3.35, S, -a + Math.PI / 2)); }
  for (let i = 0; i < 4; i++) w.push(box(.45, 1, .2, 9.4 + i * 1.05, 8.6, -408.35 - Math.abs(i - 1.5) * .22, '#ffb257'));
  const g = new THREE.Group(), m = new THREE.Group(); m.add(solid(t), lit(w, 1.3)); m.position.set(-28, -1, 403); g.add(m); return g;
}
// A tiled Kerala house.
function tiledHouse() {
  const house = [], hw = [], roofTile = (w, h, d, x, y, z) => tint(new THREE.ConeGeometry(.7072, 1, 4, 1).rotateY(Math.PI / 4).scale(w, h, d).translate(x, y + h / 2, z), '#8a4630');
  const hx = 0, hz = 0, hy = .6;
  house.push(box(13, 1.2, 10, hx, hy, hz, '#3d3a38'), box(10.5, 3.4, 7.6, hx, hy + 2.2, hz, '#d9cdb8'), roofTile(15, 3.6, 12, hx, hy + 3.7, hz), box(5.4, 2, 4, hx, hy + 6.1, hz, '#d9cdb8'), roofTile(8.4, 2.8, 6.8, hx, hy + 6.9, hz));
  for (let i = 0; i < 5; i++) { house.push(cyl(.16, .2, 3.4, hx - 6, hy + 2.2, hz - 4.4 + i * 2.2, '#4d3220', 6)); if (i < 4) hw.push(box(.1, 1.7, .95, hx - 5.32, hy + 2.3, hz - 3.3 + i * 2.2, '#ffb257')); }
  for (let i = 0; i < 4; i++) house.push(box(1, .35, 4, hx - 7 - i * .9, 1.4 - i * .38, hz, '#4a4642'));
  hw.push(box(.1, .8, 1.6, hx - 2.75, hy + 6.3, hz, '#ffb257'));
  const g = new THREE.Group(); g.add(solid(house), lit(hw, 1.5)); return g;
}
// The services stand on a great wheel of islands. Scrolling turns the wheel and brings the next one to the front.
function buildServices(small, india, city, order) {
  const defs = [], N = order.length;
  const root = new THREE.Group(), wheel = new THREE.Group(), sets = [], holo = (tex, w, h, k = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: k < 1, opacity: k, side: THREE.DoubleSide, fog: false, toneMapped: false })); return m; };
  const panel = (kind, w) => holo(panelTexture(kind, small), w, w * .72, .95), at = (o, x, y, z, ry = 0, rx = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.scale.setScalar(s); return o; };
  const base = (R, h = .9) => { const g = new THREE.Group(); g.add(solid([cyl(R, R * 1.04, h, 0, h / 2, 0, '#12345f', 40), cyl(R * .82, R * .82, .3, 0, h + .1, 0, '#1a4a86', 40)], { emissive: '#081c38' }), lit([R * 1.02, R * .83].map((q, i) => tint(new THREE.TorusGeometry(q, i ? .05 : .09, 5, 60).rotateX(Math.PI / 2).translate(0, i ? h + .3 : h * .55, 0), TECH[0])), 1.5), glow([[0, h + 2, 0, R * 3, '#0d3f7e']])); return g; };
  const STEP = 6.2832 / Math.max(N, 7), W = Math.max(54, Math.max(N, 7) * 6.7), under = floatingIsland(12, new THREE.Group(), small);
  const stage = f => defs.push(f), make = (f, k) => { const slot = new THREE.Group(), g = new THREE.Group(), a = k * STEP; slot.position.set(Math.sin(a) * W, 0, Math.cos(a) * W); slot.rotation.y = a; const rock = under.clone(true); rock.position.y = -.2; rock.scale.set(1.06, .8, 1.06); g.add(rock); g.rotation.y = -.16; if (small) g.scale.setScalar(.77); const move = f(g) || (() => {}); slot.add(g); wheel.add(slot); sets.push({ slot, g, move }); };
  // 1 bookkeeping: an open ledger on a stack of books, and a pen at work
  stage(g => { const st = []; [['#1a5cb0', 0], ['#c07a35', .16], ['#17407c', -.12], ['#2b7fd0', .08]].forEach(([c, a], i) => { st.push(box(15 - i * .7, 1.35, 11 - i * .4, 0, 1.9 + i * 1.5, 0, c, a), box(14.6 - i * .7, .95, 11.2 - i * .4, 0, 1.9 + i * 1.5, .25, '#dbe8f5', a)); }); const book = at(popUpLedger(), 0, 10.6, 0, 0, .62, .66), pen = new THREE.Group();
    pen.add(solid([cyl(.42, .42, 7, 0, 5.6, 0, '#12376f', 14), cyl(.45, .45, .5, 0, 2.6, 0, '#e2a557', 14), cyl(.42, .05, 2, 0, 1.1, 0, '#e2a557', 10), cyl(.12, .42, 1.2, 0, 9.6, 0, '#e2a557', 12)], { emissive: '#1a1830' }), glow([[0, .1, 0, 2.6, '#8fdcff']])); pen.rotation.set(.35, 0, -.5);
    g.add(base(11), solid(st, { emissive: '#0a1226' }), book, pen, at(coinStacks('₹', [3, 5, 8], 2.3), -13.5, .4, 5), at(coinStacks('AED', [8, 5, 3], 2.3), 9.5, .4, 6)); return t => { const u = t * .55 % 1, row = Math.floor(t * .55) % 5; pen.position.set(1.6 + u * 6.4, 13.2 - row * .62 + Math.abs(Math.sin(t * 9)) * .12, .6 + row * .95); }; });
  // 2 audits: a lens passes over the papers and leaves ticks behind
  stage(g => { const sheet = paperTexture('sheet'), marks = [], X = [-6.8, 0, 6.8]; X.forEach((x, i) => { const m = holo(sheet, 5.9, 7.9); m.material.color.set('#d3e2f2'); g.add(at(m, x, 7, i === 1 ? -.6 : 0, -x * .035)); g.add(solid([box(6.3, .5, 1.4, x, 2.7, 0, '#1a4a86')], { emissive: '#081c38' })); const q = lit([beam(V(-1, .1, 0), V(-.2, -.8, 0), .2, '#5fe0b0'), beam(V(-.2, -.8, 0), V(1.4, 1.1, 0), .2, '#5fe0b0')], 1.5); q.position.set(x, 12.6, 0); g.add(q); marks.push(q); });
    const lens = new THREE.Group(), glass = new THREE.Mesh(new THREE.CircleGeometry(3, 40), new THREE.MeshBasicMaterial({ color: '#4fb8ff', transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); lens.add(solid([tint(new THREE.TorusGeometry(3.2, .36, 12, 44), '#2b8fe8'), tint(new THREE.CylinderGeometry(.42, .55, 5.4, 14).rotateZ(.78).translate(4.4, -4.4, 0), '#e2a557')], { emissive: '#0d2c58' }), glass, lit([tint(new THREE.TorusGeometry(3.2, .07, 5, 44).translate(0, 0, .36), '#bfe9ff')], 1.4)); g.add(base(12), lens);
    return t => { const u = Math.sin(t * .55); lens.position.set(u * 6.8, 7.2 + Math.sin(t * 1.1) * .7, 3.4); marks.forEach((m, i) => { const k = Math.max(.001, 1 - smooth(1.5, 5.5, Math.abs(lens.position.x - X[i]))); m.scale.setScalar(.35 + k * .85); m.position.y = 12.3 + k * .9; }); }; });
  // 3 and 4: each country with its own tax desk
  const country = (land, cx, cz, sc, kinds, coin) => g => { const isle = floatingIsland(9.4, miniature(land, cx, cz, sc), small), a = panel(kinds[0], 6.6), b = panel(kinds[1], 5.2); g.add(at(isle, 1, 9.4, -5), at(a, -8.6, 6.4, 5.5, .28), at(b, 9.6, 6, 5, -.26), at(base(5.6, .8), 0, 0, 5), at(coinStacks(coin, [4, 7, 11], 2.4), -2.4, .9, 5)); return t => { isle.position.y = 9.4 + Math.sin(t * .6) * .45; isle.rotation.y = Math.sin(t * .18) * .22; a.position.y = 6.4 + Math.sin(t * .9) * .2; b.position.y = 6 + Math.sin(t * .9 + 2) * .2; }; };
  stage(country(city, 73, -138, .15, ['vat', 'corp'], 'AED')); stage(country(india, -80, -146, .138, ['gst', 'income'], '₹'));
  // 5 advisory: steps that climb, and a rocket ready to leave
  stage(g => { const st = [], e = [], H = [2.4, 4, 5.8, 7.6, 9.8]; H.forEach((h, i) => { const x = -10 + i * 3.500; st.push(box(3, h, 4, x, h / 2 + .6, 0, i % 2 ? '#1a5cb0' : '#174785')); for (const z of [-2, 2]) e.push(box(3, .1, .1, x, h + .62, z, TECH[0])); for (const s of [-1.5, 1.5]) e.push(box(.1, h, .1, x + s, h / 2 + .6, 2.02, TECH[1])); });
    const pts = H.map((h, i) => V(-10 + i * 3.500, h + 2.6, .4)); for (let i = 1; i < pts.length; i++) e.push(beam(pts[i - 1], pts[i], .14, '#ffc478')); e.push(...pts.map(p => tint(new THREE.SphereGeometry(.34, 10, 8).translate(p.x, p.y, p.z), '#ffffff'))); const W1 = '#eef4fb', B1 = '#1f6fd6', O1 = '#f09a45', shell = [[0, 1.1], [1.2, 1.75], [3.4, 2.05], [6, 1.85], [8.4, 1.1], [10, .05]].map(([y, r]) => new THREE.Vector2(r, y));
    const ship = new THREE.Group(), body = [tint(new THREE.LatheGeometry(shell.slice(0, 5), 24), W1), tint(new THREE.LatheGeometry(shell.slice(4).concat(), 24), B1), cyl(1.2, .8, .8, 0, -.3, 0, '#17365f', 20), tint(new THREE.TorusGeometry(.72, .16, 8, 24).translate(0, 5.6, 1.86), B1)]; for (let i = 0; i < 3; i++) body.push(tint(new THREE.BoxGeometry(.22, 3, 1.9).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0, 0, -.9, 0)).translate(0, 1.4, 2.4).rotateY(i * 2.094 + .5), O1));
    ship.add(solid(body, { emissive: '#1a2434' }), lit([tint(new THREE.CircleGeometry(.68, 20).translate(0, 5.6, 1.92), '#8fdcff'), tint(new THREE.ConeGeometry(.72, 3.2, 16).rotateX(Math.PI).translate(0, -2.2, 0), '#ffb35a'), tint(new THREE.ConeGeometry(.4, 2, 12).rotateX(Math.PI).translate(0, -1.7, 0), '#fff1cf')], 1.2), glow([[0, -2.4, .4, 8, '#ff9a4a']])); ship.position.set(9.8, 8, -1); ship.rotation.z = -.16;
    g.add(base(13.5, .6), solid([cyl(2.6, 3, 1, 9.8, 1, -1, '#17365f', 24)], { emissive: '#0a2040' }), solid(st, { emissive: '#0a2040' }), lit(e, 1.4), ship); return t => { ship.position.y = 8 + Math.sin(t * .9) * .7; ship.rotation.y = t * .4; }; });
  // 6 ERP: departments linked to one core
  stage(g => { const core = logoRing(3.5, 2.5, .7); core.children.forEach(m => m.material.color.multiplyScalar(1.45)); core.position.y = 9.4; const chip = at(processor(), 0, .4, 0, .5, 0, .46); chip.userData.ring.visible = false; chip.children.forEach(o => { if (o.isMesh && o.geometry.type === 'PlaneGeometry') o.visible = false; });
    const kinds = ['app', 'ledger', 'gst', 'audit', 'income', 'code'], mods = [], tubes = []; kinds.forEach((k, i) => { const a = i / 6 * 6.283 + .52, x = Math.cos(a) * 11, y = 9.9 + Math.sin(a) * 6.6, m = panel(k, 6.6); m.position.set(x, y, 0); g.add(m); mods.push([m, y, i]); tubes.push(new THREE.TubeGeometry(new THREE.LineCurve3(V(Math.cos(a) * 3.7, 9.4 + Math.sin(a) * 3.7, 0), V(x * .74, 9.4 + (y - 9.4) * .7, 0)), 12, .13, 5)); });
    const flow = new THREE.Mesh(mergeGeometries(tubes), streamMaterial(2, .6)); flow.material.fragmentShader = flow.material.fragmentShader.replace('.22+h*2.6', '.5+h*2.6'); g.add(base(9), chip, core, flow, glow([[0, 9.4, 0, 20, '#0f5f9a']])); return t => { core.rotation.z = t * .35; flow.material.uniforms.t.value = t; mods.forEach(([m, y, i]) => { m.position.y = y + Math.sin(t * .9 + i) * .22; }); }; });
  // 7 mobile apps: two phones as tall as towers
  stage(g => { const phone = (kind, x, z, ry, s) => { const q = new THREE.Group(), f = holo(appTexture(kind), 6.2, 12.4); f.position.z = .42; q.add(solid([box(6.8, 13.2, .74, 0, 0, 0, '#101c33')], { emissive: '#0a1428' }), f, lit([box(6.9, .1, .1, 0, 6.6, .36, TECH[0]), box(6.9, .1, .1, 0, -6.6, .36, TECH[0]), box(.1, 13.2, .1, 3.42, 0, .36, TECH[0]), box(.1, 13.2, .1, -3.42, 0, .36, TECH[0])], 1.4)); q.position.set(x, 8.4, z); q.rotation.set(0, ry, x < 0 ? .1 : -.1); q.scale.setScalar(s); g.add(q); return q; };
    const a = phone('dark', -4.2, 0, .3, 1), b = phone('light', 4.4, 1.4, -.28, .92), icons = []; ['#1c86f2', '#ffa64a', '#35c9a0', '#8a7cf5', '#4fc3ff', '#ff7f6b'].forEach((c, i) => { const m = solid([box(1.7, 1.7, .5, 0, 0, 0, c), box(.8, .8, .56, 0, 0, 0, '#ffffff')], { emissive: '#1a2440' }); g.add(m); icons.push(m); }); g.add(base(10.5)); return t => { a.position.y = 8.6 + Math.sin(t * .8) * .25; b.position.y = 8.2 + Math.sin(t * .8 + 2) * .25; icons.forEach((m, i) => { const q = t * .22 + i * 1.047; m.position.set(Math.cos(q) * 11, 9 + Math.sin(q * 2 + i) * 3.4, Math.sin(q) * 5); m.rotation.y = Math.sin(t + i) * .5; }); }; });
  // 8 websites and shops: orders leave the page and fall into the cart
  stage(g => { const w = new THREE.Group(), f = holo(appTexture('browser'), 17, 10.6); f.position.z = .4; w.add(solid([box(17.7, 11.300, .7, 0, 0, 0, '#0f2c57')], { emissive: '#0a1a34' }), f, lit([box(17.8, .1, .1, 0, 5.66, .36, TECH[0]), box(17.8, .1, .1, 0, -5.66, .36, TECH[0]), box(.1, 11.3, .1, 8.88, 0, .36, TECH[0]), box(.1, 11.3, .1, -8.88, 0, .36, TECH[0])], 1.4)); w.position.set(-1, 9.4, -2.5);
    const L = [], P = (x, y, z) => V(x, y, z), top2 = [P(-3, 4.6, 2), P(3, 4.6, 2), P(3, 4.6, -2), P(-3, 4.6, -2)], bot = [P(-2.1, 1.7, 1.4), P(2.5, 1.7, 1.4), P(2.5, 1.7, -1.4), P(-2.1, 1.7, -1.4)]; for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; L.push(beam(top2[i], top2[n], .12, '#ffc478'), beam(bot[i], bot[n], .09, '#ffc478')); for (let k = 0; k < 4; k++) L.push(beam(top2[i].clone().lerp(top2[n], k / 4), bot[i].clone().lerp(bot[n], k / 4), .06, '#ffc478')); } L.push(beam(P(-3, 4.6, 0), P(-4.6, 5.8, 0), .13, '#ffc478'), beam(P(-4.6, 5.8, -1.6), P(-4.6, 5.8, 1.6), .15, '#ffffff')); for (const x of [-1.5, 2]) for (const z of [-1.2, 1.2]) L.push(tint(new THREE.TorusGeometry(.42, .12, 6, 16).translate(x, .75, z), '#ffffff'));
    const cart = lit(L, 1.15); cart.position.set(4.5, .9, 6); const boxes = []; for (let i = 0; i < 5; i++) { const m = solid([box(1.7, 1.7, 1.7, 0, 0, 0, ['#c98a4b', '#2b7fd0', '#d9a05f', '#1a5cb0', '#c98a4b'][i]), box(1.74, .3, 1.74, 0, 0, 0, '#f2e2c4'), box(.3, 1.74, 1.74, 0, 0, 0, '#f2e2c4')], { emissive: '#231a16' }); g.add(m); boxes.push(m); } g.add(base(11.5), w, cart);
    return t => { w.position.y = 9.4 + Math.sin(t * .7) * .2; boxes.forEach((m, i) => { const u = (t * .16 + i / 5) % 1, k = smooth(0, .08, u) * (1 - smooth(.94, 1, u)); m.position.set(M.lerp(-3.5, 4.7, u), 8 + Math.sin(u * Math.PI) * 5.2 - u * 4.2, M.lerp(-2, 6, u)); m.rotation.set(t * .8 + i, t * .6, 0); m.scale.setScalar(Math.max(.001, k)); }); }; });
  // 9 billing: a till that prints straight into the sky
  stage(g => { const scr = holo(panelTexture('app', small), 8.6, 6.2); scr.position.set(-3.6, 8.2, 1.35); scr.rotation.x = -.18; const map = appTexture('receipt'), geo = new THREE.PlaneGeometry(5, 15, 1, 30), a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const v = (a.getY(i) + 7.5) / 15; a.setZ(i, -Math.pow(v, 2) * 6.5); a.setY(i, v * 14 - Math.pow(v, 3) * 2.2); } map.repeat.set(1, .5); const paper = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, color: '#cfdcec' })); paper.position.set(6, 5.2, 0);
    const body = [box(11, 2.6, 8, -3.6, 2.2, 0, '#17407c'), box(10.4, .5, 7.4, -3.6, 3.7, 0, '#1d5cae'), box(1.4, 3, 1, -3.6, 5, .2, '#17365f'), tint(new THREE.BoxGeometry(9.4, 7, .7).rotateX(-.18).translate(-3.6, 8.2, .9), '#0f2c57'), box(6.6, 4, 6, 6, 2.9, 0, '#17407c'), box(6.8, .6, 6.2, 6, 5, 0, '#e2a557')]; for (let i = 0; i < 12; i++) body.push(box(1.1, .4, .9, -7.6 + (i % 6) * 1.600, 4.1, 2 + (i > 5) * 1.3, i % 6 === 5 ? '#ffb257' : '#bcd8f4'));
    g.add(base(12.5, .8), solid(body, { emissive: '#0a1c38' }), lit([box(11.1, .1, .1, -3.6, 3.5, 4.02, TECH[0]), box(6.7, .1, .1, 6, 4.6, 3.1, TECH[0])], 1.5), scr, paper, at(coinStacks('₹', [3, 5, 7], 2.2), -13.4, .4, 5.5)); return t => { map.offset.y = -(t * .05) % 1; }; });
  root.add(wheel); root.visible = false;
  return { root, W, sets, steps: order.map((d, k) => () => make(defs[d], k)), update(q, time) {
    wheel.rotation.y = -q * STEP; 
    sets.forEach((e, k) => { let a = (k - q) * STEP; a = Math.atan2(Math.sin(a), Math.cos(a)); const n = Math.abs(a / STEP); e.slot.visible = n < 1.6; if (!e.slot.visible) return; e.g.position.y = -7 * smooth(0, 1.6, n) + Math.sin(time * .6 + k) * .25; if (n < 1.4) e.move(time); });
  } };
}

/* ---------- space: glass domes over the cities ---------- */
const domeMaterial = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n,e; varying float y; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); y=position.y; n=normalize(normalMatrix*normal); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec3 n,e; varying float y; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(e))),3.2); gl_FragColor=vec4(mix(vec3(1.,.3,.66),vec3(.3,.62,1.),smoothstep(0.,.75,y))*(f*.55+.012)*smoothstep(0.,.1,y+.04),1.); }' });
const dome = (R, tall) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 18, 0, 6.2832, 0, Math.PI / 2), domeMaterial); m.scale.set(R, R * tall, R); m.position.y = .3; m.renderOrder = 4; return m; };

/* ---------- the AI core that stands at the middle stop ---------- */
function aiCore(R) { // two turning shells of nodes around a bright mind
  const g = new THREE.Group(), shells = [[R, 1, '#6fd0ff', .8], [R * .62, 1, '#ffc27a', .9]].map(([q, d, c, o]) => { const e = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(q, d), 1), p = Array.from(e.attributes.position.array), n = new Map(); for (let i = 0; i < p.length; i += 3) n.set([p[i], p[i + 1], p[i + 2]].map(v => v.toFixed(1)).join(), [p[i], p[i + 1], p[i + 2]]); const x = new THREE.Group(); x.add(wires(p, c, o), glow([...n.values()].map(v => [...v, R * .22, c]))); g.add(x); return x; }), h = halo(R * 3.6, '#2f8fff'), h2 = halo(R * 1.5, '#ffd9a0'); h.material.uniforms.k.value = .75; h2.material.uniforms.k.value = .9; g.add(h, h2);
  g.userData.turn = (t, cam) => { shells[0].rotation.set(t * .13, t * .2, 0); shells[1].rotation.set(-t * .22, -t * .3, .4); const b = 1 + Math.sin(t * 1.6) * .08; h2.scale.setScalar(b); }; return g;
}

/* ---------- tour: five space cities on a climbing spiral ---------- */
const TURN = 1.12, RISE = 42, OUT = 64, tourAt = (p, r, y = 0) => { const a = (p - 1) * TURN; return V(Math.sin(a) * r, (p - 1) * RISE + y, Math.cos(a) * r); };
function buildTour(small, india, city) {
  const root = new THREE.Group(), sets = [], panel = (kind, w) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .72), new THREE.MeshBasicMaterial({ map: panelTexture(kind, small), transparent: true, opacity: .96, side: THREE.DoubleSide, fog: false, toneMapped: false })); m.renderOrder = 3; return m; };
  const at = (o, x, y, z, ry = 0, s = 1, rx = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, 0, 'YXZ'); o.scale.setScalar(s); return o; }, palms = (geo, list) => scatter(geo, list.map(([x, z, k, a]) => [x, .4, z, k, a]));
  const stop = (n, R, f, tall) => () => { const slot = new THREE.Group(), g = new THREE.Group(), v = tourAt(n, OUT); slot.position.copy(v); slot.rotation.y = (n - 1) * TURN - .1; const land = new THREE.Group(), isle = floatingIsland(R, land, small); g.add(isle); if (small) g.scale.setScalar(.8); const move = f(g, land); if (tall) g.add(dome(R * .99, tall)); slot.add(g); root.add(slot); sets.push({ slot, g, n, move }); return slot; };
  const bob = (list, t) => list.forEach(([o, y, k], i) => { o.position.y = y + Math.sin(t * .9 + i * 2) * k; });
  const steps = [
    // Kerala: a tiled house under the palms, with GST and income tax
    stop(1, 17, g => { const palm = palmGeometry({ h: 11, bend: 2.4, fronds: small ? 9 : 12, len: 5.2, droop: 4.4, up: 2.7, trunk: '#7a6550', leaf: '#2f8f55', leaflets: small ? 9 : 13 }); g.add(palms(palm, [[-13, -3, 1, .3], [-10, -9, 1.15, 1.6], [-4, -13, 1.05, 2.8], [5, -13, 1.2, 4], [11, -9, 1, 5.2], [14, -2, .95, .2], [-14, 4, .8, 2.4], [1, -10, .9, 3.4]]));
      const bush = tint(new THREE.IcosahedronGeometry(1.4, 0).scale(1.3, .7, 1.1), '#2a7a4c'); g.add(scatter(bush, Array.from({ length: 16 }, (_, i) => { const a = i * .393; return [Math.cos(a) * 15, .8, Math.sin(a) * 15, range(.6, 1.2), a]; }))); g.add(at(tiledHouse(), 2.5, .4, -4, .9, .82)); const c = coinStacks('₹', [4, 7, 10, 13], 2.5); g.add(at(c, -9.5, .5, 7, .1)); const a = panel('gst', 7.6), b = panel('income', 5.8); g.add(at(a, 11, 13.500, 5, -.22), at(b, -9.5, 15.5, 1, .2)); const lamp = glow([[-2.5, 3.6, 2, 9, '#c06a22'], [2.5, 2, 6, 5, '#ffb257'], [9, 1.6, 9, 4, '#ffb257']]); g.add(lamp); return t => { c.userData.top.rotation.y = sway(t); bob([[a, 13.500, .35], [b, 15.5, .3]], t); }; }, 1.05),
    // Malabar: an abacus gate and a shelf of ledgers, with digits drifting up
    stop(2, 18, g => { const ab = abacus(), books = [], C = ['#1a5cb0', '#c07a35', '#17407c', '#2b7fd0']; for (let i = 0; i < 6; i++) books.push(box(6.4 - i * .3, 1, 4.6, 0, .9 + i * 1.05, 0, C[i % 4], i % 2 ? .12 : -.08), box(6.1 - i * .3, .7, 4.75, 0, .9 + i * 1.05, .12, '#e4eef8', i % 2 ? .12 : -.08)); const led = at(popUpLedger(), 7, 3.6, 8, -.25, .34, .5); g.add(at(ab, 0, .5, -3, .06, .6), at(solid(books, { emissive: '#0a1226' }), -8.5, .4, 7.5, .3), led); const a = panel('ledger', 7), b = panel('audit', 6), f = figures(small ? 50 : 100, [13, 6], 20); f.position.set(0, 1, 2); g.add(at(a, 13.5, 20.5, 2, -.24), at(b, -13.5, 21.5, 0, .24), f); return (t, sc) => { ab.userData.count(t); f.material.uniforms.time.value = t; f.material.uniforms.k.value = 1; f.material.uniforms.scale.value = sc; bob([[a, 20.5, .35], [b, 21.5, .35]], t); }; }),
    // among the stars: an AI core between India and the UAE
    stop(3, 15, g => { const mind = aiCore(9), rg = logoRing(14.4, 12.2, .9), st = [], e = [], H = [2.4, 3.8, 3.2, 5, 4.4, 6.4]; rg.children.forEach(m => m.material.color.multiplyScalar(1.25)); H.forEach((h, i) => { const q = -1.05 + i * .42, x = Math.sin(q) * 12.5, z = Math.cos(q) * 11.5; st.push(box(1.9, h, 1.9, x, h / 2 + .4, z, i % 2 ? '#1f6fd6' : '#2f8fe8', q)); e.push(box(2, .14, 2, x, h + .5, z, '#bfe9ff', q)); }); mind.position.y = 14.5; rg.position.y = 14.5; rg.rotation.x = -.35; g.add(mind, rg, solid(st, { emissive: '#0b2a55' }), lit(e, 1.4), solid([cyl(3.4, 5, 3.4, 0, 2, 0, '#17498c', 28), cyl(3.6, 3.6, .4, 0, 3.9, 0, '#2b7fd0', 28)], { emissive: '#0a2040' }));
      const l = floatingIsland(7.5, miniature(india, -80, -146, .108), small), u = floatingIsland(7.5, miniature(city, 73, -138, .122), small); if (small) { l.position.set(-11, 27, -8); u.position.set(12, 30, -10); l.scale.setScalar(.7); u.scale.setScalar(.7); } else { l.position.set(-24, 17, -6); u.position.set(25, 21, -8); } g.add(l, u); const arc = [[l, -1], [u, 1]].map(([o, k], i) => { const p = o.position.clone().add(V(-k * 4, 2, 2)), q = V(k * 8, 20, 2), t = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p, p.clone().lerp(q, .5).add(V(0, 5, 0)), q), 40, .12, 4); t.setAttribute('o', new THREE.BufferAttribute(new Float32Array(t.attributes.position.count).fill(i * .4), 1)); return t; }), flow = flowMaterial(); flow.uniforms.k.value = 1; g.add(new THREE.Mesh(mergeGeometries(arc), flow)); return (t, sc) => { mind.userData.turn(t); rg.rotation.z = t * .12; flow.uniforms.t.value = t; }; }),
    // the Emirates: an old quarter, a giant calculator, VAT and corporate tax
    stop(4, 18, g => { const palm = palmGeometry({ h: 7.5, bend: .3, fronds: small ? 11 : 15, len: 3.8, droop: 2.8, up: 3.4, trunk: '#7d6247', leaf: '#5d9155', leaflets: small ? 8 : 10, stiff: 1 }); g.add(at(oldTown(), 3, .4, -4, 0, .62), palms(palm, [[-14, -5, 1, 0], [-11, -10, 1.1, 1], [15, 1, .95, 2], [13, 6, .85, 3], [-3, 9, .8, 4], [16, -6, 1, 5], [4, 10, .75, 1.2]])); const cal = at(calculator(), -10.5, .4, 5, .24, .74, -.06), c = coinStacks('AED', [4, 7, 10], 2.4); g.add(cal, at(c, 6, .5, 9, -.2)); const a = panel('vat', 7.6), b = panel('corp', 6); g.add(at(a, 3, 17.5, 3, -.05), at(b, 14, 14.5, 4, -.3), glow([[-2, 2, 4, 8, '#e08a35'], [6, 2, 4, 8, '#e08a35'], [12, 2, 3, 6, '#e08a35']])); return t => { c.userData.top.rotation.y = sway(t); bob([[a, 17.5, .35], [b, 14.5, .3]], t); }; }, 1.0),
    // Ras Al Khaimah: a city that runs on one processor
    stop(5, 19, g => { const m = miniature(city, 73, -138, .25), chip = at(processor(), 0, .5, 8, .5, .42), a = panel('code', 8), b = panel('app', 7); m.position.set(0, .3, -7); g.add(m, chip, at(a, -12.5, 17.500, 4, .22), at(b, 13.500, 19.500, 3, -.24)); const P = [[-16, 3], [-9, 13], [6, 15], [17, 5]].map(([x, z]) => V(x, .9, z)), arcs = P.map((q, i) => { const t = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 2.4, 8), V(q.x * .5, 7, (q.z + 8) / 2), q), 30, .1, 4); return t; }), net = streamMaterial(2, .6); net.fragmentShader = net.fragmentShader.replace('(1.-smoothstep(90.,190.,z))', '1.'); g.add(new THREE.Mesh(mergeGeometries(arcs), net)); return t => { chip.userData.ring.rotation.y = t * .6; net.uniforms.t.value = t; bob([[a, 17.500, .35], [b, 19.500, .35]], t); }; }, 1.3)
  ];
  root.visible = false; return { root, steps, has: n => sets.some(e => e.n === n), update(p, time, cam, sc) {  for (const e of sets) { const d = Math.abs(p - e.n); e.slot.visible = d < 1.2; if (!e.slot.visible) continue; e.g.position.y = Math.sin(time * .5 + e.n) * .5; if (d < 1.2) e.move(time, sc); } } };
}
function tourEye(p, e, a) { // where the camera is on the climb
  if (p < 1) { const k = 1 - p; e.copy(tourAt(1.1, OUT + 47 + k * k * 900, 11 + k * 40)); a.copy(tourAt(1, OUT, 8.6 + k * 10)); return; }
  if (p > 5) { const k = p - 5; e.copy(tourAt(5.1, OUT + 47 + k * k * 900, 11 + k * 60)); a.copy(tourAt(5, OUT, 8.6 + k * 20)); return; }
  const f = p - Math.floor(p), swing = Math.sin(f * Math.PI); e.copy(tourAt(p + .1, OUT + 47 + swing * 20, 11 + swing * 5)); a.copy(tourAt(p, OUT - swing * 22, 8.6));
}

/* ---------- the galaxy ---------- */
const LOOK = [['#b9d4ff', '#ffb466'], ['#bcd8ff', '#ffa85a'], ['#c6d6ff', '#8fd0ff'], ['#d0d6ff', '#8fd0ff'], ['#ffe0c4', '#ffa04d'], ['#ffe4c8', '#ffb466'], ['#ffe8d0', '#ffb466']].map(l => l.map(c => new Color(c))); // light and lamp on the tour

function skyNoise() { // the nebula pattern, worked out once and repeated: soft in red, filaments in green
  const S = 512, P = 16, d = new Uint8Array(S * S * 4), grid = new Float32Array(128 * 128); for (let i = 0; i < grid.length; i++) grid[i] = rnd(); const A = new Float32Array(S * S), B = new Float32Array(S * S);
  for (const [f, a, b] of [[1, .5, .55], [2, .27, .2585], [4, .15, .1215], [8, .08, .0571]]) { const n = P * f, st = n / S, ix = new Uint8Array(S), jx = new Uint8Array(S), w = new Float32Array(S); for (let i = 0; i < S; i++) { const x = i * st, q = Math.floor(x), t = x - q; ix[i] = q % n; jx[i] = (q + 1) % n; w[i] = t * t * (3 - 2 * t); }
    for (let y = 0, o = 0; y < S; y++) { const r0 = ix[y] * 128, r1 = jx[y] * 128, v = w[y]; for (let x = 0; x < S; x++, o++) { const u = w[x], p = grid[r0 + ix[x]], q = grid[r0 + jx[x]], e = grid[r1 + ix[x]], g = grid[r1 + jx[x]], h = p + (q - p) * u, k = e + (g - e) * u, z = h + (k - h) * v; A[o] += a * z; const m = z * 2 - 1; B[o] += b * (1 - m * m); } } }
  for (let i = 0; i < S * S; i++) { d[i * 4] = A[i] * 255; d[i * 4 + 1] = Math.max(0, Math.min(1, (B[i] - .45) * 1.75)) * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function streaks(n) { // stars that rush past, drawn as thin quads that point away from the centre
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  g.setAttribute('k', new THREE.InstancedBufferAttribute(new Float32Array(lane(n, () => [rnd() * 6.2832, 5 + Math.pow(rnd(), .8) * 58, rnd(), rnd()]).flat()), 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { run: { value: 0 }, w: { value: 0 }, len: { value: 6 } }, vertexShader: 'attribute vec4 k; uniform float run,len; varying float v,f,c; void main(){ float z=fract(k.z-run*(.5+k.w)),d=mix(9.,230.,z); vec2 o=vec2(cos(k.x),sin(k.x)); vec3 p=vec3(o*k.y+vec2(-o.y,o.x)*position.x*(.035+.09*k.w*k.w),-d-position.y*len*(.5+k.w)); v=position.y; c=k.w; f=smoothstep(1.,.72,z)*smoothstep(0.,.05,z); gl_Position=projectionMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform float w; varying float v,f,c; void main(){ vec3 x=c>.86?vec3(1.,.42,.72):c>.62?vec3(.42,.7,1.):vec3(.86,.92,1.); gl_FragColor=vec4(x*(1.-v)*f*w*(.25+c*.75),1.); }' })); m.frustumCulled = false; m.renderOrder = -1; return m;
}

/* ---------- companions: one object for each part of the site, all about 20 units tall and centred ---------- */
const extrude = (shape, depth, c, bevel = .22) => tint(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 20 }).translate(0, 0, -depth / 2), c);
const rounded = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
const put = (o, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.setScalar(s); return o; };
const orbit = (n, R, tilt, colors) => { const g = new THREE.Group(), d = glow(lane(n, i => { const a = i / n * 6.2832 + range(-.05, .05), r = R * range(.97, 1.03); return [Math.cos(a) * r, range(-.25, .25), Math.sin(a) * r, range(.4, 1.5), colors[i % colors.length]]; })); g.add(d, lit([tint(new THREE.TorusGeometry(R, .035, 4, 120).rotateX(Math.PI / 2), '#5fb0ff')], .9)); g.rotation.set(tilt, 0, tilt * .5); g.userData.dots = d; return g; };
const PINK = '#ff7fb4', SKYB = '#4f9dff';
function gear(R, teeth, depth, c) {
  const s = new THREE.Shape(), n = teeth * 4; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, r = i % 4 < 2 ? R : R * .82; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const hole = new THREE.Path(); hole.absarc(0, 0, R * .46, 0, 6.2832, true); s.holes.push(hole); const g = new THREE.Group(); g.add(solid([extrude(s, depth, c, .12)]), solid([tint(new THREE.TorusGeometry(R * .46, R * .07, 8, 40), '#9fc4ff')]), lit([tint(new THREE.TorusGeometry(R * .64, .07, 5, 60).translate(0, 0, depth / 2 + .18), SKYB)], 1.6)); return g;
}
const PROPS = {
  // finance meets technology: an abacus that stands on a processor
  duo() { const g = new THREE.Group(), chip = processor(), ab = abacus(), ring = orbit(90, 13.5, .22, [SKYB, PINK, '#cfe2ff']); chip.userData.ring.visible = false; chip.children.forEach(o => { if (o.isMesh && o.geometry.type === 'PlaneGeometry') o.visible = false; }); g.add(put(chip, 0, -9, 0, 0, .5, 0, .5), put(ab, 0, -7, 0, 0, .1, 0, .46), ring); return [g, (t, o) => { ab.userData.count(t); ring.userData.dots.rotation.y = t * .12; chip.rotation.y = .5 + o.turn * .3; }, null, false, .84]; },
  // people: every node linked to the IBILL ring
  core() { const g = new THREE.Group(), mind = aiCore(5.6), soft = mind.children.filter(o => o.material?.uniforms?.k).forEach(o => { o.material.uniforms.k.value *= .3; }), ring = logoRing(9.6, 7.4, 1.6), ring2 = orbit(110, 12.6, .5, [PINK, SKYB, '#dbe8ff']); ring.children.forEach(m => m.material.color.multiplyScalar(1.1)); g.add(mind, ring, ring2); return [g, (t, o) => { mind.userData.turn(t); ring.rotation.z = t * .16 + o.turn; ring.children.forEach(m => { const k = (1 - o.near) * 9 + Math.sin(t * .8 + m.userData.mid * 2) * .12; m.position.set(Math.cos(m.userData.mid) * k, Math.sin(m.userData.mid) * k, (1 - o.near) * 6); }); ring2.userData.dots.rotation.y = -t * .15; }]; },
  // software: an application taken apart into its layers
  layers(small) { const g = new THREE.Group(), list = ['app', 'code', 'ledger', 'income'].map((k, i) => { const q = new THREE.Group(), W = 15, H = W * .72, f = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: panelTexture(k, small), transparent: true, side: THREE.DoubleSide, toneMapped: false })); f.position.z = .3; const s = new THREE.Shape(); s.setFromPoints(rounded(W + .7, H + .7, 1).getPoints(6)); q.add(solid([extrude(s, .3, '#174785', .08)]), f, lit([beam(V(-W / 2, -H / 2 - .4, .3), V(W / 2, -H / 2 - .4, .3), .07, i % 2 ? PINK : SKYB)], 1.8)); g.add(q); return q; }), links = lit([[-6.6, 4.6], [6.6, 4.6], [-6.6, -4.6], [6.6, -4.6]].map(([x, y]) => beam(V(x, y, -1), V(x, y, 1), .06, '#9fc4ff')), 1.3); links.visible = false; g.add(orbit(100, 13, .3, [SKYB, PINK])); return [g, (t, o) => { const gap = .6 + 3.7 * smooth(0, 1, o.near); links.scale.z = gap * 1.5; list.forEach((q, i) => { q.position.set((i - 1.5) * -1.9, (1.5 - i) * -2.3 + Math.sin(t * .9 + i) * .16, (1.5 - i) * gap); }); }, [.16, -.5], false, .86]; },
  // client words
  bubbles() { const g = new THREE.Group(), speech = (w, h, c, dir) => { const s = rounded(w, h, 2.4), q = new THREE.Group(), tail = new THREE.Shape(); tail.moveTo(dir * w * .3, -h / 2 + .4); tail.lineTo(dir * w * .36, -h / 2 - 3); tail.lineTo(dir * w * .08, -h / 2 + .4); q.add(solid([extrude(s, 1.7, c, .3), extrude(tail, 1.5, c, .1)])); return q; }, quote = x => { const t = new THREE.Shape(); t.moveTo(1.12, -.1); t.quadraticCurveTo(1.2, -2.4, -1, -2.9); t.quadraticCurveTo(.1, -2, .1, -.9); return [tint(new THREE.CylinderGeometry(1.15, 1.15, .6, 24).rotateX(Math.PI / 2).translate(x, .8, 1.35), '#cfe2ff'), extrude(t, .5, '#cfe2ff', .05).translate(x, .8, 1.35)]; };
    const a = speech(16, 10.6, '#1a5cb0', -1), b = speech(9.6, 6.2, '#b0407c', 1), dots = [-2.3, 0, 2.3].map(x => { const m = lit([tint(new THREE.SphereGeometry(.62, 14, 10), '#ffffff')], 1.2); m.position.set(x, 0, 1.4); b.add(m); return m; }); a.add(lit([...quote(-2.1), ...quote(2.1)].map(q => q.rotateZ(Math.PI)), 1.25)); g.add(a, b, orbit(70, 13, .35, [SKYB, PINK])); return [g, (t, o) => { const k = 1 - o.near; put(a, -1.8 - k * 9, 2.8 + Math.sin(t * .8) * .3, 0, 0, .12 + o.turn * .2, -.03); put(b, 6 + k * 9, -5.6 + Math.sin(t * .8 + 2) * .3, 4, 0, -.2, .05); dots.forEach((m, i) => { m.position.y = Math.max(0, Math.sin(t * 3 - i * .7)) * .8; }); }]; },
  question() { const g = new THREE.Group(), pts = [[-4.6, 4.6], [-3.6, 8], [0, 9.6], [3.8, 8.2], [4.8, 4.8], [3, 1.6], [.4, -.6], [0, -4]].map(p => V(p[0], p[1], 0)), path = new THREE.CatmullRomCurve3(pts), q = solid([tint(new THREE.TubeGeometry(path, 60, 1.35, 14), '#1f6fd6'), tint(new THREE.SphereGeometry(1.35, 16, 12).translate(-4.6, 4.6, 0), '#1f6fd6'), tint(new THREE.SphereGeometry(1.35, 16, 12).translate(0, -4, 0), '#1f6fd6')]), dot = solid([tint(new THREE.IcosahedronGeometry(1.75, 1), '#c0408a')]), line = lit([tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone().setZ(1.42))), 60, .1, 5), '#bfe0ff')], 1.6), a = orbit(120, 11.5, .28, [SKYB, PINK, '#dbe8ff']), b = orbit(60, 9, -.5, [PINK, SKYB]); g.add(q, dot, line, a, b); return [g, (t, o) => { dot.position.y = -8 - (1 - o.near) * 12 + Math.abs(Math.sin(t * 1.5)) * .7; dot.rotation.set(t * .5, t * .7, 0); a.userData.dots.rotation.y = t * .18; b.userData.dots.rotation.y = -t * .25; }]; },
  // articles: a book whose pages fly off
  book() { const g = new THREE.Group(), b = popUpLedger(), path = new THREE.CatmullRomCurve3([V(-2, -3, 1), V(4, 2, 4), V(-3, 7, 0), V(5, 12, -4), V(-2, 18, -10)]), s = invoices(12, path, 2.6, .055), d = figures(46, [9, 5], 15); g.add(put(b, 0, -5.5, 0, .5, 0, 0, .74), s, put(d, 0, -5, 0)); return [g, (t, o, sc) => { s.userData.fly(t); s.visible = o.near > .5; d.material.uniforms.time.value = t; d.material.uniforms.k.value = o.near; d.material.uniforms.scale.value = sc; b.position.y = -5.5 + Math.sin(t * .8) * .3; }, null, false, .88]; },
  gears() { const g = new THREE.Group(), a = gear(6.4, 14, 1.8, '#1a5cb0'), b = gear(4.6, 10, 1.8, '#b0407c'), c = gear(3.2, 8, 1.8, '#5b67d8'); a.position.set(-3.4, 2.4, 0); b.position.set(6, -3.1, 0); c.position.set(-3.6, -7, 0); g.add(a, b, c, orbit(90, 13, .4, [SKYB, PINK])); return [g, (t, o) => { const w = t * .35 + o.turn * 2.2; a.rotation.z = w; b.rotation.z = -w * 1.4 + .1; c.rotation.z = -w * 1.75 + .2; [a, b, c].forEach((m, i) => { m.position.z = (1 - o.near) * (i - 1) * 16; }); }]; },
  shield() { const g = new THREE.Group(), out = k => { const s = new THREE.Shape(); s.moveTo(0, 9 * k); s.quadraticCurveTo(4 * k, 7.4 * k, 7.4 * k, 6.8 * k); s.lineTo(7.4 * k, 0); s.quadraticCurveTo(7 * k, -6 * k, 0, -9.6 * k); s.quadraticCurveTo(-7 * k, -6 * k, -7.4 * k, 0); s.lineTo(-7.4 * k, 6.8 * k); s.quadraticCurveTo(-4 * k, 7.4 * k, 0, 9 * k); return s; }, a = solid([extrude(out(1), 1.6, '#174785', .3)]), b = solid([extrude(out(.8), .8, '#1f6fd6', .2)]), tick = lit([beam(V(-3.2, .4, 0), V(-.8, -2.4, 0), .5, '#e6f1ff'), beam(V(-.8, -2.4, 0), V(3.8, 3.2, 0), .5, '#e6f1ff'), tint(new THREE.SphereGeometry(.5, 10, 8).translate(-.8, -2.4, 0), '#e6f1ff')], 1.3); g.add(a, b, tick, orbit(110, 11.6, .3, [SKYB, PINK, '#dbe8ff'])); return [g, (t, o) => { b.position.z = 1.4 + (1 - o.near) * 14; tick.position.z = 2.6 + (1 - o.near) * 26; }]; },
  letter() { const g = new THREE.Group(), W = 17, H = 11.5, env = solid([extrude(rounded(W, H, .9), 1.1, '#174785', .2)]), flap = lit([beam(V(-W / 2 + .4, H / 2 - .4, .85), V(0, -.6, .95), .13, '#9fd0ff'), beam(V(W / 2 - .4, H / 2 - .4, .85), V(0, -.6, .95), .13, '#9fd0ff'), beam(V(-W / 2 + .4, -H / 2 + .4, .85), V(-2.4, 0, .9), .08, PINK), beam(V(W / 2 - .4, -H / 2 + .4, .85), V(2.4, 0, .9), .08, PINK)], 1.5), seal = logoRing(2.3, 1.55, .5), plane = solid([tint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 3.4, -2.6, .5, -2.4, 0, 0, -1.8, 0, 0, 3.4, 0, 0, -1.8, 2.6, .5, -2.4, 0, 0, 3.4, 0, 0, -1.8, 0, -1.3, -2.1], 3)), '#cfe2ff')]); seal.position.set(0, -.6, 1.1); seal.children.forEach(m => m.material.color.multiplyScalar(1.6)); g.add(env, flap, seal, plane, orbit(100, 12.5, .34, [SKYB, PINK, '#dbe8ff'])); return [g, t => { seal.rotation.z = t * .4; const a = t * .6; plane.position.set(Math.cos(a) * 11.5, 5 + Math.sin(a * 2) * 1.6, Math.sin(a) * 7); plane.rotation.set(-.15, -a, .35, 'YXZ'); }]; },
  // values: a balance
  scale() { const g = new THREE.Group(), post = solid([cyl(3.8, 4.4, .9, 0, -9, 0, '#174785', 40), cyl(2.6, 3.2, .7, 0, -8.3, 0, '#1f6fd6', 40), cyl(.42, .62, 15, 0, -.8, 0, '#2b7fd0', 16), tint(new THREE.SphereGeometry(1, 18, 14).translate(0, 7.4, 0), '#c0408a')]), arm = new THREE.Group(), pans = [-1, 1].map(s => { const p = new THREE.Group(), r = 3.5, L = [0, 1, 2].map(i => { const a = i * 2.094 + .5; return beam(V(0, 0, 0), V(Math.cos(a) * r, -6, Math.sin(a) * r), .05, '#9fc4ff'); }); p.add(lit(L, 1.3), solid([cyl(r + .1, r * .72, .7, 0, -6.3, 0, s < 0 ? '#1f6fd6' : '#b0407c', 36)]), s < 0 ? put(coinStacks('₹', [3], 2), 0, -5.9, 0) : put(solid([box(3, 3, .5, 0, 1.6, 0, '#174785'), box(2.2, 2.2, .6, 0, 1.6, 0, '#5fa8ff')]), 0, -5.9, 0)); g.add(p); return p; }); arm.add(solid([box(17, .5, .6, 0, 0, 0, '#2b7fd0')]), lit([box(17, .08, .1, 0, .3, .32, '#bfe0ff')], 1.4)); g.add(post, arm, orbit(80, 12.5, .3, [SKYB, PINK])); return [g, (t, o) => { const a = Math.sin(t * .7) * .1 * (1 + (1 - o.near) * 3); arm.position.y = 7.4; arm.rotation.z = a; pans.forEach((p, i) => { const s = i ? 1 : -1; p.position.set(Math.cos(a) * 8.3 * s, 7.4 + Math.sin(a) * 8.3 * s, 0); }); }]; },
  // two currencies
  coins() { const g = new THREE.Group(), a = coinStacks('₹', [4, 8, 13, 18], 2.7), b = coinStacks('AED', [18, 12, 7, 3], 2.7), base = solid([cyl(12, 12.4, .7, 0, -8.6, 0, '#174785', 60)]); g.add(put(a, -9.4, -8, 1.6, 0, .1), put(b, 1.6, -8, -1.6, 0, -.1), base, lit([tint(new THREE.TorusGeometry(12.1, .08, 5, 90).rotateX(Math.PI / 2).translate(0, -8.4, 0), SKYB)], 1.6), orbit(90, 13.6, .22, [SKYB, PINK])); return [g, t => { a.userData.top.rotation.y = sway(t); b.userData.top.rotation.y = sway(t + 1.4); }]; },
  // the last station: the IBILL ring, large enough to fly through
  gate() { const g = new THREE.Group(), r = logoRing(10, 8.5, 1.2), a = orbit(170, 11.3, .06, [SKYB, PINK, '#dbe8ff']); a.rotation.set(Math.PI / 2, 0, 0); r.children.forEach(m => m.material.color.multiplyScalar(.52)); g.add(r, a); return [g, (t, o) => { r.rotation.z = t * .07 + (1 - o.near) * 2; a.userData.dots.rotation.y = t * .05; r.children.forEach(m => { const k = (1 - o.near) * 8; m.position.set(Math.cos(m.userData.mid) * k, Math.sin(m.userData.mid) * k, 0); }); }, [0, 0], true]; }
};

export function createWorld(canvas, { reduced = false, order = [0, 1, 2, 3, 4, 5, 6, 7, 8], parts = ['gallery', 'tour'], view = null } = {}) {
  const small = (view?.w ?? innerWidth) < 800 || (view?.h ?? innerHeight) < 480, maxRatio = small ? 1.5 : 1.5, renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' }); let ratio = Math.min(view?.dpr ?? devicePixelRatio ?? 1, maxRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.14; const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, .3, 1500); scene.fog = new THREE.FogExp2('#050d22', .0021);
  // The number of lights never changes: a change would make the graphics code rebuild mid-scroll.
  const sun = new THREE.DirectionalLight('#fff', 2.2), fill = new THREE.HemisphereLight('#6b9be0', '#1c2c52', 1.35), lamp = new THREE.PointLight('#ffb466', 150, 70, 1.5); scene.add(sun, sun.target, fill, lamp);

  // The background is one drawing for the whole site. 'warp' takes it from a calm, near black space to a flight through a galaxy.
  const U = { warp: { value: 0 }, run: { value: 0 }, t: { value: 0 }, ax: { value: V(0, 0, -1) }, rt: { value: V(1, 0, 0) }, up: { value: V(0, 1, 0) }, nz: { value: skyNoise() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 ax,rt,up; uniform float warp,run,t; uniform sampler2D nz; vec2 f(vec2 p){ return textureLod(nz,p*.0625,0.).rg; }
      void main(){ vec3 n=normalize(d),c=vec3(.0022,.0024,.0105);
      if(warp>.003){ vec2 q=vec2(dot(n,rt),dot(n,up))/max(.05,dot(n,ax)); float r=length(q)+1e-4,l=log(r); float sw=l*.4+t*.025; vec2 e=mat2(cos(sw),sin(sw),-sin(sw),cos(sw))*(q/r); float v=l*1.15-run*2.4;
        vec2 a=f(e*2.1+vec2(v*.55,-v*.42)+3.), b=f(e*5.2+a.x*2.6+vec2(-v*1.1,v*.9)+7.), g=f(e*12.+b.x*3.2+vec2(v*1.7,v*1.2)), w=f(e*.95+vec2(-v*.22,v*.3)+11.);
        float mass=smoothstep(.43,.74,a.x*.62+b.x*.38), fine=mix(b.x,g.x,.45), thread=pow(clamp(g.y*.55+b.y*.55,0.,1.),2.2), side=smoothstep(.4,.62,w.x);
        vec3 cool=mix(vec3(.012,.07,.3),vec3(.1,.42,1.),fine), hot=mix(vec3(.1,.012,.2),vec3(.86,.12,.5),fine), col=mix(cool,hot,side);
        float far=smoothstep(0.,.1,r)*mix(1.,.72,smoothstep(.55,1.2,r)); c+=col*mass*(.13+thread*1.1)*far; c+=mix(vec3(.55,.8,1.),vec3(1.,.72,.88),side)*pow(mass*thread,3.)*.9*far;
        float arm=sin(atan(q.y,q.x)*2.+l*4.4-t*.35+b.x*3.)*.5+.5, core=exp(-r*7.5); c+=mix(vec3(.1,.38,1.),vec3(.95,.3,.62),smoothstep(.45,.6,b.x))*core*arm*(.25+thread*1.5); c+=vec3(.6,.8,1.)*exp(-r*26.)*.35;
        c*=warp; } else c=vec3(0.);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); sky.frustumCulled = false; sky.renderOrder = -3; scene.add(sky); const rush = streaks(small ? 90 : 190); scene.add(rush);
  const st = []; for (let i = 0; i < (small ? 1000 : 2600); i++) { const a = rnd() * 6.283, y = i % 3 ? rnd() * 2 - 1 : (rnd() - .5) * .5, r = Math.sqrt(1 - y * y); st.push([Math.cos(a) * r * 900, y * 900, Math.sin(a) * r * 900, i % 17 ? range(3, 7.5) : range(12, 19), rnd() < .24 ? '#5f9dff' : rnd() < .16 ? '#ff5f9e' : '#e8eefb']); } const stars = glow(st); stars.material.uniforms.far.value = 1e5; stars.renderOrder = -2; scene.add(stars);

  const india = buildIndia(), city = buildCity(), LIGHT = new Color('#cfe0ff'), LAMP = new Color('#ffb466'); let tour = null, gallery = null; const ready = { tour: false, gallery: false, start: false }; let changed = () => {};
  const idle = f => typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 500 }) : setTimeout(f, WORKER ? 4 : 30), started = {}, pause = () => new Promise(idle);
  const prepare = async o => { const maps = new Set(); o.traverse(x => [].concat(x.material || []).forEach(m => { for (const k of ['map', 'emissiveMap']) if (m[k]) maps.add(m[k]); if (m.uniforms?.map?.value?.isTexture) maps.add(m.uniforms.map.value); })); for (const t of maps) renderer.initTexture(t); await Promise.race([renderer.compileAsync(o, camera, scene), new Promise(k => setTimeout(k, 30000))]); };
  // First use of a mesh sends it to the graphics card. Doing that ahead of time, into two pixels, keeps the first look smooth.
  const warm = (o, sc, cam) => { const was = [], lift = x => { was.push([x, x.visible, x.frustumCulled]); x.visible = true; x.frustumCulled = false; }; for (let x = o; x; x = x.parent) lift(x); o.traverse(x => { if (x !== o) lift(x); }); renderer.setScissorTest(true); renderer.setScissor(0, 0, 2, 2); renderer.render(sc, cam); renderer.setScissorTest(false); was.forEach(([x, v, f]) => { x.visible = v; x.frustumCulled = f; }); if (ready.start) draw(clock, 0); };
  const PARTS = {
    gallery: () => { let g; return [() => { g = buildServices(small, india, city, order); }, ...order.map((_, k) => () => g.steps[k]()), () => { g.extra = () => {}; scene.add(g.root); gallery = g; return g.root; }]; },
    tour: () => { let t; const near = 1, seq = [near, ...[1, 2, 3, 4, 5].filter(n => n !== near)]; return [() => { t = buildTour(small, india, city); }, () => { t.steps[near - 1](); }, () => { t.root.visible = false; scene.add(t.root); tour = t; return t.root; }, ...seq.slice(1).map(n => () => { const o = t.steps[n - 1](); return o; })]; }
  };
  // Each part is built in small idle steps, so the page never stops while this goes on.
  const build = (name, now) => started[name] ||= (async () => { for (const f of PARTS[name]()) { if (!now) await pause(); const o = f(); if (o && !now) { const l = [].concat(o); l.forEach(x => { x.userData.wait = true; }); for (const x of l) { await prepare(x); warm(x, scene, camera); } if (name === 'tour') { ready.tour = true; changed(); } } } ready[name] = true; changed(); })();
  const order2 = parts;

  // Companions are drawn over the galaxy by a camera of their own, exactly where the page keeps a place for them.
  const stageScene = new THREE.Scene(), lens = new THREE.PerspectiveCamera(30, 1, 1, 1200), props = {}, TAN = Math.tan(Math.PI / 12); let cast = [];
  const makeProp = n => { let g, move = () => {}, rest = [.12, 0], flat = false; if (/^s\d$/.test(n)) { const q = buildServices(small, india, city, [+n[1]]); q.steps[0](); const e = q.sets[0]; g = new THREE.Group(); e.g.position.set(0, -8.5, 0); g.add(e.g); e.g.traverse(o => { if (o.userData.spin) o.userData.turns = 1; }); move = t => e.move(t); g.userData.fit = .82; rest = [.16, 0]; } else { const [a, b, c, d, f] = PROPS[n](small); g = a; g.userData.fit = f; move = b || move; rest = c || rest; flat = !!d; }
    const o = new THREE.Group(); o.add(g); o.visible = false; const points = [], spin = []; o.traverse(x => { if (x.isPoints) points.push(x); if (x.userData.spin) spin.push(x); if (x.isMesh || x.isPoints || x.isLine) x.frustumCulled = false; }); return { o, move, rest, flat, points, spin, fit: g.userData.fit || 1, near: 0, turn: 0, out: 0, age: 0, on: false }; };
  const castProp = n => props[n] ||= (() => { const e = { ready: false }; (async () => { await pause(); const p = makeProp(n); stageScene.add(p.o); p.o.visible = true; p.o.userData.wait = true; const maps = new Set(); p.o.traverse(x => [].concat(x.material || []).forEach(m => { for (const v of [m.map, m.uniforms?.map?.value, m.uniforms?.tex?.value]) if (v?.isTexture) maps.add(v); })); for (const t of maps) { renderer.initTexture(t); await pause(); } await Promise.race([renderer.compileAsync(p.o, lens, stageScene), new Promise(k => setTimeout(k, 20000))]); warm(p.o, stageScene, lens); p.o.visible = false; Object.assign(e, p, { ready: true }); changed(); if (reduced) draw(0, 1); })(); return e; })();
  function drawProps(time, dt, damp) {
    let any = false; for (const n in props) if (props[n].ready) props[n].o.visible = false; if (!cast.length) return false; lens.aspect = s.w / s.hh; lens.updateProjectionMatrix();
    for (const c of cast) { const e = castProp(c.n); if (!e.ready) continue; if (!e.last || time - e.last > .3) { e.age = 0; e.turn = c.turn; e.near = reduced ? c.near : 0; e.out = c.out; } e.last = time; e.age += dt; const f = damp; e.near += (c.near - e.near) * f; e.turn += (c.turn - e.turn) * f; e.out += (c.out - e.out) * damp;
      const near = reduced ? 1 : e.near, k = smooth(0, 1, near), far = 1 + (1 - k) * 7, D = 100 * far * (1 - .58 * e.out), u = 2 * TAN * 100 / s.hh, size = c.size * u / 21 * e.fit; if (near < .02 || e.out > .97) continue;
      const X = (c.x - s.w / 2) * u, Y = (s.hh / 2 - c.y) * u, wide = 1 + e.out * .7; e.o.visible = any = true; e.o.position.set(X * far * wide, Y * far * wide + e.out * 6, -D); e.o.scale.setScalar(size * (.55 + .45 * k)); const ty = e.flat ? 0 : -.42 + e.turn * .84 - (1 - k) * 2.6 + (reduced ? 0 : Math.sin(time * .45) * .1) + s.mx * .16; e.o.rotation.set(e.rest[0] + (1 - k) * .7 + (e.flat ? 0 : s.my * .1 - e.out * .3), ty * c.dir + e.rest[1], 0, 'XYZ');
      const px = renderer.getPixelRatio() * s.hh / (2 * TAN), sc = px * e.o.scale.x; e.spin.forEach(x => { x.rotation.y = time * x.userData.spin; }); e.points.forEach(x => { const q = x.material.uniforms; if (q.far) { q.scale.value = sc; q.time.value = time; q.far.value = 1e5; } }); e.move(time, { near: k, turn: e.turn, out: e.out }, sc); }
    if (any) { renderer.autoClear = false; renderer.clearDepth(); renderer.render(stageScene, lens); renderer.autoClear = true; } return any;
  }

  const eye = V(), aim = V(), fwd = V(), side = V(), high = V();
  // warp: how much galaxy is showing. rush: how fast it streams by. p: place on the tour, or null when nothing but space is in view.
  const s = { warp: 0, warpT: 0, rush: 1, rushT: 1, run: 3, p: 1, target: null, sx: 0, sy: 0, tx: 0, ty: 0, mx: 0, my: 0, mtx: 0, mty: 0, roll: 0, rollT: 0, q: null, qt: null, intro: reduced ? 9 : 0, on: true, playing: false, w: 0, h: 0, hh: 0 };
  function resize() { const w = view?.w || canvas.clientWidth || innerWidth, h = view?.h || canvas.clientHeight || innerHeight; if (w === s.w && h === s.hh) return; s.w = w; s.hh = h; renderer.setPixelRatio(Math.min(ratio, Math.sqrt((small ? 8e5 : 16e5) / (w * h)))); // big screens draw no more dots than they need
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 58 : 45; }
  function draw(time, dt) {
    const damp = reduced ? 1 : 1 - Math.exp(-(dt && s.real || dt) * 4.2), quick = reduced ? 1 : 1 - Math.exp(-(dt && s.real || dt) * 7.5), ease = (a, b) => a + (b - a) * damp; resize(); s.sx = ease(s.sx, s.tx); s.sy = ease(s.sy, s.ty); s.mx += (s.mtx - s.mx) * damp * .6; s.my += (s.mty - s.my) * damp * .6; if (s.playing) s.intro += dt;
    if (s.target !== null) { s.p += (s.target - s.p) * quick; build('tour'); } if (s.qt !== null) { s.q = s.q === null ? s.qt : s.q + (s.qt - s.q) * quick; build('gallery'); } else s.q = null;
    const zone = s.q !== null ? ready.gallery ? 'gallery' : 'open' : s.target !== null && tour ? 'tour' : 'open'; let moving = 0, k = renderer.getPixelRatio() * s.hh * .95; lamp.intensity = 0; CLOCK.value = time;
    if (zone === 'gallery') { // step back until the whole scene fits the space the page leaves for it
      const tan = Math.tan(camera.fov * M.DEG2RAD / 2), box = s.box, need = box ? Math.max(39, 13.8 * s.hh / (2 * tan) / (box[0] / 2), 21.4 * s.hh / (2 * tan) / box[1]) : 39; s.far = s.far && s.q0 ? ease(s.far, need) : need; s.q0 = true; eye.set(0, 8.8 + s.far * .041, gallery.W + s.far); aim.set(0, 8.8, gallery.W); gallery.update(s.q, time); moving = Math.sin((s.q - Math.floor(s.q)) * Math.PI) * .5; sun.color.copy(LIGHT); lamp.color.copy(LAMP); lamp.intensity = 150; }
    else if (zone === 'tour') { s.q0 = false; tourEye(s.p, eye, aim); if (s.w < s.hh) eye.sub(aim).multiplyScalar(M.clamp(.92 * s.hh / s.w / 1.36, 1, 1.75)).add(aim); const i = Math.min(5, Math.max(0, Math.floor(s.p))), t = smooth(0, 1, s.p - i); sun.color.lerpColors(LOOK[i][0], LOOK[i + 1][0], t); lamp.color.lerpColors(LOOK[i][1], LOOK[i + 1][1], t); lamp.intensity = 150; tour.update(s.p, time, eye, k); moving = Math.sin((s.p - Math.floor(s.p)) * Math.PI) * .75; }
    else { s.q0 = false; eye.set(0, 0, 0); aim.set(0, 0, -100); }
    if (gallery) gallery.root.visible = zone === 'gallery'; if (tour) tour.root.visible = zone === 'tour';
    // the galaxy opens fast, then settles; it streams faster while the page or the tour is moving
    const first = 1 - smooth(0, 2.4, s.intro); s.warp = ease(s.warp, zone === 'open' ? s.warpT : 0); s.rush = ease(s.rush, s.rushT + moving * 3); s.roll = ease(s.roll, s.rollT); if (!reduced) s.run += dt * (.05 * s.rush + first * .55);
    fwd.copy(aim).sub(eye).normalize(); side.crossVectors(fwd, V(0, 1, 0)).normalize(); camera.position.copy(eye).addScaledVector(side, s.mx * 1.4); camera.position.y -= s.my * .9 - (reduced ? 0 : Math.sin(time * .5) * .18); camera.up.set(0, 1, 0).applyAxisAngle(fwd, zone === 'open' ? s.roll : 0); camera.lookAt(zone === 'open' ? aim.set(s.mx * 3, -s.my * 2, -100).add(camera.position) : aim); camera.setViewOffset(s.w, s.hh, -s.sx * s.w, s.sy * s.hh, s.w, s.hh); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    fwd.set(0, 0, -1).transformDirection(camera.matrixWorld); side.set(1, 0, 0).transformDirection(camera.matrixWorld); high.set(0, 1, 0).transformDirection(camera.matrixWorld); U.ax.value.copy(fwd); U.rt.value.copy(side); U.up.value.copy(high); U.warp.value = s.warp; U.run.value = s.run; U.t.value = time;
    // Scrolling itself is flight: stars streak past at the speed of the page, forwards or back.
    const go = reduced || !dt ? 0 : (s.h - (s.hp ?? s.h)) / Math.max(1, s.hh) / dt; s.hp = s.h; s.vel = (s.vel || 0) + (M.clamp(go, -3, 3) - (s.vel || 0)) * (1 - Math.exp(-dt * 6)); const fast = Math.abs(s.vel); if (!reduced) s.run += dt * s.vel * .09;
    rush.visible = s.warp > .02 || fast > .05; rush.position.copy(camera.position); rush.material.uniforms.run.value = s.run * 1.3; rush.material.uniforms.w.value = Math.max(s.warp * .95, Math.min(.6, fast * .5)); rush.material.uniforms.len.value = 4 + s.rush * 3 + first * 26 + fast * 9;
    sky.position.copy(camera.position); stars.position.copy(camera.position); stars.rotation.set(s.h * .00016, reduced ? 0 : time * .004, 0); stars.material.uniforms.time.value = time; stars.material.uniforms.power.value = 2.1 - s.warp * 1.2; stars.material.uniforms.scale.value = k * .9;
    sun.position.copy(camera.position).addScaledVector(side, -45).add(V(0, 80, 0)).addScaledVector(fwd, -14); sun.target.position.copy(aim); lamp.position.copy(aim).addScaledVector(fwd, -15).add(V(0, 4, 0));
    if (zone !== 'open') (zone === 'tour' ? tour : gallery).root.traverse(o => { if (o.userData.spin) o.rotation.y = time * o.userData.spin; if (o.isPoints && o.material.uniforms.far) { o.material.uniforms.scale.value = k; o.material.uniforms.time.value = time; } });
    sky.visible = s.warp > .003; renderer.render(scene, camera); const busy = drawProps(time, dt, quick); s.idle = !reduced && zone === 'open' && !busy && !cast.length && s.warp < .003 && s.warpT === 0 && fast < .04;
  }
  let prev = 0, slow = 0, raf = 0, clock = 0;
  function loop(now) { raf = requestAnimationFrame(loop); if (!s.on || !WORKER && document.hidden) { prev = now; return; } if (s.idle && ++s.skip % 3) return; // nothing but still stars in view: draw less often
    const raw = (now - prev) / 1000, dt = Math.min(.05, raw || .016); prev = now; s.real = Math.min(.4, raw || .016); clock += dt; if (!s.idle && raw > .028 && raw < .4) slow++; else slow = Math.max(0, slow - .4); if (slow > 14 && ratio > .6) { ratio = Math.max(.6, Math.min(ratio, renderer.getPixelRatio()) * .82); slow = 0; s.w = 0; } draw(clock, dt); }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); });
  const shot = n => { s.on = false; cancelAnimationFrame(raf); ratio = 1; s.intro = 9; s.w = 0; for (let i = 0; i < n; i++) draw(4, 0); return canvas.toDataURL('image/jpeg', .92); }, set = (x, y) => { s.sx = s.tx = x; s.sy = s.ty = y; };
  return {
    async prepare() { await prepare(scene); }, resize(v) { view = v; }, state: () => ({ start: ready.start, gallery: ready.gallery, tour: tour ? [1, 2, 3, 4, 5].filter(n => tour.has(n)) : [], props: Object.keys(props).filter(n => props[n].ready) }), programs: () => renderer.info.programs.length, onchange(f) { changed = f; },
    has(p, q = null) { return ready.start && (q !== null ? ready.gallery : p === null || (!!tour && tour.has(Math.min(5, Math.max(1, Math.round(p)))))); },
    start() { ready.start = true; s.playing = true; setTimeout(async () => { for (const n of order2) await build(n); }, 500); if (reduced) draw(0, 1); else raf = requestAnimationFrame(t => { prev = t; loop(t); }); },
    space(warp, speed = 1, roll = 0, scroll = 0) { const ch = warp !== s.warpT; s.warpT = warp; s.rushT = speed; s.rollT = roll; s.h = scroll; if (reduced && ch) requestAnimationFrame(() => draw(0, 1)); },
    props(list) { const ch = reduced && list.map(c => c.n + Math.round(c.y)).join() !== cast.map(c => c.n + Math.round(c.y)).join(); cast = list; if (ch) requestAnimationFrame(() => draw(0, 1)); }, hasProp: n => !!props[n]?.ready, fetch(list) { (async () => { for (const n of list) { castProp(n); while (!props[n].ready) await new Promise(k => setTimeout(k, 120)); } })(); },
    services(q, box) { s.qt = q; s.box = box || null; }, to(p) { const ch = p !== s.target; if (p !== null && s.target === null) s.p = p; s.target = p; if (reduced && ch) requestAnimationFrame(() => draw(0, 1)); }, shift(x, y) { s.tx = x; s.ty = y; }, pointer(x, y) { s.mtx = x; s.mty = y; }, active(v) { s.on = v; }, skipIntro() { s.intro = 9; },
    // still pictures for the loading views
    async stillProp(n, white) { renderer.setClearColor(white ? '#ffffff' : '#000000'); castProp(n); while (!props[n].ready) await new Promise(k => setTimeout(k, 50)); s.qt = s.target = null; s.warp = s.warpT = 0; set(0, 0); stars.visible = rush.visible = false; cast = [{ n, x: innerWidth / 2, y: innerHeight / 2, size: innerHeight * .8, near: 1, turn: .5, out: 0, dir: 1 }]; const e = props[n]; e.last = 4; e.near = 1; e.turn = .5; e.out = 0; shot(2); const d = canvas.toDataURL('image/png'); cast = []; renderer.setClearColor('#000000'); stars.visible = true; return d; },
    stillSpace(warp, x = 0, y = 0, run = 3) { s.qt = s.target = null; s.warp = s.warpT = warp; s.run = run; set(x, y); return shot(2); }, stillTour(p, x = 0, y = 0) { build('tour', true); s.warp = s.warpT = 0; s.qt = null; s.p = s.target = p; set(x, y); return shot(2); }, stillService(q, x = 0, y = 0) { build('gallery', true); ready.gallery = true; s.warp = s.warpT = 0; s.q = s.qt = q; set(x, y); return shot(2); }
  };
}

/* ---------- on a thread of its own: the page sends where it is, and scrolling never waits for a drawing ---------- */
if (WORKER) {
  let w; const tell = () => postMessage(['state', w.state()]);
  onmessage = async ({ data: [name, ...a] }) => {
    if (name === 'init') { try { const [canvas, options, font] = a, face = new FontFace('Inter Tight', `url(${font})`, { weight: '100 900' }); await face.load().then(f => fonts.add(f)).catch(() => {}); w = createWorld(canvas, options); w.onchange(tell); await w.prepare(); postMessage(['ready']); } catch (e) { postMessage(['fail', String(e)]); } return; }
    if (!w) return;
    if (name === 'at') { const [v] = a; w.active(v.on); w.space(v.warp, v.rush, v.roll, v.y); w.to(v.target); w.services(v.q, v.box); w.shift(v.sx, v.sy); w.props(v.cast); return; }
    w[name](...a); if (name === 'start') tell();
  };
}

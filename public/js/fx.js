// Visual effects, written for this site with no libraries: the warp behind headings, the particle drawings and the falling stars.
// Each one only runs while it is on screen, and lowers its own sharpness on slow devices.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 900px)').matches;
  const $$ = s => [...document.querySelectorAll(s)];
  const mouse = { x: 0, y: 0 }; addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; }, { passive: true });
  // How far an element is from the middle of the screen: -1 above, 0 centre, 1 below. Drawings turn with it.
  const from = el => { const r = el.getBoundingClientRect(); return calm ? 0 : Math.max(-1.2, Math.min(1.2, (r.top + r.height / 2 - innerHeight / 2) / (innerHeight * .6))); };
  // One clock for everything on the page. Items off screen are skipped.
  const items = new Set(); let ticking = false;
  const loop = t => { ticking = false; let any = false; if (!document.hidden) for (const i of items) if (i.on) { any = true; i.draw(t / 1000); } if (any && !calm) run(); };
  const run = () => { if (!ticking) { ticking = true; requestAnimationFrame(loop); } };
  const eye = new IntersectionObserver(list => { for (const e of list) { e.target._fx.on = e.isIntersecting; } run(); }, { rootMargin: '80px' });
  document.addEventListener('visibilitychange', run);
  const add = (canvas, item) => { canvas._fx = item; items.add(item); eye.observe(canvas); };
  const redraw = run;

  function program(gl, vs, fs) {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, vs)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; gl.useProgram(p); return p;
  }

  /* ---------- warp: light pulled through a tunnel, in the blues of the logo ---------- */
  const WARP = `precision highp float;uniform float t,q;uniform vec2 r,m;
  float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
  float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float f(vec3 p){return n(p)*.55+n(p*2.1+4.)*.28+n(p*4.3+9.)*.17;}
  void main(){
    vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y*1.35);p+=m*vec2(-.05,.05);
    float d=length(p)+.0001,a=atan(p.y,p.x),z=log(d+.015),s=a+z*.34;
    vec3 v=vec3(cos(s)*2.3,sin(s)*2.3,z*.62-t*.13);
    float w=f(v+3.),g=f(v*1.25+vec3(w*2.6,w*1.7,t*.03));
    float silk=pow(.5+.5*sin(g*17.+w*7.),3.);
    vec3 deep=vec3(.012,.035,.10),blue=vec3(.03,.27,.78),cyan=vec3(.10,.68,.95),violet=vec3(.33,.20,.74);
    float mass=smoothstep(.42,.72,g);
    vec3 c=mix(vec3(.012,.014,.026),deep,smoothstep(.2,.55,w));
    c+=blue*mass*(.35+.75*silk)*smoothstep(.02,.45,d);
    c+=violet*smoothstep(.5,.75,w)*(.25+.6*silk)*.8;
    c+=cyan*pow(silk,3.)*mass*.75*smoothstep(.12,.8,d);
    c+=vec3(.75,.9,1.)*pow(silk,9.)*smoothstep(.55,.75,g)*.35;
    for(int k=0;k<2;k++){float K=float(k),N=54.+K*46.,u=(a+3.14159)/6.28318*N+K*.37,id=floor(u);
      float x=h(vec3(id,K*7.+1.,3.)),y=h(vec3(id,K*5.+9.,8.)),ph=fract(x-0.+t*(.05+.09*y)),R=ph*ph*1.5+.05,len=.05+R*.17;
      float ang=abs(fract(u)-.5)*6.28318/N*d,line=smoothstep(.0016+.0012*R,.0,ang)*smoothstep(R,R-.008,d)*smoothstep(R-len,R,d);
      c+=mix(vec3(.55,.8,1.),vec3(1.),y)*line*step(.45,y)*(.35+ph);}
    c*=1.-.35*smoothstep(.55,1.25,d);
    c*=.62+.38*smoothstep(.0,.55,abs(p.y)*1.1+abs(p.x)*.35);
    gl_FragColor=vec4(c*q,1.);}`;
  for (const cv of $$('[data-warp]')) {
    const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }), p = gl && program(gl, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', WARP);
    if (!p) { cv.replaceWith(Object.assign(document.createElement('div'), { className: 'warp ready flat' })); continue; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(p, n), ut = U('t'), ur = U('r'), um = U('m'), uq = U('q'); let scale = phone ? .55 : .6, last = 0, slow = 0, seen = 0, mx = 0, my = 0, skip = 0;
    const fit = () => { cv.width = Math.max(2, Math.round(cv.clientWidth * scale)); cv.height = Math.max(2, Math.round(cv.clientHeight * scale)); gl.viewport(0, 0, cv.width, cv.height); };
    fit(); new ResizeObserver(() => { fit(); redraw(); }).observe(cv);
    const start = performance.now() / 1000, dim = cv.closest('.phero') ? .8 : 1;
    add(cv, { on: false, draw(t) {
      if (last && t - last < .12) { seen++; if (t - last > .03) slow++; if (seen > 40) { if (slow > 25 && scale > .25) { scale *= .72; fit(); } seen = slow = 0; } } last = t;
      if (scale < .3 && (skip = !skip)) return;
      mx += (mouse.x - mx) * .04; my += (mouse.y - my) * .04;
      gl.uniform1f(ut, 12 + t - start + (calm ? 0 : scrollY * .0045)); gl.uniform2f(ur, cv.width, cv.height); gl.uniform2f(um, mx, my); gl.uniform1f(uq, dim * Math.min(1, calm ? 1 : (t - start) * 1.4)); gl.drawArrays(gl.TRIANGLES, 0, 3); cv.classList.add('ready');
    } });
  }

  /* ---------- particle drawings ---------- */
  // A drawing is a few flat layers at different depths: [depth, colour, how much of the dust it gets, how to draw it]
  // Colours: 0 white, 1 cyan, 2 blue, 3 violet. The canvas is 256 by 256.
  const box = (g, x, y, w, h, r = 8) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); };
  const fill = (g, x, y, w, h, r = 3) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const ln = (g, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const ring = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const say = (g, t, x, y, s) => { g.font = `600 ${s}px "Inter Tight", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const rows = (g, x, y, w, n, gap) => { for (let i = 0; i < n; i++) ln(g, x, y + i * gap, x + w * (i % 3 === 1 ? .65 : i % 3 ? .85 : 1), y + i * gap); };
  const under = (x, y, w, h, r) => [[-34, 2, .10, g => box(g, x, y, w, h, r)], [-66, 3, .07, g => box(g, x, y, w, h, r)]];
  const rupee = (g, x, y, s) => { ln(g, x - s, y - s * 1.3, x + s, y - s * 1.3); ln(g, x - s, y - s * .55, x + s, y - s * .55); g.beginPath(); g.moveTo(x - s, y - s * 1.3); g.lineTo(x - s * .2, y - s * 1.3); g.arc(x - s * .2, y - s * .55, s * .75, -Math.PI / 2, Math.PI / 2); g.lineTo(x - s, y + s * .2); g.lineTo(x + s * .5, y + s * 1.4); g.stroke(); };
  const page = (title, coin) => [...under(46, 26, 150, 200, 12), [0, 0, .24, g => box(g, 46, 26, 150, 200, 12)], [0, 1, .16, g => say(g, title, 121, 62, 36)], [0, 2, .17, g => rows(g, 66, 98, 110, 6, 18)], [34, 0, .10, g => ring(g, 196, 186, 40)], [34, 1, .16, coin]];
  const S = {
    bookkeeping: [[-30, 3, .10, g => { ln(g, 128, 66, 22, 50, 22, 212, 128, 226, 234, 212, 234, 50, 128, 66); }], [0, 0, .34, g => { ln(g, 128, 60, 24, 42, 24, 200, 128, 218, 232, 200, 232, 42, 128, 60, 128, 218); }], [0, 1, .24, g => { for (let i = 0; i < 6; i++) { ln(g, 40, 70 + i * 21, 82, 76 + i * 21); ln(g, 174, 76 + i * 21, 216, 70 + i * 21); } }], [0, 2, .18, g => { for (let i = 0; i < 6; i++) { ln(g, 92, 78 + i * 21, 114, 81 + i * 21); ln(g, 142, 81 + i * 21, 164, 78 + i * 21); } }], [36, 0, .14, g => { ln(g, 236, 14, 172, 118, 166, 134, 180, 124, 244, 20, 236, 14); }]],
    audits: [...under(40, 34, 146, 194, 12), [0, 0, .24, g => { box(g, 40, 34, 146, 194, 12); box(g, 84, 22, 58, 24, 8); }], [0, 1, .16, g => { for (let i = 0; i < 5; i++) ln(g, 58, 76 + i * 28, 64, 83 + i * 28, 75, 69 + i * 28); }], [0, 2, .13, g => { for (let i = 0; i < 5; i++) ln(g, 90, 76 + i * 28, i % 2 ? 142 : 166, 76 + i * 28); }], [40, 0, .22, g => { ring(g, 176, 154, 44); g.lineWidth = 9; ln(g, 208, 186, 242, 222); }], [40, 1, .10, g => { ln(g, 158, 170, 158, 152); ln(g, 170, 170, 170, 140); ln(g, 182, 170, 182, 146); ln(g, 194, 170, 194, 132); }]],
    'uae-vat-corporate-tax': page('VAT', g => say(g, 'AED', 196, 187, 28)),
    'indian-gst-income-tax': page('GST', g => rupee(g, 197, 185, 18)),
    'business-advisory': [[-34, 2, .10, g => ln(g, 26, 224, 232, 224)], [0, 0, .12, g => { ln(g, 26, 22, 26, 224, 236, 224); }], [0, 2, .36, g => { [[44, 60], [84, 92], [124, 78], [164, 124], [204, 156]].forEach(([x, h]) => box(g, x, 220 - h, 26, h, 4)); }], [34, 0, .22, g => { ln(g, 34, 140, 96, 104, 138, 122, 220, 34); ln(g, 190, 32, 222, 31, 220, 64); }], [34, 1, .14, g => { [[34, 140], [96, 104], [138, 122]].forEach(p => ring(g, p[0], p[1], 7)); }]],
    'custom-erp': [[-20, 2, .22, g => { [[48, 52], [128, 34], [208, 52], [48, 204], [128, 222], [208, 204]].forEach(p => ln(g, 128, 128, p[0], p[1])); }], [0, 0, .34, g => { [[48, 52], [208, 52], [48, 204], [208, 204]].forEach(p => box(g, p[0] - 27, p[1] - 21, 54, 42, 8)); }], [0, 1, .18, g => { [[128, 32], [128, 224]].forEach(p => box(g, p[0] - 27, p[1] - 21, 54, 42, 8)); }], [30, 0, .16, g => box(g, 90, 90, 76, 76, 18)], [30, 1, .14, g => { ring(g, 128, 128, 22); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ln(g, 128 + 22 * Math.cos(a), 128 + 22 * Math.sin(a), 128 + 30 * Math.cos(a), 128 + 30 * Math.sin(a)); } }]],
    'mobile-apps': [[-46, 3, .12, g => box(g, 108, 14, 112, 214, 20)], [-46, 2, .06, g => rows(g, 126, 60, 76, 6, 22)], [0, 0, .30, g => { box(g, 40, 24, 118, 218, 20); ln(g, 84, 36, 114, 36); }], [0, 1, .17, g => { box(g, 54, 54, 90, 60, 8); ln(g, 62, 102, 82, 82, 100, 92, 134, 66); }], [0, 2, .15, g => { for (let i = 0; i < 4; i++) { ring(g, 64, 134 + i * 25, 7); ln(g, 80, 134 + i * 25, i % 2 ? 118 : 138, 134 + i * 25); } }], [40, 1, .14, g => { box(g, 150, 116, 84, 48, 12); ln(g, 164, 134, 220, 134); ln(g, 164, 147, 200, 147); }]],
    'websites-ecommerce': [...under(18, 36, 220, 152, 12), [0, 0, .25, g => { box(g, 18, 36, 220, 152, 12); ln(g, 18, 62, 238, 62); [32, 44, 56].forEach(x => disc(g, x, 49, 3)); }], [0, 2, .16, g => { box(g, 34, 78, 82, 46, 6); [34, 78].forEach(x => box(g, x, 136, 38, 36, 5)); }], [0, 1, .08, g => rows(g, 134, 84, 84, 3, 15)], [42, 0, .20, g => { ln(g, 122, 138, 142, 138, 160, 198, 220, 198, 236, 152, 147, 152); }], [42, 1, .14, g => { ring(g, 168, 218, 10); ring(g, 212, 218, 10); ln(g, 170, 166, 174, 186); ln(g, 192, 166, 192, 186); ln(g, 214, 166, 210, 186); }]],
    'billing-software': [...under(56, 20, 134, 206, 6), [0, 0, .26, g => { ln(g, 56, 226, 56, 20, 190, 20, 190, 226, 173, 212, 156, 226, 139, 212, 123, 226, 106, 212, 90, 226, 73, 212, 56, 226); }], [0, 2, .16, g => { for (let i = 0; i < 4; i++) { ln(g, 72, 72 + i * 20, 122, 72 + i * 20); ln(g, 150, 72 + i * 20, 174, 72 + i * 20); } }], [0, 1, .13, g => { ln(g, 72, 44, 118, 44); ln(g, 72, 152, 174, 152); for (let i = 0; i < 12; i++) if (i % 3 !== 1) ln(g, 76 + i * 8.5, 166, 76 + i * 8.5, 192); }], [40, 0, .13, g => ring(g, 194, 182, 36)], [40, 1, .13, g => { g.lineWidth = 6; ln(g, 178, 183, 190, 196, 212, 168); }]],
    people: [[-30, 2, .26, g => { for (const x of [56, 200]) { ring(g, x, 96, 22); g.beginPath(); g.arc(x, 186, 42, Math.PI, 0); g.closePath(); g.stroke(); } }], [14, 0, .34, g => { ring(g, 128, 82, 30); g.beginPath(); g.arc(128, 204, 60, Math.PI, 0); g.closePath(); g.stroke(); }], [14, 1, .14, g => ln(g, 112, 146, 128, 168, 144, 146)], [40, 1, .12, g => { ln(g, 100, 174, 90, 184, 100, 194); ln(g, 156, 174, 166, 184, 156, 194); ln(g, 134, 172, 122, 197); }]],
    globe: { ball: true },
    clients: [[-24, 2, .22, g => { [[52, 70], [204, 62], [40, 184], [214, 190], [128, 30], [128, 228]].forEach((p, i, a) => { ln(g, 128, 128, p[0], p[1]); const b = a[(i + 1) % 6]; ln(g, p[0], p[1], b[0], b[1]); }); }], [0, 0, .40, g => [[52, 70], [204, 62], [40, 184], [214, 190], [128, 30], [128, 228]].forEach(p => ring(g, p[0], p[1], 20))], [0, 1, .12, g => [[52, 70], [204, 62], [40, 184], [214, 190], [128, 30], [128, 228]].forEach(p => disc(g, p[0], p[1], 6))], [30, 0, .2, g => ring(g, 128, 128, 38)], [30, 1, .1, g => { g.lineWidth = 6; ln(g, 112, 130, 124, 142, 146, 114); }]],
    careers: [...under(26, 78, 204, 142, 16), [0, 0, .32, g => { box(g, 26, 78, 204, 142, 16); g.beginPath(); g.moveTo(88, 78); g.lineTo(88, 56); g.quadraticCurveTo(88, 42, 102, 42); g.lineTo(154, 42); g.quadraticCurveTo(168, 42, 168, 56); g.lineTo(168, 78); g.stroke(); }], [0, 2, .2, g => { ln(g, 26, 136, 110, 150); ln(g, 146, 150, 230, 136); }], [26, 1, .16, g => box(g, 110, 136, 36, 30, 7)]],
    question: [[-34, 3, .14, g => ring(g, 128, 128, 104)], [0, 2, .22, g => ring(g, 128, 128, 104)], [26, 0, .44, g => { g.lineWidth = 13; g.beginPath(); g.moveTo(94, 104); g.bezierCurveTo(94, 54, 166, 56, 166, 104); g.bezierCurveTo(166, 134, 128, 130, 128, 162); g.stroke(); }], [26, 1, .12, g => disc(g, 128, 190, 10)]],
    letter: [...under(20, 58, 216, 146, 14), [0, 0, .34, g => { box(g, 20, 58, 216, 146, 14); ln(g, 26, 66, 128, 144, 230, 66); }], [0, 2, .12, g => { ln(g, 26, 196, 96, 122); ln(g, 230, 196, 160, 122); }], [40, 1, .14, g => ring(g, 214, 66, 22)], [40, 0, .08, g => say(g, '1', 214, 67, 26)]],
    shield: [[-36, 3, .12, g => sh(g, 0)], [0, 0, .36, g => sh(g, 0)], [14, 2, .2, g => sh(g, 20)], [34, 1, .24, g => { g.lineWidth = 9; ln(g, 92, 126, 118, 154, 168, 98); }]],
    layers: [[-70, 3, .16, g => box(g, 34, 50, 188, 156, 16)], [-36, 2, .18, g => box(g, 34, 50, 188, 156, 16)], [0, 2, .18, g => box(g, 34, 50, 188, 156, 16)], [36, 0, .26, g => box(g, 34, 50, 188, 156, 16)], [36, 1, .22, g => { box(g, 50, 68, 70, 54, 8); rows(g, 136, 74, 70, 3, 18); [[58, 24], [84, 40], [110, 32], [136, 52], [162, 44], [188, 60]].forEach(p => ln(g, p[0], 194, p[0], 194 - p[1])); }]],
    book: null
  };
  function sh(g, k) { g.beginPath(); g.moveTo(128, 22 + k); g.lineTo(216 - k, 56 + k * .7); g.lineTo(216 - k, 122); g.bezierCurveTo(216 - k, 180 - k * .5, 170, 214 - k, 128, 234 - k); g.bezierCurveTo(86, 214 - k, 40 + k, 180 - k * .5, 40 + k, 122); g.lineTo(40 + k, 56 + k * .7); g.closePath(); g.stroke(); }
  S.book = S.bookkeeping;
  const PALETTE = [[.93, .97, 1], [.16, .74, 1], [.17, .42, .98], [.50, .38, .98]];
  const made = new Map(); let pad;
  function points(name, N) { // x, y, z, colour for each grain
    const key = name + N; if (made.has(key)) return made.get(key);
    const out = new Float32Array(N * 4), def = S[name] || S.layers, R = Math.random; let k = 0;
    const put = (x, y, z, c) => { if (k < N) out.set([x, y, z, c], 4 * k++); };
    if (def.ball) {
      while (k < N * .55) { const lat = Math.floor(R() * 9 - 4) * .34, a = R() * 6.283; put(Math.cos(a) * Math.cos(lat) * .92, Math.sin(lat) * .92, Math.sin(a) * Math.cos(lat) * .92, 2); }
      while (k < N * .85) { const a = Math.floor(R() * 12) / 12 * 6.283, lat = (R() - .5) * 3.14; put(Math.cos(a) * Math.cos(lat) * .92, Math.sin(lat) * .92, Math.sin(a) * Math.cos(lat) * .92, R() < .2 ? 0 : 1); }
      // the route between the two offices
      while (k < N) { const u = R(), a = .15 + u * 1.15, b = .28 - u * .12, l = .94 + Math.sin(u * 3.1416) * .22, j = R() * .012, end = u < .06 || u > .94 ? .05 : 0; put(Math.cos(a) * Math.cos(b) * l + (R() - .5) * end, Math.sin(b) * l + j + (R() - .5) * end, Math.sin(a) * Math.cos(b) * l, 0); }
    } else {
      pad ||= Object.assign(document.createElement('canvas'), { width: 256, height: 256 }).getContext('2d', { willReadFrequently: true });
      const sum = def.reduce((a, l) => a + l[2], 0);
      def.forEach(([z, c, share, draw], i) => {
        pad.clearRect(0, 0, 256, 256); pad.lineWidth = 3; pad.lineCap = pad.lineJoin = 'round'; pad.strokeStyle = pad.fillStyle = '#fff'; draw(pad);
        const d = pad.getImageData(0, 0, 256, 256).data, on = []; for (let p = 0; p < 65536; p++) if (d[p * 4 + 3] > 120) on.push(p);
        const n = i === def.length - 1 ? N - k : Math.round(N * share / sum);
        for (let m = 0; m < n && on.length; m++) { const p = on[R() * on.length | 0], loose = R() < .07 ? .09 : .006; put(((p % 256) + R() - 128) / 128 + (R() - .5) * loose, (128 - (p / 256 | 0) - R()) / 128 + (R() - .5) * loose, z / 128 + (R() - .5) * loose, c); }
      });
      while (k < N) put((R() - .5) * 2, (R() - .5) * 2, (R() - .5), 2);
    }
    made.set(key, out); return out;
  }
  const VS = `attribute vec4 a,b;attribute float s;uniform float k,t,px,mini;uniform vec2 v,asp;varying vec3 c;varying float al;uniform vec3 pal[4];
  vec3 co(float i){return i<.5?pal[0]:i<1.5?pal[1]:i<2.5?pal[2]:pal[3];}
  void main(){float e=clamp(k*1.6-s*.6,0.,1.);e=e*e*(3.-2.*e);vec3 p=mix(a.xyz,b.xyz,e);
    float burst=sin(e*3.14159);p+=burst*.42*vec3(sin(s*91.),cos(s*57.),sin(s*133.));p+=.006*vec3(sin(t*1.7+s*40.),cos(t*1.4+s*70.),0.);
    float y=v.x,x=v.y;p=vec3(p.x*cos(y)+p.z*sin(y),p.y,-p.x*sin(y)+p.z*cos(y));p=vec3(p.x,p.y*cos(x)-p.z*sin(x),p.y*sin(x)+p.z*cos(x));
    float w=3.4-p.z;gl_Position=vec4(p.xy*asp*2.95/w,0.,1.);
    float big=step(.93,fract(s*77.7));gl_PointSize=px*(1.+big*1.3)*(3.4/w);c=mix(co(a.w),co(b.w),e);al=(.55+.45*sin(t*(1.+s*2.)+s*50.))*(.6+big*.4)*smoothstep(4.6,2.6,w);}`;
  const FS = 'precision mediump float;varying vec3 c;varying float al;void main(){float d=length(gl_PointCoord-.5);float g=smoothstep(.5,.0,d);vec3 o=min(c*al*(g*.55+pow(g,4.)*1.1),1.);gl_FragColor=vec4(o,max(o.r,max(o.g,o.b)));}';
  // Devices without 3D graphics get the same drawing as a still picture.
  function still(cv, name) {
    const g = cv.getContext('2d'); if (!g) { cv.hidden = true; return; } const N = cv.dataset.shared ? 2600 : 4200, d = points(name, N), Y = -.3, X = .26;
    const paint = () => { const w = cv.width = Math.max(2, cv.clientWidth * 1.5 | 0), h = cv.height = Math.max(2, cv.clientHeight * 1.5 | 0), m = Math.min(w, h) / 2; g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < N; i++) { const a = d[i * 4], b = d[i * 4 + 1], c = d[i * 4 + 2], x = a * Math.cos(Y) + c * Math.sin(Y), z0 = -a * Math.sin(Y) + c * Math.cos(Y), y = b * Math.cos(X) - z0 * Math.sin(X), z = b * Math.sin(X) + z0 * Math.cos(X), q = 2.95 / (3.4 - z), r = i % 14 ? 1.5 : 2.6; g.fillStyle = `rgba(${PALETTE[d[i * 4 + 3]].map(v => v * 255 | 0)},${.45 + (i * 7 % 10) / 20})`; g.fillRect(w / 2 + x * q * m, h / 2 - y * q * m, r, r); } };
    paint(); let W = cv.clientWidth; new ResizeObserver(() => { if (cv.clientWidth !== W) { W = cv.clientWidth; paint(); } }).observe(cv);
  }
  function cloud(cv) {
    const names = cv.dataset.cloud.split(','), mini = cv.classList.contains('mini'), N = mini ? 1300 : phone ? 3200 : 5200;
    const gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true }), p = gl && program(gl, VS, FS); if (!p) { if (!gl) still(cv, names[0]); else cv.hidden = true; return; }
    const A = n => gl.getAttribLocation(p, n), U = n => gl.getUniformLocation(p, n), u = Object.fromEntries(['k', 't', 'px', 'v', 'asp'].map(n => [n, U(n)]));
    gl.uniform3fv(U('pal[0]'), new Float32Array(PALETTE.flat())); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
    const buf = (name, size, data) => { const b = gl.createBuffer(), l = A(name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return b; };
    const dust = new Float32Array(N * 4).map((x, i) => i % 4 === 3 ? 2 : (Math.random() - .5) * 3.4), first = points(names[0], N), ba = buf('a', 4, dust), bb = buf('b', 4, first); buf('s', 1, new Float32Array(N).map(() => Math.random()));
    let k = calm ? 1 : 0, now = 0, to = first, w = 0, dpr = Math.min(devicePixelRatio || 1, 1.75), last = 0, rx = 0, ry = 0;
    const fit = () => { w = cv.clientWidth; const h = cv.clientHeight; cv.width = Math.max(2, w * dpr); cv.height = Math.max(2, h * dpr); gl.viewport(0, 0, cv.width, cv.height); const m = Math.min(w, h); gl.uniform2f(u.asp, m / w, m / h); gl.uniform1f(u.px, (phone ? Math.max(3.6, m / 88) : Math.max(2.6, m / (mini ? 58 : 140))) * dpr); };
    fit(); new ResizeObserver(() => { fit(); redraw(); }).observe(cv);
    const load = (b, d) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); };
    const item = { on: false, draw(t) {
      const dt = Math.min(.2, t - last || .016); last = t; if (k < 1) k = Math.min(1, k + dt / 1.05);
      rx += (mouse.x - rx) * .05; ry += (mouse.y - ry) * .05;
      gl.uniform1f(u.k, k); gl.uniform1f(u.t, t); gl.uniform2f(u.v, (calm ? -.3 : -.3 + Math.sin(t * .45) * .26) + rx * .7 + from(cv) * .6, .3 + Math.cos(t * .37) * .08 + ry * .4); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
    } };
    cv.show = i => { if (i === now || !names[i]) return; now = i; load(ba, to); to = points(names[i], N); load(bb, to); k = calm ? 1 : 0; redraw(); };
    add(cv, item);
  }
  // Service cards: one hidden WebGL canvas draws each visible card in turn and copies it over, which phones handle easily.
  function shared(list) {
    if (!list.length) return; const N = phone ? 1700 : 2600, src = document.createElement('canvas'), gl = src.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true }), p = gl && program(gl, VS, FS); if (!p) { list.forEach(cv => still(cv, cv.dataset.shared)); return; }
    const U = n => gl.getUniformLocation(p, n), u = Object.fromEntries(['k', 't', 'px', 'v', 'asp'].map(n => [n, U(n)])), at = Object.fromEntries(['a', 'b', 's'].map(n => [n, gl.getAttribLocation(p, n)])), dpr = Math.min(devicePixelRatio || 1, phone ? 2 : 1.6);
    gl.uniform3fv(U('pal[0]'), new Float32Array(PALETTE.flat())); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
    const make = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }, use = (n, b, size) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(at[n]); gl.vertexAttribPointer(at[n], size, gl.FLOAT, false, 0, 0); };
    const dust = make(new Float32Array(N * 4).map((x, i) => i % 4 === 3 ? 2 : (Math.random() - .5) * 3.4)); use('s', make(new Float32Array(N).map(() => Math.random())), 1);
    list.forEach((cv, i) => { const g = cv.getContext('2d'), tile = cv.closest('.tile'); let shape, w = 0, h = 0, k = calm ? 1 : 0, last = 0, near = 0, hot = false;
      const fit = () => { w = cv.width = Math.max(2, Math.round(cv.clientWidth * dpr)); h = cv.height = Math.max(2, Math.round(cv.clientHeight * dpr)); if (src.width < w) src.width = w; if (src.height < h) src.height = h; }; fit(); new ResizeObserver(() => { fit(); redraw(); }).observe(cv);
      tile.addEventListener('pointerenter', () => { hot = true; }); tile.addEventListener('pointerleave', () => { hot = false; });
      add(cv, { on: false, draw(t) {
        if (!calm && t - last < .03) return; const dt = Math.min(.2, t - last || .03); last = t; shape ||= make(points(cv.dataset.shared, N)); if (k < 1) k = Math.min(1, k + dt / 1.3); near += ((hot ? 1 : 0) - near) * .12;
        const s = Math.min(w, h); gl.viewport(0, src.height - h, w, h); gl.clear(gl.COLOR_BUFFER_BIT); use('a', dust, 4); use('b', shape, 4);
        gl.uniform1f(u.k, k); gl.uniform1f(u.t, t); gl.uniform1f(u.px, Math.max(phone ? 2.5 : 2.3, s / dpr / 105) * dpr); gl.uniform2f(u.asp, s / w * (1 + near * .1), s / h * (1 + near * .1)); gl.uniform2f(u.v, -.3 + (calm ? 0 : Math.sin(t * .5 + i * 1.3) * .3) + near * .35 + from(cv) * .72, .26 + (calm ? 0 : Math.cos(t * .4 + i) * .08));
        gl.drawArrays(gl.POINTS, 0, N); g.clearRect(0, 0, w, h); g.drawImage(src, 0, 0, w, h, 0, 0, w, h);
      } }); });
  }
  // Letters on the drawings use the site font, so they wait for it, but never for long.
  Promise.race([document.fonts?.load('600 30px "Inter Tight"'), new Promise(r => setTimeout(r, 1200))]).catch(() => {}).then(() => { $$('[data-cloud]').forEach(cloud); shared($$('[data-shared]')); dispatchEvent(new Event('clouds')); });

  /* ---------- falling stars behind the open dark sections ---------- */
  const sky = document.querySelector('.sky');
  if (sky) {
    const g = sky.getContext('2d'), stars = Array.from({ length: phone ? 46 : 90 }, () => ({ x: Math.random(), y: Math.random(), v: .01 + Math.random() ** 3 * .09, l: Math.random(), c: ['255,255,255', '120,200,255', '90,130,255', '160,140,255'][Math.random() * 4 | 0] }));
    let W, H, last = 0, sy = scrollY; const fit = () => { W = sky.width = innerWidth; H = sky.height = innerHeight; paint(0); };
    const paint = dt => { const moved = (scrollY - sy) / H; sy = scrollY; g.clearRect(0, 0, W, H); for (const s of stars) { s.y += s.v * dt - moved * (.12 + s.v * 5); if (s.y < -.08) s.y += 1.12; s.x -= s.v * dt * .22; if (s.y > 1.06) { s.y = -.05; s.x = Math.random() * 1.2; } const x = s.x * W, y = s.y * H, n = s.v * 420, a = .25 + s.l * .55; if (n > 9) { const q = g.createLinearGradient(x, y, x + n * .22, y - n); q.addColorStop(0, `rgba(${s.c},${a})`); q.addColorStop(1, `rgba(${s.c},0)`); g.strokeStyle = q; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + n * .22, y - n); g.stroke(); } g.fillStyle = `rgba(${s.c},${a})`; g.beginPath(); g.arc(x, y, .7 + s.l, 0, 7); g.fill(); } };
    addEventListener('resize', fit); fit();
    if (!calm) { const item = { on: false, draw(t) { if (t - last > .03) { paint(Math.min(.06, t - last)); last = t; } } }; items.add(item);
      const open = new Set(), see = new IntersectionObserver(l => { for (const e of l) e.isIntersecting ? open.add(e.target) : open.delete(e.target); item.on = open.size > 0; run(); }); $$('.clear,.marquee').forEach(x => see.observe(x)); }
  }
})();

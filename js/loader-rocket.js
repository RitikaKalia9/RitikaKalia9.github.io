/* Launch loader v2 — three.js r128 (same version as the portfolio)
   Glittery space-launch that ends by arriving in "my universe".
   Needs: <div id="loader"> markup + three.min.js loaded before this file. */
(function () {
    'use strict';

    /* Self-sufficient start-up: if the page forgot the #loader markup, the stylesheet, or three.js, add them here, so the loader shows
       regardless of how index.html is set up (and never silently vanishes because of load order). */
    function makeMarkup() {
        var d = document.createElement('div');
        d.id = 'loader'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite'); d.setAttribute('aria-label', 'Loading');
        d.innerHTML = '<canvas></canvas>' +
            '<div class="ld-top"><div class="ld-kicker">// Launch sequence</div><h2 class="ld-title">Entering my <em>universe</em></h2></div>' +
            '<div class="ld-bottom"><div class="ld-meta"><span class="ld-status">Igniting engines</span><span class="ld-pct">0%</span></div><div class="ld-bar"><i></i></div></div>';
        document.body.insertBefore(d, document.body.firstChild);
        return d;
    }
    function prepare() {
        var root = document.getElementById('loader') || makeMarkup();
        if (!document.querySelector('link[href*="loader.css"]')) {
            var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/loader.css'; document.head.appendChild(l);
        }
        document.documentElement.classList.add('is-loading');
        if (window.THREE) return start(root);
        var s = document.createElement('script');
        s.src = 'https://unpkg.com/three@0.128.0/build/three.min.js';
        s.onload = function () { start(root); };
        s.onerror = function () { document.documentElement.classList.remove('is-loading'); root.parentNode && root.parentNode.removeChild(root); };
        document.head.appendChild(s);
    }
    if (document.body) prepare(); else document.addEventListener('DOMContentLoaded', prepare, { once: true });

    function start(root) {
    var htmlEl = document.documentElement;
    htmlEl.classList.add('is-loading');

    function bail() {
        htmlEl.classList.remove('is-loading');
        root.parentNode && root.parentNode.removeChild(root);
    }
    if (!window.THREE) { bail(); return; }

    var canvas = root.querySelector('canvas');
    var elBar = root.querySelector('.ld-bar i');
    var elPct = root.querySelector('.ld-pct');
    var elStatus = root.querySelector('.ld-status');
    var elTop = root.querySelector('.ld-top');
    var elKicker = root.querySelector('.ld-kicker');
    var elTitle = root.querySelector('.ld-title');
    var flashEl = document.createElement('div');
    flashEl.className = 'ld-flash';
    root.appendChild(flashEl);

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var phone = window.matchMedia('(max-width: 768px)').matches;
    var MIN_MS = reduce ? 900 : phone ? 1500 : 3600;
    var EXIT_SPEED = phone ? 1.6 : 1;   // phones play the lift-off faster
    var VIEW_H = 10;
    var STATUS = ['Igniting engines', 'Fuelling the universe', 'Aligning orbits', 'Clear for launch', 'Lift-off'];

    var renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !phone });
    } catch (e) {
        window.addEventListener('load', function () {
            root.classList.add('ld-out');
            setTimeout(bail, 1000);
        });
        return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 2));

    var scene = new THREE.Scene();
    var camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.1, 100);
    camera.position.z = 20;

    /* ---------- helpers ---------- */
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function smooth(a, b, x) { var t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
    function mat(color, opacity, blend) {
        return new THREE.MeshBasicMaterial({
            color: color, transparent: true, opacity: opacity == null ? 1 : opacity,
            depthTest: false, depthWrite: false, blending: blend || THREE.NormalBlending
        });
    }
    /* NB: never put renderOrder on a Group — three r128 treats it as a group-order that outranks every child's own order */
    function setOrder(obj, n) { obj.traverse(function (c) { if (!c.isGroup) c.renderOrder = n; }); return obj; }
    function poly(pts, color) {
        var s = new THREE.Shape();
        s.moveTo(pts[0][0], pts[0][1]);
        for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
        s.closePath();
        return new THREE.Mesh(new THREE.ShapeGeometry(s), mat(color));
    }
    function rect(x, y, w, h, color) { return poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color); }
    function pod(w, yb, yt, nose, color, k) {
        var s = new THREE.Shape(), h = w / 2;
        k = k == null ? 0.9 : k;
        s.moveTo(-h, yb); s.lineTo(h, yb); s.lineTo(h, yt);
        s.quadraticCurveTo(h * k, yt + nose * 0.75, 0, yt + nose);
        s.quadraticCurveTo(-h * k, yt + nose * 0.75, -h, yt);
        s.closePath();
        return new THREE.Mesh(new THREE.ShapeGeometry(s), mat(color));
    }
    function glowTexture() {
        var c = document.createElement('canvas'); c.width = c.height = 128;
        var g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(0.35, 'rgba(255,255,255,.35)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    }
    function glowMesh(size, color, opacity) {
        return new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({
            map: glowTex, color: color, transparent: true, opacity: opacity,
            depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending
        }));
    }
    var circleGeo = new THREE.CircleGeometry(1, 48);
    var glowTex = glowTexture();

    /* shaded, billowy cloud textures (grey-scale, tinted by each material's colour) */
    function puffTexture() {
        var N = phone ? 160 : 256, c = document.createElement('canvas'); c.width = c.height = N;
        var g = c.getContext('2d'), img = g.createImageData(N, N), H = new Float32Array(N * N), B = [], x, y, i, k;
        var grid = []; for (i = 0; i < 1024; i++) grid[i] = Math.random();
        function nz(a, b) {
            var xi = Math.floor(a), yi = Math.floor(b), u = a - xi, v = b - yi;
            function at(p, q) { return grid[((p & 31) << 5) | (q & 31)]; }
            u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
            return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
        }
        function fbm(a, b) { return nz(a, b) * .57 + nz(a * 2.1, b * 2.1) * .29 + nz(a * 4.3, b * 4.3) * .14; }
        for (i = 0; i < 30; i++) {
            var an = rnd(0, 6.28), d = Math.sqrt(Math.random()) * .24;
            B.push([.5 + Math.cos(an) * d, .5 + Math.sin(an) * d * .8, rnd(.08, .18)]);
        }
        for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
            var px = x / N + (fbm(x / N * 10, y / N * 10) - .5) * .1, py = y / N + (fbm(x / N * 10 + 7, y / N * 10) - .5) * .1, h = 0;
            for (k = 0; k < B.length; k++) {
                var q = B[k][2] * B[k][2] - (px - B[k][0]) * (px - B[k][0]) - (py - B[k][1]) * (py - B[k][1]);
                if (q > h) h = q;
            }
            H[y * N + x] = h > 0 ? Math.max(0, Math.sqrt(h) + (fbm(x / N * 22, y / N * 22) - .5) * .05) : 0;
        }
        for (y = 1; y < N - 1; y++) for (x = 1; x < N - 1; x++) {
            i = y * N + x; if (!H[i]) continue;
            var nx = (H[i - 1] - H[i + 1]) * N * .5, ny = (H[i - N] - H[i + N]) * N * .5;
            var lit = Math.max(0, (ny * .8 - nx * .2 + .55) / Math.sqrt(nx * nx + ny * ny + 1));
            var v = Math.min(255, 105 + lit * 160);
            img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
            img.data[i * 4 + 3] = Math.min(1, H[i] / .09) * 255;
        }
        g.putImageData(img, 0, 0);
        return new THREE.CanvasTexture(c);
    }
    var puffs = [puffTexture(), puffTexture(), puffTexture()];
    var puffGeo = new THREE.PlaneGeometry(2.8, 2.8);
    function puffMat(color, opacity) {
        var m = mat(color, opacity);
        m.map = puffs[Math.random() * 3 | 0];
        return m;
    }

    /* portfolio starlight palette: white, lavender, cyan, pink (same as pip-warp) */
    var PAL = [0xffffff, 0xffffff, 0xe7d6ff, 0xd1a3ff, 0x9fe6ff, 0x22d3ee, 0xff9fd0, 0xc9a0ff];

    /* ---------- sky + nebula ---------- */
    var bgMat = new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false,
        uniforms: { uSpace: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: [
            'varying vec2 vUv; uniform float uSpace; uniform float uTime; uniform float uAspect;',
            'float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
            'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);',
            '  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x), f.y); }',
            'float fbm(vec2 p){ float v=0.; float a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }',
            'void main(){',
            '  float y = vUv.y;',
            '  vec3 c0 = vec3(0.941,0.627,0.502);',  // warm horizon
            '  vec3 c1 = vec3(0.85,0.35,0.52);',  // rose
            '  vec3 c2 = vec3(0.48,0.20,0.62);',  // purple
            '  vec3 c3 = vec3(0.17,0.07,0.36);',  // violet
            '  vec3 c4 = vec3(0.05,0.02,0.14);',
            '  vec3 c5 = vec3(0.016,0.008,0.04);', // portfolio #04020a
            '  vec3 col = mix(c0, c1, smoothstep(0.0,0.2,y));',
            '  col = mix(col, c2, smoothstep(0.15,0.42,y));',
            '  col = mix(col, c3, smoothstep(0.38,0.65,y));',
            '  col = mix(col, c4, smoothstep(0.6,0.85,y));',
            '  col = mix(col, c5, smoothstep(0.82,1.0,y));',
            '  vec3 sp = mix(c4, c5, smoothstep(0.0,1.0,y));',
            '  col = mix(col, sp, uSpace);',
            '  vec2 q = vec2(vUv.x*uAspect, vUv.y)*2.2 + vec2(uTime*.01, -uTime*.015*(1.+uSpace*8.));',
            '  float n  = fbm(q + fbm(q*1.3+3.));',
            '  float n2 = fbm(q*1.7-7.);',
            '  float mask = smoothstep(.35,.9,y)*.55 + uSpace*.6;',
            '  vec3 neb = mix(vec3(.43,.25,.84), vec3(.12,.65,.72), smoothstep(.35,.75,n2));',
            '  neb += vec3(.69,.18,.66) * pow(n2,3.) * .6;',
            '  col += neb * pow(n,2.2) * mask * .9;',
            '  gl_FragColor = vec4(col,1.);',
            '}'
        ].join('\n')
    });
    var bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), bgMat);
    bg.renderOrder = 0;
    scene.add(bg);

    /* ---------- sparkles (4-point glitter stars) ---------- */
    var SPARK_FRAG = [
        'varying vec3 vC; varying float vA; varying float vRot;',
        'void main(){',
        '  vec2 p = gl_PointCoord-.5;',
        '  float s=sin(vRot), c=cos(vRot);',
        '  p = vec2(c*p.x - s*p.y, s*p.x + c*p.y);',
        '  float ax=abs(p.x), ay=abs(p.y);',
        '  float bx = smoothstep(.5,0.,ax)*smoothstep(.05,0.,ay);',
        '  float by = smoothstep(.5,0.,ay)*smoothstep(.05,0.,ax);',
        '  float core = smoothstep(.2,0.,length(p));',
        '  float a = clamp(max(max(bx,by)*1.25, core),0.,1.);',
        '  gl_FragColor = vec4(mix(vC, vec3(1.), core*.7), a*vA);',
        '}'
    ].join('\n');
    var sparkleMats = [];
    function sparkle(o) {
        var n = o.n, pos = new Float32Array(n * 3), size = new Float32Array(n),
            ph = new Float32Array(n), sd = new Float32Array(n), col = new Float32Array(n * 3), tmp = new THREE.Color();
        for (var i = 0; i < n; i++) {
            var p = o.gen();
            pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = 0;
            size[i] = rnd(o.size[0], o.size[1]);
            ph[i] = Math.random();
            sd[i] = rnd(o.speed[0], o.speed[1]);
            tmp.setHex(PAL[(Math.random() * PAL.length) | 0]);
            col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
        }
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
        geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
        geo.setAttribute('aSpeed', new THREE.BufferAttribute(sd, 1));
        geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
        var m = new THREE.ShaderMaterial({
            transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
            uniforms: {
                uTime: { value: 0 }, uPR: { value: 1 }, uBoost: { value: 0 },
                uYFade: { value: new THREE.Vector2(o.fade[0], o.fade[1]) }
            },
            vertexShader: [
                'attribute float aSize; attribute float aPhase; attribute float aSpeed; attribute vec3 aColor;',
                'uniform float uTime; uniform float uPR; uniform float uBoost; uniform vec2 uYFade;',
                'varying vec3 vC; varying float vA; varying float vRot;',
                'void main(){',
                '  gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);',
                '  float tw = .5+.5*sin(uTime*aSpeed+aPhase*6.2831);',
                '  tw = pow(tw,3.);',
                '  float fade = smoothstep(uYFade.x,uYFade.y,position.y);',
                '  vA = (.15+.85*tw)*fade*(1.+uBoost*.6);',
                '  vC = aColor;',
                '  vRot = aPhase*6.2831 + uTime*.35;',
                '  gl_PointSize = aSize*uPR*(.45+.75*tw);',
                '}'
            ].join('\n'),
            fragmentShader: SPARK_FRAG
        });
        sparkleMats.push(m);
        var pts = new THREE.Points(geo, m);
        pts.renderOrder = o.order;
        return pts;
    }

    // distant stars
    scene.add(sparkle({
        n: 240, size: [1.5, 5], speed: [1, 3], order: 1, fade: [-0.5, 3.4],
        gen: function () { return [rnd(-14, 14), rnd(-1, 5.3)]; }
    }));
    // big glitter across the sky
    scene.add(sparkle({
        n: 90, size: [9, 26], speed: [.8, 2.2], order: 90, fade: [-2.5, 0.5],
        gen: function () { return [rnd(-12, 12), rnd(-2.5, 5.2)]; }
    }));

    /* ---------- moon + planets (same cast as the portfolio universe) ---------- */
    var moonGroup = new THREE.Group();
    var moonGlow = glowMesh(7, 0xb58cf0, 0.5); moonGlow.renderOrder = 2;
    var moon = new THREE.Mesh(circleGeo, mat(0xf1e8ff)); moon.scale.set(1.3, 1.3, 1); moon.renderOrder = 3;
    var mc1 = new THREE.Mesh(circleGeo, mat(0xd0c0ea, 0.6)); mc1.scale.set(.26, .26, 1); mc1.position.set(-.45, .35, 0); mc1.renderOrder = 4;
    var mc2 = new THREE.Mesh(circleGeo, mat(0xd0c0ea, 0.6)); mc2.scale.set(.16, .16, 1); mc2.position.set(.4, -.25, 0); mc2.renderOrder = 4;
    moonGroup.add(moonGlow, moon, mc1, mc2);
    scene.add(moonGroup);

    // ringed gas giant
    var ringed = new THREE.Group();
    var pl = new THREE.Mesh(circleGeo, mat(0x3d6fd1)); pl.renderOrder = 6;
    var band1 = new THREE.Mesh(circleGeo, mat(0x2d54a8)); band1.scale.set(.9, .12, 1); band1.position.y = .25; band1.renderOrder = 7;
    var band2 = new THREE.Mesh(circleGeo, mat(0x7fb4ff)); band2.scale.set(.93, .09, 1); band2.position.y = -.2; band2.renderOrder = 7;
    var shine = new THREE.Mesh(circleGeo, mat(0x9fd0ff, 0.35)); shine.scale.set(.5, .5, 1); shine.position.set(-.3, .35, 0); shine.renderOrder = 7;
    var ringTilt = new THREE.Group(); ringTilt.rotation.z = -.4;
    function ringHalf(theta0, order) {
        var m = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.95, 64, 1, theta0, Math.PI), mat(0xcfe3ff, 0.8));
        m.scale.set(1, .28, 1); m.renderOrder = order; return m;
    }
    ringTilt.add(ringHalf(0, 5), ringHalf(Math.PI, 8));
    var ringedGlow = glowMesh(7, 0x4fb8ff, .4); ringedGlow.renderOrder = 4;
    ringed.add(ringedGlow, pl, band1, band2, shine, ringTilt);
    scene.add(ringed);

    // teal planet
    var teal = new THREE.Group();
    var tGlow = glowMesh(2.4, 0x2de2ff, .6); tGlow.renderOrder = 5;
    var tp = new THREE.Mesh(circleGeo, mat(0x2dd4bf)); tp.renderOrder = 6;
    var tp2 = new THREE.Mesh(circleGeo, mat(0x1b8fa8, 0.7)); tp2.scale.set(.85, .85, 1); tp2.position.set(.18, -.12, 0); tp2.renderOrder = 7;
    var tp3 = new THREE.Mesh(circleGeo, mat(0xa8fff0, 0.5)); tp3.scale.set(.45, .45, 1); tp3.position.set(-.3, .32, 0); tp3.renderOrder = 8;
    teal.add(tGlow, tp, tp2, tp3);
    scene.add(teal);

    // small amber planet (the site's warm world)
    var amber = new THREE.Group();
    var aGlow = glowMesh(2.4, 0xf0a080, .5); aGlow.renderOrder = 5;
    var ap = new THREE.Mesh(circleGeo, mat(0xd9822b)); ap.renderOrder = 6;
    var ap2 = new THREE.Mesh(circleGeo, mat(0xfbbf24, 0.55)); ap2.scale.set(.5, .5, 1); ap2.position.set(-.3, .3, 0); ap2.renderOrder = 7;
    amber.add(aGlow, ap, ap2);
    scene.add(amber);

    // moonlet orbiting the gas giant
    var moonlet = new THREE.Mesh(circleGeo, mat(0xd7def0));
    moonlet.scale.set(.13, .13, 1);
    scene.add(moonlet);

    /* ---------- shooting stars ---------- */
    var meteors = [];
    for (var mi = 0; mi < 3; mi++) {
        var mm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
            transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
            uniforms: { uAlpha: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) } },
            vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: [
                'varying vec2 vUv; uniform float uAlpha; uniform vec3 uTint;',
                'void main(){',
                '  float e = 1.-abs(vUv.y-.5)*2.;',
                '  float a = pow(vUv.x,2.5)*pow(e,1.5)*uAlpha;',
                '  vec3 c = mix(uTint*.8, vec3(1.), pow(vUv.x,6.));',
                '  gl_FragColor = vec4(c,a);',
                '}'
            ].join('\n')
        }));
        mm.renderOrder = 9; mm.visible = false;
        mm.userData = { life: 0, max: 1, dx: 0, dy: 0, speed: 0, active: false, wait: rnd(.6, 2.4) + mi * .9 };
        scene.add(mm); meteors.push(mm);
    }
    function spawnMeteor(m) {
        var u = m.userData, ang = rnd(2.55, 2.75); // pointing down-left
        u.dx = Math.cos(ang); u.dy = Math.sin(ang);
        u.speed = rnd(8, 12); u.max = rnd(.7, 1.1); u.life = 0; u.active = true;
        m.position.set(rnd(-1, 7), rnd(2.6, 5.4), 0);
        m.rotation.z = ang;
        m.scale.set(rnd(1.8, 2.8), .045, 1);
        var tints = [[1, 1, 1], [.75, .85, 1], [1, .88, .72]], tt = tints[(Math.random() * 3) | 0];
        m.material.uniforms.uTint.value.set(tt[0], tt[1], tt[2]);
        m.visible = true;
    }

    /* ---------- warp streaks (appear on arrival) ---------- */
    var warp = [], WARP_N = 70;
    for (var wi = 0; wi < WARP_N; wi++) {
        var wm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(PAL[(Math.random() * PAL.length) | 0], 0, THREE.AdditiveBlending));
        wm.renderOrder = 9; wm.visible = false;
        wm.userData = { speed: rnd(14, 34), len: rnd(.8, 3), a: rnd(.25, .8) };
        wm.position.set(rnd(-12, 12), rnd(-6, 6), 0);
        wm.scale.set(rnd(.012, .035), wm.userData.len, 1);
        scene.add(wm); warp.push(wm);
    }

    /* ---------- drifting clouds (parallax) ---------- */
    /* Clouds are built from overlapping circles plus a rectangular base. With plain alpha blending the overlaps stack up when the clouds fade out
       and the hidden rectangles show through. So cloud materials test+write depth with a strict LESS test: every pixel of a layer is drawn once.
       Layers sit at increasing z (back to front) so nearer layers still draw over farther ones. */
    function cloudMat(color) {
        var m = mat(color);
        m.depthTest = true; m.depthWrite = true; m.depthFunc = THREE.LessDepth;
        return m;
    }
    function cloud(size, color) {
        var g = new THREE.Group();
        var defs = [[-1.1, 0, .7], [-.45, .38, .95], [.35, .32, 1.0], [1.05, 0, .7], [0, -.05, .8]];
        defs.forEach(function (d) {
            var m = new THREE.Mesh(puffGeo, puffMat(color, .92));
            m.position.set(d[0] * size, d[1] * size, 0);
            m.scale.set(d[2] * size, d[2] * size, 1);
            g.add(m);
        });
        return g;
    }
    var layers = [
        { n: 6, size: 1.9, color: 0xf2b5c4, speed: 0.22, order: 10, z: 0 },
        { n: 6, size: 1.45, color: 0xd889c0, speed: 0.5, order: 20, z: 0.5 },
        { n: 5, size: 1.15, color: 0xa867c4, speed: 0.95, order: 30, z: 1 }
    ];
    var clouds = [];
    layers.forEach(function (L) {
        for (var i = 0; i < L.n; i++) {
            var c = cloud(L.size * rnd(.8, 1.2), L.color);
            c.position.set(rnd(-11, 11), rnd(-6.5, 7), L.z);
            setOrder(c, L.order);
            c.userData.speed = L.speed * rnd(.85, 1.15);
            scene.add(c); clouds.push(c);
        }
    });

    /* ---------- rocket ---------- */
    var rocket = new THREE.Group();
    var rc = 60;
    function part(m) { m.renderOrder = rc++; rocket.add(m); return m; }
    function mirrorPoly(pts, color) {
        part(poly(pts, color));
        part(poly(pts.map(function (p) { return [-p[0], p[1]]; }), color));
    }

    part(pod(.64, -1.4, 1.1, 1.25, 0xe4622b, .55));
    part(rect(-.2, -1.3, .09, 2.5, 0xf2814a));
    part(rect(.14, -1.4, .18, 2.4, 0xc24c1e));

    [-1, 1].forEach(function (s) {
        var x = s * .8;
        part(rect(x - .15, -1.5, .3, 2.4, 0xeef0f8));
        part(poly([[x - .15, .9], [x + .15, .9], [x, 1.62]], 0x9fa5bd));
        part(rect(x + (s > 0 ? .02 : .06) - .01, -1.5, .1, 2.4, 0xcfd3e6));
        [.55, .27, -.85].forEach(function (y) { part(rect(x - .15, y, .3, .06, 0x2b2748)); });
        part(rect(x - .15, -.2, .3, .04, 0x22d3ee));
        part(rect(x - .12, -1.72, .24, .24, 0x8d93ad));
        part(rect(x - .12, -1.62, .24, .035, 0x5a5878));
        part(rect(x - .12, -1.52, .24, .035, 0x5a5878));
        part(rect(x - .09, -1.82, .18, .12, 0x3b3858));
    });

    part(pod(.58, -1.5, .7, .75, 0xf4f5fb, .9));
    part(poly([[.08, -1.5], [.29, -1.5], [.29, .7], [.21, 1.0], [.08, 1.18]], 0xcfd3e6));
    part(poly([[-.2, .6], [.2, .6], [.13, .82], [-.13, .82]], 0x1c1a3a));
    part(rect(-.2, .6, .4, .03, 0x22d3ee));
    part(rect(-.29, -.5, .58, .04, 0x22d3ee));
    part(rect(-.29, -.58, .58, .02, 0x9fa5bd));

    mirrorPoly([[.26, -.1], [1.38, -1.5], [1.38, -1.64], [.26, -1.64]], 0x8d93ad);
    mirrorPoly([[.26, -.1], [1.38, -1.5], [1.2, -1.5], [.26, -.45]], 0xaab0c8);

    [-.17, 0, .17].forEach(function (x) { part(rect(x - .07, -1.78, .14, .2, 0x4a4766)); });

    // glitter all over the hull
    rocket.add(sparkle({
        n: 80, size: [6, 15], speed: [2, 5.5], order: 98, fade: [-100, -99],
        gen: function () {
            var r = Math.random();
            if (r < .4) return [rnd(-.3, .3), rnd(-1.4, 1.7)];
            if (r < .7) return [(Math.random() < .5 ? -1 : 1) * .8 + rnd(-.14, .14), rnd(-1.4, 1.3)];
            var x = rnd(.3, 1.3), top = -.1 - (x - .26) * 1.25;
            return [(Math.random() < .5 ? -1 : 1) * x, rnd(-1.6, Math.max(-1.55, top))];
        }
    }));

    rocket.position.set(0, 0.1, 0);
    scene.add(rocket);

    /* ---------- flames + glow ---------- */
    var flames = [];
    var flameGeo = new THREE.PlaneGeometry(2, 1); flameGeo.translate(0, -.5, 0);
    var flameTex = (function () {
        var c = document.createElement('canvas'); c.width = 64; c.height = 256;
        var g = c.getContext('2d');
        g.translate(32, 50); g.scale(1, 6.4);
        var gr = g.createRadialGradient(0, 0, 0, 0, 0, 32);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(-32, -8, 64, 40);
        return new THREE.CanvasTexture(c);
    })();
    function flame(x, y, w, len, order) {
        var g = new THREE.Group();
        [[2.8, 1.15, 0xff5a2a], [1.7, .85, 0xffb347], [.9, .55, 0xfff6e0]].forEach(function (f, i) {
            var m = new THREE.Mesh(flameGeo, mat(f[2], 1, THREE.AdditiveBlending));
            m.material.map = flameTex;
            m.scale.set(w * f[0], f[1], 1); m.position.y = .12; m.renderOrder = order + i;
            g.add(m);
        });
        g.position.set(x, y, 0);
        g.userData = { len: len, ph: Math.random() * 6 };
        rocket.add(g); flames.push(g);
    }
    flame(-.17, -1.98, .07, 1.3, 50); flame(0, -1.98, .08, 1.5, 50); flame(.17, -1.98, .07, 1.3, 50);
    flame(-.8, -1.82, .1, 1.35, 50); flame(.8, -1.82, .1, 1.35, 50);

    var engineGlow = glowMesh(6, 0xff9a55, 0.7);
    engineGlow.renderOrder = 48;
    engineGlow.position.set(0, -2.3, 0);
    rocket.add(engineGlow);

    /* ---------- exhaust smoke ---------- */
    var smoke = [], SMOKE_N = 100;
    for (var si = 0; si < SMOKE_N; si++) {
        var sm = new THREE.Mesh(puffGeo, puffMat(0xffc58a, 0));
        sm.renderOrder = 55; sm.visible = false;
        sm.userData = { age: 0, max: 1, vx: 0, vy: 0, s0: .3, s1: 1.5, alive: false };
        scene.add(sm); smoke.push(sm);
    }
    var cS0 = new THREE.Color(0xffc58a), cS1 = new THREE.Color(0x9a4a82);
    var emitAcc = 0;
    function emit() {
        for (var i = 0; i < smoke.length; i++) {
            var p = smoke[i];
            if (!p.userData.alive) {
                var u = p.userData, sc = rocket.scale.y;
                u.alive = true; u.age = 0; u.max = rnd(1.5, 2.5);
                var side = Math.random() < .5 ? -1 : 1;
                u.vx = side * rnd(.3, 2.2); u.vy = -rnd(.4, 1.6);
                u.s0 = rnd(.25, .45); u.s1 = rnd(1.2, 2.1);
                p.position.set(rocket.position.x + rnd(-.7, .7) * sc, rocket.position.y - 2.0 * sc, 0);
                p.visible = true;
                return;
            }
        }
    }

    /* ---------- glitter trail from the engines ---------- */
    var TR = 170;
    var trPos = new Float32Array(TR * 3), trSize = new Float32Array(TR), trAlpha = new Float32Array(TR), trCol = new Float32Array(TR * 3);
    var trData = [];
    for (var ti = 0; ti < TR; ti++) trData.push({ alive: false, age: 0, life: 1, vx: 0, vy: 0, s: 8 });
    var trGeo = new THREE.BufferGeometry();
    var trA = [
        new THREE.BufferAttribute(trPos, 3), new THREE.BufferAttribute(trSize, 1),
        new THREE.BufferAttribute(trAlpha, 1), new THREE.BufferAttribute(trCol, 3)
    ];
    trA.forEach(function (a) { a.setUsage(THREE.DynamicDrawUsage); });
    trGeo.setAttribute('position', trA[0]);
    trGeo.setAttribute('aSize', trA[1]);
    trGeo.setAttribute('aAlpha', trA[2]);
    trGeo.setAttribute('aColor', trA[3]);
    var trMat = new THREE.ShaderMaterial({
        transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uPR: { value: 1 } },
        vertexShader: [
            'attribute float aSize; attribute float aAlpha; attribute vec3 aColor;',
            'uniform float uTime; uniform float uPR;',
            'varying vec3 vC; varying float vA; varying float vRot;',
            'void main(){',
            '  gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);',
            '  vC = aColor; vA = aAlpha; vRot = uTime*.6 + position.x*9.;',
            '  gl_PointSize = aSize*uPR;',
            '}'
        ].join('\n'),
        fragmentShader: SPARK_FRAG
    });
    var trail = new THREE.Points(trGeo, trMat);
    trail.frustumCulled = false;
    trail.renderOrder = 56;
    scene.add(trail);
    var trAcc = 0, trTmp = new THREE.Color();
    function emitTrail() {
        for (var i = 0; i < TR; i++) {
            var d = trData[i];
            if (!d.alive) {
                var sc = rocket.scale.y;
                d.alive = true; d.age = 0; d.life = rnd(.8, 1.8);
                d.vx = rnd(-1.2, 1.2); d.vy = -rnd(.8, 2.6); d.s = rnd(6, 16);
                trPos[i * 3] = rocket.position.x + rnd(-.5, .5) * sc;
                trPos[i * 3 + 1] = rocket.position.y - 1.95 * sc;
                trTmp.setHex(PAL[(Math.random() * PAL.length) | 0]);
                trCol[i * 3] = trTmp.r; trCol[i * 3 + 1] = trTmp.g; trCol[i * 3 + 2] = trTmp.b;
                return;
            }
        }
    }

    /* ---------- cloud banks (foreground) ---------- */
    function bank(color, baseY, rMin, rMax, n, order) {
        var g = new THREE.Group();
        function base(x) { return baseY + 1.9 * smooth(1.0, 5.2, Math.abs(x)); }
        for (var i = 0; i < n; i++) {
            var x = -14 + 28 * i / (n - 1) + rnd(-.3, .3);
            var r = rnd(rMin, rMax), y = base(x) + rnd(-.3, .3);
            var m = new THREE.Mesh(puffGeo, puffMat(color));
            m.position.set(x, y, 0); m.scale.set(r, r, 1);
            m.userData = { r: r, ph: rnd(0, 6.28), ox: x };
            g.add(m);
        }
        g.add(rect(-15, -9, 30, 9 + baseY - .5, color));
        g.userData.circles = g.children.slice(0, n);
        setOrder(g, order);
        scene.add(g);
        return g;
    }
    var bankBack = bank(0x7a3f9e, -3.6, .9, 1.5, 22, 100);
    var bankMid = bank(0x4d2278, -4.0, .9, 1.5, 24, 110);
    var bankFront = bank(0x2b1050, -4.5, .9, 1.4, 26, 120);
    var banks = [bankBack, bankMid, bankFront];
    // shimmer sitting on the cloud banks (moves with them)
    bankMid.add(sparkle({
        n: 70, size: [5, 12], speed: [1.2, 3.2], order: 130, fade: [-100, -99],
        gen: function () { return [rnd(-12, 12), rnd(-4.4, -1.6)]; }
    }));

    /* ---------- sizing ---------- */
    var halfW = 5, aspect = 1, rocketBase = 1;
    function resize() {
        var w = window.innerWidth, h = window.innerHeight;
        renderer.setSize(w, h, false);
        aspect = w / h; halfW = VIEW_H * aspect / 2;
        camera.left = -halfW; camera.right = halfW; camera.top = VIEW_H / 2; camera.bottom = -VIEW_H / 2;
        camera.updateProjectionMatrix();
        bg.scale.set(halfW * 2.1, VIEW_H * 1.05, 1);
        bgMat.uniforms.uAspect.value = aspect;
        rocketBase = Math.min(1.05, (halfW * 2) / 5.4);
        var pr = renderer.getPixelRatio();
        sparkleMats.forEach(function (m) { m.uniforms.uPR.value = pr; });
        trMat.uniforms.uPR.value = pr;
        ringed.visible = aspect > .8;
        teal.visible = halfW > 4.8;
        amber.visible = halfW > 5.8;
    }
    window.addEventListener('resize', resize);
    resize();

    /* ---------- loop ---------- */
    var t0 = performance.now(), last = t0;
    var progress = 0, loaded = document.readyState === 'complete';
    var exiting = false, exitT = 0, raf = 0, done = false, swapped = false, bankY = 0;
    window.addEventListener('load', function () { loaded = true; });

    function finish() {
        if (done) return; done = true;
        cancelAnimationFrame(raf);
        window.removeEventListener('resize', resize);
        scene.traverse(function (o) {
            if (o.geometry) o.geometry.dispose();
            if (o.material) o.material.dispose();
        });
        renderer.dispose();
        htmlEl.classList.remove('is-loading');
        root.parentNode && root.parentNode.removeChild(root);
        window.dispatchEvent(new CustomEvent('loader:done'));
    }

    function frame(now) {
        raf = requestAnimationFrame(frame);
        var dt = Math.min(.05, (now - last) / 1000); last = now;
        var t = (now - t0) / 1000;

        /* progress */
        if (!exiting) {
            var el = now - t0;
            var target = Math.min(92, el / MIN_MS * 92);
            if (loaded && el >= MIN_MS) target = 100;
            progress += (target - progress) * Math.min(1, dt * 5);
            if (target === 100 && progress > 99.4) {
                progress = 100; exiting = true;
                root.classList.add('ld-exit');
            }
            elBar.style.transform = 'scaleX(' + (progress / 100) + ')';
            elPct.textContent = Math.round(progress) + '%';
            var si = progress >= 100 ? 4 : Math.min(3, Math.floor(progress / 26));
            if (elStatus.textContent !== STATUS[si]) elStatus.textContent = STATUS[si];
        } else {
            exitT += dt * EXIT_SPEED;
            elStatus.textContent = STATUS[4];
            elBar.style.transform = 'scaleX(1)';
            if (!swapped && exitT > .25) {
                swapped = true;
                elTop.classList.add('ld-fade');
                setTimeout(function () {
                    elKicker.textContent = '// Orbit reached';
                    elTitle.innerHTML = 'Welcome to my <em>universe</em>';
                    elTop.classList.remove('ld-fade');
                }, 450);
            }
        }

        /* rocket */
        var shake = exiting ? .03 : (.01 + progress * .00018);
        var rs = rocketBase;
        if (!exiting) {
            rocket.position.x = (Math.random() - .5) * shake;
            rocket.position.y = .1 + Math.sin(t * 2.2) * .05 + (Math.random() - .5) * shake * .6;
        } else {
            // fly up, shrinking into the distance, until it reaches the universe
            var p = Math.min(1, exitT / 2.7);
            rocket.position.x = (Math.random() - .5) * shake * (1 - p);
            rocket.position.y = .1 + 3.7 * Math.pow(p, 1.7);
            rs = rocketBase * (1 - .86 * smooth(.25, 2.7, exitT));
            if (exitT > 2.7 && rocket.visible) rocket.visible = false;
        }
        rocket.scale.setScalar(rs);

        /* flames */
        var boost = exiting ? 1.7 : 1;
        flames.forEach(function (f) {
            var k = 1 + .22 * Math.sin(t * 38 + f.userData.ph) + .1 * Math.sin(t * 61 + f.userData.ph * 2);
            f.scale.set(1 + .1 * Math.sin(t * 50 + f.userData.ph), f.userData.len * k * boost, 1);
        });
        engineGlow.material.opacity = .55 + .12 * Math.sin(t * 30) + (exiting ? .2 : 0);

        /* clouds scroll down (feels like ascending) */
        var speedMul = (1 + progress / 100 * .9) * (exiting ? 1 + exitT * 7 : 1);
        var skyFade = 1 - smooth(.2, 1.9, exitT);
        clouds.forEach(function (c) {
            if (exiting) c.children.forEach(function (ch) { ch.material.opacity = skyFade; });
            c.position.y -= c.userData.speed * speedMul * dt;
            if (c.position.y < -7.8) { c.position.y += 15.5; c.position.x = rnd(-11, 11); }
        });

        /* banks sink away once we're off */
        if (exiting) {
            bankY += dt * (.8 + exitT * 2.6);
            banks.forEach(function (b) { b.position.y = -bankY; });
        }

        /* smoke */
        if (rocket.visible) {
            emitAcc += dt * (exiting ? 90 : 48);
            while (emitAcc > 1) { emit(); emitAcc -= 1; }
        }
        smoke.forEach(function (p) {
            var u = p.userData; if (!u.alive) return;
            u.age += dt;
            var k = u.age / u.max;
            if (k >= 1) { u.alive = false; p.visible = false; return; }
            u.vx *= .985;
            p.position.x += u.vx * dt;
            p.position.y += u.vy * dt;
            var e = 1 - Math.pow(1 - k, 2);
            var s = u.s0 + (u.s1 - u.s0) * e;
            p.scale.set(s, s, 1);
            p.material.color.copy(cS0).lerp(cS1, Math.min(1, k * 1.2));
            p.material.opacity = (1 - k) * .88 * Math.min(1, k * 9) * skyFade;
        });

        /* glitter trail */
        if (rocket.visible) {
            trAcc += dt * (exiting ? 150 : 75);
            while (trAcc > 1) { emitTrail(); trAcc -= 1; }
        }
        for (var ti2 = 0; ti2 < TR; ti2++) {
            var d = trData[ti2];
            if (!d.alive) { trAlpha[ti2] = 0; trSize[ti2] = 0; continue; }
            d.age += dt;
            var kk = d.age / d.life;
            if (kk >= 1) { d.alive = false; trAlpha[ti2] = 0; trSize[ti2] = 0; continue; }
            d.vx *= .99;
            trPos[ti2 * 3] += d.vx * dt;
            trPos[ti2 * 3 + 1] += d.vy * dt;
            trAlpha[ti2] = (1 - kk) * (.45 + .55 * Math.abs(Math.sin(d.age * 16 + ti2)));
            trSize[ti2] = d.s * (1 - kk * .5);
        }
        trA.forEach(function (a) { a.needsUpdate = true; });

        /* banks billow gently */
        banks.forEach(function (b, bi) {
            b.userData.circles.forEach(function (c) {
                var u = c.userData;
                var s = u.r * (1 + .05 * Math.sin(t * (.9 + bi * .25) + u.ph));
                c.scale.set(s, s, 1);
            });
        });

        /* sky, nebula, planets */
        var space = smooth(.1, 2.2, exitT);
        bgMat.uniforms.uSpace.value = space;
        bgMat.uniforms.uTime.value = t;
        var skyDrift = smooth(0, 2.8, exitT) * 1.1;
        var mx = Math.min(6.2, halfW - 1.7);
        moonGroup.position.set(mx, 2.6 + Math.sin(t * .5) * .06 - skyDrift, 0);
        ringed.scale.setScalar(.62);
        ringed.position.set(-Math.min(3.9, halfW - 1.4), 2.4 - skyDrift + Math.sin(t * .4) * .05, 0);
        ringed.rotation.z = Math.sin(t * .3) * .03;
        teal.scale.setScalar(.26);
        teal.position.set(Math.min(5.4, halfW - 1), .9 - skyDrift * .8 + Math.sin(t * .6 + 1) * .05, 0);

        amber.scale.setScalar(.2);
        amber.position.set(-Math.min(5.9, halfW - .9), -.1 - skyDrift * .7 + Math.sin(t * .5 + 2) * .05, 0);
        var oa = t * .55;
        moonlet.visible = ringed.visible;
        moonlet.position.set(ringed.position.x + Math.cos(oa) * 1.55, ringed.position.y + Math.sin(oa) * .5, 0);
        moonlet.renderOrder = Math.sin(oa) > 0 ? 4 : 9;

        sparkleMats.forEach(function (m) {
            m.uniforms.uTime.value = t;
            m.uniforms.uBoost.value = space;
        });
        trMat.uniforms.uTime.value = t;

        /* shooting stars */
        meteors.forEach(function (m) {
            var u = m.userData;
            if (!u.active) {
                u.wait -= dt;
                if (u.wait <= 0) spawnMeteor(m);
                return;
            }
            u.life += dt;
            var k = u.life / u.max;
            if (k >= 1) { u.active = false; m.visible = false; u.wait = rnd(1.2, 3.4); return; }
            m.position.x += u.dx * u.speed * dt;
            m.position.y += u.dy * u.speed * dt;
            m.material.uniforms.uAlpha.value = Math.sin(Math.PI * k) * .95;
        });

        /* warp streaks on arrival */
        var warpF = smooth(.2, 1.2, exitT) * (1 - smooth(2.6, 3.2, exitT));
        warp.forEach(function (w) {
            var u = w.userData;
            if (warpF <= 0.001) { w.visible = false; return; }
            w.visible = true;
            w.position.y -= u.speed * warpF * dt;
            if (w.position.y < -6.5) { w.position.y = rnd(5.5, 8); w.position.x = rnd(-12, 12); }
            w.material.opacity = warpF * u.a;
        });

        /* arrival flash */
        var fl = smooth(2.1, 2.7, exitT) * (1 - smooth(2.8, 3.5, exitT));
        flashEl.style.opacity = fl.toFixed(3);

        /* exit sequencing */
        if (exiting && exitT > 2.9 && !root.classList.contains('ld-out')) root.classList.add('ld-out');
        if (exiting && exitT > 3.9) { finish(); return; }

        renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);
    }
})();

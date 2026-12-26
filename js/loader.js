/* Intro story: spiral inflow -> black hole -> particle portal. Needs three.js r128 (already loaded). */
(function () {
    'use strict';
    var html = document.documentElement, root = document.getElementById('loader');
    if (!root) return;
    var T = window.THREE, gl;
    function done() {
        html.classList.remove('is-loading');
        root.remove();
        window.dispatchEvent(new CustomEvent('loader:done'));
    }
    if (!T || matchMedia('(prefers-reduced-motion: reduce)').matches) return done();
    try { gl = new T.WebGLRenderer({ canvas: root.querySelector('canvas'), antialias: true }); } catch (e) { return done(); }
    html.classList.add('is-loading');
    [].forEach.call(root.children, function (el) { if (el.tagName !== 'CANVAS') el.style.display = 'none'; });

    var phone = matchMedia('(max-width: 768px)').matches;
    var N = phone ? 45000 : 220000;
    var seed = new Float32Array(N * 2 * 4), tail = new Float32Array(N * 2), pos = new Float32Array(N * 2 * 3);
    var linePairs = new Float32Array(N * 2 * 4);
    for (var i = 0; i < N; i++) {
        var s = [Math.random(), Math.random(), Math.random(), Math.random()];
        seed.set(s, i * 4);
        linePairs.set(s, i * 8); linePairs.set(s, i * 8 + 4); tail[i * 2 + 1] = 1;
    }
    function HOLE() { return new T.Vector3(); }
    var uni = { uT: { value: 0 }, uRing: { value: 0 }, uS: { value: 0 }, uFrom: { value: HOLE() }, uTo: { value: HOLE() }, uM: { value: 0 }, uA: { value: 1 }, uPx: { value: 1 } };
    var VERT = 'attribute vec4 seed; attribute float tail; uniform float uT,uRing,uPx,uS,uZ,uL,uF; varying vec3 vC; varying float vF; varying float vG;' +
        'void main(){ float t=uT-tail*.16;' +
        'float r=1.6+pow(fract(seed.x-t*.035*(.4+seed.w)),1.8)*13.;' +
        'float arm=floor(seed.y*3.)*2.094;' +
        'float a=arm+(seed.y*3.-floor(seed.y*3.))*1.7+r*.55+t*2.6/pow(r,.8);' +
        'vec3 p=vec3(cos(a)*r,(seed.z-.5)*(.15+r*.09),sin(a)*r);' +
        'float b=seed.y*6.283+t*(.5+seed.w*.5), rr=4.2+pow(seed.z,3.)*2.5*(seed.x-.3);' +
        'vec3 q=vec3(cos(b)*rr,sin(b)*rr,(seed.w-.5)*1.4);' +
        'vec3 j=vec3(sin(seed.x*91.+uT+r),cos(seed.y*73.+uT*1.3+r*.7),sin(seed.z*57.+uT*.8+a));' +
        'p+=(normalize(p+j*4.)*(1.+seed.w*9.)+j*2.)*uS*uS;' +
        'p=mix(p,q,uRing);' +
        'vec3 hc=vec3(0.);' +
        'vec3 warm=vec3(.94,.63,.5), pink=vec3(1.,.56,.75), violet=vec3(.55,.34,.9);' +
        'vec3 disc=r<3.? mix(vec3(1.,.9,.75),warm,(r-1.15)/1.85) : mix(warm,violet,clamp((r-3.)/5.,0.,1.));' +
        'disc=mix(disc,vec3(.82,.64,1.),step(.72,seed.w)); disc=mix(disc,vec3(1.,.9,.86),step(.96,seed.w));' +
        'vC=mix(disc,mix(warm,pink,smoothstep(-2.,2.,q.x)),uRing);' +
        'vF=mix(clamp(1.6-r/10.,.12,1.),.8,uRing)*(1.-tail);' +
        'vF*=.65+.55*sin(uT*(2.+seed.x*5.)+seed.z*60.); vG=step(.992,fract(seed.w*91.7+seed.x*13.));' +
        'vC=mix(vC,vec3(1.),vG*.55); if(uL>1.5) vC=mix(vC,vec3(1.,.8,.66),.5); else if(uL>.5) vC=mix(vC,vec3(.8,.6,1.),.55); vF*=uF; vec4 mv=modelViewMatrix*vec4(p,1.); vec4 o=modelViewMatrix*vec4(hc,1.);' +
        'if(mv.z<o.z && length(mv.xy/-mv.z-o.xy/-o.z)<1.35/-o.z*(1.-uRing)) vF=0.; gl_Position=projectionMatrix*mv; gl_Position.xy*=uZ;' +
        'gl_PointSize=(.7+seed.w*seed.w*seed.w*2.1)*uPx*clamp(18./-mv.z,.4,3.)*(1.+vG*5.); }';
    function material(point) {
        return new T.ShaderMaterial({
            uniforms: Object.assign({ uZ: { value: 1 }, uL: { value: 0 }, uF: { value: 1 } }, uni), vertexShader: VERT, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
            fragmentShader: 'uniform float uA; varying vec3 vC; varying float vF; varying float vG; void main(){ float m=1.;' +
                (point ? 'vec2 c=gl_PointCoord-.5; m=smoothstep(.5,0.,length(c));' +
                    'if(vG>.5) m=exp(-dot(c,c)*120.)*1.6+(exp(-abs(c.x)*45.-abs(c.y)*7.)+exp(-abs(c.y)*45.-abs(c.x)*7.));' : '') +
                'gl_FragColor=vec4(vC,vF*m*uA*.7); }'
        });
    }
    function geometry(count, seeds, tails) {
        var g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(pos.subarray(0, count * 3), 3));
        g.setAttribute('seed', new T.BufferAttribute(seeds, 4));
        g.setAttribute('tail', new T.BufferAttribute(tails, 1));
        return g;
    }
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 200);
    scene.background = new T.Color(0x040208);
    var dots = new T.Points(geometry(N, seed, new Float32Array(N)), material(true));
    var lineN = phone ? 1500 : 5000;
    var streaks = new T.LineSegments(geometry(lineN * 2, linePairs.subarray(0, lineN * 8), tail.subarray(0, lineN * 2)), material(false));
    dots.frustumCulled = streaks.frustumCulled = false;
    /* black holes nested inside one another: a ray that falls into one carries on into the next */
    var bh = { uT: uni.uT, uK: { value: 1 }, uZoom: { value: 0 }, uAsp: { value: 1 },
        uR: { value: [new T.Matrix3(), new T.Matrix3(), new T.Matrix3()] } };
    var space = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
        uniforms: bh, depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vS; void main(){ vS=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: 'uniform float uT,uK,uZoom,uAsp; uniform mat3 uR[3]; varying vec2 vS;' +
            'float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }' +
            'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);' +
            'return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }' +
            'void main(){ vec3 total=vec3(0.); float through=1.;' +
            'for(int L=0;L<3;L++){ float age=uZoom-float(L); if(age>=1. && L<2) continue;' +
            'vec2 q=vec2(vS.x*uAsp,vS.y)/pow(12.,age);' +
            'vec3 p=vec3(0.,0.,30.)*uR[L], d=normalize(vec3(q*.466,-1.))*uR[L];' +
            'p+=d*12.; vec3 c0=cross(p,d); float h2=dot(c0,c0), alpha=0., hit=0.; vec3 col=vec3(0.);' +
            'vec3 c1=L==0?vec3(.94,.63,.5):L==1?vec3(.85,.65,1.):vec3(1.,.75,.3);' +
            'vec3 c2=L==0?vec3(1.,.4,.7):L==1?vec3(.75,.25,.8):vec3(.95,.3,.45);' +
            'float fade=L<2?1.-smoothstep(.45,.95,age):1.;' +
            'for(int i=0;i<150;i++){ float r=length(p); if(r<1.){ hit=1.; break; } if(r>22. && dot(p,d)>0.) break;' +
            'float dt=clamp(r*.07,.05,1.2); vec3 b=p; d+=-1.5*h2*p/pow(r,5.)*dt; p+=d*dt;' +
            'if(b.y*p.y<0.){ vec3 x=mix(b,p,b.y/(b.y-p.y)); float rr=length(x.xz);' +
            'if(rr>2.4 && rr<10.){ float a=uT*5./pow(rr,1.5), c=cos(a), s=sin(a); vec2 w=mat2(c,-s,s,c)*x.xz;' +
            'vec2 e=w/rr; float tex=.2+.55*n(vec2(rr*7.,0.)+e*1.6)+.4*n(vec2(rr*19.,3.)+e*3.5)+.25*n(vec2(rr*47.,7.)+e*7.)+.2*n(w*3.);' +
            'tex=tex*tex*.85;' +
            'vec3 k=mix(vec3(1.,.95,.92),c1,smoothstep(2.4,3.8,rr)); k=mix(k,c2,smoothstep(3.8,7.,rr));' +
            'float beam=pow(1.+.45*dot(normalize(vec3(-x.z,0.,x.x)),-normalize(d)),2.5);' +
            'float o=smoothstep(2.4,2.9,rr)*smoothstep(10.,5.,rr)*clamp(tex*.8,0.,1.)*fade;' +
            'col+=(1.-alpha)*k*tex*beam*o*(3.2/(rr*.55)); alpha+=(1.-alpha)*o; } } }' +
            'if(hit<.5){ d=normalize(d); vec2 g=d.xy/(1.+abs(d.z))*190.; float st=h(floor(g)+float(L)*31.);' +
            'col+=(1.-alpha)*(step(.985,st)*smoothstep(.4,0.,length(fract(g)-.5))' +
            '); vec2 u=g*.04+float(L)*5.; vec2 wp=vec2(n(u*1.3)+.5*n(u*3.1),n(u*1.3+4.7)+.5*n(u*3.1+2.3));' +
            'float gas=.55*n(u+wp*2.2)+.3*n(u*2.7+wp*3.)+.15*n(u*7.+wp*4.);' +
            'float lane=smoothstep(.42,.68,.6*n(u*2.+wp*1.7+9.)+.4*n(u*6.+wp));' +
            'float thread=pow(1.-abs(2.*n(u*3.5+wp*3.5)-1.),6.);' +
            'vec3 neb=mix(c2*.55,c1,smoothstep(.45,.75,gas))*pow(gas,4.)*(1.+1.4*thread);' +
            '}' +
            'total+=through*col; through*=(1.-alpha)*hit; if(through<.02) break; }' +
            'total=1.-exp(-total*1.25);' +
            'gl_FragColor=vec4(mix(vec3(.016,.008,.03),total,uK),1.); }'
    }));
    space.frustumCulled = false; space.renderOrder = -1;
    scene.add(space);

    var M = phone ? 3500 : 11000, st = new Float32Array(M * 4);
    for (var m = 0; m < M; m++) st.set([Math.random() * 6.283, Math.sqrt(Math.random()), Math.random(), Math.random()], m * 4);
    var field = new T.BufferGeometry();
    field.setAttribute('position', new T.BufferAttribute(new Float32Array(M * 3), 3));
    field.setAttribute('st', new T.BufferAttribute(st, 4));
    var su = { uT: uni.uT, uPx: uni.uPx, uA: { value: 0 }, uH: { value: [new T.Vector3(), new T.Vector3(), new T.Vector3()] }, uAsp: { value: 1 } };
    var sky = new T.Points(field, new T.ShaderMaterial({
        uniforms: su, transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending,
        vertexShader: 'attribute vec4 st; uniform float uT,uPx,uAsp; uniform vec3 uH[3]; varying vec3 vC; varying float vF,vG;' +
            'void main(){ float layer=floor(st.w*3.), own=fract(st.w*37.);' +
            'float z=fract(st.z+uT*(.012+layer*layer*.022));' +
            'vec2 p=vec2(cos(st.x)*uAsp,sin(st.x))*(.08+st.y)*(.45+z*z*(.8+layer*.7));' +
            'vF=smoothstep(0.,.2,z)*smoothstep(1.,.8,z)*(.55+.45*sin(uT*(1.+own*4.)+own*50.));' +
            'for(int i=0;i<3;i++){ if(length(p-uH[i].xy)<uH[i].z) vF=0.; }' +
            'vG=step(.992,own); vF*=.7+1.8*pow(.5+.5*sin(uT*(3.+own*9.)+own*311.),12.); vC=own<.33?vec3(.82,.64,1.):own<.66?vec3(1.,.9,.85):vec3(1.,.72,.86);' +
            'gl_Position=vec4(p.x/uAsp,p.y,0.,1.);' +
            'gl_PointSize=uPx*(.7+layer*.5+z*1.1)*(1.+vG*7.); }',
        fragmentShader: 'uniform float uA; varying vec3 vC; varying float vF,vG; void main(){ vec2 c=gl_PointCoord-.5;' +
            'float m=smoothstep(.5,0.,length(c));' +
            'if(vG>.5){ vec2 e=vec2(c.x+c.y,c.x-c.y)*.7071; m=exp(-dot(c,c)*220.)*1.8+exp(-abs(c.x)*70.-abs(c.y)*6.)+exp(-abs(c.y)*70.-abs(c.x)*6.)' +
            '+.5*(exp(-abs(e.x)*80.-abs(e.y)*9.)+exp(-abs(e.y)*80.-abs(e.x)*9.)); }' +
            'gl_FragColor=vec4(vC,m*vF*uA); }'
    }));
    sky.frustumCulled = false;
    var inner = new T.Points(dots.geometry, material(true));   // dust of the hole inside
    inner.frustumCulled = false;
    scene.add(sky, dots, inner);

    var cap = document.createElement('p'), skip = document.createElement('button');
    cap.style.cssText = 'position:absolute;left:0;right:0;bottom:16%;margin:0;padding:0 1rem;text-align:center;color:#fff;font:500 clamp(16px,2.4vw,26px) Outfit,system-ui;letter-spacing:.12em;text-shadow:0 0 18px #000;transition:opacity .5s;z-index:3';
    skip.textContent = 'SKIP INTRO';
    skip.style.cssText = 'position:absolute;right:5%;bottom:5%;background:none;border:0;color:#bbb;font:700 12px system-ui;letter-spacing:.25em;cursor:pointer;z-index:3';
    root.append(cap, skip);
    function layer(css) {
        var el = document.createElement('div');
        el.style.cssText = 'position:absolute;pointer-events:none;' + css;
        root.insertBefore(el, cap);
        return el;
    }
    var noise = document.createElement('canvas'); noise.width = noise.height = 160;
    var ng = noise.getContext('2d'), nd = ng.createImageData(160, 160);
    for (var k = 0; k < nd.data.length; k += 4) { nd.data[k] = nd.data[k + 1] = nd.data[k + 2] = Math.random() * 255; nd.data[k + 3] = 255; }
    ng.putImageData(nd, 0, 0);
    layer('inset:0;background:radial-gradient(ellipse at center,transparent 45%,rgba(0,0,0,.8) 100%)');
    var grain = layer('inset:-160px;opacity:.035;mix-blend-mode:overlay;background:url(' + noise.toDataURL() + ')');
    var flare = layer('left:-10%;width:120%;top:50%;height:3px;opacity:0;background:linear-gradient(90deg,transparent,#d1a3ff,#fff,#ff8fc0,transparent);box-shadow:0 0 40px 10px rgba(209,163,255,.5)');
    var black = layer('inset:0;background:#000');
    var bars = [layer('left:0;right:0;top:0;height:9vh;background:#000'), layer('left:0;right:0;bottom:0;height:9vh;background:#000')];
    var title = layer('left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;color:#fff;opacity:0;' +
        'font:600 clamp(28px,6vw,80px) Cinzel,system-ui;text-shadow:0 0 30px #d1a3ff,0 0 80px #ff8fc0');
    title.textContent = 'RITIKA KALIA';
    var LINES = [[0, 'Every universe begins as dust.'], [5, 'Curiosity pulls it together.'], [10, 'Welcome to my universe.']];

    /* ---------- film post-processing: bloom, anamorphic streak, lens fringing, grade ---------- */
    function target() { return new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false }); }
    var full = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }), A = target(), B = target(), C = target(), D = target();
    var flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene();
    qs.add(quad);
    var QV = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
    function fx(uniforms, frag) {
        return new T.ShaderMaterial({ uniforms: uniforms, vertexShader: QV, fragmentShader: 'varying vec2 v; ' + frag, depthTest: false, depthWrite: false });
    }
    var blur = fx({ src: { value: null }, step: { value: new T.Vector2() }, cut: { value: 0 } },
        'uniform sampler2D src; uniform vec2 step; uniform float cut; void main(){ vec3 c=vec3(0.); float sum=0.;' +
        'for(int i=-6;i<=6;i++){ float w=exp(-float(i*i)/16.); c+=max(texture2D(src,v+step*float(i)).rgb-cut,0.)*w; sum+=w; }' +
        'gl_FragColor=vec4(c/sum,1.); }');
    var grade = fx({ src: { value: full.texture }, bloom: { value: A.texture }, streak: { value: D.texture }, amt: { value: 0 } },
        'uniform sampler2D src,bloom,streak; uniform float amt; void main(){ vec2 d=v-.5; vec2 f=d*0.;' +
        'vec3 c=vec3(texture2D(src,v+f).r,texture2D(src,v).g,texture2D(src,v-f).b);' +
        'vec3 g=texture2D(bloom,v).rgb*(.6+.7*amt)+texture2D(streak,v).rgb*vec3(.55,.45,1.)*(.2+.7*amt);' +
        'c=1.-(1.-clamp(c,0.,1.))*exp(-g);' +
        'c=mix(c,c*c*(3.-2.*c),.35);' +
        'gl_FragColor=vec4(c,1.); }');
    function pass(mat, out) { quad.material = mat; gl.setRenderTarget(out); gl.render(qs, flat); }
    function blurPass(from, out, x, y, cut) {
        blur.uniforms.src.value = from.texture; blur.uniforms.step.value.set(x / out.width, y / out.height);
        blur.uniforms.cut.value = cut; pass(blur, out);
    }
    function film() {
        gl.setRenderTarget(full); gl.render(scene, cam);
        blurPass(full, B, 1.5, 0, .45); blurPass(B, A, 0, 1.5, 0);
        blurPass(A, C, 4, 0, .12); blurPass(C, D, 9, 0, 0);
        pass(grade, null);
    }

    function resize() {
        var d = Math.min(devicePixelRatio || 1, phone ? 1 : 1.25);
        gl.setPixelRatio(d); gl.setSize(innerWidth, innerHeight, false);
        cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
        uni.uPx.value = d;
        var w = gl.domElement.width, h = gl.domElement.height;
        full.setSize(w, h);
        [A, B, C, D].forEach(function (r) { r.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); });
    }
    resize(); addEventListener('resize', resize);

    function ease(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    var SPEED = .65;   // smaller = slower
    var t0 = null, raf, ending = false;
    var look = new T.Vector3(), tmp = new T.Vector3();
    function finish() {
        if (ending) return;
        ending = true;
        root.classList.add('ld-exit', 'ld-out');
        setTimeout(function () {
            cancelAnimationFrame(raf); removeEventListener('resize', resize);
            gl.dispose(); done();
        }, 1000);
    }
    skip.onclick = finish;

    function frame(now) {
        if (t0 === null) t0 = now;
        var t = (now - t0) / 1000 * SPEED;
        var z1 = ease(2.8, 7.4, t), z2 = ease(7.8, 12.4, t), Z = z1 + z2;
        var ring = ease(12.8, 14.2, t);
        var ANG = [[.34, -.18], [1.15, .5], [.12, -.42]];        // tilt and roll of each hole
        for (var i = 0; i < 3; i++) {
            var m = new T.Matrix4().makeRotationFromEuler(new T.Euler(ANG[i][0], 0, ANG[i][1]));
            bh.uR.value[i].setFromMatrix4(m);
        }
        var lv = Math.min(2, Math.floor(Z + .001));
        cam.position.set(0, 0, 15 + 10 * ring - 14 * ease(14.3, 15.9, t));   // ring framing, then fly through
        cam.lookAt(0, 0, 0);
        [[dots, lv], [inner, lv + 1]].forEach(function (d) {
            var o = d[0], L = d[1], u = o.material.uniforms, age = Z - L;
            o.visible = L < 3;
            if (!o.visible) return;
            var flat = L === 2 ? 1 - ring : 1;
            o.rotation.set(ANG[L][0] * flat, 0, ANG[L][1] * flat);
            u.uZ.value = Math.pow(12, age);
            u.uL.value = L;
            u.uF.value = L === 2 ? .4 + .6 * ring : .4 * (1 - ease(.3, .9, age)) * (.15 + .85 * ease(-1, 0, age));   // no white blob inside
        });
        uni.uT.value = t * .55;
        uni.uRing.value = ring;
        grade.uniforms.amt.value = ring;
        uni.uS.value = Math.max(1 - ease(0, 2.6, t), .6 * Math.sin(Math.PI * z1), .6 * Math.sin(Math.PI * z2));
        uni.uA.value = ease(0, 1.2, t);
        bh.uZoom.value = Z;
        bh.uAsp.value = cam.aspect;
        bh.uK.value = ease(0, 1.5, t) * (1 - ring);
        streaks.visible = false;

        var line = 0;
        for (var j = 0; j < LINES.length; j++) if (t >= LINES[j][0]) line = j;
        cap.textContent = LINES[line][1];
        cap.style.opacity = (t - LINES[line][0] > .3 && t - LINES[line][0] < 2.8) ? 1 : 0;

        black.style.opacity = 1 - ease(0, 1.8, t);
        grain.style.transform = 'translate(' + (Math.random() * 120 | 0) + 'px,' + (Math.random() * 120 | 0) + 'px)';
        var burst = Math.max(0, 1 - Math.abs(t - 13.6) / .9);
        flare.style.opacity = burst; flare.style.transform = 'scaleX(' + (.3 + burst) + ')';
        var name = ease(14, 15, t);
        title.style.opacity = name; title.style.letterSpacing = (.55 - .35 * ease(14, 16.4, t)) + 'em';
        if (name) cap.style.opacity = 0;
        var open = 9 * (1 - ease(15.8, 16.6, t));
        bars[0].style.height = bars[1].style.height = open + 'vh';
        su.uAsp.value = cam.aspect;
        su.uA.value = ease(0, 1.5, t);
        su.uH.value[0].set(0, 0, .186 * Math.pow(12, Z - lv) * (1 - ring));
        film();
        if (t > 16.6 && document.readyState === 'complete') finish();
        raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
})();

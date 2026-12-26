/* Monogram loader: "RK" inside a tilted accretion ring. The rocket version is in loader-rocket.js. */
(function () {
    'use strict';
    var html = document.documentElement, root = document.getElementById('loader');
    if (!root) return;
    var canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
    function done() {
        html.classList.remove('is-loading');
        root.remove();
        window.dispatchEvent(new CustomEvent('loader:done'));
    }
    if (!ctx) return done();
    html.classList.add('is-loading');

    var bar = root.querySelector('.ld-bar i'), pct = root.querySelector('.ld-pct'), status = root.querySelector('.ld-status');
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var MIN = reduce ? 700 : 2400;
    function rnd(a, b) { return a + Math.random() * (b - a); }

    var stars = [], dust = [], i;
    for (i = 0; i < 260; i++) stars.push({ a: rnd(0, 6.283), d: Math.random(), s: rnd(.5, 1.6) });
    for (i = 0; i < 520; i++) dust.push({ a: rnd(0, 6.283), r: 1 + Math.pow(Math.random(), 2) * .9, s: rnd(.6, 2.2) });

    var W, H;
    function resize() {
        var d = Math.min(devicePixelRatio || 1, 2);
        W = innerWidth; H = innerHeight;
        canvas.width = W * d; canvas.height = H * d;
        ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    resize(); addEventListener('resize', resize);

    // half of the ring: back is drawn behind the letters, front over them
    function ring(t, R, front, boost) {
        for (var j = 0; j < dust.length; j++) {
            var p = dust[j], a = p.a + t * 1.6 / (p.r * p.r);
            if ((Math.sin(a) > 0) !== front) continue;
            var x = Math.cos(a) * p.r * R * boost, y = Math.sin(a) * p.r * R * .3 * boost;
            var hue = 20 + (p.r - 1) * 300;                  // warm inside, violet outside
            ctx.fillStyle = 'hsla(' + (hue < 40 ? hue : 275) + ',95%,' + (p.r < 1.15 ? 82 : 68) + '%,' + (1.9 - p.r) + ')';
            ctx.fillRect(x * .97 - y * -.24, x * -.24 + y * .97, p.s, p.s);
        }
    }

    var t0 = performance.now(), last = t0, progress = 0, exit = 0, raf;
    var loaded = document.readyState === 'complete';
    addEventListener('load', function () { loaded = true; });

    function frame(now) {
        var dt = Math.min(.05, (now - last) / 1000), el = now - t0, t = reduce ? 0 : el / 1000; last = now;
        var target = loaded && el >= MIN ? 100 : Math.min(92, el / MIN * 92);
        progress += (target - progress) * Math.min(1, dt * 5);
        if (target === 100 && progress > 99.4) { progress = 100; exit += dt; root.classList.add('ld-exit'); }
        bar.style.transform = 'scaleX(' + progress / 100 + ')';
        pct.textContent = Math.round(progress) + '%';
        status.textContent = exit ? 'Welcome' : 'Initializing universe';

        var zoom = reduce ? 0 : exit * exit, R = Math.min(W, H) * .2;
        ctx.fillStyle = '#030206'; ctx.fillRect(0, 0, W, H);
        ctx.save(); ctx.translate(W / 2, H / 2);
        var span = Math.hypot(W, H) / 2;
        stars.forEach(function (s) {                        // drift outward, streak on exit
            var d = (s.d + t * .025 + zoom * .5) % 1, x = Math.cos(s.a) * d * span, y = Math.sin(s.a) * d * span;
            ctx.strokeStyle = 'rgba(230,220,255,' + d + ')'; ctx.lineWidth = s.s;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x * (1 + .004 + zoom * .35), y * (1 + .004 + zoom * .35)); ctx.stroke();
        });
        var glow = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.8);
        glow.addColorStop(0, 'rgba(120,60,200,.45)'); glow.addColorStop(1, 'rgba(120,60,200,0)');
        ctx.fillStyle = glow; ctx.fillRect(-R * 2, -R * 2, R * 4, R * 4);

        var boost = 1 + zoom * 2.5;
        ring(t, R, false, boost);
        ctx.globalAlpha = Math.max(0, 1 - exit * 1.3);
        ctx.font = '700 ' + R * .85 * (1 + zoom) + 'px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = '#d1a3ff'; ctx.shadowBlur = 28; ctx.fillStyle = '#fff';
        ctx.fillText('RK', 0, 0);
        ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        ring(t, R, true, boost);
        ctx.restore();

        if (exit > .5) root.classList.add('ld-out');
        if (exit > 1.6) { cancelAnimationFrame(raf); removeEventListener('resize', resize); return done(); }
        raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
})();

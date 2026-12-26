/* Scroll progress bar + comet cursor trail. Original code, no dependencies. */
(function () {
    'use strict';
    var css = document.createElement('style');
    css.textContent = '.sp-bar{position:fixed;left:0;top:0;height:3px;width:100%;transform-origin:left;transform:scaleX(0);' +
        'background:linear-gradient(90deg,#d1a3ff,#ff8fc0,#f0a080);box-shadow:0 0 10px #d1a3ff;z-index:2147483000;pointer-events:none}' +
        '.sp-comet{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147482000}';
    document.head.appendChild(css);

    var bar = document.createElement('div');
    bar.className = 'sp-bar';
    document.body.appendChild(bar);
    // capture phase, so it also follows scrolling inside the planet windows
    document.addEventListener('scroll', function (e) {
        var el = e.target === document ? document.documentElement : e.target;
        var max = el.scrollHeight - el.clientHeight;
        if (max > 100) bar.style.transform = 'scaleX(' + Math.min(1, el.scrollTop / max) + ')';
    }, { capture: true, passive: true });

    // comet trail: mouse users only, respects reduced motion
    if (!matchMedia('(pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var c = document.createElement('canvas'), g = c.getContext('2d'), pts = [], running = false;
    c.className = 'sp-comet';
    document.body.appendChild(c);
    function size() { c.width = innerWidth; c.height = innerHeight; }
    size(); addEventListener('resize', size);
    function draw() {
        g.clearRect(0, 0, c.width, c.height);
        var now = performance.now();
        while (pts.length && now - pts[0].t > 260) pts.shift();
        g.lineCap = 'round';
        for (var i = 1; i < pts.length; i++) {
            var a = i / pts.length;
            g.strokeStyle = 'rgba(209,163,255,' + a * .55 + ')';
            g.lineWidth = a * 4;
            g.beginPath(); g.moveTo(pts[i - 1].x, pts[i - 1].y); g.lineTo(pts[i].x, pts[i].y); g.stroke();
        }
        running = pts.length > 0;
        if (running) requestAnimationFrame(draw);
    }
    addEventListener('mousemove', function (e) {
        pts.push({ x: e.clientX, y: e.clientY, t: performance.now() });
        if (!running) { running = true; requestAnimationFrame(draw); }
    }, { passive: true });
})();

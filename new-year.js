// Happy New Year 2027: fireworks once per browser on the homepage, then a small bar at the bottom.
// Shows Dec 31 2026 to Jan 8 2027 (visitor's own date), then switches itself off. Safe to delete after that.
// Preview any day: add ?ny-preview=1 to the address.
(function () {
    var START = '2026-12-31';
    var END = '2027-01-08';
    var SHOW = 5.5; // seconds of fireworks
    var FADE = 0.6;
    var COLORS = ['#d4af37', '#ffffff', '#6fb1ff', '#ff6b6b', '#5ee0b0'];
    var preview = new URLSearchParams(location.search).get('ny-preview') === '1';

    function active() {
        if (preview) return true;
        var d = new Date();
        var two = function (n) { return String(n).padStart(2, '0'); };
        var today = d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
        return today >= START && today <= END;
    }
    function remembered(key) {
        try { return !preview && localStorage.getItem(key) === '1'; } catch (e) { return false; }
    }
    function remember(key) {
        try { if (!preview) localStorage.setItem(key, '1'); } catch (e) { /* storage blocked */ }
    }
    function make(tag, cls, text) {
        var el = document.createElement(tag);
        el.className = cls;
        if (text) el.textContent = text;
        return el;
    }
    function clamp(x) { return Math.min(1, Math.max(0, x)); }
    function easeOut(x) { return 1 - Math.pow(1 - clamp(x), 3); }

    var seed = 77;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var bursts = [];
    for (var i = 0; i < 13; i++) {
        var sparks = [];
        for (var j = 0; j < 70; j++) {
            var a = rnd() * Math.PI * 2;
            var v = 0.35 + Math.sqrt(rnd()) * 0.65;
            sparks.push([Math.cos(a) * v, Math.sin(a) * v]);
        }
        bursts.push({ t: 0.1 + i * 0.34, x: (i % 2 ? 0.7 : 0.05) + rnd() * 0.25, y: 0.12 + rnd() * 0.42, c: COLORS[i % 5], s: 0.8 + rnd() * 0.5, p: sparks });
    }

    function draw(canvas, t) {
        var g = canvas.getContext('2d');
        if (!g) return;
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        var w = canvas.clientWidth, h = canvas.clientHeight;
        var pw = Math.round(w * ratio), ph = Math.round(h * ratio);
        if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
        g.setTransform(ratio, 0, 0, ratio, 0, 0);
        g.clearRect(0, 0, w, h);
        g.lineCap = 'round';
        var scale = Math.min(w, h) * 0.9;
        bursts.forEach(function (b) {
            var age = t - b.t, cx = b.x * w, cy = b.y * h;
            if (age < 0 || age > 2.4) return;
            g.beginPath();
            if (age < 0.5) {
                var k = easeOut(age / 0.5), y = h - (h - cy) * k;
                g.globalAlpha = 0.8; g.strokeStyle = '#ffe9b0'; g.lineWidth = 2.5;
                g.moveTo(cx, y);
                g.lineTo(cx, Math.min(h, y + 40 * (1 - k) + 6));
            } else {
                var u = age - 0.5, from = Math.max(0, u - 0.09);
                var reach = function (s) { return (1 - Math.exp(-2.6 * s)) / 2.6 * scale * b.s; };
                g.globalAlpha = clamp(1.15 - u / 1.7); g.strokeStyle = b.c; g.lineWidth = 2.6;
                b.p.forEach(function (p) {
                    g.moveTo(cx + p[0] * reach(from), cy + p[1] * reach(from) + from * from * scale * 0.07);
                    g.lineTo(cx + p[0] * reach(u), cy + p[1] * reach(u) + u * u * scale * 0.07);
                });
            }
            g.stroke();
        });
        g.globalAlpha = 1;
    }

    function bar() {
        if (remembered('ny2027-closed')) return;
        var el = make('div', 'ny-bar');
        el.appendChild(make('span', '', 'Happy New Year! Welcome to 2027'));
        var close = make('button', 'ny-close', '✕');
        close.type = 'button';
        close.setAttribute('aria-label', 'Close New Year message');
        close.addEventListener('click', function () { remember('ny2027-closed'); el.remove(); });
        el.appendChild(close);
        document.body.appendChild(el);
    }

    function show() {
        var stage = make('div', 'ny-stage');
        var canvas = make('canvas', 'ny-canvas');
        canvas.setAttribute('aria-hidden', 'true');
        var mid = make('div', 'ny-mid');
        var year = make('div', 'ny-year', '2027');
        mid.appendChild(make('div', 'ny-hny', 'Happy New Year'));
        mid.appendChild(year);
        mid.appendChild(make('div', 'ny-sub', 'Welcome to 2027'));
        var skip = make('button', 'ny-skip', 'Skip');
        skip.type = 'button';
        stage.appendChild(canvas);
        stage.appendChild(mid);
        stage.appendChild(skip);
        document.body.appendChild(stage);

        var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        var first = 0, endAt = still ? 3 : SHOW, skipped = false;
        var stop = function () { skipped = true; };
        stage.addEventListener('click', stop);
        document.addEventListener('keydown', stop);

        function frame(now) {
            if (!first) first = now;
            var t = (now - first) / 1000;
            if (skipped) { endAt = Math.min(endAt, t); }
            draw(canvas, still ? 2.9 : t);
            var intro = still ? 1 : easeOut((t - 0.2) / 0.8);
            year.style.transform = 'scale(' + (0.6 + 0.4 * intro) + ')';
            mid.style.opacity = intro;
            var k = clamp((t - endAt) / FADE);
            stage.style.opacity = 1 - k;
            if (k >= 1) {
                document.removeEventListener('keydown', stop);
                remember('ny2027-seen');
                stage.remove();
                bar();
                return;
            }
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (!active()) return;
        if (remembered('ny2027-seen')) bar(); else show();
    });
})();

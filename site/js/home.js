(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  var top = document.getElementById('top');
  var onScroll = function () { top.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Reveal and count-up (final values are already in the markup).
  var rv = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) {
    rv.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in'); io.unobserve(en.target);
        en.target.querySelectorAll('[data-count]').forEach(function (el) {
          var end = +el.dataset.count, t0 = performance.now();
          (function tick(now) {
            var k = ease(clamp((now - t0) / 1500, 0, 1));
            el.textContent = Math.round(end * k).toLocaleString('en-US');
            if (k < 1) requestAnimationFrame(tick);
          })(t0);
        });
      });
    }, { threshold: .2, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  }

  // The halo behind the portrait: points of light that gather into a rising sun, the dawn of the story page.
  var fig = document.getElementById('portrait');
  var cv = document.getElementById('mark');
  var ctx = cv.getContext('2d');
  var S = 0, DPR = 1, pts = [], t0 = 0, visible = true, mx = -999, my = -999;
  function build() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    S = cv.clientWidth || 300;
    cv.width = Math.round(S * DPR); cv.height = Math.round(S * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var next = [], n = Math.round(S * 1.6), cx = S / 2, cy = S * .42, R = S * .4;
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * 6.283, band = Math.pow(Math.random(), 2.2);
      var r = R * (1 - band * .55) + (Math.random() - .5) * S * .012;
      next.push({ tx: cx + Math.cos(ang) * r, ty: cy + Math.sin(ang) * r, sx: Math.random() * S, sy: Math.random() * S, a: (.35 + Math.random() * .65) * (1 - band * .7), ph: Math.random() * 6.283, sp: .5 + Math.random() * 1.5, s: .9 + Math.random() * 1.3 });
    }
    pts = next; t0 = performance.now();
  }
  function draw(t) {
    var gold = getComputedStyle(root).getPropertyValue('--gold').trim() || '#9A6B28';
    ctx.clearRect(0, 0, S, S); ctx.fillStyle = gold;
    var k = reduce ? 1 : ease(clamp((t - t0 - 500) / 2600, 0, 1));
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      var x = p.sx + (p.tx - p.sx) * k + Math.sin(t * .0004 * p.sp + p.ph) * 1.2;
      var y = p.sy + (p.ty - p.sy) * k;
      var dx = x - mx, dy = y - my, dd = dx * dx + dy * dy;
      if (dd < 3600) { var d = Math.sqrt(dd) || 1, f = 1 - d / 60; x += dx / d * f * 10; y += dy / d * f * 10; }
      ctx.globalAlpha = p.a * (reduce ? .85 : .55 + .45 * Math.sin(t * .0016 * p.sp + p.ph));
      ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s);
    }
    ctx.globalAlpha = 1;
  }
  function loop(t) { if (visible && !document.hidden) draw(t); if (!reduce) requestAnimationFrame(loop); }
  build();
  var rt = null;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { build(); if (reduce) draw(performance.now()); }, 150); });
  fig.addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
  fig.addEventListener('pointerleave', function () { mx = my = -999; });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(cv);
  if (reduce) { draw(performance.now()); } else requestAnimationFrame(loop);
})();

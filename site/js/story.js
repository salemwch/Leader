(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');
  if (!reduce) root.classList.add('cine');

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var ramp = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var mix = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  var rgb = function (c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')'; };

  var openH = document.getElementById('openH');
  openH.innerHTML = openH.textContent.split(' ').map(function (w, i) { return '<span class="w" style="--i:' + i + '">' + w + '</span>'; }).join(' ');

  // Chapter text reveals as it is reached; the pinned scenes are driven by scroll below.
  var rv = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) {
    rv.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: .25, rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  }

  var sections = Array.prototype.slice.call(document.querySelectorAll('main > section'));
  var prog = {};
  sections.forEach(function (s) { prog[s.id] = 0; });
  var parse = function (v) { return v ? v.split(',').map(Number) : null; };
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-in],[data-out],[data-dim]')).map(function (el) {
    return { el: el, scene: el.closest('.scene'), inn: parse(el.dataset.in), out: parse(el.dataset.out), dim: parse(el.dataset.dim), wipe: el.hasAttribute('data-wipe') };
  });
  var chapEl = document.getElementById('chap');

  // Pinned scenes: 0 to 1 while pinned. Chapters: 0 to 1 while passing through the viewport.
  function progressOf(el) {
    var r = el.getBoundingClientRect(), vh = window.innerHeight;
    if (el.classList.contains('scene')) {
      var total = el.offsetHeight - vh;
      if (total <= 0) return r.top <= 0 ? 1 : 0;
      return clamp(-r.top / total, 0, 1);
    }
    return clamp((vh - r.top) / (vh + r.height), 0, 1);
  }

  var NIGHT = [6, 7, 13], PLUM = [43, 26, 46], PEACH = [201, 138, 104], DAY = [240, 236, 228], MORNING = [246, 224, 188];
  var INK_L = [238, 228, 209], INK_D = [23, 21, 15];
  var GOLD_L = [210, 165, 91], GOLD_D = [148, 105, 42];
  function skyAt(d) {
    if (d < .45) return mix(NIGHT, PLUM, d / .45);
    if (d < .72) return mix(PLUM, PEACH, (d - .45) / .27);
    return mix(PEACH, DAY, (d - .72) / .28);
  }

  // ---------- Sky ----------
  var cv = document.getElementById('sky');
  var ctx = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1, glyph = [], parts = [];
  var N = window.innerWidth < 700 ? 760 : 1500;
  for (var i = 0; i < N; i++) {
    parts.push({ sx: Math.random(), sy: Math.random(), s: .6 + Math.pow(Math.random(), 3) * 1.9, a: .22 + Math.random() * .78,
      ph: Math.random() * 6.283, sp: .4 + Math.random() * 1.8, dr: Math.random() });
  }
  var lastGW = 0, lastGH = 0;
  function buildGlyph() {
    var off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(W)); off.height = Math.max(1, Math.round(H));
    var o = off.getContext('2d');
    var size = Math.min(W * .8 / .95, H * .5);
    o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle';
    o.font = 'italic 300 ' + size + 'px "Cormorant Garamond", Georgia, serif';
    o.fillText('5%', W / 2, H * .38);
    var data = o.getImageData(0, 0, off.width, off.height).data;
    var step = Math.max(3, Math.round(size / 75));
    var pts = [];
    for (var y = 0; y < off.height; y += step) for (var x = 0; x < off.width; x += step) {
      if (data[(y * off.width + x) * 4 + 3] > 140) pts.push([x + (Math.random() - .5) * step * .6, y + (Math.random() - .5) * step * .6]);
    }
    for (var k = pts.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = pts[k]; pts[k] = pts[j]; pts[j] = t; }
    glyph = pts; lastGW = W; lastGH = H;
  }
  var gTimer = null;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (Math.abs(W - lastGW) > 2 || Math.abs(H - lastGH) > 120) { clearTimeout(gTimer); gTimer = setTimeout(buildGlyph, 120); }
  }
  resize(); buildGlyph();
  window.addEventListener('resize', resize);
  if (document.fonts && document.fonts.load) document.fonts.load('italic 300 100px "Cormorant Garamond"').then(buildGlyph, function () {});

  var STAR = [246, 231, 201];
  function frame(t) {
    requestAnimationFrame(frame);
    if (document.hidden) return;

    sections.forEach(function (s) { prog[s.id] = progressOf(s); });
    var max = root.scrollHeight - window.innerHeight;
    root.style.setProperty('--prog', max > 0 ? (window.scrollY / max).toFixed(4) : 0);

    var mid = window.innerHeight * .5, active = sections[0];
    sections.forEach(function (c) { if (c.getBoundingClientRect().top <= mid) active = c; });
    if (chapEl.textContent !== active.dataset.label) chapEl.textContent = active.dataset.label;

    if (reduce) { drawStatic(); return; }

    items.forEach(function (it) {
      var p = it.scene ? prog[it.scene.id] : 1;
      var a = it.inn ? ramp(p, it.inn[0], it.inn[1]) : 1;
      var d = it.dim ? ramp(p, it.dim[0], it.dim[1]) : 0;
      var o = it.out ? ramp(p, it.out[0], it.out[1]) : 0;
      if (it.wipe) { it.el.style.clipPath = a >= 1 ? 'none' : 'inset(0 ' + ((1 - ease(a)) * 100).toFixed(2) + '% 0 0)'; return; }
      it.el.style.opacity = (a * (1 - d * .8) * (1 - o)).toFixed(3);
      it.el.style.transform = 'translateY(' + ((1 - ease(a)) * 30 - o * 30).toFixed(1) + 'px)';
      var b = (1 - a) * 8 + o * 6;
      it.el.style.filter = b > .05 ? 'blur(' + b.toFixed(1) + 'px)' : 'none';
    });

    // One light walks alone through the hard years and dims on the walk home;
    // people arrive with the call; the stars form 5%; dawn rises when the dream becomes real.
    var walkP = ramp(prog.walk, .35, .75);
    var lightDim = 1 - .55 * Math.sin(Math.PI * walkP);
    var spread = ease(ramp(prog.call, .35, .85));
    var form = ease(ramp(prog.rule, .04, .44)) * (1 - ramp(prog.dawn, .02, .2));
    var d = clamp(.45 * ramp(prog.rule, 0, .9) + .55 * ramp(prog.dawn, .15, .85), 0, 1);
    var dayV = ramp(d, .45, 1);
    var rise = ease(ramp(prog.dawn, 0, .75));
    var morning = ease(ramp(prog.today, .3, .9));

    var bg = mix(skyAt(d), MORNING, morning * .6);
    var dk = ease(ramp(d, .75, .89));
    var ink = mix(INK_L, INK_D, dk);
    root.style.setProperty('--bg', rgb(bg));
    root.style.setProperty('--ink', rgb(ink));
    root.style.setProperty('--muted', rgb(ink, .62));
    root.style.setProperty('--line', rgb(ink, .18));
    root.style.setProperty('--accent', rgb(mix(GOLD_L, GOLD_D, dk)));
    root.style.setProperty('--dawn', Math.max(Math.sin(Math.PI * dayV) * .9, morning * .85).toFixed(3));

    ctx.clearRect(0, 0, W, H);
    var vis = 1 - dayV * .98;
    if (vis < .05) return;
    var ox = W / 2 + Math.sin(walkP * Math.PI * 2) * W * .12, oy = H * .27;
    ctx.fillStyle = rgb(mix(STAR, GOLD_L, form));
    var gl = glyph.length;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var x = ox + (p.sx * W - ox) * spread;
      var y = oy + (p.sy * H - oy) * spread;
      if (gl && form > 0) { var g = glyph[i % gl]; x += (g[0] - x) * form; y += (g[1] - y) * form; }
      if (rise > 0) { y -= rise * (H * .45 + p.dr * H * .75); x += Math.sin(p.ph) * rise * 40; }
      x += Math.sin(t * .00025 * p.sp + p.ph) * 1.4 * (1 - form);
      var tw = .55 + .45 * Math.sin(t * .0018 * p.sp + p.ph);
      var al = p.a * tw;
      al = al * (1 - form) + Math.min(1, p.a + .35) * form;
      al *= (.03 + .97 * spread) * vis;
      if (al < .01) continue;
      var sz = p.s * (1 + form * .35);
      ctx.globalAlpha = al;
      ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    }
    // The single light: the promise of the little boy.
    var one = (1 - spread) * vis * lightDim;
    if (one > .01) {
      var pulse = 1 + Math.sin(t * .0021) * .12;
      var g2 = ctx.createRadialGradient(ox, oy, 0, ox, oy, 120 * pulse);
      g2.addColorStop(0, 'rgba(255,240,210,.95)');
      g2.addColorStop(.06, 'rgba(246,220,170,.6)');
      g2.addColorStop(.3, 'rgba(210,165,91,.12)');
      g2.addColorStop(1, 'rgba(210,165,91,0)');
      ctx.globalAlpha = one; ctx.fillStyle = g2;
      ctx.fillRect(ox - 130 * pulse, oy - 130 * pulse, 260 * pulse, 260 * pulse);
    }
    ctx.globalAlpha = 1;
  }

  var staticDrawn = false;
  function drawStatic() {
    if (staticDrawn) return; staticDrawn = true;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = rgb(STAR);
    parts.forEach(function (p) { ctx.globalAlpha = p.a * .6; ctx.fillRect(p.sx * W, p.sy * H, p.s, p.s); });
    ctx.globalAlpha = 1;
  }
  window.addEventListener('resize', function () { staticDrawn = false; });
  requestAnimationFrame(frame);
})();

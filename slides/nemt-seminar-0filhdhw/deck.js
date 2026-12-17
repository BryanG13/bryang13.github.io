/* =====================================================================
   NEMT seminar: HTML deck engine and chart builders
   - each <section class="slide" data-steps="N"> has N+1 states (0..N)
   - an element with data-s="k" gets class .on once the step is >= k
   - --d on an element delays its entrance (only when it appears)
   ===================================================================== */
const Deck = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const txt = (parent, x, y, s, attrs = {}) => { const t = el('text', { x, y, ...attrs }, parent); t.innerHTML = s; return t; };

  /* ---------------- horizontal bar chart (rows top to bottom) ---------------- */
  function bars(svg, o) {
    const W = o.w, H = o.h, L = o.labelW, R = o.right || 60, T = o.top || 10, B = o.bottom || 50;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pw = W - L - R, ph = H - T - B, n = o.rows.length, band = ph / n, bw = o.barW || Math.min(34, band * .62);
    const x = v => L + v / o.max * pw;
    const g = el('g', { class: 'fade', 'data-s': o.step || 0 }, svg);
    for (const t of o.ticks || []) {
      el('line', { x1: x(t), y1: T, x2: x(t), y2: T + ph, stroke: '#eceff3', 'stroke-width': 1.5 }, g);
      txt(g, x(t), T + ph + 24, t, { 'font-size': o.tickFont || 21, fill: '#667', 'text-anchor': 'middle' });
    }
    el('line', { x1: L, y1: T + ph, x2: L + pw, y2: T + ph, stroke: '#aab2c0', 'stroke-width': 1.5 }, g);
    el('line', { x1: L, y1: T, x2: L, y2: T + ph, stroke: '#aab2c0', 'stroke-width': 1.5 }, g);
    if (o.xlabel) txt(g, L + pw / 2, H - 4, o.xlabel, { 'font-size': o.tickFont || 22, fill: '#556', 'text-anchor': 'middle' });
    o.rows.forEach((r, i) => {
      const cy = T + band * (i + .5), d = (o.delay || 0) + (o.stagger ?? .08) * i;
      txt(svg, L - 12, cy + 7, r.label, { 'font-size': o.labelFont || 25, 'text-anchor': 'end', fill: '#222', class: 'fade', 'data-s': o.step || 0 });
      el('rect', { x: L + 1, y: cy - bw / 2, width: Math.max(0, x(r.v) - L - 1), height: bw, fill: r.color || 'var(--blue)', rx: 2,
                   class: 'barx', 'data-s': o.step || 0, style: `--d:${d}s` }, svg);
      const t = txt(svg, x(r.v) + 8, cy + 7, '', { 'font-size': o.valueFont || 22, fill: '#333', class: 'fade', 'data-s': o.step || 0, style: `--d:${d + .5}s` });
      t.innerHTML = `<tspan class="cnt" data-from="0" data-to="${r.v}" data-dur="900">${r.v}</tspan>${o.unit || ''}`;
    });
  }

  /* ---------------- slope chart (two periods) ---------------- */
  function slope(svg, o) {
    const W = o.w || 720, H = o.h || 600, x0 = o.x0 || 170, x1 = o.x1 || 440, top = o.top || 70, bot = o.bot || 500;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const y = v => top + (o.ymax - v) / (o.ymax - o.ymin) * (bot - top);
    const s = o.step || 0;
    if (o.title) txt(svg, (x0 + x1) / 2 + 30, 34, o.title, { 'font-size': 32, 'font-weight': 700, 'text-anchor': 'middle', class: 'fade', 'data-s': s });
    const g = el('g', { class: 'fade', 'data-s': s, style: '--d:.1s', stroke: '#e3e7ee', 'stroke-width': 2 }, svg);
    el('line', { x1: x0, y1: top - 10, x2: x0, y2: bot + 10 }, g); el('line', { x1: x1, y1: top - 10, x2: x1, y2: bot + 10 }, g);
    el('line', { x1: x0 - 22, y1: bot + 10, x2: x1 + 22, y2: bot + 10, stroke: '#9aa5b8' }, g);
    const gl = el('g', { class: 'fade', 'data-s': s, style: '--d:.1s', 'font-size': 28, fill: '#334', 'text-anchor': 'middle' }, svg);
    txt(gl, x0, bot + 44, o.periods?.[0] || '2006–15'); txt(gl, x1, bot + 44, o.periods?.[1] || '2016–26');
    const dl = o.drawDelay ?? .7;
    o.series.forEach((r, i) => {
      el('circle', { cx: x0, cy: y(r.from), r: 8, fill: r.color, class: 'pop', 'data-s': s, style: `--d:${.25 + i * .07}s` }, svg);
      const d = dl + i * .15;
      if (r.dashed) {
        const id = 'm' + Math.random().toString(36).slice(2, 8);
        const m = el('mask', { id, maskUnits: 'userSpaceOnUse' }, el('defs', {}, svg));
        el('line', { x1: x0, y1: y(r.from), x2: x1, y2: y(r.to), stroke: '#fff', 'stroke-width': 14, pathLength: 1, class: 'draw', 'data-s': s, style: `--d:${d}s` }, m);
        el('line', { x1: x0, y1: y(r.from), x2: x1, y2: y(r.to), stroke: r.color, 'stroke-width': 4, 'stroke-dasharray': '10 8', mask: `url(#${id})` }, svg);
      } else {
        el('line', { x1: x0, y1: y(r.from), x2: x1, y2: y(r.to), stroke: r.color, 'stroke-width': 4, pathLength: 1, class: 'draw', 'data-s': s, style: `--d:${d}s` }, svg);
      }
      el('circle', { cx: x1, cy: y(r.to), r: 8, fill: r.color, class: 'pop', 'data-s': s, style: `--d:${d + .85}s` }, svg);
      const t = txt(svg, x1 + 20, y(r.to) + 7 + (r.dy || 0), '', { 'font-size': 28, fill: r.color, class: 'fade', 'data-s': s, style: `--d:${d + .8}s` });
      t.innerHTML = `<tspan class="cnt" data-from="${Math.round(r.from)}" data-to="${Math.round(r.to)}" data-dur="900">${Math.round(r.to)}</tspan>% ${r.label}`;
    });
    for (const l of o.leftLabels) {
      txt(svg, x0 - 20, y(l.v) + 7 + (l.dy || 0), l.text, { 'font-size': 28, fill: l.color, 'text-anchor': 'end', class: 'fade', 'data-s': s, style: '--d:.45s' });
    }
    if (o.note) { const t = txt(svg, (x0 + x1) / 2 + 20, H - 12, o.note, { 'font-size': 24, fill: '#556', 'text-anchor': 'middle', class: 'fade', 'data-s': s, style: `--d:${dl + .9}s` }); }
  }

  /* ---------------- waffle (squares filled in order) ---------------- */
  function waffle(g, o) {
    const sz = o.size || 34, gap = o.gap || 7, s = o.step || 0;
    for (let i = 0; i < o.n; i++) {
      const r = Math.floor(i / o.cols), c = i % o.cols;
      const col = o.color(i);
      const lit = col !== 'var(--empty)';
      el('rect', { x: (o.x || 0) + c * (sz + gap), y: (o.y || 0) + r * (sz + gap), width: sz, height: sz, rx: 4, fill: col,
                   class: lit ? 'pop' : 'fade', 'data-s': s, style: `--d:${(o.delay || 0) + i * (o.each ?? .012) + (lit ? .5 : 0)}s` }, g);
    }
  }

  /* ---------------- engine ---------------- */
  let stage, slides, cur = 0, step = 0, busy = false;
  const maxStep = i => +slides[i].dataset.steps;

  function fit() {
    const k = Math.min(innerWidth / 1600, innerHeight / 900);
    stage.style.transform = `scale(${k}) translate(-800px, -450px)`;
  }

  function runCounters(slide, animate) {
    slide.querySelectorAll('.cnt').forEach(c => {
      const host = c.closest('[data-s]');
      const visible = !host || host.classList.contains('on');
      const to = +c.dataset.to, from = +c.dataset.from, dec = +(c.dataset.dec || 0);
      const fmt = v => v.toFixed(dec);
      if (!visible) { c.textContent = fmt(from); c._done = false; return; }
      if (c._done) return;
      c._done = true;
      if (!animate) { c.textContent = fmt(to); return; }
      const delay = (parseFloat(getComputedStyle(host).getPropertyValue('--d')) || 0) * 1000 + (+c.dataset.wait || 0);
      const dur = +c.dataset.dur || 1200, t0 = performance.now() + delay;
      const tick = now => {
        const t = Math.min(1, Math.max(0, (now - t0) / dur)), e = 1 - Math.pow(1 - t, 3);
        c.textContent = fmt(from + (to - from) * e);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  function apply(animate = true) {
    const slide = slides[cur];
    if (animate) slide.classList.remove('instant');
    slide.querySelectorAll('[data-s]').forEach(e => e.classList.toggle('on', +e.dataset.s <= step));
    slide.querySelectorAll('[data-hl]').forEach(e => e.classList.toggle('lit', +e.dataset.hl === step));
    runCounters(slide, animate);
    const done = slides.slice(0, cur).reduce((a, _, i) => a + maxStep(i) + 1, 0) + step + 1;
    const all = slides.reduce((a, _, i) => a + maxStep(i) + 1, 0);
    document.getElementById('bar').style.width = (100 * done / all) + '%';
    history.replaceState(null, '', `#${cur + 1}.${step}`);
  }

  function resetSlide(i) {
    slides[i].querySelectorAll('[data-s]').forEach(e => e.classList.remove('on'));
    slides[i].querySelectorAll('.cnt').forEach(c => { c._done = false; c.textContent = (+c.dataset.from).toFixed(+(c.dataset.dec || 0)); });
  }

  function enter(i, atEnd) {
    const prev = slides[cur];
    const pi = cur;
    cur = i; step = atEnd ? maxStep(i) : 0;
    const next = slides[cur];
    if (prev !== next) {
      prev.classList.add('leaving'); prev.classList.remove('active');
      setTimeout(() => { prev.classList.remove('leaving'); if (pi !== cur) resetSlide(pi); }, 450);
    }
    resetSlide(i);
    next.querySelectorAll('img[data-restart]').forEach(g => g.src = g.dataset.restart + '?t=' + Date.now());
    if (atEnd) {
      next.classList.add('cut', 'active', 'instant'); apply(false);
      void next.offsetWidth; getComputedStyle(next).opacity;     // flush styles while transitions are off
      next.querySelectorAll('[data-s]').forEach(e => getComputedStyle(e).opacity);
      requestAnimationFrame(() => requestAnimationFrame(() => next.classList.remove('cut')));
    } else {
      next.classList.add('active');
      requestAnimationFrame(() => requestAnimationFrame(() => apply(true)));
    }
  }

  function next() {
    if (busy) return; hideHint();
    if (step < maxStep(cur)) { step++; apply(true); return; }
    if (cur >= slides.length - 1) return;
    const z = slides[cur].querySelector('[data-zoom]');
    if (z) zoomInto(z); else enter(cur + 1, false);
  }

  // Leave a slide by diving into it (slide 4: through the hole of the gear in the transport-operator box),
  // then fade the next slide in from the box colour. The focus point travels to the screen centre while
  // the slide grows; the transform is set every frame so the browser redraws it sharply.
  function zoomInto(target) {
    busy = true;
    const sl = slides[cur];
    const focus = sl.querySelector('[data-zoom-focus]') || target;
    const k = stage.getBoundingClientRect().width / 1600;
    const sr = sl.getBoundingClientRect(), r = focus.getBoundingClientRect();
    const fx = (r.left - sr.left) / k + (+focus.dataset.fx || .5) * r.width / k;
    const fy = (r.top - sr.top) / k + (+focus.dataset.fy || .5) * r.height / k;
    const deep = focus === target ? 16 : 140;            // a gear hole is tiny: fly much further in
    const D = 1150, t0 = performance.now();
    sl.style.transformOrigin = `${fx}px ${fy}px`;
    sl.style.transition = 'none';
    const frame = now => {
      const t = Math.min(1, (now - t0) / D);
      const m = Math.min(1, t * 1.6);                      // move the hole to the centre early ...
      const mv = 1 - Math.pow(1 - m, 3);
      const sc = Math.exp(Math.log(deep) * t * t * t);     // ... and dive in with an accelerating zoom
      sl.style.transform = `translate(${(800 - fx) * mv}px, ${(450 - fy) * mv}px) scale(${sc})`;
      if (t < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    setTimeout(() => {
      stage.style.background = getComputedStyle(target).fill;   // keep the box colour behind the fade
      enter(cur + 1, false);
      setTimeout(() => {
        sl.style.transform = ''; sl.style.transformOrigin = ''; sl.style.transition = '';
        stage.style.background = ''; busy = false;
      }, 650);
    }, D);
  }
  function prev() {
    if (busy) return;
    if (step > 0) { step--; apply(true); return; }
    if (cur > 0) enter(cur - 1, true);
  }
  function goto(i) { i = Math.max(0, Math.min(slides.length - 1, i)); if (i !== cur) enter(i, false); }

  /* ---------------- slide overview: thumbnails of every slide, click to jump ---------------- */
  let ov = null;
  function buildOverview() {
    ov = document.createElement('div'); ov.id = 'overview';
    const grid = document.createElement('div'); grid.className = 'ov-grid'; ov.appendChild(grid);
    slides.forEach((sl, i) => {
      const card = document.createElement('button'); card.className = 'ov-card'; card.title = `Slide ${i + 1}`;
      const frame = document.createElement('div'); frame.className = 'ov-frame';
      const c = sl.cloneNode(true);                       // the slide in its finished state
      c.classList.remove('active', 'leaving', 'instant', 'cut'); c.classList.add('thumb');
      c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
      c.querySelectorAll('[data-s]').forEach(e => e.classList.add('on'));
      c.querySelectorAll('.cnt').forEach(e => e.textContent = (+e.dataset.to).toFixed(+(e.dataset.dec || 0)));
      c.querySelectorAll('animateMotion').forEach(a => { const g = a.parentElement; g && g.remove(); });  // no moving dots
      c.querySelectorAll('.typing').forEach(e => e.remove());
      frame.appendChild(c); card.appendChild(frame);
      const n = document.createElement('span'); n.className = 'ov-num'; n.textContent = (i === 0 || i === slides.length - 1) ? '' : i; card.appendChild(n);   // same numbers as the footers
      card.onclick = e => { e.stopPropagation(); closeOverview(); goto(i); };
      grid.appendChild(card);
    });
    ov.addEventListener('click', e => { if (e.target === ov || e.target === grid) closeOverview(); });
    document.body.appendChild(ov);
  }
  function openOverview() {
    if (!ov) buildOverview();
    ov.querySelectorAll('.ov-card').forEach((c, i) => c.classList.toggle('here', i === cur));
    ov.classList.add('on');
    const here = ov.querySelector('.ov-card.here'); here && here.scrollIntoView({ block: 'center' });
  }
  function closeOverview() { ov && ov.classList.remove('on'); }
  const overviewOpen = () => ov && ov.classList.contains('on');
  function toggleOverview() { overviewOpen() ? closeOverview() : openOverview(); }

  function hideHint() { const h = document.getElementById('hint'); if (h) h.style.opacity = 0; }
  function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1800); }
  function toggleFull() {                                 // iPhone Safari has no fullscreen API: do nothing there
    const d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else if (el.requestFullscreen || el.webkitRequestFullscreen) (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
  }

  function centreContent() {
    // Beamer centres a frame's body between the title and the footer. Measure what each slide draws,
    // centre it in that band, and shrink it slightly if it is taller than the band.
    const TOP = 198, BOTTOM = 826, MID = 504;           // measured on the PDF (1600 x 900)
    const k = stage.getBoundingClientRect().width / 1600;
    document.body.classList.add('measure');
    const svgBox = svg => {                                // drawn content only: skip defs and moving dots
      let y0 = Infinity, y1 = -Infinity;
      [...svg.children].forEach(c => {
        if (c.tagName === 'defs' || c.tagName === 'style' || c.querySelector('animateMotion')) return;
        try { const b = c.getBBox(); if (b.height) { y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y + b.height); } } catch (e) {}
      });
      return { top: y0, bottom: y1 };
    };
    slides.forEach(sl => {
      if (sl.classList.contains('dark') || sl.dataset.nocentre !== undefined || !sl.querySelector('.hdr')) return;
      const box = document.createElement('div'); box.className = 'content';
      [...sl.children].filter(c => !c.classList.contains('hdr') && !c.classList.contains('ftr') && c.tagName !== 'STYLE')
        .forEach(c => box.appendChild(c));
      sl.appendChild(box);
      sl.style.opacity = 1;
      const sr = sl.getBoundingClientRect();
      let y0 = Infinity, y1 = -Infinity;
      box.querySelectorAll(':scope > *').forEach(c => {
        let r;
        if (c.tagName === 'svg' && +c.getAttribute('width') === 1600) r = svgBox(c);
        else { const q = c.getBoundingClientRect(); if (!q.height) return; r = { top: (q.top - sr.top) / k, bottom: (q.bottom - sr.top) / k }; }
        y0 = Math.min(y0, r.top); y1 = Math.max(y1, r.bottom);
      });
      sl.style.opacity = '';
      if (!isFinite(y0)) return;
      const h = y1 - y0, room = BOTTOM - TOP;
      if (h > room) {                                      // too tall: shrink to fit, keep it centred horizontally
        const f = room / h;
        box.style.transformOrigin = `800px ${y0}px`;
        box.style.transform = `translateY(${Math.round(TOP - y0)}px) scale(${f.toFixed(3)})`;
      } else {
        let off = MID - (y0 + y1) / 2;
        off = Math.max(TOP - y0, Math.min(BOTTOM - y1, off));
        box.style.transform = `translateY(${Math.round(off)}px)`;
      }
    });
    document.body.classList.remove('measure');
  }

  function start() {
    stage = document.getElementById('stage');
    const f = new URLSearchParams(location.search).get('font');      // index.html?font=cmb or ?font=fira
    if (f === 'cmb' || f === 'fira') document.body.classList.add(f);
    slides = [...document.querySelectorAll('.slide')];
    // page numbers and footers
    // page numbers count the content slides only: the title (first) and closing (last) slides are left out
    const content = slides.length - 2;
    slides.forEach((s, i) => s.querySelectorAll('.pg').forEach(p => p.textContent = `${i}/${content}`));
    addEventListener('resize', fit); fit();

    let digits = '';
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'o' || e.key === 'O') { toggleOverview(); return; }
      if (overviewOpen()) { if (e.key === 'Escape') closeOverview(); return; }
      const k = e.key;
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(k)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
      else if (k === 'Enter') { if (digits) { goto(+digits); digits = ''; } else next(); }   // number + Enter: the number shown in the footer
      else if (/^[0-9]$/.test(k)) { digits += k; toast(`Go to slide ${digits} (Enter)`); }
      else if (k === 'f' || k === 'F') toggleFull();
      else if (k === 'b' || k === 'B' || k === '.') document.getElementById('black').classList.toggle('on');
      else if (k === 't' || k === 'T') {
        const fonts = [['', 'Latin Modern Sans (as in the PDF)'], ['cmb', 'CMU Bright (Computer Modern Bright)'], ['fira', 'Fira Sans (Metropolis theme)']];
        const i = (fonts.findIndex(f => f[0] && document.body.classList.contains(f[0])) + 1 + fonts.length) % fonts.length;
        const n = (i + 1) % fonts.length;
        document.body.classList.remove('cmb', 'fira'); if (fonts[n][0]) document.body.classList.add(fonts[n][0]);
        toast('Font: ' + fonts[n][1]);
      }
      else if (k === 'Home') goto(0);
      else if (k === 'End') goto(slides.length - 1);
    });
    stage.addEventListener('click', next);
    document.getElementById('next').onclick = e => { e.stopPropagation(); next(); };
    document.getElementById('prev').onclick = e => { e.stopPropagation(); prev(); };
    document.getElementById('full').onclick = e => { e.stopPropagation(); toggleFull(); };
    document.getElementById('grid').onclick = e => { e.stopPropagation(); toggleOverview(); };
    const nav = document.getElementById('nav'); let nt;
    addEventListener('mousemove', () => { nav.classList.add('show'); clearTimeout(nt); nt = setTimeout(() => nav.classList.remove('show'), 1800); });
    setTimeout(hideHint, 6000);

    const m = location.hash.match(/^#(\d+)\.(\d+)$/);
    const go = () => {
      centreContent();                                     // after fonts have loaded: true text sizes
      if (m) {
        cur = Math.min(slides.length - 1, Math.max(0, +m[1] - 1)); step = Math.min(+m[2], maxStep(cur));
        slides[cur].classList.add('cut', 'active'); apply(false);
        slides[cur].querySelectorAll('[data-s]').forEach(e => getComputedStyle(e).opacity);
        requestAnimationFrame(() => requestAnimationFrame(() => slides[cur].classList.remove('cut')));
      } else enter(0, false);
    };
    Promise.all([document.fonts.load('900 20px FA'), document.fonts.load('400 20px Fira'), document.fonts.load('700 20px Fira')])
      .catch(() => {}).finally(go);
  }

  return { el, txt, bars, slope, waffle, start };
})();

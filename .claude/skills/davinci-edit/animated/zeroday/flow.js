/* Zeroday explainer FLOW: shots with a moving camera and object-led transitions (from Ep 3).
 *
 *   const F = FLOW(K, Z, { duration: DUR, g0: G0, sets: ST });     // after LAB, DOOM, ZK (and SETS)
 *   const a = F.shot(0, 6.2, { world: true, cam: 'push' });          // the lab itself as a shot (camera moves lab + Zeroday)
 *   const b = F.shot(6.2, 12, { set: 'classroom', cam: 'pull', in: 'zoom', into: [175, 175, 690, 440] }, sh => { ... });
 *   const c = F.shot(12, 17, { stage: '#7fc39a', in: 'wipe' }, sh => { ... });
 *   F.done();                                                         // before Z.done()
 *
 * Rules this implements (references/animated-longform.md "Explainer flow"): the camera never sits still, environments
 * only go forward, and changes are driven by objects (zoom-through, reveal, whip wipe with streaks, colour burst),
 * not cross-dissolves. Everything is a pure function of time (seekable).
 *
 * Shot options:
 *   cam:   'push' (default, 1 -> 1.07) | 'pull' (1.09 -> 1) | 'panL' | 'panR' | 'still' | {from:[s,x,y], to:[s,x,y]}
 *          (x, y = the point the camera centres on, in the shot's 1920x1080 coordinates)
 *   in:    'cut' (default) | 'zoom' (push the PREVIOUS shot into rect `into` until it fills the frame, then land here)
 *          | 'reveal' (start close on rect `from` of THIS shot and pull back) | 'wipe' (whip pan + white speed streaks)
 *          | 'burst' (colour `c` blooms from point `at` [x,y] and clears) | 'fade' (only for lab check-ins, 0.35 s)
 *   world: true = the lab shot: the camera moves #lab, the holo-screen and Zeroday instead of a set
 *   set:   a SETS name (needs opt.sets) -> its back/front layers go into this shot; R regions in sh.R
 *   stage: a flat colour -> an abstract diagram stage with lighter drifting blobs (shade with `blob`)
 *   bg:    any CSS background behind the layers
 *   parallax: false to move all layers together (default: back .55, mid 1, front 1.35)
 *   light: a light profile for Zeroday in this shot (default: the set's SETS light, the lab's for world shots, a soft
 *          stage light for stage shots); false = leave his lighting alone. It blends over the transition.
 * sh.back / sh.s (mid) / sh.front are ZK groups (card, chip, icon, html, ...); sh.cam(at, [s, x, y], d, ease) reframes;
 * sh.light(at, profile, d) changes his lighting inside the shot (e.g. walking from the window side to the lamp).
 * Whip wipes get horizontal motion blur that follows the pan speed (#zwhipF).
 */
window.FLOW = function (K, Z, opt) {
  opt = opt || {};
  const gsap = window.gsap, tl = K.tl, DUR = opt.duration, G0 = opt.g0 || 0, ST = opt.sets;
  const stage = K.$('#stage');
  const mkDiv = (css, id) => { const d = document.createElement('div'); if (id) d.id = id; d.style.cssText = css; return d; };
  const root = mkDiv('position:absolute;inset:0;z-index:20;overflow:hidden;pointer-events:none', 'zflow'); stage.appendChild(root);
  const fx = mkDiv('position:absolute;inset:0;z-index:55;overflow:hidden;pointer-events:none', 'zfx'); stage.appendChild(fx);
  stage.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute"><defs><filter id="zwhipF" x="-5%" y="0" width="110%" height="100%"><feGaussianBlur id="zwhipB" stdDeviation="0 0"/></filter></defs></svg>');
  const whipB = document.getElementById('zwhipB');
  const DM = () => opt.doom || window.__DOOM;   // the rig, for per-shot lighting
  // load every face the sets' SVG text uses up front (text inside hidden shots would otherwise render in a fallback serif)
  stage.insertAdjacentHTML('beforeend', `<div style="position:absolute;left:-999px;top:0;opacity:0"><b style="font:700 20px 'DM Sans'">Aa</b><i style="font:500 20px 'DM Sans'">Aa</i><span style="font:400 20px 'DM Sans'">Aa</span><span style="font:700 20px 'Geist Mono'">Aa</span></div>`);
  // world camera targets: the lab, its screen and Zeroday (wrapped so his own placement stays separate)
  const doom = document.getElementById('doom'); let dmCam = null;
  if (doom) { dmCam = mkDiv('position:absolute;inset:0;z-index:40;transform-origin:0 0;pointer-events:none', 'dmCam'); doom.parentNode.insertBefore(dmCam, doom); dmCam.appendChild(doom); }
  const WORLD = ['lab', 'labScreen'].map(id => document.getElementById(id)).filter(Boolean).concat(dmCam ? [dmCam] : []);
  WORLD.forEach(el => { el.style.transformOrigin = '0 0'; });

  /* ---------- deterministic helpers ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const EASE = { io: p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, in: p => p * p * p, out: p => 1 - Math.pow(1 - p, 3),
    lin: p => p, sine: p => -(Math.cos(Math.PI * p) - 1) / 2 };
  const hash = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const camVal = (c, t) => { let cur = c.init.slice();
    for (const k of c.keys) { if (t < k.at) break; const p = EASE[k.e || 'io'](clamp((t - k.at) / k.d, 0, 1)); cur = cur.map((v, i) => v + (k.v[i] - v) * p); }
    return cur; };
  // the camera never shows past the frame's edge: the centre point is clamped so a zoomed layer still covers 1920x1080
  const xf = ([s, x, y], k) => { const sk = 1 + (s - 1) * k; let fx_ = 960 + (x - 960) * k, fy = 540 + (y - 540) * k;
    if (sk >= 1) { fx_ = clamp(fx_, 960 / sk, 1920 - 960 / sk); fy = clamp(fy, 540 / sk, 1080 - 540 / sk); }
    return `translate(${(960 - fx_ * sk).toFixed(2)}px,${(540 - fy * sk).toFixed(2)}px) scale(${sk.toFixed(4)})`; };
  const fill = ([x, y, w, h]) => [Math.max(1920 / w, 1080 / h), x + w / 2, y + h / 2];

  const shots = [], blobs = [];
  const F = { shots };

  F.shot = (t0, t1, o, build) => {
    o = o || {};
    const el = mkDiv('position:absolute;inset:0;overflow:hidden;opacity:0' + (o.bg ? ';background:' + o.bg : '') +
      (o.stage ? `;background:radial-gradient(ellipse at 50% 38%, rgba(255,255,255,.34), rgba(255,255,255,0) 58%), radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(10,4,30,.38) 100%), ${o.stage}` : ''));
    if (!o.world) root.appendChild(el);
    const layers = o.world ? [] : ['back', 'mid', 'front'].map(n => { const d = mkDiv('position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0'); d.className = 'fl ' + n; el.appendChild(d); return d; });
    const k = o.parallax === false ? [1, 1, 1] : [0.55, 1, 1.35];
    const len = Math.max(0.5, t1 - t0), mv = o.cam || 'push';
    const C = { push: [[1, 960, 540], [1.07, 960, 540]], pull: [[1.09, 960, 540], [1, 960, 540]], still: [[1, 960, 540], [1, 960, 540]],
      panL: [[1.08, 1010, 540], [1.08, 910, 540]], panR: [[1.08, 910, 540], [1.08, 1010, 540]] }[typeof mv === 'string' ? mv : ''] || [mv.from, mv.to];
    const cam = { init: C[0].slice(), keys: [{ at: t0, v: C[1], d: len, e: 'sine' }] };
    el.dataset.t0 = t0; el.dataset.t1 = t1;
    const sh = { el, t0, t1, cv: cam, k, layers, world: !!o.world, show: t0, hide: t1, fadeIn: 0, o, R: {} };
    if (!o.world) { sh.back = Z.group(layers[0]); sh.s = Z.group(layers[1]); sh.front = Z.group(layers[2]); }
    sh.cam = (at, v, d, e) => { cam.keys.push({ at, v, d: d || 0.8, e: e || 'io' }); cam.keys.sort((a, b) => a.at - b.at); return sh; };
    if (o.set) { if (!ST || !ST.def) throw new Error('FLOW: pass sets: ST to use set: ' + o.set);
      const def = ST.def(o.set); layers[0].insertAdjacentHTML('afterbegin', def.back); if (def.front) layers[2].insertAdjacentHTML('beforeend', def.front); sh.R = def.R || {}; }
    if (o.stage) F.blobs(sh, o.blob || 'rgba(255,255,255,.16)');
    const prev = shots[shots.length - 1]; shots.push(sh);
    transition(prev, sh, o.in || 'cut', o);
    sh.light = (at, p, d) => { const D = DM(); if (D && D.light) D.light(at, p, d); return sh; };
    if (o.light !== false) {   // light Zeroday for this place, blended across the transition
      const L = ST && ST.lights || {}, p = o.light || (o.world ? L.lab : o.set ? L[o.set] : o.stage && ST && ST.stageLight ? ST.stageLight(o.stage) : null);
      const W = { cut: [0, 0.01], zoom: [-0.3, 0.45], wipe: [-0.25, 0.5], burst: [-0.2, 0.25], fade: [-0.35, 0.35], reveal: [0, 0.01] }[prev ? (o.in || 'cut') : 'cut'] || [0, 0.01];
      if (p) sh.light(Math.max(0, t0 + W[0]), p, W[1]);
    }
    if (build) build(sh);
    return sh;
  };

  /* ---------- transitions ---------- */
  function transition(A, B, type, o) {
    const T = B.t0;
    if (!A || type === 'cut') return;
    if (type === 'fade') { B.fadeIn = 0.35; B.show = T - 0.35; A.hide = T; return; }
    if (type === 'zoom') {                       // push A into o.into until it fills the frame; B lands with a short settle
      const [s, x, y] = fill(o.into || [760, 340, 400, 400]), D = o.dz || 0.6;
      A.cv.keys.push({ at: T - D, v: [s * 1.04, x, y], d: D, e: 'in' }); A.cv.keys.sort((a, b) => a.at - b.at);
      const end = B.cv.keys[0].v; B.cv.init = [end[0] * 1.32, B.cv.init[1], B.cv.init[2]];
      B.cv.keys.unshift({ at: T - 0.15, v: [end[0] * 1.02, B.cv.init[1], B.cv.init[2]], d: 0.75, e: 'out' });
      B.cv.keys[1].at = T + 0.6; B.cv.keys[1].d = Math.max(0.4, B.t1 - T - 0.6);
      B.show = T - 0.15; B.fadeIn = 0.15; A.hide = T + 0.02; return;
    }
    if (type === 'reveal') {                     // B starts close on o.from and pulls back to its normal framing
      const v = fill(o.from || [760, 340, 400, 400]), D = o.dr || 1.4, end = B.cv.keys[0].v;
      B.cv.init = v; B.cv.keys = [{ at: T + (o.hold || 0.35), v: [B.cv.keys[0].v[0] === 1 ? 1.02 : end[0], 960, 540], d: D, e: 'io' },
        { at: T + (o.hold || 0.35) + D, v: end, d: Math.max(0.4, B.t1 - T - D), e: 'sine' }];
      A.hide = T; return;
    }
    if (type === 'wipe') {                       // whip pan: A leaves left, B arrives from the right, white streaks over the seam
      const D = 0.5, a = T - D / 2;
      A.hide = T + D / 2; B.show = a;
      A.slide = [a, D, 0, -1920]; B.slide = [a, D, 1920, 0];
      const st = mkDiv('position:absolute;left:0;top:0;width:3000px;height:1080px;opacity:0'); fx.appendChild(st);
      st.innerHTML = Array.from({ length: 18 }, (_, i) => { const y = Math.round(hash(i + T) * 1060), h = 2 + Math.round(hash(i * 3 + T) * (i % 4 ? 10 : 46)), w = 500 + hash(i * 7 + T) * 1600;
        return `<div style="position:absolute;left:${Math.round(hash(i * 5 + T) * 1200)}px;top:${y}px;width:${Math.round(w)}px;height:${h}px;border-radius:${h}px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,${(0.55 + hash(i + 2) * 0.45).toFixed(2)}) 35%,rgba(255,255,255,.95) 60%,rgba(255,255,255,0))"></div>`; }).join('');
      tl.set(st, { opacity: 1, x: 1900 }, a - 0.05); tl.to(st, { x: -3200, duration: D + 0.2, ease: 'power2.inOut' }, a - 0.05); tl.set(st, { opacity: 0 }, a + D + 0.2);
      return;
    }
    if (type === 'burst') {                      // a colour blooms from a point, covers the swap, clears
      const [x, y] = o.at || [960, 540], c = o.c || '#fff6c8';
      const ring = mkDiv(`position:absolute;left:${x - 50}px;top:${y - 50}px;width:100px;height:100px;border-radius:50%;background:radial-gradient(circle,#fff 0 30%,${c} 55%,${c} 100%);opacity:0`);
      fx.appendChild(ring);
      tl.set(ring, { opacity: 1, scale: 0.05 }, T - 0.45); tl.to(ring, { scale: 48, duration: 0.45, ease: 'power2.in' }, T - 0.45);
      tl.to(ring, { opacity: 0, duration: 0.4, ease: 'power1.out' }, T + 0.05); tl.set(ring, { scale: 0.05 }, T + 0.5);
      A.hide = T; return;
    }
    throw new Error('FLOW: unknown transition ' + type);
  }

  /* ---------- abstract diagram stage: lighter blobs drifting on global time ---------- */
  F.blobs = (sh, c) => {
    const n = 7, html = Array.from({ length: n }, (_, i) => { const w = 260 + hash(i + 11) * 420, h = 70 + hash(i + 5) * 60;
      return `<div class="fblob" data-i="${i}" style="position:absolute;left:0;top:${Math.round(80 + hash(i + 3) * 900)}px;width:${Math.round(w)}px;height:${Math.round(h)}px;border-radius:${Math.round(h)}px;background:${c}"></div>`; }).join('');
    sh.layers[0].insertAdjacentHTML('afterbegin', html);
    sh.layers[0].querySelectorAll('.fblob').forEach(el => blobs.push(el));
  };

  /* ---------- titles that type on, letter-spacing closing as they land ---------- */
  F.type = (g, text, o, at, d) => {
    o = o || {}; d = d || Math.min(1.1, 0.05 * text.length + 0.25);
    const sel = g.text(text.split('').map((ch, i) => `<span class="ftc" style="opacity:0">${ch === ' ' ? '&nbsp;' : ch}</span>`).join(''),
      Object.assign({ fs: o.fs || 72, c: o.c || '#121016' }, o));
    const el = K.$(sel); el.style.textShadow = o.shadow || 'none'; el.style.letterSpacing = '0.42em';
    tl.set(el, { opacity: 1 }, at);
    el.querySelectorAll('.ftc').forEach((c, i, all) => tl.set(c, { opacity: 1 }, at + d * 0.8 * i / Math.max(1, all.length - 1)));
    tl.fromTo(el, { letterSpacing: '0.42em' }, { letterSpacing: (o.ls || 0.01) + 'em', duration: d + 0.25, ease: 'power3.out' }, at);
    return sel;
  };

  /* ---------- per-frame: cameras, slides, blobs ---------- */
  const slideV = (sl, t) => { const [a, D, x0, x1] = sl, p = (t - a) / D; if (p <= 0 || p >= 1) return 0;
    return Math.abs((x1 - x0) * (p < 0.5 ? 12 * p * p : 3 * Math.pow(-2 * p + 2, 2)) / D); };   // px/s of the io ease
  function update(t) {
    let worldT = null, blur = 0;
    for (const sh of shots) {
      const vis = t >= sh.show && t < sh.hide;
      if (!sh.world) {
        let op = vis ? 1 : 0; if (vis && sh.fadeIn && t < sh.show + sh.fadeIn) op = (t - sh.show) / sh.fadeIn;
        sh.el.style.opacity = op;
        if (!vis) continue;
        const v = camVal(sh.cv, t);
        sh.layers.forEach((L, i) => { L.style.transform = xf(v, sh.k[i]); });
        let sx = 0; for (const sl of [sh.slide].filter(Boolean)) { const [a, D, x0, x1] = sl; sx = x0 + (x1 - x0) * EASE.io(clamp((t - a) / D, 0, 1)); }
        sh.el.style.transform = sx ? `translateX(${sx.toFixed(1)}px)` : '';
        const sv = sh.slide ? slideV(sh.slide, t) : 0; sh.el.style.filter = sv > 400 ? 'url(#zwhipF)' : ''; blur = Math.max(blur, sv);
      } else if (vis) {
        const v = camVal(sh.cv, t); let sx = 0;
        if (sh.slide) { const [a, D, x0, x1] = sh.slide; sx = x0 + (x1 - x0) * EASE.io(clamp((t - a) / D, 0, 1)); }
        worldT = (sx ? `translateX(${sx.toFixed(1)}px) ` : '') + xf(v, 1);
        if (sh.slide) blur = Math.max(blur, slideV(sh.slide, t));
      }
    }
    WORLD.forEach(el => { el.style.transform = worldT || ''; });
    const bw = Math.min(26, blur / 440);   // ~26 px at the peak of a 0.5 s whip
    whipB.setAttribute('stdDeviation', `${bw.toFixed(2)} 0`);
    const wf = bw > 0.9 && worldT !== null && shots.some(sh => sh.world && sh.slide && slideV(sh.slide, t) > 400);
    WORLD.forEach(el => { el.style.filter = wf ? 'url(#zwhipF)' : ''; });
    const g = G0 + t;
    blobs.forEach(el => { const i = +el.dataset.i, sp = 14 + hash(i + 1) * 22, span = 2400; el.style.transform = `translateX(${(((g * sp + hash(i) * span) % span) - 400).toFixed(1)}px)`; });
  }
  F.done = () => { shots.forEach(sh => { sh.el.dataset.t0 = sh.show; sh.el.dataset.t1 = sh.hide; }); tl.to({ p: 0 }, { p: 1, duration: DUR, ease: 'none', onUpdate() { update(this.time()); } }, 0); update(0); };
  return F;
};

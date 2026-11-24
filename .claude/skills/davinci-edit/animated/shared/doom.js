/* Dr. Doom rig for the animated long-form kit.
 *
 *   const D = DOOM(K, { duration: DUR });        // after const K = FW({...}); before K.done()
 *   D.place('corner', AT('so here is how'), 0.9);
 *
 * Everything he does is a pure function of the timeline's time, so HyperFrames can seek any frame:
 *  - mouth: driven by the chapter's voice (window.DOOM_MOUTH, injected by mk.py), four cartoon shapes
 *  - idle: breathing, a slow head drift, talk-driven head motion, automatic blinks, smoke from his
 *    broken time engine, flickering embers and the odd small spark
 *  - actions you schedule: place / look / lids / blink / tilt / nod / shake / sigh / spark / mute
 * Placement: 'center' (mid-frame, feet at y 935, ~760 px tall), 'corner' (bottom-right, ~330 px tall,
 * keeps x > 1650, y > 600 busy), 'corner-left', 'off' (out to the right), 'off-left'.
 * Rig art: shared/doom/{body,head}.png from build_rig.py; coordinates below are in that 476x732 space.
 */
window.DOOM = function (K, opt) {
  opt = opt || {};
  const gsap = window.gsap, tl = K.tl, DUR = opt.duration, FPS = opt.fps || 30;
  const MOUTH = opt.mouth || window.DOOM_MOUTH || [];
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------- markup ---------- */
  const EYE = { L: { cx: 225, cy: 167.5, rx: 12.8, ry: 7.6, px: 227.7, py: 163.4 },
                R: { cx: 268.3, cy: 167.5, rx: 15, ry: 7.8, px: 270.7, py: 163.4 } };
  const SKIN = '#E3B79A', INK = '#1b1517';
  const M = [   // mouth shapes, closed frown -> wide; [outline path, tongue cy]
    ['M230,211.5 Q248,205.5 267,212.5'],
    ['M232,210.6 Q248,206.2 265,211.6 Q249,215.6 232,210.6 Z', 0],
    ['M231,210.2 Q248,205.2 266,211.2 Q249,220.5 231,210.2 Z', 216.5],
    ['M230,209.6 Q248,204.2 267,210.6 Q249,226 230,209.6 Z', 220.5]];
  const lid = k => `<g clip-path="url(#dmClip${k})"><rect id="dmLid${k}" x="${EYE[k].cx - EYE[k].rx - 4}" y="${EYE[k].cy - EYE[k].ry - 4}" width="${EYE[k].rx * 2 + 8}" height="0" fill="${SKIN}"/>` +
    `<line id="dmLidE${k}" x1="${EYE[k].cx - EYE[k].rx - 4}" x2="${EYE[k].cx + EYE[k].rx + 4}" y1="0" y2="0" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" opacity="0"/></g>`;
  const mouthG = M.map((m, i) => i === 0
    ? `<path id="dmM0" d="${m[0]}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`
    : `<g id="dmM${i}" opacity="0"><clipPath id="dmMC${i}"><path d="${m[0]}"/></clipPath><path d="${m[0]}" fill="#3a1618"/>` +
      `<g clip-path="url(#dmMC${i})">${i > 1 ? `<path d="M229,209 Q248,203.5 268,210 L268,${i === 3 ? 213.4 : 212.6} Q248,${i === 3 ? 208.6 : 208.2} 229,${i === 3 ? 212.6 : 211.8} Z" fill="#f2eee4"/>` : ''}` +
      `${m[1] ? `<ellipse cx="249" cy="${m[1]}" rx="${i === 3 ? 9 : 7}" ry="3.6" fill="#c4535a"/>` : ''}</g>` +
      `<path d="${m[0]}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g>`).join('');
  const SMOKE = 7, puffs = Array.from({ length: SMOKE }, (_, i) => `<circle id="dmS${i}" r="6" fill="#a6a3ad" stroke="#6d6a76" stroke-width="1.4" opacity="0"/>`).join('');
  const SPK = [[116, 206, 1.1, '#c98cff'], [156, 216, 0.9, '#ffd24a'], [88, 188, 0.8, '#ffd24a'], [14, 250, 0.9, '#ffb03a'], [132, 182, 0.7, '#c98cff']];
  const sparks = SPK.map(([x, y, s, c], i) => `<g id="dmK${i}" transform="translate(${x},${y}) scale(${s})" opacity="0">` +
    `<path d="M-14,-4 L-4,-2 L-8,-14 L4,-4 L10,-12 L8,0 L16,4 L4,4 L6,14 L-2,4 L-10,10 L-6,0 Z" fill="${c}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/></g>`).join('');
  K.$('#stage').insertAdjacentHTML('beforeend', `
<div id="doom" style="position:absolute;left:722px;top:203px;width:476px;height:732px;z-index:40;transform-origin:50% 100%;pointer-events:none">
  <div id="dmShadow" style="position:absolute;left:58px;right:58px;bottom:-16px;height:40px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.55),rgba(0,0,0,0))"></div>
  <div id="dmRig" style="position:absolute;inset:0;transform-origin:250px 732px">
    <svg viewBox="0 0 476 732" width="476" height="732" style="position:absolute;inset:0;overflow:visible">
      <g id="dmGlow"><circle cx="66" cy="222" r="20" fill="#ff8a2a" opacity=".0" id="dmE0"/><circle cx="42" cy="246" r="16" fill="#ff6a1a" opacity=".0" id="dmE1"/><circle cx="114" cy="208" r="26" fill="#b86bff" opacity="0" id="dmE2"/></g>
    </svg>
    <img id="dmBody" src="doom/body.png" width="476" height="732" style="position:absolute;inset:0;filter:drop-shadow(0 10px 24px rgba(0,0,0,.45))" alt="">
    <div id="dmHead" style="position:absolute;inset:0;transform-origin:250px 236px">
      <img src="doom/head.png" width="476" height="732" style="position:absolute;inset:0" alt="">
      <svg viewBox="0 0 476 732" width="476" height="732" style="position:absolute;inset:0;overflow:visible">
        <defs>${['L', 'R'].map(k => `<clipPath id="dmClip${k}"><ellipse cx="${EYE[k].cx}" cy="${EYE[k].cy}" rx="${EYE[k].rx + 1.2}" ry="${EYE[k].ry + 1.2}"/></clipPath>`).join('')}</defs>
        ${['L', 'R'].map(k => `<g clip-path="url(#dmClip${k})"><circle id="dmP${k}" cx="${EYE[k].px}" cy="${EYE[k].py}" r="3.6" fill="${INK}"/></g>`).join('')}
        ${lid('L')}${lid('R')}
        ${mouthG}
      </svg>
    </div>
    <svg viewBox="0 0 476 732" width="476" height="732" style="position:absolute;inset:0;overflow:visible">${puffs}${sparks}</svg>
  </div>
</div>`);
  const el = id => document.getElementById(id);
  const E = { rig: el('dmRig'), head: el('dmHead'), pL: el('dmPL'), pR: el('dmPR'), lidL: el('dmLidL'), lidR: el('dmLidR'), edgeL: el('dmLidEL'), edgeR: el('dmLidER'),
    m: [0, 1, 2, 3].map(i => el('dmM' + i)), s: Array.from({ length: SMOKE }, (_, i) => el('dmS' + i)), k: SPK.map((_, i) => el('dmK' + i)), e: [0, 1, 2].map(i => el('dmE' + i)) };

  /* ---------- deterministic helpers ---------- */
  let seed = opt.seed || 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const io = p => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;          // power2.inOut
  const bump = p => (p <= 0 || p >= 1) ? 0 : Math.sin(Math.PI * p);
  const track = init => ({ init, keys: [] });
  const add = (tr, at, v, d) => { tr.keys.push({ at, v, d: Math.max(d || 0.35, 0.01) }); tr.keys.sort((a, b) => a.at - b.at); };
  const val = (tr, t) => { let cur = tr.init;
    for (const k of tr.keys) { if (t < k.at) break; const p = io(clamp((t - k.at) / k.d, 0, 1));
      cur = Array.isArray(cur) ? cur.map((c, i) => c + (k.v[i] - c) * p) : cur + (k.v - cur) * p; }
    return cur; };

  const LOOK = { camera: [0, 0], left: [-5.5, 0.6], right: [4.5, 0.6], up: [0.4, -2.2], down: [0, 3.2], 'down-left': [-5, 2.6], 'down-right': [4, 2.6], 'up-left': [-5, -1.6], 'up-right': [4, -1.6] };
  const T = { lids: track(opt.lids || 0), look: track(LOOK[opt.look || 'camera']), tilt: track(0) };
  const ev = { blink: [], nod: [], shake: [], sigh: [], spark: [], mute: [] };

  // automatic blinks every 2.6 to 5.4 s, and small ambient sparks every 2 to 4 s
  for (let t = 1.2 + rnd() * 1.5; t < DUR; t += 2.6 + rnd() * 2.8) { ev.blink.push(t); if (rnd() < 0.18) ev.blink.push(t + 0.24); }
  const amb = []; for (let t = 0.8 + rnd(); t < DUR; t += 2 + rnd() * 2) amb.push([t, Math.floor(rnd() * SPK.length)]);

  // mouth levels with hysteresis + a 2-frame minimum hold so shapes read as cartoon, not jitter
  const LV = []; { let cur = 0, held = 9;
    for (let i = 0; i < MOUTH.length; i++) { const v = MOUTH[i]; let L = v < 0.14 ? 0 : v < 0.38 ? 1 : v < 0.66 ? 2 : 3;
      if (L !== cur && held < 2) L = cur; if (L !== cur) { cur = L; held = 0; } held++; LV.push(L); } }
  const avg = []; { const R = 7; let s = 0; for (let i = 0; i < MOUTH.length + R; i++) { if (i < MOUTH.length) s += MOUTH[i]; if (i - 2 * R - 1 >= 0) s -= MOUTH[i - 2 * R - 1]; if (i - R >= 0) avg[i - R] = s / (2 * R + 1); } }

  /* ---------- per-frame update ---------- */
  const since = (list, t, d) => { let best = -1; for (const a of list) { const at = Array.isArray(a) ? a[0] : a; if (t >= at && t < at + d) best = at; } return best; };
  function update(t) {
    const f = Math.round(t * FPS), muted = ev.mute.some(([a, b]) => t >= a && t < b);
    const lv = muted ? 0 : (LV[f] || 0), av = muted ? 0 : (avg[f] || 0);
    for (let i = 0; i < 4; i++) E.m[i].setAttribute('opacity', i === lv ? 1 : 0);

    // blink + lids
    let blink = 0; const b = since(ev.blink, t, 0.2);
    if (b >= 0) { const p = t - b; blink = p < 0.06 ? p / 0.06 : p < 0.1 ? 1 : 1 - (p - 0.1) / 0.1; }
    let sighL = 0; const sg = since(ev.sigh, t, 1.4); if (sg >= 0) sighL = 0.45 * bump((t - sg) / 1.4);
    const sp = since(ev.spark, t, 0.7), spP = sp >= 0 ? (t - sp) / 0.7 : 1;
    const lids = clamp(Math.max(val(T.lids, t) + sighL - (sp >= 0 ? 0.3 * bump(spP) : 0), blink), 0, 1);
    for (const k of ['L', 'R']) { const e = EYE[k], top = e.cy - e.ry - 4, h = (e.ry * 2 + 8) * lids;
      E['lid' + k].setAttribute('height', h.toFixed(2)); const ed = E['edge' + k];
      const ey = Math.min(top + h, e.cy + e.ry - 1.5);   // shut eye keeps a lash line just inside the bottom rim
      ed.setAttribute('y1', ey.toFixed(2)); ed.setAttribute('y2', ey.toFixed(2)); ed.setAttribute('opacity', lids > 0.04 ? 1 : 0); }

    // eyes
    const [lx, ly] = val(T.look, t);
    E.pL.setAttribute('cx', (EYE.L.px + lx).toFixed(2)); E.pL.setAttribute('cy', (EYE.L.py + ly).toFixed(2));
    E.pR.setAttribute('cx', (EYE.R.px + lx).toFixed(2)); E.pR.setAttribute('cy', (EYE.R.py + ly).toFixed(2));

    // head: drift + talk motion + scheduled tilt / nod / shake / sigh / spark jolt
    let rot = val(T.tilt, t) + 0.9 * Math.sin(t * 1.19) + 0.5 * Math.sin(t * 2.71 + 1) + av * 2.2 * Math.sin(t * 2.3 + 0.4);
    let hy = -2.2 * av + 1.2 * Math.sin(t * 1.7);
    const nd = since(ev.nod, t, 0.9); if (nd >= 0) hy += 7 * bump(((t - nd) / 0.45) % 1);
    const sh = since(ev.shake, t, 0.9); if (sh >= 0) { const p = (t - sh) / 0.9; rot += 4 * Math.sin(p * Math.PI * 4) * (1 - p); }
    if (sg >= 0) { rot += 2.5 * bump((t - sg) / 1.4); hy += 8 * bump((t - sg) / 1.4); }
    let jx = 0; if (sp >= 0) { jx = 4 * Math.sin(t * 95) * (1 - spP); rot += 2.5 * Math.sin(t * 70) * (1 - spP); }
    E.head.style.transform = `translate(0px,${hy.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)`;

    // body: breathing, sigh slump, spark jolt
    const br = 1 + 0.006 * Math.sin(t * 1.75) - (sg >= 0 ? 0.012 * bump((t - sg) / 1.4) : 0);
    E.rig.style.transform = `translate(${jx.toFixed(2)}px,0px) scale(1,${br.toFixed(4)})`;

    // smoke puffs rising from the time engine
    for (let i = 0; i < SMOKE; i++) { const per = 3.4, p = (((t + i * per / SMOKE) % per) + per) % per / per, src = i % 2;
      const ex = src ? 40 : 64, ey = src ? 236 : 212, s = E.s[i];
      s.setAttribute('cx', (ex - 18 * p + 7 * Math.sin(p * 6 + i)).toFixed(1)); s.setAttribute('cy', (ey - 150 * p).toFixed(1));
      s.setAttribute('r', (4 + 15 * p).toFixed(1)); s.setAttribute('opacity', (0.6 * Math.pow(Math.sin(Math.PI * p), 0.8)).toFixed(3)); }

    // embers flicker, purple glow on a spark
    E.e[0].setAttribute('opacity', (0.28 + 0.16 * Math.sin(t * 13.1) * Math.sin(t * 7.3)).toFixed(3));
    E.e[1].setAttribute('opacity', (0.24 + 0.14 * Math.sin(t * 11.7 + 2) * Math.sin(t * 5.9)).toFixed(3));
    E.e[2].setAttribute('opacity', (sp >= 0 ? 0.55 * (1 - spP) : 0).toFixed(3));
    for (let i = 0; i < SPK.length; i++) { let o = 0;
      if (sp >= 0) o = Math.max(o, (Math.sin(t * 60 + i * 2) > -0.3 ? 1 : 0.2) * (1 - spP));
      for (const [a, j] of amb) if (j === i && t >= a && t < a + 0.14) o = Math.max(o, 0.9);
      E.k[i].setAttribute('opacity', o.toFixed(2)); }
  }

  /* ---------- placement ---------- */
  const POS = { center: { x: 0, y: 0, scale: 1.04 }, corner: { x: 812, y: 0, scale: 0.45 }, 'corner-left': { x: -812, y: 0, scale: 0.45 },
    off: { x: 1320, y: 0, scale: 1.04 }, 'off-left': { x: -1320, y: 0, scale: 1.04 } };
  gsap.set('#doom', POS[opt.at || 'center']);
  tl.to({ p: 0 }, { p: 1, duration: DUR, ease: 'none', onUpdate() { update(this.time()); } }, 0);
  update(0);

  const D = {
    /** Move him: 'center' | 'corner' | 'corner-left' | 'off' | 'off-left'. Smooth, no bounce. */
    place(where, at, d) { const p = POS[where]; if (!p) throw new Error('DOOM.place: unknown spot ' + where);
      tl.to('#doom', { x: p.x, y: p.y, scale: p.scale, duration: d || 0.9, ease: 'power3.inOut' }, at); return D; },
    /** Eye direction: a LOOK name or [dx, dy] in rig pixels. Corner Doom usually looks 'left' at the infographic. */
    look(at, dir, d) { add(T.look, at, Array.isArray(dir) ? dir : LOOK[dir], d || 0.25); return D; },
    /** Upper lids: 0 open, 0.35 deadpan, 0.6 sleepy/unimpressed, 1 shut. */
    lids(at, amt, d) { add(T.lids, at, amt, d || 0.3); return D; },
    blink(at) { ev.blink.push(at); return D; },
    /** Head tilt in degrees (+ = toward his left / screen right). Holds until the next tilt. */
    tilt(at, deg, d) { add(T.tilt, at, deg, d || 0.5); return D; },
    nod(at) { ev.nod.push(at); return D; },
    shake(at) { ev.shake.push(at); return D; },
    sigh(at) { ev.sigh.push(at); return D; },
    /** Time engine sparks: burst, purple flash, body jolt, eyes pop. Pair with a glitch/zap SFX. */
    spark(at) { ev.spark.push(at); return D; },
    /** Keep the mouth shut between a and b (music stings, someone else's audio). */
    mute(a, b) { ev.mute.push([a, b]); return D; },
    update
  };
  return D;
};

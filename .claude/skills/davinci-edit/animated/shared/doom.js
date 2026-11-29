/* Dr. Zeroday rig for the animated long-form kit (the code keeps its DOOM name).
 *
 *   const D = DOOM(K, { duration: DUR });        // after const K = FW({...}); before K.done()
 *   D.place('corner', AT('so here is how'), 0.9);
 *
 * Everything he does is a pure function of the timeline's time, so HyperFrames can seek any frame:
 *  - mouth: visemes from the words (window.DOOM_VIS, 8 shapes + breath, from shared/doom/visemes.py via mk.py), depth from
 *    the voice's loudness (window.DOOM_MOUTH); without DOOM_VIS the old four loudness shapes
 *  - set lighting: D.light(at, profile, d) tints him, rims his lit edge, shades the far side and throws the floor shadow
 *    away from the light (FLOW does it per shot from the SETS light profiles)
 *  - follow-through: the head drags behind lean/hop/moves, the glitch hand trails its arm (eased, never overshoots)
 *  - idle: breathing, slow head drift, talk-driven head motion, automatic blinks, smoke and sparks from the
 *    time-engine cube, a teal light leak, visor shimmer
 *  - actions you schedule: place / look / lids / blink / tilt / nod / shake / sigh / spark / glitch / mute
 *  - body (2026-11-25): two forearms on his left sleeve (cube arm + the extra "glitch hand"), legs, lean, hop, walk.
 *    Gestures: point / present / count / thumbsUp / thumbsDown / wave / shrug / raiseCube / shakeCube / wrong / lean /
 *    hop / walk. While he talks and no gesture is scheduled, small automatic beat gestures run off WORDS (opt.auto:
 *    false turns them off), the body sways and breathes, and the glitch hand does its own thing now and then
 *    (opt.gags: false turns that off). His right sleeve is empty on purpose: never draw a hand there.
 * Placement: 'center' (mid-frame, feet at y 935, 760 px tall, fills x ~780-1140), 'corner' (bottom-right,
 * 330 px tall, fills x ~1694-1850, y ~605-935), 'corner-left', 'off' (out right), 'off-left'.
 * Art: shared/doom/{body,head}.png from build_rig.py. Every number in RIG is in that 321x677 cutout's space.
 */
window.DOOM = function (K, opt) {
  opt = opt || {};
  const gsap = window.gsap, tl = K.tl, DUR = opt.duration, FPS = opt.fps || 30;
  const MOUTH = opt.mouth || window.DOOM_MOUTH || [];
  const T0 = opt.t0 || 0;   // the chapter's start in the whole video: idle motion runs on global time so chapter joins don't jump

  /* ---------- the drawing's measurements ---------- */
  const RIG = {
    W: 321, H: 677, pivot: [216, 186],
    eyes: { L: { cx: 191.5, cy: 104, rx: 15, ry: 12.5, lid: 101.6, px: 192.6, py: 103.8 },
            R: { cx: 240.5, cy: 104, rx: 15, ry: 12.5, lid: 101.6, px: 241.5, py: 103.8 } },
    lidFill: '#94BDAF', lidInk: '#1f5f58', pupil: '#1d5a53',
    mouth: { cx: 216, cy: 155.6, w: 22 }, mouthInk: '#2b1b1b',
    visor: [142, 84, 133, 46],                      // x, y, w, h: the glass, for shimmer and glitch
    smoke: [[46, 202], [30, 208]], ember: [72, 212], leak: [42, 230],
    armC: [100, 314], armG: [117, 345], wrist: [112, 428], hipL: [160, 482], hipR: [240, 482],
    sparks: [[76, 208, 1, '#ffb347'], [16, 204, 0.8, '#5ff2dc'], [60, 194, 0.7, '#ffb347'], [90, 228, 0.8, '#5ff2dc'], [28, 190, 0.6, '#ffd36a']]
  };
  const { W, H } = RIG, EYE = RIG.eyes;
  const SPOT = { center: 760 / H, corner: 330 / H };

  /* ---------- markup ---------- */
  const m = RIG.mouth, op = [0, 3.4, 6.8, 10.5], wf = [1, 0.78, 0.84, 0.9];
  const shape = (L, k) => { k = k || 0; const x0 = m.cx - m.w * wf[L], x1 = m.cx + m.w * wf[L], y = m.cy, yc = y - 3.6 * k;
    return `M${x0.toFixed(2)},${yc.toFixed(2)} Q${m.cx},${(y - 2.6 + 1.6 * k).toFixed(2)} ${x1.toFixed(2)},${yc.toFixed(2)} Q${m.cx},${(y + op[L] * 2 + 2.4 * k).toFixed(2)} ${x0.toFixed(2)},${yc.toFixed(2)} Z`; };
  const teeth = (L, k) => { k = k || 0; const x0 = m.cx - m.w * wf[L], x1 = m.cx + m.w * wf[L], y = m.cy, yc = y - 3.6 * k;
    return `M${x0.toFixed(2)},${yc.toFixed(2)} Q${m.cx},${(y - 2.6 + 1.6 * k).toFixed(2)} ${x1.toFixed(2)},${yc.toFixed(2)} L${x1.toFixed(2)},${(yc + 2.2).toFixed(2)} Q${m.cx},${(y - 0.4 + 1.6 * k).toFixed(2)} ${x0.toFixed(2)},${(yc + 2.2).toFixed(2)} Z`; };
  const closed = k => { k = k || 0; return `M${m.cx - m.w},${(m.cy + 1 - 4.2 * k).toFixed(2)} Q${m.cx},${(m.cy - 2 + 6 * k).toFixed(2)} ${m.cx + m.w},${(m.cy + 1 - 4.2 * k).toFixed(2)}`; };
  const mouthG = [0, 1, 2, 3].map(L => L === 0
    ? `<path id="dmM0" d="${closed(0)}" fill="none" stroke="${RIG.mouthInk}" stroke-width="2.4" stroke-linecap="round"/>`
    : `<g id="dmM${L}" opacity="0"><clipPath id="dmMC${L}"><path id="dmMCp${L}" d="${shape(L)}"/></clipPath><path id="dmMF${L}" d="${shape(L)}" fill="#3a1618"/>` +
      `<g clip-path="url(#dmMC${L})">${L > 1 ? `<path id="dmMT${L}" d="${teeth(L)}" fill="#f2eee4"/>` : ''}` +
      `${L > 1 ? `<ellipse cx="${m.cx}" cy="${m.cy + op[L] * 0.95}" rx="${m.w * 0.42}" ry="3.2" fill="#c4535a"/>` : ''}</g>` +
      `<path id="dmMO${L}" d="${shape(L)}" fill="none" stroke="${RIG.mouthInk}" stroke-width="2.2" stroke-linejoin="round"/></g>`).join('');
  /* ---------- viseme mouth (2026-11-26): mouth shapes from the sounds of the words (window.DOOM_VIS, one letter per frame
     from shared/doom/visemes.py). X rest, A M/B/P pressed, B teeth together (most consonants, "ee"), C open (eh, ae),
     D wide (ah), E rounded (oh, er, r), F puckered (oo, w), G F/V teeth on lip, H L (tongue up), P breath before a line.
     w = half-width factor, o = depth below the lip line, rd = roundness (0 = wide smile-able slot, 1 = oval),
     tt = top-teeth band, tb = bottom-teeth band, tg = tongue (0 none, 1 low, 2 raised), ins = inside colour. ---------- */
  const VIS = {
    B: { w: 0.9, o: 3.2, rd: 0, tt: 1.9, tb: 1.6, tg: 0 }, C: { w: 0.88, o: 6.6, rd: 0.1, tt: 2.2, tb: 0, tg: 1 },
    D: { w: 0.95, o: 10.5, rd: 0.05, tt: 2.4, tb: 0, tg: 1 }, E: { w: 0.7, o: 7.2, rd: 0.55, tt: 1.8, tb: 0, tg: 1 },
    F: { w: 0.42, o: 7.4, rd: 1, tt: 0, tb: 0, tg: 0 }, G: { w: 0.78, o: 5, rd: 0, tt: 2.4, tb: 0, tg: 0, ins: '#d8707a' },
    H: { w: 0.86, o: 6, rd: 0.1, tt: 2, tb: 0, tg: 2 }, P: { w: 0.5, o: 3.2, rd: 0.7, tt: 0, tb: 0, tg: 0 }
  };
  const VRANK = { X: 0, A: 0, B: 1, G: 1, P: 1, F: 2, E: 2, H: 2, C: 2, D: 3 };
  const vShape = (v, o, k) => { const kk = k * (1 - v.rd * 0.7), x0 = m.cx - m.w * v.w, x1 = m.cx + m.w * v.w, yc = m.cy - 3.6 * kk;
    const top = m.cy - 2.6 + 1.6 * kk - v.rd * o * 0.9, bot = m.cy + o * 2 + 2.4 * kk;
    return { d: `M${x0.toFixed(2)},${yc.toFixed(2)} Q${m.cx},${top.toFixed(2)} ${x1.toFixed(2)},${yc.toFixed(2)} Q${m.cx},${bot.toFixed(2)} ${x0.toFixed(2)},${yc.toFixed(2)} Z`,
      x0, x1, yc, top, bot }; };
  const vBand = (s, h, fromTop) => fromTop
    ? `M${s.x0.toFixed(2)},${s.yc.toFixed(2)} Q${m.cx},${s.top.toFixed(2)} ${s.x1.toFixed(2)},${s.yc.toFixed(2)} L${s.x1.toFixed(2)},${(s.yc + h).toFixed(2)} Q${m.cx},${(s.top + h * 2).toFixed(2)} ${s.x0.toFixed(2)},${(s.yc + h).toFixed(2)} Z`
    : `M${s.x0.toFixed(2)},${s.yc.toFixed(2)} Q${m.cx},${s.bot.toFixed(2)} ${s.x1.toFixed(2)},${s.yc.toFixed(2)} L${s.x1.toFixed(2)},${(s.yc - h).toFixed(2)} Q${m.cx},${(s.bot - h * 2).toFixed(2)} ${s.x0.toFixed(2)},${(s.yc - h).toFixed(2)} Z`;
  const visG = `<g id="dmV" opacity="0"><clipPath id="dmVC"><path id="dmVCp" d=""/></clipPath><path id="dmVF" d="" fill="#3a1618"/>` +
    `<g clip-path="url(#dmVC)"><ellipse id="dmVTg" cx="${m.cx}" cy="${m.cy}" rx="${m.w * 0.42}" ry="3.2" fill="#c4535a"/><path id="dmVTt" d="" fill="#f2eee4"/><path id="dmVTb" d="" fill="#f2eee4"/></g>` +
    `<path id="dmVO" d="" fill="none" stroke="${RIG.mouthInk}" stroke-width="2.2" stroke-linejoin="round"/></g>` +
    `<path id="dmVA" d="" fill="none" stroke="${RIG.mouthInk}" stroke-width="2.9" stroke-linecap="round" opacity="0"/>` +
    `<path id="dmVAl" d="M${m.cx - 9},${m.cy + 3.4} Q${m.cx},${m.cy + 6.6} ${m.cx + 9},${m.cy + 3.4}" fill="none" stroke="${RIG.mouthInk}" stroke-width="1.6" stroke-linecap="round" opacity="0"/>`;
  const eyeDefs = ['L', 'R'].map(k => { const e = EYE[k];
    return `<clipPath id="dmClip${k}"><ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx - 0.8}" ry="${e.ry - 0.8}"/></clipPath>` +
      `<clipPath id="dmBelow${k}"><rect x="${e.cx - e.rx - 2}" y="${e.lid + 0.6}" width="${e.rx * 2 + 4}" height="${e.ry * 2}"/></clipPath>`; }).join('');
  const eyeG = ['L', 'R'].map(k => { const e = EYE[k], x = e.cx - e.rx - 2, w = e.rx * 2 + 4;
    return `<g clip-path="url(#dmClip${k})"><g clip-path="url(#dmBelow${k})"><circle id="dmP${k}" cx="${e.px}" cy="${e.py}" r="3.3" fill="${RIG.pupil}"/></g>` +
      `<rect id="dmLid${k}" x="${x}" y="${e.lid}" width="${w}" height="0" fill="${RIG.lidFill}"/>` +
      `<line id="dmLidE${k}" x1="${x}" x2="${x + w}" y1="0" y2="0" stroke="${RIG.lidInk}" stroke-width="2.2" stroke-linecap="round" opacity="0"/></g>`; }).join('');
  // wide eyes: cover the drawn half-lid with eye white, a full pupil, and a high lid line (opacity = how wide)
  const wideG = ['L', 'R'].map(k => { const e = EYE[k];
    return `<g id="dmWide${k}" opacity="0"><g clip-path="url(#dmClip${k})"><rect x="${e.cx - e.rx - 2}" y="${e.cy - e.ry - 1}" width="${e.rx * 2 + 4}" height="${e.lid - (e.cy - e.ry) + 3.4}" fill="#9ae0d8"/>` +
      `<circle id="dmPW${k}" cx="${e.px}" cy="${e.py}" r="3.6" fill="${RIG.pupil}"/></g>` +
      `<path d="M${e.cx - e.rx + 1},${e.cy - e.ry * 0.35} Q${e.cx},${e.cy - e.ry - 2.5} ${e.cx + e.rx - 1},${e.cy - e.ry * 0.35}" fill="none" stroke="${RIG.lidInk}" stroke-width="2.2" stroke-linecap="round"/></g>`; }).join('');
  const SMOKE = 7, puffs = Array.from({ length: SMOKE }, (_, i) => `<circle id="dmS${i}" r="5" fill="#a9a7b0" stroke="#6d6a76" stroke-width="1.2" opacity="0"/>`).join('');
  const sparks = RIG.sparks.map(([x, y, s, c], i) => `<g id="dmK${i}" transform="translate(${x},${y}) scale(${s})" opacity="0">` +
    `<path d="M-13,-4 L-4,-2 L-7,-13 L4,-4 L9,-11 L7,0 L15,4 L4,4 L5,13 L-2,4 L-9,9 L-5,0 Z" fill="${c}" stroke="#1b1517" stroke-width="1.5" stroke-linejoin="round"/></g>`).join('');
  const [vx, vy, vw, vh] = RIG.visor;
  const SK = '#EBCCB7', SKD = '#D7B49E', INK = '#1d1517';
  const fing = (x, y, len, ang, w) => `<g transform="translate(${x},${y}) rotate(${ang || 0})"><rect x="${-(w || 8.6) / 2}" y="-4" width="${w || 8.6}" height="${len + 4}" rx="${(w || 8.6) / 2}" fill="${SK}" stroke="${INK}" stroke-width="2.4"/></g>`;
  const palm = (y0, y1) => `<rect x="-15.5" y="${y0}" width="31" height="${y1 - y0}" rx="11" fill="${SK}" stroke="${INK}" stroke-width="2.6"/>` +
    `<path d="M-10,${y1 - 6} q10,4 20,0" fill="none" stroke="${SKD}" stroke-width="3" stroke-linecap="round"/>`;
  const knuck = n => Array.from({ length: n }, (_, i) => `<path d="M${-12 + i * 8},${33} q4,4 8,0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`).join('');
  const thumbSide = `<g transform="translate(13,12) rotate(-28)"><rect x="-4.6" y="-3" width="9.2" height="19" rx="4.6" fill="${SK}" stroke="${INK}" stroke-width="2.4"/></g>`;
  const POSES = {
    fist: palm(0, 34) + knuck(4) + thumbSide,
    point: fing(-9, 30, 30, 0) + palm(0, 34) + knuck(3).replace(/M-12/, 'M-4') + thumbSide,
    thumb: palm(0, 34) + knuck(4) + fing(9, 22, 30, -4, 10),
    palm: fing(-11, 30, 22, 12) + fing(-3.5, 31, 27, 4) + fing(4, 31, 26, -4) + fing(11, 29, 20, -13) + palm(0, 34) +
          `<g transform="translate(14,12) rotate(-62)"><rect x="-4.6" y="-3" width="9.2" height="21" rx="4.6" fill="${SK}" stroke="${INK}" stroke-width="2.4"/></g>`,
    one: fing(-9, 30, 28, 0) + palm(0, 34) + thumbSide,
    two: fing(-9, 30, 28, 6) + fing(-1, 31, 30, -4) + palm(0, 34) + thumbSide,
    three: fing(-10, 30, 26, 10) + fing(-2, 31, 30, 0) + fing(6, 30, 27, -9) + palm(0, 34) + thumbSide
  };
  const poseNames = Object.keys(POSES);
  const poseG = poseNames.map(n => `<g id="dmH_${n}" opacity="0">${POSES[n]}</g>`).join('');
  const [ax, ay] = RIG.armC, [gx, gy] = RIG.armG, [wx, wy] = RIG.wrist;
  K.$('#stage').insertAdjacentHTML('beforeend', `
<div id="doom" style="position:absolute;left:${960 - W / 2}px;top:${935 - H}px;width:${W}px;height:${H}px;z-index:40;transform-origin:50% 100%;pointer-events:none">
  <svg width="0" height="0" style="position:absolute"><defs>
    <filter id="dmLightF" x="-6%" y="-4%" width="112%" height="108%" color-interpolation-filters="sRGB">
      <feFlood id="dmLfA" flood-color="#ffffff"/><feComposite in2="SourceAlpha" operator="in" result="amb"/>
      <feBlend in="SourceGraphic" in2="amb" mode="multiply" result="base"/>
      <feOffset id="dmLfSo" in="SourceAlpha" dx="0" dy="0" result="so"/><feComposite in="SourceAlpha" in2="so" operator="out" result="sm"/>
      <feGaussianBlur in="sm" stdDeviation="6" result="smb"/><feFlood id="dmLfSc" flood-color="#1c1536" flood-opacity="0"/>
      <feComposite in2="smb" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="shd"/>
      <feBlend in="shd" in2="base" mode="multiply" result="b2"/>
      <feMorphology in="SourceAlpha" operator="erode" radius="2.4" result="er"/><feOffset id="dmLfRo" in="er" dx="0" dy="0" result="ro"/><feComposite in="er" in2="ro" operator="out" result="rm"/>
      <feGaussianBlur in="rm" stdDeviation="1.2" result="rmb"/><feFlood id="dmLfRc" flood-color="#ffffff" flood-opacity="0"/>
      <feComposite in2="rmb" operator="in"/><feComposite in2="er" operator="in" result="rim"/>
      <feBlend in="rim" in2="b2" mode="screen" result="b3"/><feComposite in="b3" in2="SourceAlpha" operator="in"/>
    </filter></defs></svg>
  <div id="dmShadow" style="position:absolute;left:40px;right:40px;bottom:-14px;height:34px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.55),rgba(0,0,0,0))"></div>
  <div id="dmRig" style="position:absolute;inset:0;transform-origin:${RIG.pivot[0]}px ${H}px;filter:drop-shadow(0 10px 24px rgba(0,0,0,.45))">
   <div id="dmLit" style="position:absolute;inset:0">
    <img id="dmLegL" src="doom/legL.png" width="${W}" height="${H}" style="position:absolute;inset:0;transform-origin:${RIG.hipL[0]}px ${RIG.hipL[1]}px" alt="">
    <img id="dmLegR" src="doom/legR.png" width="${W}" height="${H}" style="position:absolute;inset:0;transform-origin:${RIG.hipR[0]}px ${RIG.hipR[1]}px" alt="">
    <img id="dmBody" src="doom/body.png" width="${W}" height="${H}" style="position:absolute;inset:0" alt="">
    <div id="dmHead" style="position:absolute;inset:0;transform-origin:${RIG.pivot[0]}px ${RIG.pivot[1]}px">
      <img src="doom/head.png" width="${W}" height="${H}" style="position:absolute;inset:0" alt="">
      <div id="dmFace" style="position:absolute;left:128px;top:14px;width:176px;height:186px;pointer-events:none"></div>
      <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position:absolute;inset:0;overflow:visible">
        <defs>${eyeDefs}<clipPath id="dmVis"><rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" rx="6"/></clipPath></defs>
        <ellipse id="dmBlL" cx="181" cy="137" rx="15" ry="7" fill="#ff7f93" opacity="0"/><ellipse id="dmBlR" cx="251" cy="137" rx="15" ry="7" fill="#ff7f93" opacity="0"/>
        ${eyeG}${wideG}
        <path id="dmHapL" d="M178,109 Q191.5,95 205,109" fill="none" stroke="${RIG.lidInk}" stroke-width="3" stroke-linecap="round" opacity="0"/>
        <path id="dmHapR" d="M227,109 Q240.5,95 254,109" fill="none" stroke="${RIG.lidInk}" stroke-width="3" stroke-linecap="round" opacity="0"/>
        <path id="dmBrowL" d="M172,80 Q188,76.6 205,80" fill="none" stroke="#2a1d1a" stroke-width="4.4" stroke-linecap="round"/>
        <path id="dmBrowR" d="M226,80 Q242,76.6 257,80" fill="none" stroke="#2a1d1a" stroke-width="4.4" stroke-linecap="round"/>
        ${mouthG}${visG}
        ${Array.from({ length: 4 }, (_, i) => `<circle id="dmSt${i}" r="6" fill="#f4f4f8" stroke="#b9b9c6" stroke-width="1.4" opacity="0"/>`).join('')}
        <g clip-path="url(#dmVis)"><rect id="dmShine" x="${vx - 40}" y="${vy - 10}" width="18" height="${vh + 20}" fill="#e8fffb" opacity=".22" transform="skewX(-20)"/>
          <rect id="dmGlitch" x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#ff4d5e" opacity="0"/>
          <g id="dmIcons" transform="translate(${vx + vw / 2},${vy + vh / 2})">
            <g id="dmIc_heart" opacity="0"><path d="M0,10 C-16,-2 -12,-14 -4,-12 C-1,-11 0,-8 0,-7 C0,-8 1,-11 4,-12 C12,-14 16,-2 0,10 Z" fill="#ff4d8d" stroke="#1b1517" stroke-width="1.6"/></g>
            <g id="dmIc_flame" opacity="0"><path d="M0,12 C-12,8 -10,-4 -4,-8 C-4,-2 0,0 2,-4 C2,-10 -2,-12 0,-16 C10,-8 14,6 0,12 Z" fill="#ff5a2a" stroke="#1b1517" stroke-width="1.6"/></g>
            <g id="dmIc_drop" opacity="0"><path d="M0,-14 C6,-4 10,2 10,6 A10,10 0 0 1 -10,6 C-10,2 -6,-4 0,-14 Z" fill="#5ab4ff" stroke="#1b1517" stroke-width="1.6"/></g>
            <g id="dmIc_spark" opacity="0"><path d="M0,-15 L4,-4 L15,0 L4,4 L0,15 L-4,4 L-15,0 L-4,-4 Z" fill="#ffd84a" stroke="#1b1517" stroke-width="1.6"/></g>
            <g id="dmIc_ha" opacity="0"><text x="0" y="6" text-anchor="middle" font-family="Geist Mono, monospace" font-weight="800" font-size="17" fill="#ffd84a" stroke="#1b1517" stroke-width=".8">HA</text></g>
            <g id="dmIc_q" opacity="0"><text x="0" y="7" text-anchor="middle" font-family="Geist Mono, monospace" font-weight="800" font-size="19" fill="#ffd84a" stroke="#1b1517" stroke-width=".8">?!</text></g>
          </g>
          <g id="dmWarn\" opacity="0" transform="translate(${vx + vw / 2},${vy + vh / 2})"><path d="M0,-13 L14,11 L-14,11 Z" fill="#ff4d5e" stroke="#1b1517" stroke-width="2" stroke-linejoin="round"/><rect x="-1.6" y="-5" width="3.2" height="9" fill="#fff"/><circle cx="0" cy="7.4" r="1.8" fill="#fff"/></g></g>
      </svg>
    </div>
    <div id="dmArmC" style="position:absolute;inset:0;transform-origin:${ax}px ${ay}px">
      <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position:absolute;inset:0;overflow:visible">
        <circle id="dmE0" cx="${RIG.ember[0]}" cy="${RIG.ember[1]}" r="14" fill="#ff8a2a" opacity="0"/>
        <circle id="dmE1" cx="${RIG.leak[0]}" cy="${RIG.leak[1]}" r="34" fill="#3ff0d0" opacity="0"/>
      </svg>
      <img src="doom/armC.png" width="${W}" height="${H}" style="position:absolute;inset:0" alt="">
    </div>
    <div id="dmArmG" style="position:absolute;inset:0;transform-origin:${gx}px ${gy}px">
      <img src="doom/armG.png" width="${W}" height="${H}" style="position:absolute;inset:0" alt="">
      <div id="dmHandG" style="position:absolute;inset:0;transform-origin:${wx}px ${wy}px">
        <img id="dmHandImg" src="doom/handG.png" width="${W}" height="${H}" style="position:absolute;inset:0" alt="">
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position:absolute;inset:0;overflow:visible"><g transform="translate(${wx},${wy - 2})">${poseG}</g></svg>
      </div>
    </div>
    <img src="doom/cuff.png" width="${W}" height="${H}" style="position:absolute;inset:0" alt="">
   </div>
    <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position:absolute;inset:0;overflow:visible">${puffs}${sparks}</svg>
  </div>
</div>`);
  const el = id => document.getElementById(id);
  const E = { rig: el('dmRig'), head: el('dmHead'), pL: el('dmPL'), pR: el('dmPR'), lidL: el('dmLidL'), lidR: el('dmLidR'), edgeL: el('dmLidEL'), edgeR: el('dmLidER'),
    m: [0, 1, 2, 3].map(i => el('dmM' + i)), s: Array.from({ length: SMOKE }, (_, i) => el('dmS' + i)), k: RIG.sparks.map((_, i) => el('dmK' + i)),
    e: [el('dmE0'), el('dmE1')], shine: el('dmShine'), glitch: el('dmGlitch'), warn: el('dmWarn'),
    armC: el('dmArmC'), armG: el('dmArmG'), handG: el('dmHandG'), handImg: el('dmHandImg'), legL: el('dmLegL'), legR: el('dmLegR'),
    pose: Object.fromEntries(poseNames.map(n => [n, el('dmH_' + n)])),
    mf: [0, 1, 2, 3].map(L => L ? [el('dmMCp' + L), el('dmMF' + L), el('dmMO' + L), el('dmMT' + L)] : null),
    brow: [el('dmBrowL'), el('dmBrowR')], hap: [el('dmHapL'), el('dmHapR')], wide: [el('dmWideL'), el('dmWideR')], pw: [el('dmPWL'), el('dmPWR')],
    blush: [el('dmBlL'), el('dmBlR')], st: [0, 1, 2, 3].map(i => el('dmSt' + i)),
    ic: Object.fromEntries(['heart', 'flame', 'drop', 'spark', 'ha', 'q'].map(n => [n, el('dmIc_' + n)])),
    v: { g: el('dmV'), cp: el('dmVCp'), f: el('dmVF'), tg: el('dmVTg'), tt: el('dmVTt'), tb: el('dmVTb'), o: el('dmVO'), a: el('dmVA'), al: el('dmVAl') },
    lit: el('dmLit'), shadow: el('dmShadow'), lf: { a: el('dmLfA'), so: el('dmLfSo'), sc: el('dmLfSc'), ro: el('dmLfRo'), rc: el('dmLfRc') } };
  const VISF = opt.visemes === false ? '' : String(opt.visemes || window.DOOM_VIS || '');   // one viseme letter per frame (empty = the old 4-level mouth)
  const rotP = (x, y, [px, py], deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r), dx = x - px, dy = y - py;
    return [px + dx * c - dy * sn, py + dx * sn + dy * c]; };

  /* ---------- deterministic helpers ---------- */
  let seed = opt.seed || 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const io = p => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  const bump = p => (p <= 0 || p >= 1) ? 0 : Math.sin(Math.PI * p);
  const track = init => ({ init, keys: [] });
  const add = (tr, at, v, d) => { tr.keys.push({ at, v, d: Math.max(d || 0.35, 0.01) }); tr.keys.sort((a, b) => a.at - b.at); };
  const val = (tr, t) => { let cur = tr.init;
    for (const k of tr.keys) { if (t < k.at) break; const p = io(clamp((t - k.at) / k.d, 0, 1));
      cur = Array.isArray(cur) ? cur.map((c, i) => c + (k.v[i] - c) * p) : cur + (k.v - cur) * p; }
    return cur; };

  const LOOK = { camera: [0, 0], left: [-6, 0.8], right: [5.5, 0.8], up: [0.3, -1.2], down: [0, 3.6], 'down-left': [-5.5, 3], 'down-right': [5, 3], 'up-left': [-5.5, -1], 'up-right': [5, -1] };
  const T = { lids: track(opt.lids || 0), look: track(LOOK[opt.look || 'camera']), tilt: track(0),
    armC: track(0), armG: track(0), wrist: track(0), lean: track(0), sink: track(0),
    brow: track([0, 0]), skep: track(0), wide: track(0), happy: track(0), blush: track(0), smile: track(0), open: track(0), bounce: track(0),
    dim: track(0), steam: track(0), mlids: track(0),
    // light: [lx, ly, key r,g,b, amb r,g,b, amb strength, rim, form shade, floor-shadow strength]
    light: track([-0.6, -0.8, 255, 255, 255, 255, 255, 255, 0, 0, 0, 1]) };
  let litOn = false;
  const hex3 = h => { h = String(h || '#ffffff').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const rgb = (r, g, b) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  const moves = [];   // [at, d, dx] of place/walk, for lean-into-the-move follow-through
  const ev = { blink: [], nod: [], shake: [], sigh: [], spark: [], glitch: [], mute: [],
    hop: [], walk: [], wave: [], cshake: [], flick: [], pose: [], icon: [], moods: [], dance: [] };
  const busy = { C: [], G: [] };   // explicit gesture windows; automatic gestures stay out of them
  const isBusy = (arm, a, b) => busy[arm].some(([x, y]) => a < y && b > x);
  for (let t = 1.2 + rnd() * 1.5; t < DUR; t += 2.6 + rnd() * 2.8) { ev.blink.push(t); if (rnd() < 0.18) ev.blink.push(t + 0.24); }
  const amb = []; for (let t = 0.8 + rnd(); t < DUR; t += 2 + rnd() * 2.2) amb.push([t, Math.floor(rnd() * RIG.sparks.length)]);

  const LV = []; { let cur = 0, held = 9;
    for (let i = 0; i < MOUTH.length; i++) { const v = MOUTH[i]; let L = v < 0.14 ? 0 : v < 0.38 ? 1 : v < 0.66 ? 2 : 3;
      if (L !== cur && held < 2) L = cur; if (L !== cur) { cur = L; held = 0; } held++; LV.push(L); } }
  const avg = []; { const R = 7; let s = 0; for (let i = 0; i < MOUTH.length + R; i++) { if (i < MOUTH.length) s += MOUTH[i]; if (i - 2 * R - 1 >= 0) s -= MOUTH[i - 2 * R - 1]; if (i - R >= 0) avg[i - R] = s / (2 * R + 1); } }

  /* ---------- per-frame update ---------- */
  const since = (list, t, d) => { let best = -1; for (const a of list) { const at = Array.isArray(a) ? a[0] : a; if (t >= at && t < at + d) best = at; } return best; };
  const hopY = t => { const hp = since(ev.hop, t, 0.55); return hp >= 0 ? -24 * bump((t - hp) / 0.55) : 0; };
  // speed of place()/walk() moves (power3.inOut), in stage px/s: the body leans into a move and the head drags behind it
  const moveVel = t => { let v = 0; for (const [a, d, dx] of moves) if (t > a && t < a + d) { const p = (t - a) / d; v += dx * (p < 0.5 ? 12 * p * p : 3 * Math.pow(-2 * p + 2, 2)) / d; } return v; };
  const leanBase = t => val(T.lean, t) + clamp(moveVel(t) / 1000 * 2.6, -6, 6);
  /* dance (2026-11-27, IG pinned intro): a cocky side-step strut on a beat. Each window [a, b, o]: o.bpm, o.parts
     ('all' | 'G' = only the glitch hand keeps going), o.cut (seconds to stop: tiny = a freeze). Returns offsets, eased in/out. */
  const DZ = { x: 0, y: 0, lean: 0, rot: 0, hy: 0, lL: 0, lR: 0, aG: 0, aC: 0, wr: 0, gk: 0 };
  function danceAt(t) {
    const o = Object.assign({}, DZ);
    for (const [a, b, op] of ev.dance) {
      const cut = op.cut || 0.25; if (t < a || t > b + cut) continue;
      const w = Math.min(1, (t - a) / 0.25, t > b ? 1 - (t - b) / cut : 1), P = 60 / (op.bpm || 112), q = (t - a) / P;   // q = beats since start
      const ph = q * Math.PI, sd = Math.sin(ph), bt = Math.abs(Math.sin(ph)), cnt = Math.floor(q) % 8;
      const late = Math.sin((q - 0.5) * Math.PI);            // the glitch hand runs half a count behind
      o.aG += w * (62 + 38 * late); o.wr += w * 16 * Math.sin((q - 0.5) * Math.PI * 2); o.gk = Math.max(o.gk, w);
      if (op.parts === 'G') continue;
      const fq = q % 4, flick = fq > 3 && fq < 3.9 ? Math.sin((fq - 3) / 0.9 * Math.PI) : 0;   // count 4: hair-flick head toss
      const pq = q % 8, pop = pq > 5 && pq < 5.8 ? Math.sin((pq - 5) / 0.8 * Math.PI) : 0;      // count 6: the hip pop
      o.x += w * 46 * Math.sin(ph / 2);                       // side-steps, one each two counts
      o.y += w * (-10 * bt - 6 * pop);
      o.lean += w * (6 * sd + 2.5 - 7 * pop);
      o.rot += w * (-3 * sd - 13 * flick + 4 * pop);
      o.hy += w * (-5 * bt);
      o.lL += w * (Math.max(0, Math.sin(ph / 2)) * 30 - 4); o.lR += w * (-Math.max(0, -Math.sin(ph / 2)) * 30 + 4);
      o.aC += w * (10 * Math.sin(ph + 0.6) + 6);
    }
    return o;
  }
  function update(t) {
    const tg = t + T0;
    const dz = danceAt(t);
    const f = Math.round(t * FPS), muted = ev.mute.some(([a, b]) => t >= a && t < b);
    const lv = muted ? 0 : (LV[f] || 0), av = muted ? 0 : (avg[f] || 0);
    const smile = val(T.smile, t), happy = val(T.happy, t), wide = val(T.wide, t), bounce = val(T.bounce, t);
    const dim = 1 - 0.8 * val(T.dim, t);
    const openL = muted ? 0 : Math.min(3, Math.round(val(T.open, t) * (0.75 + 0.25 * Math.abs(Math.sin(t * 9)))));
    if (VISF) {   // viseme mouth: shape from the sound, depth from the voice's loudness, mood carries through `smile`
      let vc = muted ? 'X' : (VISF[f] || 'X');
      if (openL > (VRANK[vc] || 0)) vc = 'XBCD'[openL];
      for (let i = 0; i < 4; i++) E.m[i].setAttribute('opacity', 0);
      const V = E.v, env = MOUTH.length ? (MOUTH[f] || 0) : 0.5;
      if (vc === 'X' || vc === 'A') {
        V.g.setAttribute('opacity', 0);
        if (vc === 'X') { E.m[0].setAttribute('opacity', 1); E.m[0].setAttribute('d', closed(smile)); V.a.setAttribute('opacity', 0); V.al.setAttribute('opacity', 0); }
        else { const k = smile, w = m.w * 0.82; V.a.setAttribute('d', `M${m.cx - w},${(m.cy + 0.6 - 3.6 * k).toFixed(2)} Q${m.cx},${(m.cy - 1.2 + 5 * k).toFixed(2)} ${m.cx + w},${(m.cy + 0.6 - 3.6 * k).toFixed(2)}`);
          V.a.setAttribute('opacity', 1); V.al.setAttribute('opacity', 0.8); }
      } else {
        V.a.setAttribute('opacity', 0); V.al.setAttribute('opacity', 0);
        const v = VIS[vc] || VIS.C, o = v.o * clamp(0.78 + 0.5 * env + 0.25 * av, 0.75, 1.3), s = vShape(v, o, smile);
        V.cp.setAttribute('d', s.d); V.f.setAttribute('d', s.d); V.o.setAttribute('d', s.d); V.f.setAttribute('fill', v.ins || '#3a1618');
        V.tt.setAttribute('d', v.tt ? vBand(s, vc === 'G' ? o * 0.42 : v.tt, true) : '');
        V.tb.setAttribute('d', v.tb ? vBand(s, v.tb, false) : '');
        V.tg.setAttribute('opacity', v.tg ? 1 : 0);
        if (v.tg) { V.tg.setAttribute('cy', (v.tg === 2 ? m.cy + o * 0.15 : (s.yc + s.bot) / 2 - 1).toFixed(2)); V.tg.setAttribute('rx', (m.w * v.w * 0.46).toFixed(2)); }
        V.g.setAttribute('opacity', 1);
      }
    } else {
      let lvm = muted ? 0 : Math.max(lv, openL);
      if (lvm > 3) lvm = 3;
      for (let i = 0; i < 4; i++) E.m[i].setAttribute('opacity', i === lvm ? 1 : 0);
      if (lvm === 0) E.m[0].setAttribute('d', closed(smile));
      else { const [cp, fp, outl, tt] = E.mf[lvm], d = shape(lvm, smile); cp.setAttribute('d', d); fp.setAttribute('d', d); outl.setAttribute('d', d); if (tt) tt.setAttribute('d', teeth(lvm, smile)); }
    }
    // breath before a line (visemes 'P'): a small lift of the head and chest
    let breath = 0; if (VISF && VISF[f] === 'P') { let a = f; while (a > 0 && VISF[a - 1] === 'P') a--; let b2 = f; while (VISF[b2 + 1] === 'P') b2++; breath = bump((f - a + 0.5) / (b2 - a + 1)); }

    let blink = 0; const b = since(ev.blink, t, 0.2);
    if (b >= 0) { const p = t - b; blink = p < 0.06 ? p / 0.06 : p < 0.1 ? 1 : 1 - (p - 0.1) / 0.1; }
    const sg = since(ev.sigh, t, 1.4), sighL = sg >= 0 ? 0.45 * bump((t - sg) / 1.4) : 0;
    const sp = since(ev.spark, t, 0.7), spP = sp >= 0 ? (t - sp) / 0.7 : 1;
    const lids = clamp(Math.max((val(T.lids, t) + val(T.mlids, t) + sighL - (sp >= 0 ? 0.3 * bump(spP) : 0)) * (1 - wide), blink, happy * 0.97), 0, 1);
    E.hap.forEach(h => h.setAttribute('opacity', happy > 0.5 ? 1 : 0));
    E.wide.forEach(w => w.setAttribute('opacity', (blink > 0.3 || happy > 0.5) ? 0 : wide.toFixed(2)));
    for (const k of ['L', 'R']) { const e = EYE[k], span = e.cy + e.ry - e.lid, h = span * lids;
      E['lid' + k].setAttribute('height', h.toFixed(2)); const ey = Math.min(e.lid + h, e.cy + e.ry - 1.8);
      const ed = E['edge' + k]; ed.setAttribute('y1', ey.toFixed(2)); ed.setAttribute('y2', ey.toFixed(2)); ed.setAttribute('opacity', lids > 0.05 ? 1 : 0); }

    const [lx, ly] = val(T.look, t);
    E.pL.setAttribute('cx', (EYE.L.px + lx).toFixed(2)); E.pL.setAttribute('cy', (EYE.L.py + ly).toFixed(2));
    E.pR.setAttribute('cx', (EYE.R.px + lx).toFixed(2)); E.pR.setAttribute('cy', (EYE.R.py + ly).toFixed(2));
    E.pw[0].setAttribute('cx', (EYE.L.px + lx).toFixed(2)); E.pw[0].setAttribute('cy', (EYE.L.py - 2 + ly).toFixed(2));
    E.pw[1].setAttribute('cx', (EYE.R.px + lx).toFixed(2)); E.pw[1].setAttribute('cy', (EYE.R.py - 2 + ly).toFixed(2));
    // brows: [inner dy, outer dy] (+ = down); skep raises the right brow only; talking lifts them a touch
    const [bi, bo] = val(T.brow, t), sk = val(T.skep, t), lift = -1.6 * av;
    const bL = [80 + bo + lift, 80 + bi + lift], bR = [80 + bi + lift - sk * 6, 80 + bo + lift - sk * 7];
    E.brow[0].setAttribute('d', `M172,${bL[0].toFixed(2)} Q188,${(Math.min(bL[0], bL[1]) - 3.4).toFixed(2)} 205,${bL[1].toFixed(2)}`);
    E.brow[1].setAttribute('d', `M226,${bR[0].toFixed(2)} Q242,${(Math.min(bR[0], bR[1]) - 3.4).toFixed(2)} 257,${bR[1].toFixed(2)}`);
    const bl = val(T.blush, t); E.blush.forEach(b => b.setAttribute('opacity', (0.6 * bl).toFixed(2)));
    const stm = val(T.steam, t);
    E.st.forEach((c, i) => { const per = 1.6, p = ((tg + i * per / 4) % per) / per, x0 = i % 2 ? 268 : 160;
      c.setAttribute('cx', (x0 + (i % 2 ? 14 : -14) * p).toFixed(1)); c.setAttribute('cy', (34 - 60 * p).toFixed(1)); c.setAttribute('r', (4 + 10 * p).toFixed(1));
      c.setAttribute('opacity', (stm * 0.85 * Math.sin(Math.PI * p)).toFixed(2)); });
    for (const n in E.ic) { let o = 0; for (const [a, nm, d] of ev.icon) if (nm === n && t >= a && t < a + d) { const q = (t - a) / d; o = q < 0.12 ? (Math.sin(t * 60) > 0 ? 1 : 0.3) : q > 0.85 ? (1 - q) / 0.15 : 1; }
      E.ic[n].setAttribute('opacity', o.toFixed(2)); E.ic[n].setAttribute('transform', `scale(${(1 + 0.12 * Math.sin(t * 7)).toFixed(3)})`); }

    // follow-through (2026-11-26): the head trails the body's lean and hop, the glitch hand trails its arm. Lag-differences
    // of eased tracks, so they ease out to rest and never swing past it (no bounce).
    const headDrag = -0.9 * (leanBase(t) - leanBase(t - 0.15)), hopLag = -0.45 * (hopY(t) - hopY(t - 0.07));
    let rot = val(T.tilt, t) + 0.8 * Math.sin(tg * 1.19) + 0.45 * Math.sin(tg * 2.71 + 1) + av * 2 * Math.sin(tg * 2.3 + 0.4) + headDrag;
    let hy = -2 * av + 1.1 * Math.sin(tg * 1.7) + hopLag - 2.2 * breath;
    const nd = since(ev.nod, t, 0.9); if (nd >= 0) hy += 6 * bump(((t - nd) / 0.45) % 1);
    const sh = since(ev.shake, t, 0.9); if (sh >= 0) { const p = (t - sh) / 0.9; rot += 3.5 * Math.sin(p * Math.PI * 4) * (1 - p); }
    if (sg >= 0) { rot += 2.2 * bump((t - sg) / 1.4); hy += 7 * bump((t - sg) / 1.4); }
    let jx = 0; if (sp >= 0) { jx = 3.5 * Math.sin(t * 95) * (1 - spP); rot += 2.2 * Math.sin(t * 70) * (1 - spP); }
    hy += val(T.sink, t);
    if (bounce > 0.01) { rot += bounce * (-3.5 + 2.2 * Math.sin(t * 9.5)); hy += bounce * 3 * Math.sin(t * 19); }
    rot += dz.rot; hy += dz.hy;
    E.head.style.transform = `translate(0px,${hy.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)`;

    // body: weight shift, lean, hop, walk cycle
    let lean = leanBase(t) + 0.7 * Math.sin(tg * 0.43) + 0.35 * Math.sin(tg * 0.91 + 2), by = hopY(t), sq = 0;
    const hp = since(ev.hop, t, 0.55); if (hp >= 0) { const p = (t - hp) / 0.55; sq = p < 0.12 ? 0.03 * (1 - p / 0.12) : 0; }
    let step = 0, wk = 0; for (const [a, b] of ev.walk) if (t >= a - 0.15 && t < b + 0.15) {
      wk = Math.min(1, (t - a + 0.15) / 0.15, (b + 0.15 - t) / 0.15); step = Math.sin((t - a) * Math.PI * 2 * 1.7); }
    by -= wk * 5 * Math.abs(step); lean += wk * 1.2 * step;
    if (bounce > 0.01) by -= bounce * 7 * Math.abs(Math.sin(t * 9.5));
    lean += dz.lean; by += dz.y; jx += dz.x;
    E.legL.style.transform = `rotate(${(dz.lL + wk * 10 * step + 0.4 * Math.sin(tg * 0.43)).toFixed(2)}deg)`;
    E.legR.style.transform = `rotate(${(dz.lR - wk * 10 * step + 0.4 * Math.sin(tg * 0.43)).toFixed(2)}deg)`;

    // arms: tracks + idle drift + talk energy + walk swing + wave + cube shake
    let aC = val(T.armC, t) + 1.2 * Math.sin(tg * 0.83 + 1) + av * 3 * Math.sin(tg * 3.1) - wk * 4 * step;
    const cs = since(ev.cshake, t, 0.7); if (cs >= 0) aC += 5 * Math.sin((t - cs) * 55) * (1 - (t - cs) / 0.7);
    let aG = val(T.armG, t) + 1.6 * Math.sin(tg * 0.71 + 3) + wk * 9 * step;
    for (const [a, b] of ev.wave) if (t >= a && t < b) aG += 13 * Math.sin((t - a) * Math.PI * 2 * 2.4) * Math.min(1, (t - a) / 0.2, (b - t) / 0.2);
    let wr = val(T.wrist, t) + 3 * Math.sin(tg * 1.3 + 0.5) - clamp(0.4 * (val(T.armG, t) - val(T.armG, t - 0.1)), -14, 14);
    aC += dz.aC; aG += dz.aG; wr += dz.wr;
    E.armC.style.transform = `rotate(${aC.toFixed(2)}deg)`;
    E.armG.style.transform = `rotate(${aG.toFixed(2)}deg)`;
    E.handG.style.transform = `rotate(${wr.toFixed(2)}deg)`;
    let pose = 'rest'; for (const [a, n] of ev.pose) { if (t < a) break; pose = n; }
    E.handImg.style.opacity = pose === 'rest' ? 1 : 0;
    for (const n of poseNames) E.pose[n].setAttribute('opacity', n === pose ? 1 : 0);
    // the glitch hand flickers out of phase now and then (RGB split): it isn't entirely from this timeline
    const fl = since(ev.flick, t, 0.35), on = fl >= 0 && Math.sin(t * 90) > -0.2;
    E.armG.style.filter = on ? 'drop-shadow(3px 0 0 rgba(255,61,90,.85)) drop-shadow(-3px 0 0 rgba(46,230,200,.85))' : 'none';
    E.armG.style.translate = on ? `${(Math.sin(t * 77) * 3).toFixed(1)}px 0px` : '0px 0px';

    const br = 1 + 0.006 * Math.sin(tg * 1.75) - (sg >= 0 ? 0.012 * bump((t - sg) / 1.4) : 0) - sq + 0.008 * breath;

    // set lighting: ambient tint, form shadow on the far side, rim on the lit edge, floor shadow thrown away from the light
    if (litOn) {
      const [lx0, ly0, kr, kg, kb, ar, ag, ab, ak, rim, shd, cast] = val(T.light, t), ln = Math.hypot(lx0, ly0) || 1, lx = lx0 / ln, ly = ly0 / ln;
      E.lf.a.setAttribute('flood-color', rgb(255 + (ar - 255) * ak, 255 + (ag - 255) * ak, 255 + (ab - 255) * ak));
      E.lf.so.setAttribute('dx', (lx * 15).toFixed(2)); E.lf.so.setAttribute('dy', (ly * 10).toFixed(2));
      E.lf.sc.setAttribute('flood-color', rgb(ar * 0.35, ag * 0.35, ab * 0.4)); E.lf.sc.setAttribute('flood-opacity', (0.42 * shd).toFixed(3));
      E.lf.ro.setAttribute('dx', (-lx * 7).toFixed(2)); E.lf.ro.setAttribute('dy', (-ly * 5).toFixed(2));
      E.lf.rc.setAttribute('flood-color', rgb(kr, kg, kb)); E.lf.rc.setAttribute('flood-opacity', Math.min(1, 1.1 * rim).toFixed(3));
      E.shadow.style.transform = `translateX(${(-lx * 46 * cast).toFixed(1)}px) scaleX(${(1 + 0.5 * Math.abs(lx) * cast).toFixed(3)})`;
      E.shadow.style.opacity = (0.55 + 0.45 * cast).toFixed(3);
      E.shadow.style.background = `radial-gradient(closest-side,${rgb(ar * 0.15, ag * 0.12, ab * 0.2).replace('rgb', 'rgba').replace(')', ',.62)')},rgba(0,0,0,0))`;
    }
    E.rig.style.transform = `translate(${jx.toFixed(2)}px,${by.toFixed(2)}px) rotate(${lean.toFixed(3)}deg) scale(1,${br.toFixed(4)})`;

    // visor: a slow glint every ~7 s; glitch = red flash + warning triangle
    const gp = ((tg % 7) / 7); E.shine.setAttribute('x', (vx - 40 + (vw + 80) * clamp((gp - 0.82) / 0.18, 0, 1)).toFixed(1));
    const gl = since(ev.glitch, t, 1.1), glP = gl >= 0 ? (t - gl) / 1.1 : 1;
    E.glitch.setAttribute('opacity', gl >= 0 ? (0.32 * (Math.sin(t * 48) > 0 ? 1 : 0.35) * (1 - glP)).toFixed(3) : 0);
    E.warn.setAttribute('opacity', gl >= 0 ? (glP < 0.85 ? (Math.sin(t * 30) > -0.4 ? 1 : 0.3) : 0) : 0);

    for (let i = 0; i < SMOKE; i++) { const per = 3.4, p = (((tg + i * per / SMOKE) % per) + per) % per / per, [ex, ey] = rotP(...RIG.smoke[i % 2], RIG.armC, aC), s = E.s[i];
      s.setAttribute('cx', (ex - 10 * p + 6 * Math.sin(p * 6 + i)).toFixed(1)); s.setAttribute('cy', (ey - 120 * p).toFixed(1));
      s.setAttribute('r', (3 + 12 * p).toFixed(1)); s.setAttribute('opacity', ((0.4 + 0.6 * dim) * 0.5 * Math.pow(Math.sin(Math.PI * p), 0.8)).toFixed(3)); }

    E.e[0].setAttribute('opacity', dim * (0.3 + 0.18 * Math.sin(tg * 13.1) * Math.sin(tg * 7.3) + (sp >= 0 ? 0.4 * (1 - spP) : 0)).toFixed(3));
    E.e[1].setAttribute('opacity', dim * (0.12 + 0.06 * Math.sin(tg * 2.1) + (sp >= 0 ? 0.35 * (1 - spP) : 0)).toFixed(3));
    for (let i = 0; i < RIG.sparks.length; i++) { let o = 0;
      if (sp >= 0) o = Math.max(o, (Math.sin(t * 60 + i * 2) > -0.3 ? 1 : 0.2) * (1 - spP));
      for (const [a, j] of amb) if (j === i && t >= a && t < a + 0.14) o = Math.max(o, 0.9);
      E.k[i].setAttribute('opacity', o.toFixed(2));
      if (o > 0) { const [x, y, sc] = RIG.sparks[i], [qx, qy] = rotP(x, y, RIG.armC, aC); E.k[i].setAttribute('transform', `translate(${qx.toFixed(1)},${qy.toFixed(1)}) scale(${sc})`); } }
  }

  /* ---------- placement ---------- */
  const POS = { center: { x: 0, y: 0, scale: SPOT.center }, corner: { x: 812, y: 0, scale: SPOT.corner }, 'corner-left': { x: -812, y: 0, scale: SPOT.corner },
    off: { x: 1320, y: 0, scale: SPOT.center }, 'off-left': { x: -1320, y: 0, scale: SPOT.center } };
  if (opt.spots) for (const k in opt.spots) POS[k] = Object.assign({ x: 0, y: 0, scale: SPOT.center }, opt.spots[k]);   // e.g. {presenter: {x: 290, scale: .98}}
  gsap.set('#doom', POS[opt.at || 'center']);
  /* ---------- moods: one call drives face, visor, body and hands ----------
     D.mood(at, name, hold)  name: angry | laugh | smile | sad | excited | nervous | fluster | smug | surprised | deadpan | serious | neutral
     D.tag(at, '[laughs]')   the same, from an ElevenLabs v3 voice tag (mk.py injects window.DOOM_MOODS from the script's tags) */
  const MOOD = {
    neutral:   {},
    deadpan:   { skep: 0.55, mlids: 0.28, smile: -0.1 },
    serious:   { brow: [3, 0], mlids: 0.12, smile: -0.25 },
    angry:     { brow: [10, -3], mlids: 0.22, smile: -0.85, steam: 1 },
    laugh:     { brow: [-5, -2], happy: 1, smile: 1, open: 3, bounce: 1 },
    smile:     { brow: [-2, -1], happy: 0.6, smile: 0.75 },
    sad:       { brow: [-7, 3], mlids: 0.45, smile: -0.65, dim: 1 },
    excited:   { brow: [-8, -8], wide: 1, smile: 0.85, open: 1 },
    nervous:   { brow: [-6, 2], wide: 0.7, smile: -0.35 },
    fluster:   { brow: [-4, 1], blush: 1, smile: 0.5, mlids: 0.1 },
    smug:      { brow: [1, -2], skep: 0.4, mlids: 0.42, smile: 0.6 },
    surprised: { brow: [-10, -10], wide: 1, open: 2 },
    // eyes fully open but still sarcastic (stills and thumbnails: the half-lid reads as asleep there)
    unimpressed: { skep: 0.5, wide: 1, smile: -0.15 },
    cocky:     { brow: [1, -2], skep: 0.4, wide: 1, smile: 0.6 }
  };
  const HOLD = { angry: 3, laugh: 2.2, smile: 2.5, sad: 4, excited: 3, nervous: 2.5, fluster: 3, smug: 3, surprised: 1.6, deadpan: 3, serious: 3, neutral: 0.5 };
  const NEUTRAL = { brow: [0, 0], skep: 0, wide: 0, happy: 0, blush: 0, smile: 0, open: 0, bounce: 0, dim: 0, steam: 0, mlids: 0 };
  const TAG2MOOD = { angry: 'angry', frustrated: 'angry', shouting: 'angry', shouts: 'angry', furious: 'angry', annoyed: 'angry', calmly: 'neutral',
    laughs: 'laugh', 'laughs harder': 'laugh', wheezing: 'laugh', laughing: 'laugh', chuckles: 'smile', giggles: 'smile', warmly: 'smile',
    sad: 'sad', quietly: 'sad', softly: 'sad', sorrowful: 'sad', excited: 'excited', quickly: 'excited', nervous: 'nervous', worried: 'nervous',
    gasps: 'surprised', surprised: 'surprised', 'nervous laugh': 'fluster', embarrassed: 'fluster', 'clears throat': 'fluster', flustered: 'fluster',
    smugly: 'smug', smug: 'smug', sarcastic: 'deadpan', deadpan: 'deadpan', sighs: 'deadpan', serious: 'serious' };
  function moodActions(name, at, hold) {
    const free = (arm, d) => !isBusy(arm, at - 0.2, at + (d || hold));
    if (name === 'angry') { ev.icon.push([at, 'flame', 1.4]); ev.glitch.push(at); ev.spark.push(at + 0.25); add(T.lean, at, -2.5, 0.3); add(T.lean, at + hold, 0, 0.6);
      if (free('G')) { add(T.armG, at, 36, 0.3); ev.pose.push([at + 0.12, 'fist']); add(T.armG, at + hold - 0.3, 0, 0.45); ev.pose.push([at + hold, 'rest']); busy.G.push([at - 0.2, at + hold + 0.3]); } }
    if (name === 'laugh') { ev.icon.push([at, 'ha', 1.3]);
      if (free('G', 1.2)) { add(T.armG, at + 0.2, 22, 0.15); ev.pose.push([at + 0.25, 'palm']); add(T.armG, at + 0.45, 6, 0.12); add(T.armG, at + 0.7, 22, 0.15); add(T.armG, at + 0.95, 0, 0.3); ev.pose.push([at + 1.2, 'rest']); busy.G.push([at, at + 1.3]); } }
    if (name === 'sad') { ev.icon.push([at, 'drop', 1.5]); add(T.look, at, LOOK.down, 0.5); add(T.look, at + hold, LOOK.camera, 0.6); add(T.sink, at, 6, 0.6); add(T.sink, at + hold, 0, 0.7);
      if (free('C')) { add(T.armC, at, -12, 0.6); add(T.armC, at + hold, 0, 0.7); busy.C.push([at - 0.2, at + hold + 0.5]); } }
    if (name === 'excited') { ev.icon.push([at, 'spark', 1.3]); if (free('C')) D.raiseCube(at, Math.min(1.4, hold - 0.5)); if (free('G', 1.6)) D.thumbsUp(at + 0.2, 0.9); }
    if (name === 'nervous') { ev.icon.push([at, 'q', 1.2]); if (free('C', 0.9)) D.shakeCube(at); add(T.look, at, LOOK.left, 0.15); add(T.look, at + 0.5, LOOK.right, 0.15); add(T.look, at + 1, LOOK.camera, 0.2); }
    if (name === 'fluster') { ev.icon.push([at, 'heart', 1.2]); ev.flick.push(at + 1.1); add(T.look, at, LOOK['up-right'], 0.25); add(T.look, at + Math.min(hold, 1.8), LOOK.camera, 0.3);
      if (free('G', 1.8)) D.wave(at + 0.3, 1); }
    if (name === 'smug') { add(T.lean, at, 2, 0.5); add(T.lean, at + hold, 0, 0.6); add(T.tilt, at, 4, 0.5); add(T.tilt, at + hold, 0, 0.6); }
    if (name === 'surprised') { ev.icon.push([at, 'q', 1]); ev.hop.push(at); }
  }
  function applyMoods() {
    const list = ev.moods.slice().sort((a, b) => a[0] - b[0]);
    list.forEach(([at, name, hold], i) => {
      const P = Object.assign({}, NEUTRAL, MOOD[name] || {}), next = list[i + 1], end = Math.min(at + hold, next ? next[0] : 1e9);
      for (const k in NEUTRAL) add(T[k], at, P[k], name === 'laugh' || name === 'surprised' ? 0.15 : 0.3);
      if (!next || next[0] > end + 0.05) for (const k in NEUTRAL) add(T[k], end, NEUTRAL[k], 0.5);
      moodActions(name, at, end - at);
    });
  }

  /* ---------- automatic body language (built once, after the page has scheduled its own gestures) ---------- */
  let built = false;
  function finish() {
    if (built) return; built = true;
    (opt.moods || window.DOOM_MOODS || []).forEach(([t, tag]) => D.tag(t, tag));
    applyMoods();
    const WD = opt.words || (typeof WORDS !== 'undefined' ? WORDS : []);
    if (opt.auto !== false && WD.length) {
      let last = -9, gap = 2.6;
      for (let i = 0; i < WD.length; i++) {
        const w = WD[i], st = w.s, prevEnd = i ? (WD[i - 1].e || WD[i - 1].s + 0.3) : -9;
        if (st - last < gap) continue;
        const word = String(w.t || '').replace(/[^A-Za-z0-9]/g, '');
        if (!(st - prevEnd > 0.22 || word.length >= 6)) continue;
        const r = rnd();
        if (r < 0.42 && !isBusy('C', st - 0.3, st + 1)) {            // cube hand beats on the stressed word
          add(T.armC, st - 0.18, 7 + rnd() * 5, 0.25); add(T.armC, st + 0.3, 0, 0.5);
        } else if (r < 0.78 && !isBusy('G', st - 0.4, st + 1.6)) {   // glitch hand opens out
          add(T.armG, st - 0.3, 24 + rnd() * 16, 0.38); ev.pose.push([st - 0.12, 'palm']);
          add(T.armG, st + 0.9, 0, 0.45); ev.pose.push([st + 1.25, 'rest']);
        } else if (!isBusy('G', st - 0.3, st + 0.8)) {                // small flick
          add(T.armG, st - 0.15, 12 + rnd() * 6, 0.2); add(T.armG, st + 0.3, 0, 0.35);
        } else continue;
        last = st; gap = 2.3 + rnd() * 1.8;
      }
    }
    if (opt.gags !== false) {                                          // the glitch hand does its own thing now and then
      for (let t = 9 + rnd() * 10; t < DUR - 3; t += 24 + rnd() * 18) {
        if (isBusy('G', t - 0.5, t + 2.6)) continue;
        const r = rnd();
        if (r < 0.4) {                     // drums its fingers
          add(T.armG, t, 30, 0.35); ev.pose.push([t + 0.15, 'palm']);
          for (let k = 0; k < 6; k++) add(T.wrist, t + 0.35 + k * 0.2, k % 2 ? -4 : 14, 0.1);
          add(T.wrist, t + 1.6, 0, 0.2); add(T.armG, t + 1.7, 0, 0.4); ev.pose.push([t + 2, 'rest']); ev.flick.push(t + 0.1);
        } else if (r < 0.7) {              // waves at the viewer
          add(T.armG, t, 168, 0.45); ev.pose.push([t + 0.2, 'palm']); ev.wave.push([t + 0.45, t + 1.6]);
          add(T.armG, t + 1.65, 0, 0.45); ev.pose.push([t + 2, 'rest']); ev.flick.push(t + 1.6);
        } else { ev.flick.push(t); ev.flick.push(t + 0.5); add(T.armG, t, 6, 0.08); add(T.armG, t + 0.5, 0, 0.2); }   // glitches
      }
    }
    ev.pose.sort((a, b) => a[0] - b[0]);
  }
  tl.to({ p: 0 }, { p: 1, duration: DUR, ease: 'none', onUpdate() { finish(); update(this.time()); } }, 0);
  update(0);

  const D = {
    /** Add or override a named spot, e.g. D.spot('presenter', {x: 280, scale: 1.03}) for standing beside the lab screen. */
    /** Fade him out / in where he stands (cut-away sets). */
    hide(at, d) { tl.to('#doom', { opacity: 0, duration: d || 0.2, ease: 'power2.inOut' }, at); return D; },
    show(at, d) { tl.to('#doom', { opacity: 1, duration: d || 0.25, ease: 'power2.inOut' }, at); return D; },
    spot(name, v) { POS[name] = Object.assign({ x: 0, y: 0, scale: SPOT.center }, v); return D; },
    /** Move him: 'center' | 'corner' | 'corner-left' | 'off' | 'off-left'. Smooth, no bounce. */
    place(where, at, d) { const p = POS[where]; if (!p) throw new Error('DOOM.place: unknown spot ' + where);
      d = d || 0.9; let px = (POS[opt.at || 'center'] || POS.center).x; for (const [a, , , x1] of moves) if (a <= at) px = x1;
      if (d > 0.05) moves.push([at, d, p.x - px, p.x]); else moves.push([at, 0, 0, p.x]); moves.sort((a, b) => a[0] - b[0]);
      tl.to('#doom', { x: p.x, y: p.y, scale: p.scale, duration: d, ease: 'power3.inOut' }, at); return D; },
    /** Set lighting (2026-11-26): blend to a light profile over d seconds. FLOW calls this on every shot from the set's
     *  profile (SETS lights), so pages rarely need it. p = { from: [x, y] direction TO the light (screen coords, e.g.
     *  [-1, -0.6] = upper left), key: rim colour, amb: ambient colour, ambK: 0..1 tint, rim: 0..1, shade: 0..1, cast: 0..1 }. */
    light(at, p, d) { if (!p) return D; litOn = true; E.lit.style.filter = 'url(#dmLightF)';
      const [lx, ly] = p.from || [-0.6, -0.8], k = hex3(p.key), a = hex3(p.amb);
      add(T.light, at, [lx, ly, ...k, ...a, p.ambK === undefined ? 0.25 : p.ambK, p.rim === undefined ? 0.6 : p.rim, p.shade === undefined ? 0.5 : p.shade, p.cast === undefined ? 0.8 : p.cast], d || 0.01);
      return D; },
    /** Eye direction: a LOOK name or [dx, dy] in rig pixels. In the corner he usually looks 'left' at the infographic. */
    look(at, dir, d) { add(T.look, at, Array.isArray(dir) ? dir : LOOK[dir], d || 0.25); return D; },
    /** Lids below his natural half-lid line: 0 = his normal look, 0.4 = unimpressed, 1 = shut. */
    lids(at, amt, d) { add(T.lids, at, amt, d || 0.3); return D; },
    blink(at) { ev.blink.push(at); return D; },
    tilt(at, deg, d) { add(T.tilt, at, deg, d || 0.5); return D; },
    nod(at) { ev.nod.push(at); return D; },
    shake(at) { ev.shake.push(at); return D; },
    sigh(at) { ev.sigh.push(at); return D; },
    /** Time-engine cube bursts: sparks, light leak, jolt. Pair with a glitch/zap SFX. */
    spark(at) { ev.spark.push(at); return D; },
    /** Visor flashes red with a warning triangle (his "something grim is coming" tell). */
    glitch(at) { ev.glitch.push(at); return D; },
    mute(a, b) { ev.mute.push([a, b]); return D; },

    /* ----- body and hands. Angles: glitch arm 0 = hanging, + swings the hand toward screen-left, 90 = level, 150 = raised;
       cube arm 0 = as drawn, + lifts the cube toward his face, - pushes it out and down. ----- */
    /** Raw arm move: which 'G' (glitch) or 'C' (cube). */
    arm(at, which, deg, d) { add(which === 'C' ? T.armC : T.armG, at, deg, d || 0.4); return D; },
    /** Glitch-hand shape: rest | fist | point | thumb | palm | one | two | three. */
    pose(at, name) { ev.pose.push([at, name]); return D; },
    /** Glitch arm: move, hold, return. */
    gesture(at, deg, pose, hold, d) { hold = hold || 1.2; d = d || 0.38;
      add(T.armG, at, deg, d); if (pose) ev.pose.push([at + d * 0.4, pose]);
      add(T.armG, at + d + hold, 0, 0.45); if (pose) ev.pose.push([at + d + hold + 0.3, 'rest']);
      busy.G.push([at - 0.2, at + d + hold + 0.6]); return D; },
    /** Point: 'screen' (level, toward screen-left; he looks there too), 'up', 'down', 'right' (across himself), 'camera', or an angle. */
    point(at, target, hold) { const A = { screen: 92, left: 92, up: 165, down: 32, right: -30, camera: 48 };
      const deg = typeof target === 'number' ? target : A[target || 'screen'];
      if (!target || target === 'screen' || target === 'left') add(T.look, at, LOOK.left, 0.25);
      return D.gesture(at, deg, 'point', hold || 1.4); },
    /** Offer the cube toward screen-left, glitch hand open beside it. */
    present(at, hold) { hold = hold || 1.6; add(T.armC, at, -20, 0.45); add(T.armC, at + 0.45 + hold, 0, 0.5);
      busy.C.push([at - 0.2, at + hold + 1]); add(T.look, at, LOOK.left, 0.25); return D.gesture(at + 0.1, 62, 'palm', hold); },
    /** Count on the glitch hand: times = [t1, t2, (t3)] (word starts), one more finger each. */
    count(at, times) { const n = Math.min(3, times.length), names = ['one', 'two', 'three'];
      add(T.armG, at, 172, 0.45); ev.pose.push([at + 0.2, 'fist']); times.slice(0, n).forEach((tm, i) => ev.pose.push([tm, names[i]]));
      const end = times[n - 1] + 1.1; add(T.armG, end, 0, 0.5); ev.pose.push([end + 0.35, 'rest']);
      busy.G.push([at - 0.2, end + 0.7]); return D; },
    thumbsUp(at, hold) { return D.gesture(at, 174, 'thumb', hold || 1.1); },
    thumbsDown(at, hold) { add(T.lids, at, 0.35, 0.3); add(T.lids, at + (hold || 1.1) + 0.4, 0, 0.4); return D.gesture(at, 18, 'thumb', hold || 1.1); },
    wave(at, dur) { dur = dur || 1.6; add(T.armG, at, 168, 0.4); ev.pose.push([at + 0.15, 'palm']); ev.wave.push([at + 0.4, at + 0.4 + dur]);
      add(T.armG, at + 0.45 + dur, 0, 0.45); ev.pose.push([at + 0.8 + dur, 'rest']); busy.G.push([at - 0.2, at + dur + 1.1]); return D; },
    /** Shrug: head sinks, glitch hand palm-out, cube dips, head tilts. */
    shrug(at, hold) { hold = hold || 0.9; add(T.sink, at, 6, 0.3); add(T.sink, at + 0.3 + hold, 0, 0.4);
      add(T.armC, at, -12, 0.3); add(T.armC, at + 0.3 + hold, 0, 0.4); busy.C.push([at - 0.2, at + hold + 0.8]);
      add(T.tilt, at, 5, 0.3); add(T.tilt, at + 0.3 + hold, 0, 0.4); return D.gesture(at, 40, 'palm', hold, 0.3); },
    /** Lift the cube up near his face and look at it. */
    raiseCube(at, hold) { hold = hold || 1.4; add(T.armC, at, 18, 0.45); add(T.armC, at + 0.45 + hold, 0, 0.5);
      add(T.look, at, LOOK['up-left'], 0.3); busy.C.push([at - 0.2, at + hold + 1]); return D; },
    shakeCube(at) { ev.cshake.push(at); busy.C.push([at - 0.2, at + 0.9]); return D; },
    /** Gag: the glitch hand points the wrong way (across him), he stares at it, it snaps back with a glitch. */
    wrong(at) { add(T.armG, at, -34, 0.35); ev.pose.push([at + 0.15, 'point']); add(T.look, at + 0.6, LOOK['down-right'], 0.2);
      add(T.lids, at + 0.6, 0.45, 0.25); ev.flick.push(at + 1.35); add(T.armG, at + 1.35, 0, 0.12); ev.pose.push([at + 1.4, 'rest']);
      add(T.lids, at + 2, 0, 0.4); add(T.look, at + 2, LOOK.camera, 0.25); busy.G.push([at - 0.2, at + 2]); return D; },
    flick(at) { ev.flick.push(at); return D; },
    /** Lean the whole body (deg; - = toward screen-left). */
    lean(at, deg, d) { add(T.lean, at, deg, d || 0.5); return D; },
    hop(at) { ev.hop.push(at); return D; },
    /** Walk to a spot: moves him with a step cycle (legs, bob, arm swing). */
    /** Dance the strut from a to b: opt { bpm (112), parts: 'all' | 'G' (only the glitch hand), cut (stop time; 0.06 = freeze) }.
     *  The glitch hand holds finger guns the whole time. */
    dance(a, b, o) { o = o || {}; ev.dance.push([a, b, o]); ev.pose.push([a + 0.05, 'point']); if (o.restPose !== false) ev.pose.push([b + (o.cut || 0.25) + 0.05, 'rest']);
      busy.G.push([a - 0.2, b + 0.8]); if (o.parts !== 'G') busy.C.push([a - 0.2, b + 0.8]); return D; },
    walk(where, at, d) { d = d || 1.4; D.place(where, at, d); ev.walk.push([at, at + d]); return D; },
    /** A mood: angry | laugh | smile | sad | excited | nervous | fluster | smug | surprised | deadpan | serious | neutral. */
    mood(at, name, hold) { if (!MOOD[name]) throw new Error('DOOM.mood: unknown mood ' + name); ev.moods.push([at, name, hold || HOLD[name] || 3]); return D; },
    /** The same from an ElevenLabs v3 tag, e.g. D.tag(12.4, '[laughs harder]'); unknown tags are ignored; [sighs] also sighs. */
    tag(at, tag) { const k = String(tag).toLowerCase().replace(/[\[\]]/g, '').trim(); if (k === 'sighs') ev.sigh.push(at);
      const mname = TAG2MOOD[k]; if (mname) D.mood(at, mname); return D; },
    finish, update
  };
  window.__DOOM = D;   // FLOW finds the rig here to light it per shot
  return D;
};

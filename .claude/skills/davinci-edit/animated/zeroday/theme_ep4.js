/* Zeroday Transmissions scene kit (copied to build/theme.js; mk.py loads it after lib.js and doom.js).
 *
 *   const K = FW({...}); const D = DOOM(K, {duration: DUR, at: 'corner', t0: G0});
 *   const Z = ZK(K, D, BEATS, { palette: P, from: PREV_P, title: 'Chapter name', n: 2, last: false });
 *   const s = Z.scene(3, 5);              // a group that lives from beat 3 to the end of beat 5
 *   const c = s.card('SMARTEST AI EVER', {cx: 400, cy: 400, w: 520, k: 'LAUNCH'}); Z.slam(c, Z.t(3, .2));
 *   Z.stageAll();                          // moves Zeroday per beat stage (CENTER / CORNER / OFF)
 *   Z.done();
 *
 * Positions are centre points in stage pixels. Every animation is a soft ease-out, transforms and opacity only.
 * Safe areas: CENTER Zeroday fills x 780-1140, y 175-935 (put things at x < 720 or x > 1200);
 * CORNER Zeroday fills x 1690-1855, y 600-935. Subtitles own y > 950.
 */
window.ZK = function (K, D, BEATS, opt) {
  const gsap = window.gsap, tl = K.tl, E = 'power3.out', DUR = opt.duration || tl.duration();
  const stage = K.$('#stage'), root = document.createElement('div'); root.id = 'zk'; stage.appendChild(root);
  let uid = 0; const nid = p => (p || 'z') + (++uid);
  const Z = { tl, BEATS };
  const T = (i, off) => (BEATS[Math.max(0, Math.min(i, BEATS.length - 1))].s + (off || 0));
  Z.t = T;
  Z.e = (i, off) => BEATS[i].e + (off || 0);
  Z.w = (i, k, lead) => BEATS[i].words[Math.min(k, BEATS[i].words.length - 1)] - (lead === undefined ? 0.12 : lead);
  Z.next = i => (i + 1 < BEATS.length ? BEATS[i + 1].s : DUR - 0.3);

  /* ---------- icons: 100x100 cartoon glyphs, ink outlines, flat fills ---------- */
  const INK = '#121016', ST = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  const I = {
    robot: c => `<rect x="18" y="26" width="64" height="50" rx="14" fill="${c || '#C9C4D6'}" ${ST}/><line x1="50" y1="26" x2="50" y2="12" ${ST}/><circle cx="50" cy="10" r="5" fill="#FF6B5A" ${ST}/><circle cx="37" cy="48" r="7" fill="#fff" ${ST}/><circle cx="63" cy="48" r="7" fill="#fff" ${ST}/><circle cx="37" cy="48" r="2.5" fill="${INK}"/><circle cx="63" cy="48" r="2.5" fill="${INK}"/><path d="M38 64 H62" ${ST} fill="none"/><rect x="30" y="76" width="40" height="18" rx="6" fill="${c || '#C9C4D6'}" ${ST}/>`,
    shades: c => I.robot(c) + `<rect x="24" y="40" width="24" height="14" rx="4" fill="${INK}"/><rect x="52" y="40" width="24" height="14" rx="4" fill="${INK}"/><line x1="48" y1="46" x2="52" y2="46" ${ST}/>`,
    bag: c => `<path d="M30 30 Q50 18 70 30 L64 38 Q86 52 84 76 Q82 94 50 94 Q18 94 16 76 Q14 52 36 38 Z" fill="${c || '#E9C46A'}" ${ST}/><path d="M36 38 H64" ${ST}/><text x="50" y="80" text-anchor="middle" font-size="34" font-weight="700" fill="${INK}" font-family="DM Sans">$</text>`,
    server: c => `<rect x="20" y="10" width="60" height="82" rx="8" fill="${c || '#4DA3FF'}" ${ST}/><path d="M20 38 H80 M20 64 H80" ${ST}/><circle cx="32" cy="24" r="4" fill="#5BD66B"/><circle cx="32" cy="51" r="4" fill="#5BD66B"/><circle cx="32" cy="78" r="4" fill="#FFC93C"/><path d="M44 24 H70 M44 51 H70 M44 78 H70" ${ST}/>`,
    bin: c => `<path d="M24 30 L30 92 H70 L76 30 Z" fill="${c || '#9AA3AE'}" ${ST}/><rect x="18" y="20" width="64" height="12" rx="4" fill="${c || '#9AA3AE'}" ${ST}/><path d="M42 20 V12 H58 V20 M40 42 L42 82 M50 42 V82 M60 42 L58 82" ${ST} fill="none"/>`,
    grave: c => `<path d="M24 92 V40 Q24 12 50 12 Q76 12 76 40 V92 Z" fill="${c || '#BFC3CC'}" ${ST}/><text x="50" y="52" text-anchor="middle" font-size="20" font-weight="700" fill="${INK}" font-family="DM Sans">RIP</text><path d="M12 92 H88" ${ST}/><path d="M36 70 Q40 62 44 70 M56 70 Q60 62 64 70" ${ST} fill="none" stroke-width="3"/>`,
    shop: c => `<rect x="14" y="40" width="72" height="52" fill="#F7F3E8" ${ST}/><path d="M10 40 L18 18 H82 L90 40 Z" fill="${c || '#FF6B5A'}" ${ST}/><path d="M28 18 L26 40 M46 18 V40 M64 18 L66 40" ${ST}/><rect x="40" y="62" width="20" height="30" fill="${c || '#FF6B5A'}" ${ST}/><rect x="20" y="52" width="14" height="14" fill="#9BD8FF" ${ST}/><rect x="66" y="52" width="14" height="14" fill="#9BD8FF" ${ST}/>`,
    lab: c => `<rect x="16" y="30" width="68" height="62" fill="${c || '#C9C4D6'}" ${ST}/><path d="M10 30 L50 8 L90 30 Z" fill="#F7F3E8" ${ST}/><rect x="28" y="44" width="12" height="12" fill="#9BD8FF" ${ST}/><rect x="60" y="44" width="12" height="12" fill="#9BD8FF" ${ST}/><rect x="42" y="66" width="16" height="26" fill="#F7F3E8" ${ST}/>`,
    tent: c => `<path d="M8 90 L50 14 L92 90 Z" fill="${c || '#5BD66B'}" ${ST}/><path d="M50 14 L38 90 M50 14 L62 90" ${ST}/><path d="M42 90 L50 62 L58 90" fill="${INK}"/>`,
    person: c => `<circle cx="50" cy="28" r="16" fill="#F2C9A5" ${ST}/><path d="M20 92 Q20 52 50 52 Q80 52 80 92 Z" fill="${c || '#4DA3FF'}" ${ST}/>`,
    investor: c => I.person(c || '#3B3550') + `<circle cx="57" cy="26" r="6" fill="none" ${ST} stroke-width="3"/><path d="M63 28 L66 44" stroke="${INK}" stroke-width="2"/><path d="M34 14 H66 V8 H34 Z" fill="${INK}"/>`,
    phone: c => `<rect x="26" y="6" width="48" height="88" rx="10" fill="${INK}"/><rect x="31" y="14" width="38" height="66" rx="4" fill="${c || '#F7F3E8'}"/><circle cx="50" cy="87" r="3" fill="#fff"/>`,
    cal: c => `<rect x="10" y="18" width="80" height="72" rx="8" fill="#F7F3E8" ${ST}/><rect x="10" y="18" width="80" height="20" rx="8" fill="${c || '#FF6B5A'}" ${ST}/><path d="M30 10 V26 M70 10 V26" ${ST}/><path d="M24 52 H36 M44 52 H56 M64 52 H76 M24 70 H36 M44 70 H56" ${ST}/>`,
    bubble: c => `<path d="M12 18 H88 V66 H44 L24 86 L28 66 H12 Z" fill="${c || '#F7F3E8'}" ${ST}/>`,
    doc: c => `<path d="M20 6 H64 L80 22 V94 H20 Z" fill="${c || '#F7F3E8'}" ${ST}/><path d="M64 6 V22 H80" ${ST} fill="none"/><path d="M32 40 H68 M32 54 H68 M32 68 H58" ${ST}/>`,
    chart: c => `<path d="M12 90 H90 M12 90 V10" ${ST} fill="none"/><rect x="22" y="56" width="14" height="34" fill="#FFC93C" ${ST}/><rect x="44" y="38" width="14" height="52" fill="#2EE6C8" ${ST}/><rect x="66" y="18" width="14" height="72" fill="${c || '#FF6B5A'}" ${ST}/>`,
    gauge: c => `<path d="M10 70 A40 40 0 0 1 90 70 Z" fill="#F7F3E8" ${ST}/><path d="M10 70 A40 40 0 0 1 30 36" stroke="#FF6B5A" stroke-width="9" fill="none"/><path d="M70 36 A40 40 0 0 1 90 70" stroke="#5BD66B" stroke-width="9" fill="none"/><circle cx="50" cy="70" r="6" fill="${INK}"/>`,
    funnel: c => `<path d="M8 12 H92 L58 54 V86 L42 94 V54 Z" fill="${c || '#9B7BFF'}" ${ST}/>`,
    pipe: c => `<path d="M6 30 H58 Q72 30 72 44 V70" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="butt"/><path d="M6 30 H58 Q72 30 72 44 V70" fill="none" stroke="${c || '#9AA3AE'}" stroke-width="13"/><rect x="60" y="66" width="24" height="12" fill="${c || '#9AA3AE'}" ${ST}/>`,
    mag: c => `<circle cx="42" cy="42" r="28" fill="#CDEFFF" ${ST}/><path d="M62 62 L90 90" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M62 62 L88 88" stroke="${c || '#FF6B5A'}" stroke-width="5" stroke-linecap="round"/>`,
    target: c => `<circle cx="50" cy="50" r="40" fill="${c || '#FF6B5A'}" ${ST}/><circle cx="50" cy="50" r="26" fill="#F7F3E8" ${ST}/><circle cx="50" cy="50" r="12" fill="${c || '#FF6B5A'}" ${ST}/>`,
    watch: c => `<circle cx="50" cy="56" r="36" fill="#F7F3E8" ${ST}/><rect x="42" y="8" width="16" height="10" fill="${c || '#FF6B5A'}" ${ST}/><path d="M50 56 V32 M50 56 L66 64" ${ST}/>`,
    flask: c => `<path d="M38 8 H62 M42 8 V38 L16 86 Q12 94 22 94 H78 Q88 94 84 86 L58 38 V8" fill="#F7F3E8" ${ST}/><path d="M26 70 H74 L82 88 Q84 92 78 92 H22 Q16 92 18 88 Z" fill="${c || '#5BD66B'}"/><path d="M38 8 H62 M42 8 V38 L16 86 Q12 94 22 94 H78 Q88 94 84 86 L58 38 V8" fill="none" ${ST}/>`,
    bug: c => `<ellipse cx="50" cy="56" rx="22" ry="28" fill="${c || '#FF6B5A'}" ${ST}/><circle cx="50" cy="26" r="11" fill="${INK}"/><path d="M28 46 L12 38 M28 60 H10 M28 74 L14 84 M72 46 L88 38 M72 60 H90 M72 74 L86 84 M50 30 V84" ${ST}/><path d="M44 18 L38 8 M56 18 L62 8" ${ST}/>`,
    podium: c => `<rect x="36" y="30" width="28" height="62" fill="#FFC93C" ${ST}/><rect x="8" y="52" width="28" height="40" fill="${c || '#C9C4D6'}" ${ST}/><rect x="64" y="64" width="28" height="28" fill="#E9A56A" ${ST}/><text x="50" y="58" text-anchor="middle" font-size="22" font-weight="700" fill="${INK}" font-family="DM Sans">1</text>`,
    star: c => `<path d="M50 6 L62 36 L94 38 L69 58 L78 90 L50 72 L22 90 L31 58 L6 38 L38 36 Z" fill="${c || '#FFC93C'}" ${ST}/>`,
    soup: c => `<path d="M8 46 H92 Q90 90 50 90 Q10 90 8 46 Z" fill="${c || '#F7F3E8'}" ${ST}/><path d="M14 46 Q50 56 86 46" fill="#FF9F43" stroke="none"/><path d="M36 34 Q30 24 36 14 M50 34 Q44 24 50 14 M64 34 Q58 24 64 14" ${ST} fill="none" stroke-width="3.5"/>`,
    stagei: c => `<path d="M6 92 H94 L86 70 H14 Z" fill="#8B5E3C" ${ST}/><path d="M50 6 L20 70 H80 Z" fill="${c || '#FFE08A'}" opacity=".7"/><circle cx="50" cy="8" r="6" fill="${INK}"/>`,
    cake: c => `<rect x="14" y="44" width="72" height="44" rx="6" fill="${c || '#FF7EB6'}" ${ST}/><path d="M14 58 Q24 66 32 58 Q42 66 50 58 Q58 66 68 58 Q76 66 86 58" fill="none" ${ST} stroke="#F7F3E8" stroke-width="6"/><path d="M14 58 Q24 66 32 58 Q42 66 50 58 Q58 66 68 58 Q76 66 86 58" fill="none" stroke="${INK}" stroke-width="2"/><rect x="46" y="22" width="8" height="22" fill="#F7F3E8" ${ST}/><path d="M50 8 Q58 16 50 20 Q42 16 50 8 Z" fill="#FFC93C" ${ST} stroke-width="3"/>`,
    flop: c => `<path d="M12 88 Q20 62 34 70 Q46 52 58 68 Q72 58 88 88 Z" fill="${c || '#D98FB0'}" ${ST}/><path d="M30 80 Q40 74 50 80" ${ST} fill="none" stroke-width="3"/>`,
    clapper: c => `<rect x="10" y="38" width="80" height="54" rx="4" fill="${INK}"/><path d="M10 22 L86 10 L90 30 L14 42 Z" fill="#F7F3E8" ${ST}/><path d="M26 20 L34 38 M46 17 L54 34 M66 14 L74 31" stroke="${INK}" stroke-width="6"/><text x="50" y="76" text-anchor="middle" font-size="18" font-weight="700" fill="#fff" font-family="DM Sans">${c || 'TAKE 4'}</text>`,
    check: c => `<rect x="14" y="6" width="72" height="88" rx="8" fill="#F7F3E8" ${ST}/><path d="M26 30 l6 6 l10 -12 M26 54 l6 6 l10 -12 M26 78 l6 6 l10 -12" ${ST} fill="none" stroke="${c || '#5BD66B'}"/><path d="M50 32 H76 M50 56 H76 M50 80 H70" ${ST}/>`,
    sliders: c => `<rect x="6" y="10" width="88" height="80" rx="10" fill="${c || '#3B3550'}" ${ST}/><path d="M28 24 V76 M50 24 V76 M72 24 V76" stroke="#F7F3E8" stroke-width="5"/><rect x="20" y="36" width="16" height="10" rx="3" fill="#FFC93C" ${ST} stroke-width="3"/><rect x="42" y="56" width="16" height="10" rx="3" fill="#2EE6C8" ${ST} stroke-width="3"/><rect x="64" y="30" width="16" height="10" rx="3" fill="#FF6B5A" ${ST} stroke-width="3"/>`,
    clip: c => `<rect x="16" y="14" width="68" height="80" rx="8" fill="${c || '#E9A56A'}" ${ST}/><rect x="24" y="22" width="52" height="64" fill="#F7F3E8" ${ST} stroke-width="3"/><rect x="36" y="6" width="28" height="16" rx="4" fill="#9AA3AE" ${ST}/><path d="M32 40 H68 M32 54 H68 M32 68 H56" stroke="${INK}" stroke-width="3"/>`,
    lock: c => `<path d="M30 44 V30 Q30 12 50 12 Q70 12 70 30 V44" fill="none" ${ST} stroke-width="8"/><rect x="18" y="42" width="64" height="50" rx="10" fill="${c || '#FFC93C'}" ${ST}/><circle cx="50" cy="64" r="6" fill="${INK}"/><path d="M50 66 V78" ${ST}/>`,
    folder: c => `<path d="M8 24 H38 L46 34 H92 V88 H8 Z" fill="${c || '#FFC93C'}" ${ST}/><path d="M8 44 H92" ${ST}/>`,
    badge: c => `<path d="M34 54 L24 94 L40 86 L48 98 L52 60 M66 54 L76 94 L60 86 L52 98" fill="#FF6B5A" ${ST}/><circle cx="50" cy="40" r="30" fill="${c || '#FFC93C'}" ${ST}/><path d="M50 22 L55 34 L68 35 L58 43 L61 56 L50 49 L39 56 L42 43 L32 35 L45 34 Z" fill="#F7F3E8" ${ST} stroke-width="3"/>`,
    wall: c => `<rect x="6" y="20" width="88" height="72" fill="${c || '#C9683F'}" ${ST}/><path d="M6 44 H94 M6 68 H94 M30 20 V44 M62 20 V44 M18 44 V68 M50 44 V68 M80 44 V68 M34 68 V92 M66 68 V92" ${ST} stroke-width="3.5"/>`,
    dice: c => `<rect x="10" y="10" width="80" height="80" rx="16" fill="${c || '#F7F3E8'}" ${ST}/><circle cx="30" cy="30" r="7" fill="${INK}"/><circle cx="70" cy="30" r="7" fill="${INK}"/><circle cx="50" cy="50" r="7" fill="${INK}"/><circle cx="30" cy="70" r="7" fill="${INK}"/><circle cx="70" cy="70" r="7" fill="${INK}"/>`,
    tick: c => `<circle cx="50" cy="50" r="40" fill="${c || '#5BD66B'}" ${ST}/><path d="M30 52 L44 66 L72 36" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
    cross: c => `<circle cx="50" cy="50" r="40" fill="${c || '#FF6B5A'}" ${ST}/><path d="M34 34 L66 66 M66 34 L34 66" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`,
    coin: c => `<ellipse cx="50" cy="56" rx="36" ry="30" fill="#C99A2E" ${ST}/><ellipse cx="50" cy="48" rx="36" ry="30" fill="${c || '#FFC93C'}" ${ST}/><text x="50" y="60" text-anchor="middle" font-size="32" font-weight="700" fill="${INK}" font-family="DM Sans">$</text>`,
    scale: c => `<path d="M50 14 V86 M26 92 H74" ${ST}/><path d="M14 30 H86" ${ST}/><path d="M14 30 L4 58 H24 Z M86 30 L76 58 H96 Z" fill="${c || '#FFC93C'}" ${ST}/><circle cx="50" cy="14" r="6" fill="${INK}"/>`,
    button: c => `<ellipse cx="50" cy="70" rx="40" ry="16" fill="#3B3550" ${ST}/><path d="M18 62 V50 Q18 34 50 34 Q82 34 82 50 V62 Q82 76 50 76 Q18 76 18 62 Z" fill="${c || '#5BD66B'}" ${ST}/><ellipse cx="50" cy="48" rx="30" ry="12" fill="#fff" opacity=".35"/>`,
    news: c => `<rect x="8" y="12" width="84" height="76" rx="4" fill="${c || '#F7F3E8'}" ${ST}/><rect x="16" y="20" width="68" height="14" fill="${INK}"/><path d="M16 44 H48 M16 54 H48 M16 64 H48 M16 74 H48" stroke="${INK}" stroke-width="3.5"/><rect x="54" y="42" width="30" height="36" fill="#9AA3AE" ${ST} stroke-width="3"/>`,
    receipt: c => `<path d="M22 4 H78 V96 L71 90 L64 96 L57 90 L50 96 L43 90 L36 96 L29 90 L22 96 Z" fill="${c || '#F7F3E8'}" ${ST}/><path d="M32 22 H68 M32 36 H68 M32 50 H58 M32 70 H68" stroke="${INK}" stroke-width="3.5"/>`,
    key: c => `<circle cx="28" cy="50" r="18" fill="${c || '#FFC93C'}" ${ST}/><circle cx="28" cy="50" r="6" fill="${INK}"/><path d="M46 50 H92 M78 50 V64 M88 50 V60" ${ST} stroke-width="8"/>`,
    env: c => `<rect x="8" y="22" width="84" height="58" rx="6" fill="${c || '#F7F3E8'}" ${ST}/><path d="M8 26 L50 58 L92 26" fill="none" ${ST}/>`,
    note: c => `<rect x="18" y="8" width="66" height="86" rx="6" fill="${c || '#4DA3FF'}" ${ST}/><path d="M18 8 V94" stroke="${INK}" stroke-width="8"/><rect x="34" y="22" width="40" height="16" fill="#F7F3E8" ${ST} stroke-width="3"/>`,
    story: c => `<rect x="6" y="18" width="40" height="28" fill="#F7F3E8" ${ST}/><rect x="54" y="18" width="40" height="28" fill="#F7F3E8" ${ST}/><rect x="6" y="56" width="40" height="28" fill="#F7F3E8" ${ST}/><rect x="54" y="56" width="40" height="28" fill="${c || '#FFC93C'}" ${ST}/><path d="M18 40 L26 28 L34 40 Z M66 78 L74 66 L82 78 Z" fill="${INK}"/>`,
    tread: c => `<path d="M10 70 H86 Q94 70 94 78 Q94 86 86 86 H10 Q2 86 2 78 Q2 70 10 70 Z" fill="#3B3550" ${ST}/><path d="M80 70 L70 20 H86" fill="none" ${ST} stroke-width="6"/><circle cx="14" cy="78" r="4" fill="#C9C4D6"/><circle cx="84" cy="78" r="4" fill="#C9C4D6"/><rect x="66" y="12" width="26" height="12" rx="3" fill="${c || '#2EE6C8'}" ${ST} stroke-width="3"/>`,
    cube: c => `<path d="M50 10 L86 28 V70 L50 90 L14 70 V28 Z" fill="#9AA3AE" ${ST}/><path d="M14 28 L50 46 L86 28 M50 46 V90" ${ST} fill="none"/><path d="M28 56 L40 62 M60 60 L74 52" stroke="${c || '#2EE6C8'}" stroke-width="5"/>`,
    cloud: c => `<path d="M24 76 Q6 76 8 60 Q8 44 26 46 Q28 24 50 26 Q68 20 74 40 Q94 40 92 60 Q92 76 76 76 Z" fill="${c || '#C9C4D6'}" ${ST}/>`,
    coat: c => `<path d="M34 10 L20 20 L10 92 H44 L50 34 L56 92 H90 L80 20 L66 10 L50 30 Z" fill="${c || '#B58B5A'}" ${ST}/><path d="M34 10 L42 30 L50 30 L58 30 L66 10" fill="none" ${ST}/><text x="50" y="80" text-anchor="middle" font-size="15" font-weight="700" fill="${INK}" font-family="DM Sans">HYPE</text>`,
    window: c => `<rect x="8" y="8" width="84" height="84" rx="6" fill="#CDEFFF" ${ST}/><path d="M50 8 V92 M8 50 H92" ${ST}/>`,
    sticky: c => `<path d="M10 10 H90 V70 L70 90 H10 Z" fill="${c || '#FFE76A'}" ${ST}/><path d="M90 70 H70 V90" fill="#E8C94A" ${ST}/>`,
    snail: c => `<path d="M10 82 H70 Q86 82 88 70 L94 62" fill="none" ${ST}/><circle cx="46" cy="58" r="24" fill="${c || '#E9A56A'}" ${ST}/><path d="M46 58 m-10 0 a10 10 0 1 1 10 10" fill="none" ${ST} stroke-width="3.5"/><path d="M80 66 L84 48 M88 64 L94 48" ${ST} stroke-width="3"/>`,
    tag: c => `<path d="M10 40 L40 10 H90 V60 L60 90 Z" fill="${c || '#FFC93C'}" ${ST}/><circle cx="72" cy="28" r="7" fill="#F7F3E8" ${ST}/>`,
    play: c => `<circle cx="50" cy="50" r="40" fill="${c || '#FF6B5A'}" ${ST}/><path d="M40 30 L70 50 L40 70 Z" fill="#F7F3E8" ${ST}/>`,
    sign: c => `<rect x="8" y="10" width="84" height="54" rx="6" fill="${c || '#FFC93C'}" ${ST}/><path d="M30 64 V94 M70 64 V94" ${ST}/>`,
    lighthouse: c => `<path d="M38 92 L44 30 H56 L62 92 Z" fill="#F7F3E8" ${ST}/><path d="M40 70 H60 M42 50 H58" stroke="#FF6B5A" stroke-width="8"/><rect x="40" y="16" width="20" height="14" fill="${c || '#FFC93C'}" ${ST}/><path d="M60 22 L96 10 V34 Z" fill="${c || '#FFC93C'}" opacity=".6"/>`,
    keys: c => `<circle cx="34" cy="34" r="20" fill="none" stroke="${INK}" stroke-width="10"/><circle cx="34" cy="34" r="20" fill="none" stroke="${c || '#C9C4D6'}" stroke-width="4"/><path d="M44 46 L80 82 M66 68 L74 60 M74 76 L82 68" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M44 46 L80 82 M66 68 L74 60 M74 76 L82 68" stroke="#FFC93C" stroke-width="5" stroke-linecap="round"/><path d="M22 52 L10 88 M18 70 L28 74" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M22 52 L10 88 M18 70 L28 74" stroke="#9AA3AE" stroke-width="5" stroke-linecap="round"/>`,
    eye: c => `<path d="M6 50 Q50 ${c === 'shut' ? 56 : c === 'half' ? 30 : 8} 94 50 Q50 ${c === 'shut' ? 60 : 92} 6 50 Z" fill="#F7F3E8" ${ST}/>${c === 'shut' ? '' : `<circle cx="50" cy="${c === 'half' ? 54 : 50}" r="${c === 'half' ? 12 : 18}" fill="#4DA3FF" ${ST}/><circle cx="50" cy="${c === 'half' ? 54 : 50}" r="6" fill="${INK}"/>`}${c === 'half' ? `<path d="M6 50 Q50 30 94 50" fill="none" stroke="${INK}" stroke-width="7"/>` : ''}`,
    wrench: c => `<path d="M24 12 Q8 26 18 44 L66 92 Q76 98 84 90 Q92 82 86 72 L38 24 Q30 6 14 14 L26 28 L22 34 L16 32 Z" fill="${c || '#B5713E'}" ${ST}/><circle cx="74" cy="80" r="5" fill="${INK}"/><path d="M40 40 l6 4 M54 56 l5 2 M30 30 l4 6" stroke="#7a4220" stroke-width="5"/>`,
    fire: c => `<path d="M50 96 Q14 92 18 58 Q20 36 38 22 Q36 40 48 46 Q46 22 62 6 Q64 30 78 44 Q92 60 84 78 Q76 96 50 96 Z" fill="${c || '#FF7A2F'}" ${ST}/><path d="M50 90 Q32 86 36 68 Q40 56 50 50 Q52 64 62 70 Q68 84 50 90 Z" fill="#FFD36A"/>`,
    duck: c => `<path d="M20 60 Q16 92 50 92 Q86 92 84 66 Q82 54 70 52 Q74 34 62 26 Q48 20 40 32 Q34 42 40 52 Q26 50 20 60 Z" fill="${c || '#FFD23F'}" ${ST}/><path d="M70 40 L90 44 L72 50 Z" fill="#FF8A2A" ${ST} stroke-width="3"/><circle cx="58" cy="36" r="4" fill="${INK}"/>`,
    fly: c => `<ellipse cx="50" cy="58" rx="18" ry="24" fill="${INK}"/><ellipse cx="34" cy="34" rx="16" ry="22" fill="#CDEFFF" ${ST} stroke-width="3" transform="rotate(-30 34 34)"/><ellipse cx="66" cy="34" rx="16" ry="22" fill="#CDEFFF" ${ST} stroke-width="3" transform="rotate(30 66 34)"/><circle cx="42" cy="44" r="6" fill="#FF6B5A"/><circle cx="58" cy="44" r="6" fill="#FF6B5A"/>`,
    ladder: c => `<path d="M26 4 V96 M74 4 V96" stroke="${INK}" stroke-width="12"/><path d="M26 4 V96 M74 4 V96" stroke="${c || '#B5713E'}" stroke-width="6"/>${[16, 34, 52, 70, 88].map(y => `<path d="M26 ${y} H74" stroke="${INK}" stroke-width="10"/><path d="M26 ${y} H74" stroke="${c || '#B5713E'}" stroke-width="4"/>`).join('')}`,
    wheel: c => `<circle cx="50" cy="50" r="40" fill="none" stroke="${INK}" stroke-width="16"/><circle cx="50" cy="50" r="40" fill="none" stroke="${c || '#3B3550'}" stroke-width="9"/><circle cx="50" cy="50" r="10" fill="${c || '#3B3550'}" ${ST}/><path d="M14 54 H40 M60 54 H86 M50 60 V88" stroke="${INK}" stroke-width="9"/>`,
    fridge: c => `<rect x="20" y="4" width="60" height="92" rx="8" fill="${c || '#E6EEF4'}" ${ST}/><path d="M20 38 H80" ${ST}/><path d="M28 18 V30 M28 46 V64" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    brush: c => `<rect x="44" y="30" width="12" height="66" rx="6" fill="${c || '#4DA3FF'}" ${ST}/><rect x="40" y="8" width="20" height="26" rx="4" fill="#F7F3E8" ${ST}/><path d="M44 12 V30 M50 12 V30 M56 12 V30" stroke="#9BD8FF" stroke-width="3"/>`,
    trap: c => `<path d="M10 70 H90" stroke="${INK}" stroke-width="10"/><path d="M14 70 Q14 30 50 26 Q86 30 86 70" fill="none" stroke="${INK}" stroke-width="10"/><path d="M14 70 Q14 30 50 26 Q86 30 86 70" fill="none" stroke="${c || '#9AA3AE'}" stroke-width="5"/>${[22, 34, 46, 58, 70, 82].map((x, i) => `<path d="M${x} 66 L${x + 5} ${i % 2 ? 50 : 54} L${x + 10} 66" fill="#F7F3E8" stroke="${INK}" stroke-width="3"/>`).join('')}<rect x="38" y="70" width="24" height="10" fill="#9AA3AE" ${ST} stroke-width="3"/>`,
    cloth: c => `<path d="M8 80 Q10 40 30 30 Q50 18 70 30 Q90 40 92 80 L80 74 L70 84 L58 74 L48 86 L38 74 L26 84 Z" fill="${c || '#D9CBA8'}" ${ST}/><circle cx="40" cy="48" r="7" fill="#B59A6A"/><circle cx="62" cy="56" r="5" fill="#B59A6A"/>`,
    brain: c => `<path d="M30 80 Q8 78 12 56 Q4 36 22 28 Q26 10 46 14 Q60 4 72 16 Q92 18 88 40 Q98 58 84 70 Q80 88 60 82 Q48 92 30 80 Z" fill="${c || '#FF9EC4'}" ${ST}/><path d="M50 16 V80 M30 40 Q40 46 34 58 M70 38 Q60 46 66 58" ${ST} fill="none" stroke-width="3.5"/>`
  };
  Z.icons = I;
  const icon = (name, color) => `<svg viewBox="0 0 100 100" width="100%" height="100%">${I[name](color)}</svg>`;

  /* ---------- elements (centre-anchored) ---------- */
  function place(el, o) {
    el.style.left = (o.cx || 0) + 'px'; el.style.top = (o.cy || 0) + 'px';
    if (o.w) el.style.width = o.w + 'px'; if (o.h) el.style.height = o.h + 'px';
    if (o.z) el.style.zIndex = o.z; if (o.style) el.style.cssText += ';' + o.style;
    gsap.set(el, { xPercent: -50, yPercent: -50, rotation: o.rot || 0, opacity: o.show ? 1 : 0 });
  }
  function mk(parent, cls, html, o) { const el = document.createElement('div'); el.id = nid(); el.className = 'za ' + (cls || ''); el.innerHTML = html; parent.appendChild(el); place(el, o || {}); return '#' + el.id; }
  function group(parent) {
    return {
      el: parent,
      card: (html, o) => { o = o || {}; return mk(parent, 'zc ' + (o.size || ''), (o.k ? `<span class="k">${o.k}</span>` : '') + html, Object.assign({ style: (o.bg ? `background:${o.bg};` : '') + (o.fg ? `color:${o.fg};` : '') }, o)); },
      chip: (txt, o) => { o = o || {}; return mk(parent, 'zchip', txt, Object.assign({ style: (o.bg ? `background:${o.bg};` : '') + (o.fs ? `font-size:${o.fs}px;` : '') }, o)); },
      big: (txt, o) => { o = o || {}; return mk(parent, 'zbig', txt, Object.assign({ style: (o.c ? `color:${o.c};` : '') + (o.fs ? `font-size:${o.fs}px;` : '') + (o.w ? '' : 'white-space:nowrap;') }, o)); },
      text: (txt, o) => { o = o || {}; return mk(parent, 'zt', txt, Object.assign({ style: (o.c ? `color:${o.c};` : '') + (o.fs ? `font-size:${o.fs}px;` : '') + (o.w ? '' : 'white-space:nowrap;') + (o.center !== false ? 'text-align:center;' : '') }, o)); },
      stamp: (txt, o) => { o = o || {}; return mk(parent, 'zstamp', txt, Object.assign({ style: (o.c ? `color:${o.c};` : '') + (o.fs ? `font-size:${o.fs}px;` : ''), rot: o.rot === undefined ? -8 : o.rot }, o)); },
      icon: (name, o) => { o = o || {}; const s = o.s || 160; return mk(parent, 'zicon', icon(name, o.c), Object.assign({ w: s, h: s }, o)); },
      svg: (inner, o) => mk(parent, 'zicon', `<svg viewBox="0 0 ${o.w} ${o.h}" width="${o.w}" height="${o.h}">${inner}</svg>`, o),
      win: (title, inner, o) => mk(parent, 'zwin', `<div class="bar"><i></i><i></i><i></i><span style="margin-left:10px">${title}</span></div><div style="padding:22px 26px">${inner}</div>`, o),
      html: (inner, o) => mk(parent, '', inner, o || {}),
      // hand-drawn arrow from (x1,y1) to (x2,y2); returns its selector (use Z.draw)
      arrow: (x1, y1, x2, y2, o) => {
        o = o || {}; const bend = o.bend === undefined ? 0.18 : o.bend, c = o.c || '#fff', w = o.w || 7;
        const mx = (x1 + x2) / 2 - (y2 - y1) * bend, my = (y1 + y2) / 2 + (x2 - x1) * bend;
        const ang = Math.atan2(y2 - my, x2 - mx), L = 26, a1 = ang + 2.6, a2 = ang - 2.6;
        const id = nid('ar'), svgEl = document.createElement('div'); svgEl.className = 'za'; svgEl.id = id;
        svgEl.style.cssText = 'left:0;top:0;width:1920px;height:1080px';
        svgEl.innerHTML = `<svg width="1920" height="1080" viewBox="0 0 1920 1080"><path class="ln" d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" fill="none" stroke="#121016" stroke-width="${w + 7}" stroke-linecap="round"/>` +
          `<path class="ln" d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>` +
          `<path class="hd" d="M${x2 + L * Math.cos(a1)},${y2 + L * Math.sin(a1)} L${x2},${y2} L${x2 + L * Math.cos(a2)},${y2 + L * Math.sin(a2)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 0 #121016)"/></svg>`;
        parent.appendChild(svgEl); gsap.set(svgEl, { opacity: 0 }); return '#' + id;
      }
    };
  }

  /* ---------- scenes: a group from beat a to the end of beat b ---------- */
  Z.scene = (a, b, o) => {
    o = o || {}; const el = document.createElement('div'); el.className = 'zs'; el.id = nid('sc'); (o.parent || root).appendChild(el);   // o.parent: e.g. the lab's holo-screen (local coordinates)
    const start = o.start !== undefined ? o.start : T(a, -0.35), end = o.end !== undefined ? o.end : (b === 'end' ? DUR - 0.45 : Math.min(Z.next(b === undefined ? a : b), DUR - 0.45));
    el.dataset.t0 = start; el.dataset.t1 = end;
    gsap.set(el, { opacity: 0 }); tl.set(el, { opacity: 1 }, start);
    tl.to(el, { opacity: 0, scale: 0.97, duration: 0.32, ease: 'power2.in' }, Math.max(start + 0.4, end - 0.32));
    return group(el);
  };

  /* ---------- motion ---------- */
  Z.pop = (s, t, d) => tl.fromTo(s, { opacity: 0, scale: 0.62, rotation: '-=6' }, { opacity: 1, scale: 1, rotation: '+=6', duration: d || 0.5, ease: E }, t);
  Z.rise = (s, t, d) => tl.fromTo(s, { opacity: 0, y: '+=46' }, { opacity: 1, y: '-=46', duration: d || 0.55, ease: E }, t);
  Z.fromL = (s, t, d) => tl.fromTo(s, { opacity: 0, x: '-=160' }, { opacity: 1, x: '+=160', duration: d || 0.6, ease: E }, t);
  Z.fromR = (s, t, d) => tl.fromTo(s, { opacity: 0, x: '+=160' }, { opacity: 1, x: '-=160', duration: d || 0.6, ease: E }, t);
  Z.slam = (s, t) => tl.fromTo(s, { opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, duration: 0.32, ease: 'power4.out' }, t);
  Z.stampIn = (s, t) => tl.fromTo(s, { opacity: 0, scale: 2.3 }, { opacity: 1, scale: 1, duration: 0.28, ease: 'power4.out' }, t);
  Z.out = (s, t, d) => tl.to(s, { opacity: 0, scale: 0.9, duration: d || 0.3, ease: 'power2.in' }, t);
  Z.fade = (s, t, to, d) => tl.to(s, { opacity: to, duration: d || 0.4, ease: 'sine.inOut' }, t);
  Z.show = (s, t) => tl.set(s, { opacity: 1 }, t);
  Z.move = (s, t, v, d) => tl.to(s, Object.assign({ duration: d || 0.7, ease: 'power3.inOut' }, v), t);
  Z.draw = (s, t, d) => { tl.set(s, { opacity: 1 }, t); K.$$(s + ' .ln').forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L + ' ' + L;
    tl.fromTo(p, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: d || 0.55, ease: 'power2.inOut' }, t); });
    tl.fromTo(s + ' .hd', { opacity: 0 }, { opacity: 1, duration: 0.15 }, t + (d || 0.55) - 0.1); };
  Z.wobble = (s, t, n) => tl.to(s, { rotation: '+=4', duration: 0.12, ease: 'sine.inOut', yoyo: true, repeat: (n || 3) * 2 - 1 }, t);
  Z.jelly = (s, t) => { tl.to(s, { scaleY: 0.82, scaleX: 1.12, duration: 0.14, ease: 'sine.inOut' }, t); tl.to(s, { scaleY: 1.08, scaleX: 0.94, duration: 0.14, ease: 'sine.inOut' }, t + 0.14);
    tl.to(s, { scaleY: 0.96, scaleX: 1.03, duration: 0.14, ease: 'sine.inOut' }, t + 0.28); tl.to(s, { scaleY: 1, scaleX: 1, duration: 0.2, ease: 'sine.out' }, t + 0.42); };
  Z.shakeX = (s, t, d) => tl.to(s, { x: '+=8', duration: 0.05, ease: 'none', yoyo: true, repeat: Math.round((d || 0.4) / 0.05) | 1 }, t);
  Z.float = (s, t, d, amp) => tl.to(s, { y: '-=' + (amp || 10), duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor((d || 4) / 1.4)) }, t);
  Z.count = (s, t, from, to, d, fmt) => { const o = { v: from }; tl.to(o, { v: to, duration: d || 1, ease: 'power2.out', onUpdate: () => { K.$(s).textContent = fmt ? fmt(o.v) : Math.round(o.v); } }, t); };
  Z.type = (s, t, txt, d) => { const o = { n: 0 }; tl.to(o, { n: txt.length, duration: d || txt.length * 0.035, ease: 'none', onUpdate: () => { K.$(s).textContent = txt.slice(0, Math.round(o.n)); } }, t); };
  Z.stagger = (list, t, fn, gap) => list.forEach((s, i) => fn(s, t + i * (gap || 0.12)));

  /* ---------- background: palettes + drift on GLOBAL time, so chapter files join without a jump ---------- */
  const G0 = opt.g0 || 0, P = opt.palette;
  if (opt.from) { gsap.set('#bg', { backgroundColor: opt.from[0] }); gsap.set('#glow', { '--gc': opt.from[1] }); gsap.set('#b1', { backgroundColor: opt.from[2] }); gsap.set('#b2', { backgroundColor: opt.from[3] }); K.BG(0.1, P, 1.8); }
  const drift = g => { gsap.set('#b1', { x: 240 * Math.sin(g / 23), y: 160 * Math.sin(g / 31 + 1) }); gsap.set('#b2', { x: -260 * Math.sin(g / 27 + 2), y: -150 * Math.sin(g / 19) }); };
  tl.to({ p: 0 }, { p: 1, duration: DUR, ease: 'none', onUpdate() { drift(G0 + this.time()); } }, 0); drift(G0);
  Z.palette = (t, p, d) => K.BG(t, p, d === undefined ? 1.6 : d);

  /* ---------- Zeroday staging from the script's CENTER / CORNER / OFF ---------- */
  const SPOT = { CENTER: 'center', CORNER: opt.cornerSpot || 'corner', OFF: 'off' };
  Z.stageAll = (over) => {
    // over: {beatIndex: spot}. 'off' with opt.offMode === 'fade' (cut-away sets) fades him out in place and back in at the next spot.
    over = over || {}; let cur = opt.at || 'center', hidden = false;
    BEATS.forEach((b, i) => {
      const want = over[i] || SPOT[b.stage] || 'center';
      if (want === 'off' && opt.offMode === 'fade') { if (!hidden) { D.hide(Math.max(0.05, b.s - 0.14), 0.12); hidden = true; } return; }
      if (hidden) { if (want !== cur) D.place(want, Math.max(0.05, b.s - 0.3), 0.01); D.show(Math.max(0.05, b.s - 0.14), 0.2); hidden = false; cur = want; }
      if (want !== cur) { D.place(want, Math.max(0.05, b.s - 0.6), 0.85); cur = want; }
      if (want === 'corner' || want === 'presenter') D.look(b.s - 0.2, 'left'); else if (want === 'center') D.look(b.s - 0.2, 'camera');
    });
    const rest = opt.restSpot || 'corner', te = Math.min(DUR - 0.75, BEATS[BEATS.length - 1].e + 0.05);
    if (hidden && !opt.last) { D.place(rest, te, 0.01); D.show(te + 0.05, 0.25); }
    else if (!opt.last && cur !== rest) D.place(rest, te, 0.65);
  };

  /* ---------- chapter title card (Zeroday waits in the corner) ---------- */
  if (opt.title) {
    const tc = document.createElement('div'); tc.className = 'tcard'; tc.id = 'tcz'; tc.style.zIndex = 35;
    tc.innerHTML = `<div class="k">CHAPTER ${String(opt.n).padStart(2, '0')}</div><div class="box"><i class="t1"></i><i class="t2"></i><i class="t3"></i><i class="t4"></i><div class="tt">${opt.title}</div></div>`;
    if (opt.titleBox) { const [x, y, w, h, fs] = opt.titleBox;   // e.g. the lab's holo-screen: [175, 175, 690, 440, 58]
      tc.style.cssText += `;inset:auto;left:${x}px;top:${y}px;width:${w}px;height:${h}px`; tc.querySelector('.tt').style.fontSize = (fs || 58) + 'px';
      tc.querySelector('.box').style.padding = '30px 46px 34px'; tc.querySelector('.k').style.marginBottom = '22px'; }
    stage.appendChild(tc); K.TITLE('tcz', 0.15, Math.max(1.6, BEATS[0].s - 0.25));
  }

  /* ---------- keep-clear: callouts never cover what they talk about ----------
     Z.subject(sel)            mark an element as something labels/arrows/cards must not cover (ST.people does this itself)
     Z.callout(g, sel, html, {at, side, gap, arrow, kind}) put a label BESIDE its subject: tries the requested side, then
                               top / right / left / bottom, keeping inside the frame (and above the subtitle band) and off
                               every other live subject and earlier callout; an optional short arrow stops at the subject's
                               edge. Returns {sel, arrow}. Reveal with Z.pop / Z.draw as usual.
     Z.blocked(rect, a, b)     true if a live subject overlaps rect [x, y, w, h] at any time in [a, b]
     Run qc_overlap.py on every chapter build: it seeks the page and lists any label/card/chip sitting on a subject or on
     Zeroday's face. */
  const SUBJ = [], CALL = [];
  const win = el => { let t0 = -1e9, t1 = 1e9; for (let p = el; p && p !== document.body; p = p.parentElement) if (p.dataset && p.dataset.t0 !== undefined) { t0 = Math.max(t0, +p.dataset.t0); t1 = Math.min(t1, +p.dataset.t1); } return [t0, t1]; };
  const boxOf = el => { const w = el.offsetWidth, h = el.offsetHeight, cx = parseFloat(el.style.left) || 0, cy = parseFloat(el.style.top) || 0;
    return el.classList.contains('za') && !el.id.startsWith('ar') ? [cx - w / 2, cy - h / 2, w, h] : [cx, cy, w, h]; };
  const hit = (a, b, pad) => { pad = pad || 0; return a[0] < b[0] + b[2] + pad && a[0] + a[2] + pad > b[0] && a[1] < b[1] + b[3] + pad && a[1] + a[3] + pad > b[1]; };
  Z.subject = (sel, o) => { const el = typeof sel === 'string' ? K.$(sel) : sel; if (!el) return sel; el.classList.add('zsubj'); SUBJ.push({ el, pad: (o && o.pad) || 8 }); return sel; };
  window.__zsubj = el => el && Z.subject(el);   // SETS people register themselves
  Z.blocked = (r, a, b) => SUBJ.some(({ el, pad }) => { const [t0, t1] = win(el); return t0 < b && t1 > a && hit(r, boxOf(el), pad); });
  Z.callout = (g, sel, html, o) => {
    o = o || {}; const el = K.$(sel); const at = o.at === undefined ? win(el)[0] : o.at, until = o.until === undefined ? win(el)[1] : o.until;
    const S = boxOf(el), gap = o.gap === undefined ? 26 : o.gap;
    const c = o.kind === 'chip' ? g.chip(html, o) : o.kind === 'card' ? g.card(html, o) : g.html(html, o);
    const ce = K.$(c); const w = ce.offsetWidth || 260, h = ce.offsetHeight || 70;
    const pos = { top: [S[0] + S[2] / 2, S[1] - gap - h / 2], bottom: [S[0] + S[2] / 2, S[1] + S[3] + gap + h / 2],
      left: [S[0] - gap - w / 2, S[1] + Math.min(S[3] / 2, 120)], right: [S[0] + S[2] + gap + w / 2, S[1] + Math.min(S[3] / 2, 120)] };
    const order = [o.side, 'top', 'right', 'left', 'bottom'].filter((v, i, A) => v && A.indexOf(v) === i);
    const fits = ([x, y]) => { const r = [x - w / 2, y - h / 2, w, h];
      return r[0] >= 30 && r[1] >= 24 && r[0] + w <= 1890 && r[1] + h <= 950 && !hit(r, S, 4) &&
        !SUBJ.some(({ el: e2, pad }) => { if (e2 === el) return false; const [t0, t1] = win(e2); return t0 < until && t1 > at && hit(r, boxOf(e2), pad); }) &&
        !CALL.some(k => k.t0 < until && k.t1 > at && hit(r, k.r, 10)); };
    let side = order.find(sd => fits(pos[sd])) || order[0];
    let [x, y] = pos[side];
    x = Math.max(30 + w / 2, Math.min(1890 - w / 2, x)); y = Math.max(24 + h / 2, Math.min(950 - h / 2, y));
    ce.style.left = x + 'px'; ce.style.top = y + 'px'; ce.classList.add('zcallout');
    CALL.push({ r: [x - w / 2, y - h / 2, w, h], t0: at, t1: until });
    let arrow = null;
    if (o.arrow) { const tx = Math.max(S[0], Math.min(S[0] + S[2], x)), ty = Math.max(S[1], Math.min(S[1] + S[3], y));
      const fx = side === 'left' ? x + w / 2 + 6 : side === 'right' ? x - w / 2 - 6 : x, fy = side === 'top' ? y + h / 2 + 6 : side === 'bottom' ? y - h / 2 - 6 : y;
      const dx = tx - fx, dy = ty - fy, d = Math.hypot(dx, dy) || 1, stop = 14;   // the arrowhead stops short of the subject
      arrow = g.arrow(fx, fy, tx - dx / d * stop, ty - dy / d * stop, Object.assign({ bend: 0.12 }, o.arrowOpt || {})); }
    return { sel: c, arrow, side };
  };

  /* ---------- info card (explainer style): white card, icon, small label, big value; slides in top-left ---------- */
  Z.info = (at, until, o) => {
    o = o || {};
    // never cover a subject: take the top-left slot unless something registered with Z.subject is live under it, then top-right
    const slot = side => side === 'right' ? [1180, 110, 740, 200] : [0, 110, 740, 200];
    const side = o.side && o.side !== 'auto' ? o.side : (['left', 'right'].find(sd => !Z.blocked(slot(sd), at, until)) || 'left');
    const el = document.createElement('div'); el.className = 'zinfo' + (side === 'right' ? ' r' : ''); el.id = nid('inf');
    el.innerHTML = `<div class="ic"><svg viewBox="0 0 100 100" width="104" height="104">${I[o.icon || 'cal'](o.c || '#F5A623')}</svg></div><div><div class="lb">${o.label || ''}</div><div class="vl${String(o.value || '').length > 18 ? ' long' : ''}">${o.value || ''}</div></div>`;
    root.appendChild(el); gsap.set(el, { opacity: 0 });
    const dx = side === 'right' ? 1 : -1;
    tl.fromTo(el, { opacity: 0, x: 120 * dx }, { opacity: 1, x: 0, duration: 0.55, ease: E }, at);
    tl.to(el, { opacity: 0, x: 60 * dx, duration: 0.35, ease: 'power2.in' }, Math.max(at + 0.8, until - 0.35));
    return '#' + el.id; };

  /** Wake the lab holo-screen for every run of CORNER beats (presenter staging), idle it between runs. */
  Z.autoScreen = (L, skip) => { skip = skip || [];
    BEATS.forEach((b, i) => { if (b.stage !== 'CORNER' || skip.includes(i)) return;
      const prev = BEATS[i - 1], next = BEATS[i + 1];
      if (!prev || prev.stage !== 'CORNER' || skip.includes(i - 1)) L.on(Math.max(0.05, b.s - 0.25));
      if (!next || next.stage !== 'CORNER' || skip.includes(i + 1)) L.off(b.e + 0.15); }); };

  Z.group = group;   // wrap any element in the ZK builders (FLOW uses it for shot layers)
  Z.done = () => K.done();
  return Z;
};

/* ---------- Ep 3 helpers ("ChatGPT is four"): cards, the launch post, Gerald, lab extras ---------- */
window.EP3 = function (K, Z, ST) {
  const E = {}, tl = K.tl;
  E.tag = (g, x, y, role, name, c) => g.html(`<div class="e3tag" style="--c:${c || '#4DA3FF'}"><i></i><div><b>${role}</b><span>${name}</span></div></div>`, { cx: x, cy: y });
  E.big = (g, txt, x, y, fs, c) => g.html(`<div class="e3big" style="${fs ? 'font-size:' + fs + 'px;' : ''}${c ? 'color:' + c : ''}">${txt}</div>`, { cx: x, cy: y });
  E.src = (g, txt, x, y) => g.html(`<div class="e3src">${txt}</div>`, { cx: x, cy: y });
  E.card = (g, html, x, y, bg) => g.html(`<div class="e3card" style="${bg ? 'background:' + bg : ''}">${html}</div>`, { cx: x, cy: y });
  E.bub = (g, html, x, y, tx) => g.html(`<div class="e3bub" style="--tx:${tx || 40}px">${html}</div>`, { cx: x, cy: y });
  E.quote = (g, q, src, x, y, w) => g.html(`<div class="e3quote" style="${w ? 'width:' + w + 'px' : ''}"><div class="q">${q}</div><div class="src">${src}</div></div>`, { cx: x, cy: y });
  /** Sam's launch post as a plain social card (his caricature as the avatar; no platform logos). */
  E.post = (g, x, y, txt, date) => {
    const av = `<svg viewBox="-62 -392 124 124" width="62" height="62">${ST.person(Object.assign({}, ST.celebs.sam, { x: 0, y: 0 }))}</svg>`;
    return g.html(`<div class="e3post"><div class="hd"><div class="av">${av}</div><div><div class="nm">Sam Altman</div><div class="hn">@sama</div></div></div><div class="tx">${txt}</div><div class="dt">${date}</div></div>`, { cx: x, cy: y });
  };
  /** a grey pigeon (Gerald): 140x120 box, feet at the bottom middle */
  E.pigeonSvg = w => `<svg viewBox="-70 -110 140 120" width="${w}" height="${(w * 120 / 140).toFixed(0)}"><ellipse cx="0" cy="4" rx="40" ry="6" fill="#000" opacity=".2"/>
    <path d="M-8 -10 L-14 4 M-14 4 l-8 2 M-14 4 l4 4 M8 -10 L12 4 M12 4 l8 2 M12 4 l-2 5" stroke="#e8705a" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M-50 -40 Q-62 -30 -66 -14 L-40 -24 Z" fill="#6e7690" stroke="#121016" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="-4" cy="-34" rx="42" ry="28" fill="#9aa3b8" stroke="#121016" stroke-width="4"/>
    <path d="M-30 -40 Q-6 -58 18 -40 Q-6 -26 -30 -40 Z" fill="#7a8298"/><path d="M-26 -36 h30 M-22 -30 h24" stroke="#5b6478" stroke-width="3"/>
    <path d="M22 -50 Q30 -64 34 -76" fill="none" stroke="#5aa88a" stroke-width="14" stroke-linecap="round"/><path d="M24 -56 Q30 -66 33 -74" fill="none" stroke="#9a6ab8" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <circle cx="38" cy="-84" r="18" fill="#9aa3b8" stroke="#121016" stroke-width="4"/><circle cx="44" cy="-88" r="5" fill="#ff8a3d" stroke="#121016" stroke-width="2"/><circle cx="45" cy="-89" r="2" fill="#121016"/>
    <path d="M54 -84 L66 -80 L54 -76 Z" fill="#3b3550"/></svg>`;
  /** lab extras: a round window by the holo-screen (Gerald's spot) and a comment counter stuck at 0. Inside #lab, so they ride the camera. */
  E.lab = () => {
    const G = Z.group(K.$('#lab'));
    const win = G.html(`<svg viewBox="0 0 200 200" width="190" height="190"><circle cx="100" cy="100" r="92" fill="#5a6478" stroke="#121016" stroke-width="5"/><circle cx="100" cy="100" r="76" fill="#7fc8ff"/>
      <path d="M24 130 Q60 110 100 124 Q140 136 176 118 L176 176 L24 176 Z" fill="#9fb8d8"/><rect x="40" y="96" width="26" height="60" fill="#8aa2c4"/><rect x="72" y="80" width="30" height="80" fill="#7f97b8"/><rect x="110" y="102" width="22" height="60" fill="#8aa2c4"/>
      <path d="M100 24 V176 M24 100 H176" stroke="#5a6478" stroke-width="8"/><path d="M50 50 Q70 36 92 34" stroke="#fff" stroke-width="10" opacity=".35" fill="none" stroke-linecap="round"/>
      <rect x="14" y="172" width="172" height="16" rx="6" fill="#8a6a4a" stroke="#121016" stroke-width="4"/></svg>`, { cx: 1012, cy: 160, show: true });
    const ctr = G.html(`<div class="e3ctr"><small>COMMENTS</small>0</div>`, { cx: 1012, cy: 380 });
    return { G, win, ctr };
  };
  /** Gerald lands on the window sill at `at` and leaves at `until` (taps the glass at each time in `tap`). */
  E.gerald = (G, at, until, tap) => {
    const p = G.html(E.pigeonSvg(92), { cx: 1000, cy: 210 });
    tl.fromTo(p, { opacity: 0, x: 260, y: -160, rotation: 20 }, { opacity: 1, x: 0, y: 0, rotation: 0, duration: 0.7, ease: 'power2.out' }, at);
    (tap || []).forEach(t => tl.to(p, { rotation: 12, x: 10, duration: 0.09, ease: 'power1.out', yoyo: true, repeat: 1 }, t));
    if (until) tl.to(p, { opacity: 0, x: 300, y: -200, rotation: -20, duration: 0.5, ease: 'power2.in' }, until);
    return p;
  };
  /** Zeroday on / off for flow shots */
  E.on = (D, spot, at, look) => { D.place(spot, Math.max(0.02, at - 0.04), 0.01); D.show(at, 0.2); if (look) D.look(at + 0.1, look); };
  E.off = (D, at) => D.hide(Math.max(0.02, at), 0.12);
  return E;
};

/* ---------- Ep 4 helpers (Jensen Huang character study): word lookup by text, year badges, calendars, counters, props ---------- */
window.EP4 = function (K, Z, ST, D) {
  const X = {}, tl = K.tl, B = Z.BEATS;
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9$]/g, '');
  /** time of the n-th word in beat b that starts with `tok` (script spelling), minus a lead. Throws if missing (so typos show in lint). */
  X.ww = (b, tok, n, lead) => { const tx = B[b].txt || [], t = norm(tok); let k = -1, c = 0;
    for (let i = 0; i < tx.length; i++) if (norm(tx[i]).startsWith(t)) { if (c === (n || 0)) { k = i; break; } c++; }
    if (k < 0) throw new Error(`EP4.ww: "${tok}" not in beat ${b}: ${tx.join(' ')}`);
    return B[b].words[k] - (lead === undefined ? 0.12 : lead); };
  X.year = (g, txt, x, y, c) => g.html(`<div class="e4year" style="--c:${c || '#ffd84a'}">${txt}</div>`, { cx: x, cy: y });
  X.cal = (g, m, d, y, x, yy, c) => g.html(`<div class="cal4"><div class="m" style="background:${c || '#ff3b3b'}">${m}</div><div class="d">${d}</div><div class="y">${y}</div></div>`, { cx: x, cy: yy });
  X.num = (g, txt, x, y, fs, c) => g.html(`<div class="e4num" style="font-size:${fs || 110}px;color:${c || '#fff'}">${txt}</div>`, { cx: x, cy: y });
  X.count = (sel, at, from, to, d, fmt) => { const o = { v: from }; tl.to(o, { v: to, duration: d || 1.2, ease: 'power2.out', onUpdate: () => { const el = K.$(sel), t = el.querySelector('.e4num') || el; t.textContent = fmt ? fmt(o.v) : Math.round(o.v).toLocaleString('en-US'); } }, at); };
  X.chip = (w, c) => `<svg viewBox="0 0 120 120" width="${w}" height="${w}"><rect x="22" y="22" width="76" height="76" rx="10" fill="${c || '#3ccf7e'}" stroke="#121016" stroke-width="5"/><rect x="40" y="40" width="40" height="40" rx="6" fill="#121016"/><rect x="46" y="46" width="12" height="12" fill="#7fe8da"/>${[30, 50, 70, 90].map(v => `<path d="M${v} 6 V22 M${v} 98 V114 M6 ${v} H22 M98 ${v} H114" stroke="#c9a24a" stroke-width="6"/>`).join('')}</svg>`;
  X.napkin = (g, x, y, inner, rot) => g.html(`<div class="nap4" style="transform:rotate(${rot || -4}deg)">${inner}</div>`, { cx: x, cy: y });
  /** the hourglass: sand drains from top to bottom between at and at+d */
  X.hourglass = (g, x, y, at, d, label) => { const s = g.html(`<div class="hg4"><svg viewBox="0 0 200 300" width="200" height="300"><path d="M30 20 H170 M30 280 H170" stroke="#8a5a3c" stroke-width="16" stroke-linecap="round"/><path d="M44 28 Q44 120 100 150 Q156 120 156 28 Z M44 272 Q44 180 100 150 Q156 180 156 272 Z" fill="#d8f3ff" fill-opacity=".55" stroke="#121016" stroke-width="5"/><g class="top"><path d="M54 40 Q60 110 100 142 Q140 110 146 40 Z" fill="#ffd84a"/></g><g class="bot"><path d="M56 262 Q100 200 144 262 Z" fill="#ffd84a"/></g><rect class="str" x="97" y="146" width="6" height="110" fill="#ffd84a"/></svg>${label ? `<b>${label}</b>` : ''}</div>`, { cx: x, cy: y });
    tl.fromTo(s + ' .top', { scaleY: 1, transformOrigin: '50% 100%' }, { scaleY: 0.05, duration: d, ease: 'none' }, at);
    tl.fromTo(s + ' .bot', { scaleY: 0.05, transformOrigin: '50% 100%' }, { scaleY: 1, duration: d, ease: 'none' }, at);
    tl.fromTo(s + ' .str', { opacity: 0 }, { opacity: 1, duration: 0.2 }, at);
    return s; };
  /** a line that draws itself (SVG path in 1920x1080 coords) */
  X.line = (g, d, c, w) => g.html(`<svg width="1920" height="1080" viewBox="0 0 1920 1080" style="display:block"><path class="ln" d="${d}" fill="none" stroke="#121016" stroke-width="${(w || 10) + 8}" stroke-linecap="round" stroke-linejoin="round"/><path class="ln" d="${d}" fill="none" stroke="${c || '#3ccf7e'}" stroke-width="${w || 10}" stroke-linecap="round" stroke-linejoin="round"/></svg>`, { cx: 960, cy: 540 });
  X.draw = (s, at, d) => { tl.set(s, { opacity: 1 }, at); K.$$(s + ' .ln').forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L + ' ' + L; tl.fromTo(p, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: d || 1, ease: 'power2.inOut' }, at); }); };
  /** a soft colour flash over the whole frame (hit moments) */
  X.flash = (at, c, a) => { const el = document.createElement('div'); el.style.cssText = `position:absolute;inset:0;background:${c || '#fff'};z-index:56;pointer-events:none;opacity:0`; K.$('#stage').appendChild(el);
    tl.fromTo(el, { opacity: a || 0.5 }, { opacity: 0, duration: 0.5, ease: 'power2.out', immediateRender: false }, at); };
  /** darken the set (not Zeroday) for a quiet beat */
  X.hush = (at, until, a) => { const el = document.createElement('div'); el.style.cssText = 'position:absolute;inset:0;background:#05040c;z-index:30;pointer-events:none;opacity:0'; K.$('#stage').appendChild(el);
    tl.to(el, { opacity: a || 0.45, duration: 0.6, ease: 'sine.inOut' }, at); tl.to(el, { opacity: 0, duration: 0.6, ease: 'sine.inOut' }, until); };
  /** a neutral, dated news card (scandal beats): kicker, headline, source */
  X.news = (g, k, h, src, x, y) => g.html(`<div class="e4news"><div class="k">${k}</div><div class="h">${h}</div><div class="s">${src}</div></div>`, { cx: x, cy: y });
  return X;
};

/* Cut-away sets + flat-vector people for Zeroday Transmissions (explainer style, outlined to match Zeroday).
 *
 *   const ST = SETS(K, { duration: DUR, g0: G0 });
 *   ST.cut(Z, 6, 6, 'servers', (s, R) => { ... s.html(ST.person({...}), {...}) ... });   // full-frame cut-away for beats 6..6
 *   ST.person({ x, y, s, skin, hair, hairStyle, top, pants, pose, mood, prop })        // SVG markup string for a person
 * Sets: office, servers, street, stage, home. Each returns a back layer, an optional front layer (desk fronts,
 * audience) drawn over the people, and regions R (e.g. R.board, R.screen) in stage pixels.
 * Animated bits (LED blink, drifting clouds, sweeping spots, flicker) run on global time.
 */
window.SETS = function (K, opt) {
  const gsap = window.gsap, tl = K.tl, DUR = opt.duration, G0 = opt.g0 || 0;
  const INK = '#121016', S = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const hash = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const svg = (inner, z) => `<svg viewBox="0 0 1920 1080" width="1920" height="1080" style="position:absolute;left:0;top:0${z ? ';z-index:' + z : ''}">${inner}</svg>`;

  /* ---------- people ---------- */
  const SKIN = ['#F2C9A5', '#E0A982', '#C68A62', '#9C6644', '#6F4A33'], HAIR = ['#2b2118', '#5a3a22', '#b8862f', '#1a1a1a', '#8c8c8c', '#a3472a'];
  const limb = (d, col, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  function person(o) {
    o = Object.assign({ x: 0, y: 0, s: 1, seed: 1, pose: 'stand', mood: 'neutral', hairStyle: 'short' }, o);
    const h = k => hash(o.seed * 7 + k);
    const skin = o.skin || SKIN[Math.floor(h(1) * SKIN.length)], hair = o.hair || HAIR[Math.floor(h(2) * HAIR.length)];
    const top = o.top || ['#4DA3FF', '#FF6B5A', '#5BD66B', '#FFC93C', '#9B7BFF', '#E6E1D6', '#3B3550'][Math.floor(h(3) * 7)];
    const pants = o.pants || ['#3B3550', '#2f4a6b', '#4e3b2e', '#555b66'][Math.floor(h(4) * 4)];
    // arms (shoulders at (-52,-250) and (52,-250))
    const A = {
      stand: ['M-52,-250 Q-66,-200 -62,-150', 'M52,-250 Q66,-200 62,-150'],
      point: ['M-52,-250 Q-66,-200 -62,-150', 'M52,-250 L112,-300 L158,-352'],
      cheer: ['M-52,-250 L-96,-318 L-112,-384', 'M52,-250 L96,-318 L112,-384'],
      phone: ['M-52,-250 Q-66,-200 -62,-150', 'M52,-250 Q76,-196 30,-206'],
      shrug: ['M-52,-250 L-110,-228 L-138,-262', 'M52,-250 L110,-228 L138,-262'],
      wave: ['M-52,-250 Q-66,-200 -62,-150', 'M52,-250 L104,-286 L118,-360'],
      type: ['M-52,-250 Q-40,-190 -14,-176', 'M52,-250 Q40,-190 14,-176'],
      hold: ['M-52,-250 Q-78,-196 -34,-186', 'M52,-250 Q78,-196 34,-186']
    }[o.pose] || [];
    const hand = d => { const m = d.match(/(-?[\d.]+),(-?[\d.]+)$/); return m ? `<circle cx="${m[1]}" cy="${m[2]}" r="13" fill="${skin}" ${S} stroke-width="3.5"/>` : ''; };
    const mouth = { neutral: 'M-12,-292 H12', smile: 'M-14,-294 Q0,-280 14,-294', frown: 'M-14,-286 Q0,-298 14,-286', shock: '', grin: 'M-16,-296 Q0,-276 16,-296 Z' }[o.mood];
    const brows = o.mood === 'frown' ? 'M-24,-336 L-8,-330 M24,-336 L8,-330' : o.mood === 'shock' ? 'M-24,-342 Q-16,-348 -8,-342 M24,-342 Q16,-348 8,-342' : 'M-24,-334 H-8 M24,-334 H8';
    const hairD = {
      short: `<path d="M-44,-318 Q-46,-372 0,-374 Q46,-372 44,-318 Q30,-346 0,-344 Q-28,-346 -44,-318 Z" fill="${hair}" ${S}/>`,
      long: `<path d="M-46,-260 Q-56,-376 0,-376 Q56,-376 46,-260 L30,-262 Q34,-336 0,-344 Q-34,-336 -30,-262 Z" fill="${hair}" ${S}/>`,
      bun: `<circle cx="0" cy="-384" r="20" fill="${hair}" ${S}/><path d="M-44,-318 Q-46,-372 0,-374 Q46,-372 44,-318 Q30,-350 0,-348 Q-28,-350 -44,-318 Z" fill="${hair}" ${S}/>`,
      bald: `<path d="M-42,-332 Q-46,-344 -36,-350 M42,-332 Q46,-344 36,-350" fill="none" stroke="${hair}" stroke-width="8"/>`,
      cap: `<path d="M-46,-326 Q-44,-376 0,-376 Q44,-376 46,-326 Z" fill="${o.capColor || '#FF6B5A'}" ${S}/><path d="M10,-332 H78 Q78,-322 66,-320 H10 Z" fill="${o.capColor || '#FF6B5A'}" ${S}/>`
    }[o.hairStyle];
    const prop = o.prop === 'phone' || o.pose === 'phone' ? `<rect x="10" y="-236" width="34" height="56" rx="6" fill="${INK}"/><rect x="14" y="-230" width="26" height="42" rx="3" fill="#9BD8FF"/>` :
      o.prop === 'monocle' ? `<circle cx="14" cy="-318" r="12" fill="none" stroke="${INK}" stroke-width="3"/><path d="M26,-316 L30,-280" stroke="${INK}" stroke-width="2"/>` :
      o.prop === 'glasses' ? `<circle cx="-14" cy="-318" r="11" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="14" cy="-318" r="11" fill="none" stroke="${INK}" stroke-width="3"/><path d="M-3,-318 H3" stroke="${INK}" stroke-width="3"/>` :
      o.prop === 'suit' ? `<path d="M-30,-268 L0,-212 L30,-268" fill="#fff" ${S} stroke-width="3"/><path d="M0,-252 L-7,-226 L0,-196 L7,-226 Z" fill="#c9544b" ${S} stroke-width="2.5"/>` : '';
    return `<g transform="translate(${o.x},${o.y}) scale(${o.s})">
      <rect x="-40" y="-152" width="32" height="150" rx="10" fill="${pants}" ${S}/><rect x="8" y="-152" width="32" height="150" rx="10" fill="${pants}" ${S}/>
      <ellipse cx="-26" cy="-4" rx="26" ry="11" fill="${INK}"/><ellipse cx="26" cy="-4" rx="26" ry="11" fill="${INK}"/>
      ${limb(A[0] || '', top, 24)}
      <path d="M-56,-262 Q-60,-150 -50,-136 H50 Q60,-150 56,-262 Q40,-280 0,-280 Q-40,-280 -56,-262 Z" fill="${top}" ${S}/>
      ${o.prop === 'suit' ? prop : ''}
      ${limb(A[1] || '', top, 24)}${hand(A[0] || '')}${hand(A[1] || '')}
      <rect x="-12" y="-292" width="24" height="18" fill="${skin}" ${S} stroke-width="3"/>
      <circle cx="0" cy="-318" r="42" fill="${skin}" ${S}/>
      ${hairD}
      <g class="zpeye" data-i="${o.seed % 13}"><circle cx="-14" cy="-318" r="4.5" fill="${INK}"/><circle cx="14" cy="-318" r="4.5" fill="${INK}"/></g>
      <path d="${brows}" fill="none" stroke="${INK}" stroke-width="4"/>
      ${o.mood === 'shock' ? `<ellipse cx="0" cy="-290" rx="9" ry="12" fill="${INK}"/>` : `<path d="${mouth}" fill="${o.mood === 'grin' ? '#fff' : 'none'}" stroke="${INK}" stroke-width="4"/>`}
      ${o.talk ? `<ellipse class="zptalk" data-talk="${o.talk.map(r => r.join(',')).join(';')}" cx="0" cy="-289" rx="11" ry="8" fill="#5a1d22" stroke="${INK}" stroke-width="3" opacity="0"/>` : ''}
      ${o.prop && o.prop !== 'suit' ? prop : ''}
    </g>`;
  }

  /* ---------- sets ---------- */
  const SETSDEF = {
    office() {
      const desk = (x, w) => `<rect x="${x}" y="820" width="${w}" height="26" fill="#a9825c" ${S}/><rect x="${x + 10}" y="846" width="${w - 20}" height="234" fill="#8e6b4a" ${S}/>`;
      const mon = x => `<rect x="${x}" y="730" width="150" height="96" rx="8" fill="#1b2330" ${S}/><rect x="${x + 10}" y="740" width="130" height="76" fill="#123d55"/><rect class="zbl" x="${x + 22}" y="756" width="70" height="8" rx="4" fill="#7fe8da"/><rect x="${x + 66}" y="826" width="18" height="6" fill="${INK}"/>`;
      return {
        back: svg(`<rect width="1920" height="1080" fill="#9fb2c6"/><rect y="0" width="1920" height="70" fill="#e8ecf0"/>
          ${[260, 760, 1260, 1660].map(x => `<rect x="${x}" y="20" width="200" height="24" rx="6" fill="#fffbe6" ${S} stroke-width="3"/>`).join('')}
          <rect x="1160" y="140" width="640" height="440" fill="#cfe9f5" ${S} stroke-width="5"/>
          ${[[1190, 330, 90], [1290, 260, 110], [1410, 360, 80], [1500, 220, 120], [1630, 300, 100], [1720, 380, 70]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${580 - y}" fill="#7f96ad" ${S} stroke-width="3"/>${Array.from({ length: 5 }, (_, i) => `<rect x="${x + 14}" y="${y + 20 + i * 36}" width="${w - 28}" height="12" fill="#cfe9f5"/>`).join('')}`).join('')}
          <path d="M1480 140 V580 M1160 360 H1800" stroke="${INK}" stroke-width="5"/>
          <rect x="140" y="150" width="660" height="400" rx="10" fill="#fdfdfb" ${S} stroke-width="5"/><rect x="420" y="550" width="100" height="12" fill="#9aa3ae" ${S} stroke-width="3"/>
          <rect x="0" y="790" width="1920" height="290" fill="#6f7f92"/>
          <g transform="translate(980,700)"><path d="M-40 110 L-30 30 H30 L40 110 Z" fill="#c49a6c" ${S}/><path d="M0 30 Q-60 -40 -30 -100 M0 30 Q10 -60 40 -110 M0 30 Q50 -20 70 -70" fill="none" stroke="#3f8a4f" stroke-width="12" stroke-linecap="round"/></g>`),
        front: svg(`${desk(160, 560)}${desk(1180, 560)}${mon(230)}${mon(540)}${mon(1250)}${mon(1560)}`),
        R: { board: [140, 150, 660, 400] }
      };
    },
    servers() {
      const rack = x => `<rect x="${x}" y="150" width="230" height="680" rx="8" fill="#2b3550" ${S} stroke-width="5"/>` +
        Array.from({ length: 12 }, (_, i) => `<rect x="${x + 16}" y="${172 + i * 54}" width="198" height="42" rx="4" fill="#1b2236" ${S} stroke-width="3"/><circle class="zbl" cx="${x + 34}" cy="${193 + i * 54}" r="6" fill="${['#5BD66B', '#4DA3FF', '#FFC93C'][(i + x) % 3]}"/><circle class="zbl" cx="${x + 54}" cy="${193 + i * 54}" r="6" fill="#5BD66B"/><rect x="${x + 80}" y="${188 + i * 54}" width="110" height="8" rx="4" fill="#3d4a6b"/>`).join('');
      return {
        back: svg(`<rect width="1920" height="1080" fill="#1d2640"/><rect y="830" width="1920" height="250" fill="#141b2e"/>
          ${Array.from({ length: 9 }, (_, i) => `<line x1="${i * 240}" y1="830" x2="${i * 240 - 200}" y2="1080" stroke="#26304d" stroke-width="3"/>`).join('')}
          <line x1="0" y1="930" x2="1920" y2="930" stroke="#26304d" stroke-width="3"/>
          ${[90, 350, 1340, 1600].map(rack).join('')}
          <path d="M80 110 H1840" stroke="${INK}" stroke-width="22"/><path d="M80 110 H1840" stroke="#4f7fa8" stroke-width="12"/>
          ${[200, 470, 1450, 1720].map(x => `<path d="M${x} 116 V150" stroke="${INK}" stroke-width="10"/>`).join('')}
          <radialGradient id="svGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4DA3FF" stop-opacity=".35"/><stop offset="1" stop-color="#4DA3FF" stop-opacity="0"/></radialGradient>
          <ellipse cx="960" cy="700" rx="520" ry="300" fill="url(#svGlow)"/>`),
        front: '', R: { floor: [700, 600, 520, 300] }
      };
    },
    street() {
      const shop = (x, c, i) => `<rect x="${x}" y="470" width="300" height="330" fill="#ece6d6" ${S} stroke-width="5"/>
        <path d="M${x - 14} 470 L${x + 6} 410 H${x + 294} L${x + 314} 470 Z" fill="${c}" ${S} stroke-width="5"/>
        ${[0, 1, 2, 3].map(k => `<path d="M${x + 56 + k * 66} 410 L${x + 46 + k * 70} 470" stroke="${INK}" stroke-width="4"/>`).join('')}
        <rect x="${x + 30}" y="530" width="100" height="100" fill="#9bd8ff" ${S}/><rect x="${x + 180}" y="560" width="90" height="240" fill="${c}" ${S}/>
        <circle cx="${x + 255}" cy="680" r="6" fill="${INK}"/>
        <rect x="${x + 70}" y="436" width="160" height="26" rx="6" fill="#fff" ${S} stroke-width="3"/><text x="${x + 150}" y="456" text-anchor="middle" font-family="DM Sans, Arial, Helvetica, sans-serif" font-weight="700" font-size="17" fill="${INK}">PIZZA ${['UNO', 'PRIME', 'MAX', 'PRO', 'ULTRA'][i]}</text>`;
      return {
        back: svg(`<rect width="1920" height="1080" fill="#a8d8ec"/>
          ${[[260, 150], [900, 110], [1500, 170]].map(([x, y], i) => `<g class="zcloud" data-y="${y}" data-sp="${8 + i * 4}"><path d="M0 40 Q-10 10 20 10 Q30 -16 60 -6 Q84 -20 100 6 Q130 6 124 40 Z" fill="#fff" ${S} stroke-width="3" transform="translate(${x},${y}) scale(1.6)"/></g>`).join('')}
          ${[[0, 300, 220], [200, 250, 180], [1500, 280, 240], [1720, 230, 200], [700, 330, 160], [1100, 300, 180]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${520 - y}" fill="#8aa0b6" ${S} stroke-width="3"/>`).join('')}
          ${['#FF6B5A', '#4DA3FF', '#5BD66B', '#FFC93C', '#9B7BFF'].map((c, i) => shop(40 + i * 372, c, i)).join('')}
          <rect y="800" width="1920" height="90" fill="#c9c2b5"/><line x1="0" y1="800" x2="1920" y2="800" stroke="${INK}" stroke-width="5"/>
          <rect y="890" width="1920" height="190" fill="#4a4f58"/><line x1="0" y1="890" x2="1920" y2="890" stroke="${INK}" stroke-width="5"/>
          ${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 210 + 40}" y="976" width="110" height="14" rx="4" fill="#e8e2c8"/>`).join('')}`),
        front: '', R: { signs: [190, 562, 934, 1306, 1678].map(x => [x, 380]) }
      };
    },
    stage() {
      return {
        back: svg(`<rect width="1920" height="1080" fill="#2a1f3d"/>
          <rect x="420" y="110" width="1080" height="560" rx="14" fill="#14101f" ${S} stroke-width="6"/><rect x="440" y="130" width="1040" height="520" fill="#2b2650"/>
          <path class="zsweep" data-cx="300" d="M300 0 L120 820 H480 Z" fill="#fff4c8" opacity=".14"/><path class="zsweep" data-cx="1620" d="M1620 0 L1440 820 H1800 Z" fill="#fff4c8" opacity=".14"/>
          <rect x="0" y="700" width="1920" height="110" fill="#5b4a3a" ${S} stroke-width="5"/><rect x="0" y="810" width="1920" height="270" fill="#1a1426"/>`),
        front: svg(Array.from({ length: 3 }, (_, r) => Array.from({ length: 14 }, (_, i) => { const x = 40 + i * 140 + (r % 2) * 70, y = 900 + r * 70;
          return `<path d="M${x - 50} ${y + 90} Q${x - 50} ${y + 20} ${x} ${y + 20} Q${x + 50} ${y + 20} ${x + 50} ${y + 90} Z" fill="#3a2f52" ${S} stroke-width="3"/><circle cx="${x}" cy="${y}" r="26" fill="#4a3d66" ${S} stroke-width="3"/>`; }).join('')).join('')),
        R: { screen: [440, 130, 1040, 520] }
      };
    },
    home() {
      return {
        back: svg(`<rect width="1920" height="1080" fill="#4b4a6b"/><rect y="800" width="1920" height="280" fill="#36354f"/>
          <rect x="1240" y="130" width="470" height="400" fill="#1b2147" ${S} stroke-width="6"/>
          ${Array.from({ length: 14 }, (_, i) => `<circle class="zbl" cx="${1260 + hash(i) * 430}" cy="${150 + hash(i + 9) * 360}" r="${2 + hash(i + 3) * 3}" fill="#fff"/>`).join('')}
          <circle cx="1620" cy="220" r="44" fill="#fff3c4" ${S} stroke-width="3"/><path d="M1475 130 V530 M1240 330 H1710" stroke="${INK}" stroke-width="6"/>
          <rect x="180" y="180" width="220" height="300" fill="#FF6B5A" ${S} stroke-width="4" transform="rotate(-4 290 330)"/><text x="290" y="340" text-anchor="middle" font-family="DM Sans, Arial, Helvetica, sans-serif" font-weight="700" font-size="34" fill="#fff" transform="rotate(-4 290 330)">LOFI</text>
          <path d="M0 700 H360 V860 H0 Z" fill="#5a6fa8" ${S}/><rect x="0" y="640" width="380" height="70" rx="20" fill="#e6e1d6" ${S}/>
          <radialGradient id="hmLamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd58a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient>
          <circle cx="1400" cy="650" r="320" fill="url(#hmLamp)"/>`),
        front: svg(`<rect x="760" y="760" width="900" height="26" fill="#8e6b4a" ${S}/><rect x="790" y="786" width="30" height="294" fill="#6b5240" ${S}/><rect x="1600" y="786" width="30" height="294" fill="#6b5240" ${S}/>
          <path d="M1000 760 L1040 600 H1360 L1400 760 Z" fill="#c9c4d6" ${S}/><rect x="1060" y="616" width="280" height="130" fill="#123d55"/><rect class="zbl" x="1080" y="640" width="120" height="10" rx="5" fill="#7fe8da"/>
          <path d="M1500 760 V640 M1500 640 L1460 600 H1560 L1540 640 Z" fill="#FFC93C" ${S}/>`),
        R: { laptop: [1060, 616, 280, 130] }
      };
    }
  };


  /* ---------- rich sets (from Ep 3, the reference flow): vibrant flat colour, soft two-tone shading, thin outlines in a
     darker shade of each fill (not black), three depth layers. back = walls/sky/far props, front = near furniture. ---------- */
  const dk = (hex, k) => { k = k === undefined ? 0.32 : k; const n = parseInt(hex.slice(1), 16), f = v => Math.min(255, Math.max(0, Math.round(v * (1 - k))));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); };
  const ol = (c, w) => `stroke="${dk(c)}" stroke-width="${w || 3}" stroke-linejoin="round"`;
  const R2 = (x, y, w, h, c, rx, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 0}" fill="${c}" ${ol(c)} ${extra || ''}/>`;
  const shade = (x, y, w, h, c, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 0}" fill="${dk(c, 0.14)}"/>`;
  const BOOKC = ['#e85d4a', '#f2a93b', '#3f8fd6', '#5cbf7a', '#8e6bd6', '#f2d24b', '#e8e2d0', '#2f6f8f'];
  const books = (x, y, w, seed) => { let o = '', cx = x; for (let i = 0; cx < x + w - 14; i++) { const bw = 14 + Math.round(hash(seed + i) * 14), bh = 56 + Math.round(hash(seed + i * 3) * 30), c = BOOKC[Math.floor(hash(seed + i * 7) * BOOKC.length)];
    o += R2(cx, y - bh, bw, bh, c, 2) + `<rect x="${cx + 3}" y="${y - bh + 10}" width="${bw - 6}" height="5" fill="${dk(c, -0.25)}" opacity=".6"/>`; cx += bw + 2; } return o; };
  const shelf = (x, y, w, seed) => books(x + 10, y, w - 20, seed) + R2(x, y, w, 16, '#8a5a3c', 3) + shade(x, y + 10, w, 6, '#8a5a3c');
  const plant = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s || 1})">${R2(-34, -60, 68, 60, c || '#d9744a', 8)}${shade(-34, -16, 68, 16, c || '#d9744a')}` +
    [[-50, -150, -12], [0, -190, 0], [46, -150, 14], [-30, -120, -30], [30, -125, 30]].map(([dx, dy, r]) => `<ellipse cx="${dx * 0.6}" cy="${-60 + dy * 0.5}" rx="20" ry="58" fill="#4fae5e" ${ol('#4fae5e')} transform="rotate(${r} ${dx * 0.6} ${-60 + dy * 0.5})"/>`).join('') + `</g>`;
  const windowSky = (x, y, w, h, sky) => R2(x - 14, y - 14, w + 28, h + 28, '#f4f1ea', 6) + `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${sky || '#8fd3f5'}"/>` +
    [[0.2, 0.3], [0.65, 0.22], [0.45, 0.62]].map(([a, b], i) => `<g class="zwcl" data-sp="${6 + i * 3}"><ellipse cx="${x + w * a}" cy="${y + h * b}" rx="${w * 0.13}" ry="${h * 0.07}" fill="#fff"/><ellipse cx="${x + w * a + w * 0.08}" cy="${y + h * b - h * 0.04}" rx="${w * 0.09}" ry="${h * 0.07}" fill="#fff"/></g>`).join('') +
    `<rect x="${x + w / 2 - 6}" y="${y}" width="12" height="${h}" fill="#f4f1ea"/><rect x="${x}" y="${y + h / 2 - 6}" width="${w}" height="12" fill="#f4f1ea"/>`;
  const poster = (x, y, w, h, c, rot, inner) => `<g transform="rotate(${rot || 0} ${x + w / 2} ${y + h / 2})">${R2(x, y, w, h, c, 4)}${inner || `<rect x="${x + 16}" y="${y + 18}" width="${w - 32}" height="${h * 0.42}" fill="${dk(c, -0.35)}"/>` + [0, 1, 2].map(i => `<rect x="${x + 16}" y="${y + h * 0.62 + i * 16}" width="${(w - 32) * (1 - i * 0.2)}" height="8" rx="4" fill="${dk(c, 0.25)}"/>`).join('')}</g>`;
  const sticky = (x, y, c, rot) => `<rect x="${x}" y="${y}" width="44" height="44" fill="${c}" transform="rotate(${rot || 0} ${x + 22} ${y + 22})"/>`;
  const lampHang = (x, c) => `<line x1="${x}" y1="0" x2="${x}" y2="150" stroke="#2c2c34" stroke-width="4"/><path d="M${x - 60} 210 Q${x} 120 ${x + 60} 210 Z" fill="${c}" ${ol(c)}/><ellipse cx="${x}" cy="212" rx="22" ry="9" fill="#fff6c8"/>`;
  const deskRow = (x, y, w, c) => R2(x, y, w, 30, c || '#d9a35f', 6) + shade(x, y + 22, w, 8, c || '#d9a35f') + R2(x + 30, y + 30, 22, 180, dk(c || '#d9a35f', 0.2)) + R2(x + w - 52, y + 30, 22, 180, dk(c || '#d9a35f', 0.2));
  const chairBack = (x, y, c) => R2(x - 70, y, 140, 120, c, 26) + shade(x - 70, y + 90, 140, 30, c, 0);
  const starsBg = (n, seed, w, h, x0, y0) => Array.from({ length: n }, (_, i) => { const x = (x0 || 0) + hash(seed + i) * (w || 1920), y = (y0 || 0) + hash(seed + i * 3) * (h || 1080), r = 1 + hash(seed + i * 7) * 2.6;
    return i % 5 === 0 ? `<path class="zbl" d="M${x} ${y - r * 3} L${x + r} ${y - r} L${x + r * 3} ${y} L${x + r} ${y + r} L${x} ${y + r * 3} L${x - r} ${y + r} L${x - r * 3} ${y} L${x - r} ${y - r} Z" fill="#fff"/>` : `<circle class="zbl" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" opacity=".8"/>`; }).join('');
  const galaxy = (x, y, s, c1, c2, id) => {   // a tilted spiral disc: soft halo, two thick arms, dotted stars, bright core; spins on global time
    const arm = (rot, c, w) => `<path d="M0 0 C 50 -60, 140 -40, 170 20 C 185 60, 150 90, 110 80" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" transform="rotate(${rot})"/>`;
    const dots = Array.from({ length: 26 }, (_, i) => { const a = hash(id * 50 + i) * Math.PI * 2, r = 30 + hash(id * 70 + i) * 150;
      return `<circle cx="${(Math.cos(a) * r).toFixed(1)}" cy="${(Math.sin(a) * r).toFixed(1)}" r="${(2 + hash(i + id) * 4).toFixed(1)}" fill="${i % 3 ? '#fff' : c2}"/>`; }).join('');
    return `<g transform="translate(${x},${y}) scale(${s}) rotate(${-18 + id * 9}) scale(1,.48)"><circle r="190" fill="${c1}" opacity=".16"/><circle r="120" fill="${c1}" opacity=".18"/>` +
      `<g class="zspin" data-sp="${10 + (id % 3) * 5}">${arm(0, c1, 34)}${arm(180, c1, 34)}${arm(0, c2, 12)}${arm(180, c2, 12)}${arm(90, c2, 8)}${arm(270, c1, 14)}${dots}</g>` +
      `<circle r="46" fill="#fffbe0" opacity=".55"/><circle r="26" fill="#fffbe0"/></g>`; };

  Object.assign(SETSDEF, {
    classroom() {
      const wall = '#cfeef0';
      return {
        back: svg(`<rect width="1920" height="1080" fill="${wall}"/><rect y="0" width="1920" height="40" fill="${dk(wall, 0.08)}"/>
          ${windowSky(120, 170, 330, 300)}
          ${R2(560, 150, 820, 470, '#c08a55', 10)}${R2(586, 176, 768, 418, '#2f7d5b', 4)}${shade(586, 560, 768, 34, '#2f7d5b')}
          <path d="M1250 200 L1340 200 L1340 300 Z" fill="#e9c46a" ${ol('#e9c46a')}/>
          ${R2(640, 600, 660, 22, '#d9a35f', 4)}<rect x="700" y="590" width="50" height="12" rx="4" fill="#fff"/><rect x="770" y="590" width="40" height="12" rx="4" fill="#f2d24b"/>
          ${poster(1470, 170, 170, 220, '#e85d4a', -3)}${poster(1680, 230, 150, 190, '#3f8fd6', 4)}
          ${sticky(1480, 430, '#f2d24b', -6)}${sticky(1540, 440, '#8fe0a0', 5)}${sticky(1600, 425, '#ff9bb3', -3)}
          ${shelf(1470, 560, 380, 31)}${plant(1560, 470, 0.7, '#5c9fd6')}${plant(1790, 470, 0.6)}
          <rect y="780" width="1920" height="300" fill="#e8d2b0"/>${Array.from({ length: 9 }, (_, i) => `<line x1="${i * 240}" y1="780" x2="${i * 240 - 120}" y2="1080" stroke="#dcc29c" stroke-width="3"/>`).join('')}`),
        front: svg(`${deskRow(140, 880, 520)}${deskRow(1260, 880, 520)}${chairBack(400, 950, '#e85d4a')}${chairBack(1520, 950, '#3f8fd6')}`),
        R: { board: [586, 176, 768, 418], window: [120, 170, 330, 300] }
      };
    },
    sciencelab() {
      const wall = '#bfe8d6';
      const flask = (x, y, c, s) => `<g transform="translate(${x},${y}) scale(${s || 1})"><path d="M-14 -90 V-50 L-50 20 Q-54 30 -42 30 H42 Q54 30 50 20 L14 -50 V-90 Z" fill="#eaf8ff" ${ol('#9cc7dd')}/><path d="M-36 0 L-46 20 Q-48 26 -40 26 H40 Q48 26 46 20 L36 0 Z" fill="${c}"/><circle class="zbl" cx="-8" cy="8" r="5" fill="#fff" opacity=".8"/><rect x="-18" y="-100" width="36" height="12" rx="4" fill="#9cc7dd"/></g>`;
      return {
        back: svg(`<rect width="1920" height="1080" fill="${wall}"/>${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 170}" y1="0" x2="${i * 170}" y2="640" stroke="${dk(wall, 0.06)}" stroke-width="3"/>`).join('')}
          ${R2(160, 140, 520, 330, '#f7f5ef', 8)}${Array.from({ length: 6 }, (_, r) => Array.from({ length: 9 }, (_, c) => `<rect x="${186 + c * 54}" y="${166 + r * 48}" width="46" height="40" rx="4" fill="${['#f2a93b', '#5cbf7a', '#3f8fd6', '#e85d4a', '#8e6bd6'][(r * 3 + c) % 5]}" opacity=".8"/>`).join('')).join('')}
          ${shelf(800, 300, 420, 57)}${shelf(800, 470, 420, 91)}
          ${R2(1340, 120, 420, 420, '#2b3a55', 10)}<rect x="1362" y="142" width="376" height="376" fill="#7ad7f0"/><circle cx="1550" cy="330" r="120" fill="#bdf0ff"/><path d="M1460 330 Q1550 200 1640 330 Q1550 460 1460 330 Z" fill="none" stroke="#2b7fa8" stroke-width="10"/><circle cx="1550" cy="330" r="30" fill="#2b7fa8"/>
          <rect y="640" width="1920" height="440" fill="#9fcfbe"/>`),
        front: svg(`${R2(80, 700, 1760, 40, '#eef2f4', 6)}${shade(80, 728, 1760, 12, '#eef2f4')}${R2(110, 740, 1700, 340, '#4f6f8f', 0)}${shade(110, 740, 1700, 30, '#4f6f8f')}
          ${[0, 1, 2, 3].map(i => R2(160 + i * 430, 780, 380, 150, dk('#4f6f8f', -0.15), 8)).join('')}
          ${flask(300, 700, '#5cbf7a')}${flask(400, 700, '#e85d4a', 0.8)}${flask(1500, 700, '#8e6bd6', 1.1)}
          <g transform="translate(1680,700)">${R2(-20, -200, 40, 160, '#3c4a5c', 8)}${R2(-70, -40, 140, 40, '#3c4a5c', 8)}<circle cx="0" cy="-200" r="34" fill="#3c4a5c"/></g>`),
        R: { poster: [160, 140, 520, 330], scope: [1362, 142, 376, 376], bench: [80, 560, 1760, 140] }
      };
    },
    newsroom() {
      const bg = '#14306b';
      return {
        back: svg(`<rect width="1920" height="1080" fill="${bg}"/>${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 200 - 40}" y="0" width="110" height="1080" fill="${dk(bg, -0.12)}" opacity=".5"/>`).join('')}
          ${R2(360, 120, 1200, 560, '#0d1b3d', 12)}<rect x="384" y="144" width="1152" height="512" fill="#1f62c9"/>
          ${[0, 1, 2].map(i => `<rect x="${410 + i * 380}" y="170" width="350" height="220" rx="8" fill="${['#e85d4a', '#f2a93b', '#5cbf7a'][i]}" opacity=".9"/>`).join('')}
          <rect x="410" y="420" width="1100" height="40" rx="8" fill="#fff" opacity=".9"/><rect x="410" y="480" width="800" height="26" rx="8" fill="#9cc4ff"/>
          ${R2(1650, 150, 180, 70, '#c0392b', 12)}<text x="1740" y="198" text-anchor="middle" font-family="DM Sans, Arial, Helvetica, sans-serif" font-weight="700" font-size="34" fill="#fff">ON AIR</text>
          <rect y="760" width="1920" height="320" fill="#0b1630"/>`),
        front: svg(`<path d="M300 760 H1620 L1700 1080 H220 Z" fill="#e9eef7" ${ol('#e9eef7', 4)}/><path d="M300 760 H1620 L1630 800 H290 Z" fill="#c9d4e8"/><rect x="760" y="830" width="400" height="60" rx="10" fill="#1f62c9"/>`),
        R: { wall: [384, 144, 1152, 512], desk: [300, 760, 1320, 120] }
      };
    },
    rooftop() {
      const sky = '#2a1d5c';
      const bld = (x, w, h, c, seed) => R2(x, 900 - h, w, h, c, 0) + Array.from({ length: Math.floor(h / 70) * Math.floor(w / 60) }, (_, i) => { const cols = Math.floor(w / 60), cx = x + 18 + (i % cols) * 60, cy = 900 - h + 24 + Math.floor(i / cols) * 70;
        return `<rect class="${hash(seed + i) > 0.55 ? 'zbl' : ''}" x="${cx}" y="${cy}" width="30" height="40" fill="${hash(seed + i * 5) > 0.45 ? '#ffd36a' : dk(c, 0.25)}"/>`; }).join('');
      return {
        back: svg(`<defs><linearGradient id="rtSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="#7a3d8c"/></linearGradient></defs>
          <rect width="1920" height="1080" fill="url(#rtSky)"/>${starsBg(60, 7, 1920, 500)}<circle cx="1560" cy="200" r="90" fill="#fff1c9"/><circle cx="1530" cy="180" r="16" fill="#efdcaa"/><circle cx="1590" cy="230" r="10" fill="#efdcaa"/>
          ${bld(0, 260, 520, '#3b2f6e', 1)}${bld(280, 200, 640, '#4a3a86', 2)}${bld(500, 300, 430, '#3b2f6e', 3)}${bld(1180, 260, 600, '#4a3a86', 4)}${bld(1460, 220, 470, '#3b2f6e', 5)}${bld(1700, 260, 560, '#4a3a86', 6)}
          <path d="M920 900 V360 M900 420 H940 M890 480 H950" stroke="#5a4a96" stroke-width="10"/><circle class="zbl" cx="920" cy="350" r="10" fill="#ff5a5a"/>`),
        front: svg(`<rect y="880" width="1920" height="200" fill="#5d5677"/><rect y="880" width="1920" height="18" fill="#7a7396"/>${R2(120, 760, 260, 120, '#8d86a8', 8)}${R2(150, 700, 80, 60, '#8d86a8', 4)}${R2(1600, 780, 180, 100, '#8d86a8', 6)}`),
        R: { sky: [600, 60, 800, 380] }
      };
    },
    cafe() {
      const wall = '#f6c08b';
      return {
        back: svg(`<rect width="1920" height="1080" fill="${wall}"/>${Array.from({ length: 20 }, (_, i) => `<rect x="${i * 100}" y="520" width="100" height="260" fill="${i % 2 ? '#f9d2a8' : '#f3b57a'}"/>`).join('')}
          ${R2(640, 110, 640, 300, '#2f2a2a', 10)}${[0, 1, 2, 3, 4].map(i => `<rect x="680" y="${160 + i * 46}" width="${300 + hash(i) * 200}" height="16" rx="8" fill="#f4efe6" opacity=".85"/><rect x="${1160}" y="${160 + i * 46}" width="70" height="16" rx="8" fill="#f2d24b"/>`).join('')}
          ${lampHang(420, '#2f8f83')}${lampHang(1500, '#2f8f83')}${lampHang(960, '#e85d4a')}
          ${shelf(120, 380, 360, 11)}${plant(1660, 500, 0.8, '#5c9fd6')}${windowSky(1420, 250, 260, 220, '#ffcf8f')}
          <rect y="780" width="1920" height="300" fill="#9c6b48"/>${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 170}" y1="780" x2="${i * 170 - 60}" y2="1080" stroke="#8a5d3d" stroke-width="3"/>`).join('')}`),
        front: svg(`${R2(560, 660, 800, 40, '#e8e2d0', 8)}${R2(580, 700, 760, 380, '#6f4a33', 0)}${shade(580, 700, 760, 24, '#6f4a33')}
          <g transform="translate(1180,660)">${R2(-80, -170, 160, 170, '#c7ced6', 12)}${R2(-60, -150, 120, 60, '#2f2a2a', 6)}<rect x="-14" y="-90" width="28" height="30" fill="#5a5a5a"/>${R2(-30, -40, 60, 40, '#fff', 8)}</g>
          <g transform="translate(760,660)">${R2(-30, -60, 60, 60, '#fff', 10)}<path d="M30 -46 Q54 -40 30 -16" fill="none" stroke="#fff" stroke-width="8"/><path class="zwcl" data-sp="9" d="M-10 -80 Q0 -100 -10 -120 M10 -80 Q20 -100 10 -120" stroke="#fff" stroke-width="4" fill="none" opacity=".6"/></g>`),
        R: { menu: [640, 110, 640, 300], counter: [560, 560, 800, 100] }
      };
    },
    boardroom() {
      const wall = '#d7e6f2';
      return {
        back: svg(`<rect width="1920" height="1080" fill="${wall}"/>
          ${windowSky(100, 120, 520, 520, '#9fd4f2')}${Array.from({ length: 6 }, (_, i) => `<rect x="${130 + i * 80}" y="${380 + hash(i) * 120}" width="60" height="${260 - hash(i) * 120}" fill="#7fa6c8" opacity=".8"/>`).join('')}
          ${R2(760, 140, 760, 440, '#2b3447', 10)}<rect x="782" y="162" width="716" height="396" fill="#f8fbff"/>
          ${[0, 1, 2, 3, 4].map(i => `<rect x="${840 + i * 120}" y="${520 - (60 + hash(i + 4) * 280)}" width="70" height="${60 + hash(i + 4) * 280}" fill="${['#3f8fd6', '#5cbf7a', '#f2a93b', '#e85d4a', '#8e6bd6'][i]}"/>`).join('')}<line x1="820" y1="522" x2="1460" y2="522" stroke="#2b3447" stroke-width="4"/>
          ${plant(1700, 760, 1.1)}${poster(1620, 180, 200, 140, '#f2a93b', 2)}
          <rect y="760" width="1920" height="320" fill="#a9b8c8"/>`),
        front: svg(`<path d="M260 820 H1660 L1760 1080 H160 Z" fill="#8a5a3c" ${ol('#8a5a3c', 4)}/><path d="M260 820 H1660 L1670 850 H250 Z" fill="#a8734f"/>
          ${[420, 760, 1160, 1500].map((x, i) => chairBack(x, 700, ['#2f2a3f', '#3a4a6b', '#2f2a3f', '#3a4a6b'][i])).join('')}`),
        R: { screen: [782, 162, 716, 396] }
      };
    },
    space() {
      return {
        back: svg(`<defs><radialGradient id="spG" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#5b2a86"/><stop offset=".6" stop-color="#2c1650"/><stop offset="1" stop-color="#120a2a"/></radialGradient></defs>
          <rect width="1920" height="1080" fill="url(#spG)"/>
          ${[[300, 700, 520, '#c0397a'], [1500, 260, 600, '#3b5bd6'], [1000, 900, 700, '#7a3db8']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".18"/><circle cx="${x + 80}" cy="${y - 40}" r="${r * 0.6}" fill="${c}" opacity=".14"/>`).join('')}
          ${starsBg(190, 3)}
          ${galaxy(300, 220, 1, '#5fe0c8', '#2f8fd6', 1)}${galaxy(1650, 300, 0.8, '#f2a93b', '#e85d4a', 2)}${galaxy(420, 820, 0.7, '#e85d4a', '#f2d24b', 3)}${galaxy(1500, 860, 0.9, '#f2d24b', '#f2a93b', 4)}`),
        front: '', R: { center: [660, 240, 600, 600] }
      };
    },
    factory() {
      const wall = '#f3d36b';
      const arm = (x, flip) => `<g transform="translate(${x},760) scale(${flip ? -1 : 1},1)">${R2(-50, -40, 100, 40, '#3a4a5c', 6)}<path d="M0 -40 L-20 -220 L120 -300" fill="none" stroke="#e85d4a" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/><circle cx="-20" cy="-220" r="24" fill="#3a4a5c"/><path d="M120 -300 l30 -20 M120 -300 l30 20" stroke="#3a4a5c" stroke-width="12" stroke-linecap="round"/></g>`;
      return {
        back: svg(`<rect width="1920" height="1080" fill="${wall}"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 260} 0 L${i * 260 + 130} 110 L${i * 260 + 260} 0" fill="${dk(wall, 0.1)}"/>`).join('')}
          ${[0, 1, 2, 3].map(i => R2(120 + i * 460, 170, 300, 200, '#bfe3f2', 4)).join('')}
          ${[0, 1, 2, 3].map(i => `<path d="M${180 + i * 460} 170 L${300 + i * 460} 370 M${420 + i * 460} 170 L${300 + i * 460} 370" stroke="#e8f6fc" stroke-width="10" opacity=".7"/>`).join('')}
          <path d="M0 110 H1920 M60 110 V520 M1860 110 V520" stroke="#8a96a3" stroke-width="22"/><path d="M0 110 H1920" stroke="#a9b4bf" stroke-width="8"/>
          ${R2(840, 400, 240, 90, '#2c343f', 10)}<text x="960" y="458" text-anchor="middle" font-family="DM Sans, Arial, Helvetica, sans-serif" font-weight="700" font-size="34" fill="#f2c230">LINE 07</text>
          <circle class="zbl" cx="1120" cy="420" r="14" fill="#5BD66B"/><circle class="zbl" cx="800" cy="420" r="14" fill="#e85d4a"/>
          <path d="M0 520 H1920" stroke="#3a4a5c" stroke-width="14"/>${Array.from({ length: 10 }, (_, i) => `<line x1="${i * 200 + 50}" y1="520" x2="${i * 200 + 50}" y2="600" stroke="#3a4a5c" stroke-width="6"/>`).join('')}
          <rect y="780" width="1920" height="300" fill="#6f7b88"/>`),
        front: svg(`${R2(0, 760, 1920, 70, '#2c343f', 0)}${Array.from({ length: 24 }, (_, i) => `<circle cx="${i * 82 + 30}" cy="795" r="18" fill="#56606d"/>`).join('')}${arm(330)}${arm(1590, 1)}
          ${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 100} 1080 l50 -40 h50 l-50 40 Z" fill="${i % 2 ? '#2c343f' : '#f2c230'}"/>`).join('')}
          ${R2(40, 900, 150, 110, '#c98a4b', 6)}${R2(70, 830, 100, 70, '#d9a35f', 6)}${R2(1730, 910, 150, 100, '#c98a4b', 6)}`),
        R: { belt: [0, 600, 1920, 160] }
      };
    }
  });

  /* ---------- rich worlds v2 (from Ep 3). Match the reference genre's finish: NO outlines; every shape gets one shade tone
     and a soft white highlight streak; gradients on walls, floors, skies; real light (sun shafts, lamp and screen glows, soft
     contact shadows); dense props framed large; ambient motion (dust motes, steam, twinkles, blinking LEDs); vignette. ---------- */
  const lt = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(v + (255 - v) * (k === undefined ? 0.3 : k));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); };
  let GID = 0;
  const B = () => { const defs = []; const stopz = st => st.map(s => `<stop offset="${s[0]}" stop-color="${s[1]}" stop-opacity="${s[2] === undefined ? 1 : s[2]}"/>`).join('');
    return {
      lg(st, v) { const id = 'zw' + (++GID), [x1, y1, x2, y2] = v || [0, 0, 0, 1]; defs.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stopz(st)}</linearGradient>`); return `url(#${id})`; },
      rg(st, c) { const id = 'zw' + (++GID), [cx, cy, r] = c || [0.5, 0.5, 0.5]; defs.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stopz(st)}</radialGradient>`); return `url(#${id})`; },
      svg(inner, z) { return svg(`<defs>${defs.splice(0).join('')}</defs>${inner}`, z); }
    }; };
  const rc = (x, y, w, h, c, r, ex) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r || 0}" fill="${c}" ${ex || ''}/>`;
  const hi = (x, y, w, h, a, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r === undefined ? h / 2 : r}" fill="#fff" opacity="${a || 0.2}"/>`;
  /** a solid block with a darker lower band and a highlight streak on top: the genre's basic "lit object" */
  const blk = (x, y, w, h, c, r, sh) => rc(x, y, w, h, c, r) + rc(x, y + h * (1 - (sh || 0.22)), w, h * (sh || 0.22), dk(c, 0.16), r) + hi(x + w * 0.06, y + Math.min(8, h * 0.12), w * 0.5, Math.max(4, Math.min(10, h * 0.08)), 0.22);
  const glow = (b, cx, cy, r, c, a) => `<circle class="zglow" data-i="${Math.round(cx + cy) % 13}" cx="${cx}" cy="${cy}" r="${r}" fill="${b.rg([[0, c, a === undefined ? 0.55 : a], [0.45, c, (a === undefined ? 0.55 : a) * 0.35], [1, c, 0]])}"/>`;
  const shadow = (b, cx, cy, rx, ry, a) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${b.rg([[0, '#000', a || 0.32], [1, '#000', 0]])}"/>`;
  const beam = (b, pts, c, a) => `<polygon points="${pts}" fill="${b.lg([[0, c || '#fff', a || 0.28], [1, c || '#fff', 0]])}"/>`;
  const motes = (n, x, y, w, h, seed, c) => Array.from({ length: n }, (_, i) => `<circle class="zmote" data-i="${i + seed}" cx="${(x + hash(seed + i) * w).toFixed(0)}" cy="${(y + hash(seed + i * 5) * h).toFixed(0)}" r="${(1.5 + hash(seed + i * 9) * 3).toFixed(1)}" fill="${c || '#fff'}" opacity=".55"/>`).join('');
  const vignette = b => `<rect width="1920" height="1080" fill="${b.rg([[0.55, '#000', 0], [1, '#0a0418', 0.42]], [0.5, 0.5, 0.75])}"/>`;
  const PAL = ['#ff5d5d', '#ffb020', '#2fb5ff', '#3ccf7e', '#9b6bff', '#ffd84a', '#ff7eb6', '#1fc7b6', '#f4efe4', '#3b5bdb'];
  /** books on a shelf: spines with bands and labels, a few leaning, the odd lying stack */
  const booksV = (x, base, w, seed, pal) => { pal = pal || PAL; let o = '', cx = x, i = 0;
    while (cx < x + w - 20) { const r = hash(seed + i * 1.7), c = pal[Math.floor(hash(seed + i * 7) * pal.length)];
      if (r > 0.9 && cx < x + w - 90) { for (let k = 0; k < 3; k++) { const cc = pal[Math.floor(hash(seed + i + k * 3) * pal.length)]; o += blk(cx, base - 16 * (k + 1), 78 - k * 6, 15, cc, 2, 0.35); } cx += 86; i++; continue; }
      const bw = 16 + Math.round(hash(seed + i * 3) * 16), bh = 62 + Math.round(hash(seed + i * 5) * 44), lean = r > 0.82 ? 9 : 0;
      o += `<g transform="rotate(${lean} ${cx + bw} ${base})">${rc(cx, base - bh, bw, bh, c, 2)}${rc(cx + bw * 0.72, base - bh, bw * 0.28, bh, dk(c, 0.18), 1)}` +
        `${rc(cx + 2, base - bh + 10, bw - 4, 4, lt(c, 0.45))}${rc(cx + 2, base - 18, bw - 4, 4, lt(c, 0.45))}${r > 0.4 ? rc(cx + 3, base - bh * 0.62, bw - 6, bh * 0.2, dk(c, 0.35), 2) : ''}</g>`;
      cx += bw + 1 + (lean ? 8 : 0); i++; }
    return o; };
  const globe = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s || 1})">${rc(-30, 52, 60, 12, '#6b4a2f', 6)}${rc(-5, 20, 10, 34, '#8a6a45')}<path d="M-46 0 A46 46 0 0 0 40 24" fill="none" stroke="#c9a15a" stroke-width="6"/>
    <circle r="38" fill="#2fa3ff"/><path d="M-20 -26 Q-4 -30 2 -16 Q-6 -6 -18 -10 Q-30 -12 -20 -26 Z M6 4 Q22 -4 30 10 Q20 26 8 20 Q0 12 6 4 Z M-28 6 Q-20 4 -18 16 Q-26 20 -30 12 Z" fill="#3ccf7e"/><path d="M-26 -18 A32 32 0 0 1 4 -34" fill="none" stroke="#fff" stroke-width="5" opacity=".35" stroke-linecap="round"/></g>`;
  const orrery = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s || 1})">${rc(-34, 80, 68, 14, '#3b2a1c', 7)}${rc(-4, 0, 8, 82, '#3b2a1c')}<path d="M0 10 L-120 -20 M0 10 L-60 -40 M0 10 L70 -36 M0 10 L130 -10 M0 10 L40 -60" stroke="#3b2a1c" stroke-width="4"/>
    <circle cx="0" cy="0" r="26" fill="#ffc23a"/><circle cx="-6" cy="-8" r="8" fill="#fff" opacity=".4"/>${[[-120, -20, 12, '#9fd0ff'], [-60, -40, 10, '#ff8a3d'], [70, -36, 9, '#b0b8c4'], [130, -10, 14, '#7fb8ff'], [40, -60, 8, '#c0583a']].map(([px, py, r, c]) => `<circle cx="${px}" cy="${py}" r="${r}" fill="${c}"/><circle cx="${px - r * 0.3}" cy="${py - r * 0.3}" r="${r * 0.3}" fill="#fff" opacity=".45"/>`).join('')}</g>`;
  const trophy = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s || 1})">${rc(-24, 40, 48, 14, '#7a4f2a', 3)}${rc(-6, 22, 12, 20, '#e8a92a')}<path d="M-26 -30 H26 Q26 20 0 22 Q-26 20 -26 -30 Z" fill="#ffc23a"/><path d="M-26 -22 Q-44 -20 -36 0 Q-30 8 -22 6 M26 -22 Q44 -20 36 0 Q30 8 22 6" fill="none" stroke="#ffc23a" stroke-width="6"/>${hi(-18, -24, 8, 30, 0.45, 4)}</g>`;
  const jar = (x, y, c, s) => `<g transform="translate(${x},${y}) scale(${s || 1})">${rc(-20, -56, 40, 56, '#d8f3ff', 10, 'opacity=".75"')}${rc(-16, -34, 32, 30, c, 8)}${rc(-22, -64, 44, 12, dk(c, 0.3), 4)}${hi(-14, -50, 6, 36, 0.6, 3)}</g>`;
  const plantV = (x, y, s, pot, kind) => { pot = pot || '#ff7a45'; s = s || 1;
    const leaves = kind === 'snake' ? [[-16, -150, -6], [0, -190, 0], [16, -160, 6], [-6, -120, -12], [10, -130, 12]].map(([dx, h, r]) => `<path d="M${dx - 9} -50 Q${dx} ${h} ${dx + 9} -50 Z" fill="#2f9e57" transform="rotate(${r} ${dx} -50)"/><path d="M${dx - 3} -60 Q${dx} ${h + 30} ${dx + 2} -60 Z" fill="#7ad99a" transform="rotate(${r} ${dx} -50)"/>`).join('')
      : kind === 'cactus' ? `<rect x="-14" y="-150" width="28" height="104" rx="14" fill="#3ccf7e"/><path d="M-14 -96 H-34 Q-42 -96 -42 -108 V-128" fill="none" stroke="#3ccf7e" stroke-width="18" stroke-linecap="round"/><path d="M14 -80 H32 Q40 -80 40 -92 V-112" fill="none" stroke="#3ccf7e" stroke-width="16" stroke-linecap="round"/>${hi(-8, -142, 6, 80, 0.35, 3)}`
      : [[-60, -110, -40], [-30, -150, -15], [10, -165, 8], [48, -130, 32], [64, -86, 58], [-70, -70, -64], [20, -110, 20]].map(([dx, dy, r], i) => `<g transform="translate(${dx * 0.55},${-50 + dy * 0.45}) rotate(${r})"><ellipse rx="26" ry="50" fill="${i % 2 ? '#2f9e57' : '#3fbf6a'}"/><path d="M0 -44 V44" stroke="#1f7a43" stroke-width="3"/><ellipse cx="-8" cy="-10" rx="6" ry="24" fill="#fff" opacity=".18"/></g>`).join('');
    return `<g transform="translate(${x},${y}) scale(${s})"><g class="zsway" data-i="${Math.round(x) % 9}">${leaves}</g><path d="M-38 -56 H38 L30 0 H-30 Z" fill="${pot}"/>${rc(-42, -62, 84, 14, dk(pot, 0.12), 5)}<path d="M8 -56 H38 L30 0 H14 Z" fill="${dk(pot, 0.14)}"/>${hi(-30, -50, 10, 36, 0.25, 4)}</g>`; };
  const clockW = (x, y, r, c) => `<g transform="translate(${x},${y})"><circle r="${r}" fill="${c || '#ff5d5d'}"/><circle r="${r * 0.84}" fill="#fffaf0"/>${Array.from({ length: 12 }, (_, i) => `<rect x="-2" y="${-r * 0.78}" width="4" height="${i % 3 ? 7 : 13}" fill="#2b2b3a" transform="rotate(${i * 30})"/>`).join('')}<rect class="zhand" data-sp="6" x="-3" y="${-r * 0.5}" width="6" height="${r * 0.5}" rx="3" fill="#2b2b3a"/><rect class="zhand" data-sp="72" x="-2" y="${-r * 0.7}" width="4" height="${r * 0.7}" rx="2" fill="#ff5d5d"/><circle r="5" fill="#2b2b3a"/><path d="M${-r * 0.6} ${-r * 0.5} A${r * 0.8} ${r * 0.8} 0 0 1 ${r * 0.1} ${-r * 0.78}" fill="none" stroke="#fff" stroke-width="5" opacity=".5" stroke-linecap="round"/></g>`;
  const frameArt = (b, x, y, w, h, frame, kind) => { const sky = b.lg(kind === 'sunset' ? [[0, '#ff7e6b'], [1, '#ffd36b']] : [[0, '#5ec8ff'], [1, '#c9f0ff']]);
    return rc(x - 12, y - 12, w + 24, h + 24, frame || '#7a4f2a', 4) + rc(x, y, w, h, sky) + `<circle cx="${x + w * 0.7}" cy="${y + h * 0.35}" r="${h * 0.14}" fill="#fff6c8"/>` +
      `<path d="M${x} ${y + h} L${x + w * 0.3} ${y + h * 0.45} L${x + w * 0.55} ${y + h * 0.8} L${x + w * 0.75} ${y + h * 0.55} L${x + w} ${y + h} Z" fill="${kind === 'sunset' ? '#8a3d6b' : '#2f9e57'}"/>` +
      `<path d="M${x} ${y + h} L${x + w * 0.45} ${y + h * 0.7} L${x + w} ${y + h} Z" fill="${kind === 'sunset' ? '#5b2a55' : '#1f7a43'}"/>` + hi(x - 8, y - 9, w * 0.6, 5, 0.25); };
  const bunting = (x1, x2, y, sag, cols) => { const n = Math.round((x2 - x1) / 70); let o = `<path d="M${x1} ${y} Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}" fill="none" stroke="#5a3a22" stroke-width="3"/>`;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, px = x1 + (x2 - x1) * t, py = y + 4 * sag * t * (1 - t) * 1; o += `<path d="M${px - 24} ${py} L${px + 24} ${py} L${px} ${py + 46} Z" fill="${cols[i % cols.length]}"/><path d="M${px - 24} ${py} L${px - 4} ${py} L${px - 10} ${py + 20} Z" fill="#fff" opacity=".25"/>`; } return o; };
  const monitorW = (b, x, y, w, h, c) => rc(x - 10, y - 10, w + 20, h + 20, '#1d2233', 10) + rc(x, y, w, h, b.lg([[0, lt(c, 0.25)], [1, dk(c, 0.25)]])) +
    rc(x + w * 0.08, y + h * 0.14, w * 0.5, h * 0.1, '#fff', 3, 'opacity=".85"') + [0, 1, 2].map(i => rc(x + w * 0.08, y + h * (0.34 + i * 0.15), w * (0.75 - i * 0.15), h * 0.07, '#fff', 3, 'opacity=".45"')).join('') +
    `<rect class="zbl" x="${x + w * 0.7}" y="${y + h * 0.14}" width="${w * 0.2}" height="${h * 0.1}" rx="3" fill="#ffd84a"/>` +
    `<rect class="zflk" data-i="${Math.round(x) % 11}" x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" opacity="0"/><rect class="zscan" data-i="${Math.round(x) % 7}" data-h="${h * 0.94}" x="${x}" y="${y}" width="${w}" height="${Math.max(6, h * 0.06)}" fill="#fff" opacity=".1"/>` + rc(x + w / 2 - 8, y + h + 10, 16, 26, '#1d2233') + rc(x + w / 2 - 46, y + h + 34, 92, 10, '#1d2233', 5) + hi(x - 4, y - 7, w * 0.55, 4, 0.18);
  const mug = (x, y, c, steam) => `<g transform="translate(${x},${y})">${rc(-18, -38, 36, 38, c, 6)}<path d="M18 -30 Q34 -28 30 -14 Q28 -6 18 -8" fill="none" stroke="${c}" stroke-width="6"/>${hi(-12, -32, 6, 24, 0.35, 3)}${steam ? `<path class="zsteam" data-i="${x % 7}" d="M-6 -46 Q-14 -62 -6 -76 Q2 -90 -6 -104 M8 -46 Q0 -62 8 -76 Q16 -90 8 -104" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/>` : ''}</g>`;
  const lampDesk = (b, x, y, c) => glow(b, x + 60, y - 90, 170, '#ffe39a', 0.5) + `<g transform="translate(${x},${y})">${rc(-34, -10, 68, 10, '#2b2b3a', 5)}<path d="M0 -10 L24 -90 L70 -110" fill="none" stroke="#2b2b3a" stroke-width="8" stroke-linecap="round"/><path d="M48 -132 L104 -110 L84 -82 Z" fill="${c}"/><circle cx="84" cy="-92" r="9" fill="#fff6c8"/></g>`;
  const deskW = (b, x, y, w, c, items) => shadow(b, x + w / 2, y + 198, w * 0.55, 18, 0.3) + rc(x + 14, y + 20, w - 28, 180, dk(c, 0.22), 6) +
    [0, 1, 2].map(i => rc(x + w - 190, y + 34 + i * 52, 150, 44, dk(c, 0.1), 6) + rc(x + w - 132, y + 52 + i * 52, 34, 8, '#2b2b3a', 4)).join('') +
    rc(x, y, w, 26, c, 8) + rc(x, y + 18, w, 8, dk(c, 0.14), 4) + hi(x + 20, y + 5, w * 0.45, 6, 0.28) + (items || '');
  const corkBoard = (x, y, w, h, seed) => rc(x - 12, y - 12, w + 24, h + 24, '#a86b3c', 6) + rc(x, y, w, h, '#d9a066') +
    Array.from({ length: 7 }, (_, i) => { const px = x + 20 + hash(seed + i) * (w - 120), py = y + 16 + hash(seed + i * 3) * (h - 110), c = ['#fffaf0', '#ffd84a', '#8fe0ff', '#ffb3c8', '#b8f2c2'][i % 5], r = (hash(seed + i * 7) - 0.5) * 16;
      return `<g transform="rotate(${r.toFixed(1)} ${px + 45} ${py + 40})">${rc(px, py, 90, 80, c)}${[0, 1, 2].map(k => rc(px + 12, py + 26 + k * 14, 60 - k * 12, 5, '#7a7a8a', 2, 'opacity=".5"')).join('')}<circle cx="${px + 45}" cy="${py + 8}" r="6" fill="${PAL[i % 5]}"/></g>`; }).join('');
  const mapPoster = (x, y, w, h) => rc(x, y, w, h, '#2f7fd6') + rc(x, y, w, h * 0.12, '#245fa8') +
    `<path d="M${x + w * 0.1} ${y + h * 0.35} q${w * 0.1} ${-h * 0.12} ${w * 0.2} 0 q${w * 0.04} ${h * 0.2} ${-w * 0.06} ${h * 0.3} q${-w * 0.12} ${-h * 0.05} ${-w * 0.14} ${-h * 0.3} Z M${x + w * 0.45} ${y + h * 0.3} q${w * 0.14} ${-h * 0.1} ${w * 0.3} ${h * 0.02} q${w * 0.06} ${h * 0.18} ${-w * 0.1} ${h * 0.22} q${-w * 0.08} ${h * 0.25} ${-w * 0.16} ${h * 0.1} q${-w * 0.08} ${-h * 0.22} ${-w * 0.04} ${-h * 0.34} Z M${x + w * 0.72} ${y + h * 0.68} q${w * 0.1} ${-h * 0.06} ${w * 0.14} ${h * 0.08} q${-w * 0.06} ${h * 0.1} ${-w * 0.14} ${-h * 0.08} Z" fill="#3ccf7e"/>` +
    hi(x + 8, y + 8, w * 0.5, 5, 0.25);
  const stringLights = (x1, x2, y, sag, seed) => { let o = `<path d="M${x1} ${y} Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}" fill="none" stroke="#3a2a22" stroke-width="3"/>`; const n = Math.round((x2 - x1) / 60);
    for (let i = 0; i <= n; i++) { const t = i / n, px = x1 + (x2 - x1) * t, py = y + 4 * sag * t * (1 - t); const c = ['#ffd84a', '#ff7eb6', '#7fe8ff', '#ffb020'][i % 4];
      o += `<circle cx="${px}" cy="${py + 12}" r="22" fill="${c}" opacity=".18"/><circle class="${hash(seed + i) > 0.6 ? 'zbl' : ''}" cx="${px}" cy="${py + 12}" r="8" fill="${c}"/>`; } return o; };

  const starsV = (n, seed, w, h, x0, y0) => Array.from({ length: n }, (_, i) => { const x = (x0 || 0) + hash(seed + i) * (w || 1920), y = (y0 || 0) + hash(seed + i * 3) * (h || 1080), r = 0.8 + hash(seed + i * 7) * 2.4;
    return i % 6 === 0 ? `<path class="zbl" d="M${x} ${y - r * 3.4} L${x + r * 0.8} ${y - r * 0.8} L${x + r * 3.4} ${y} L${x + r * 0.8} ${y + r * 0.8} L${x} ${y + r * 3.4} L${x - r * 0.8} ${y + r * 0.8} L${x - r * 3.4} ${y} L${x - r * 0.8} ${y - r * 0.8} Z" fill="${['#fff', '#ffe9a8', '#bfe8ff'][i % 3]}"/>` : `<circle class="${i % 3 ? '' : 'zbl'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" opacity="${(0.5 + hash(i + seed) * 0.5).toFixed(2)}"/>`; }).join('');
  const planet = (b, x, y, r, c1, c2, ring) => (ring ? `<ellipse cx="${x}" cy="${y}" rx="${r * 1.9}" ry="${r * 0.45}" fill="none" stroke="${lt(c1, 0.35)}" stroke-width="${r * 0.16}" opacity=".85" transform="rotate(-14 ${x} ${y})"/>` : '') +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${b.rg([[0, lt(c1, 0.3)], [0.6, c1], [1, c2]], [0.35, 0.3, 0.8])}"/>` +
    [0.25, 0.5].map((k, i) => `<ellipse cx="${x}" cy="${y - r * 0.3 + i * r * 0.5}" rx="${r * 0.92}" ry="${r * 0.1}" fill="${c2}" opacity=".25"/>`).join('') +
    (ring ? `<path d="M${x - r * 1.85} ${y + r * 0.1} A${r * 1.9} ${r * 0.45} 0 0 0 ${x + r * 1.85} ${y - r * 0.1}" fill="none" stroke="${lt(c1, 0.35)}" stroke-width="${r * 0.16}" transform="rotate(-14 ${x} ${y})"/>` : '') +
    `<circle cx="${x - r * 0.38}" cy="${y - r * 0.4}" r="${r * 0.22}" fill="#fff" opacity=".22"/>`;

  Object.assign(SETSDEF, {
    classroom() {
      const b = B(), f = B();
      const floorY = 790;
      const back = `
        <rect width="1920" height="${floorY}" fill="${b.lg([[0, '#3fd6c9'], [1, '#22aea8']])}"/>
        ${Array.from({ length: 16 }, (_, i) => rc(i * 124 + 40, 40, 56, 560, '#fff', 0, 'opacity=".05"')).join('')}
        ${rc(0, 0, 1920, 36, '#fff3d6')}${rc(0, 36, 1920, 8, '#e0c9a0')}
        ${rc(0, 600, 1920, floorY - 600, '#1b968f')}${Array.from({ length: 10 }, (_, i) => rc(26 + i * 192, 626, 166, 140, '#21a79f', 10) + hi(36 + i * 192, 634, 70, 6, 0.14)).join('')}
        ${rc(0, 588, 1920, 18, '#fff3d6')}${rc(0, 604, 1920, 6, '#d8c08f')}
        ${rc(50, 110, 420, 440, '#fff3d6', 10)}
        <rect x="72" y="132" width="376" height="396" fill="${b.lg([[0, '#3db8ff'], [1, '#c4efff']])}"/>
        ${glow(b, 360, 210, 150, '#fff6c8', 0.9)}<circle cx="360" cy="210" r="40" fill="#fff6c8"/>
        ${[[0.2, 0.25], [0.62, 0.18], [0.4, 0.45]].map(([a, c], i) => `<g class="zwcl" data-sp="${5 + i * 3}"><ellipse cx="${72 + 376 * a}" cy="${132 + 396 * c}" rx="54" ry="20" fill="#fff"/><ellipse cx="${72 + 376 * a + 30}" cy="${132 + 396 * c - 14}" rx="34" ry="22" fill="#fff"/></g>`).join('')}
        <path d="M72 470 Q160 400 260 440 Q360 390 448 430 V528 H72 Z" fill="#5fd38a"/><path d="M72 500 Q200 450 300 490 Q380 470 448 480 V528 H72 Z" fill="#33b36a"/>
        ${[[130, 450, 34], [190, 470, 26], [400, 440, 30]].map(([x, y, r]) => rc(x - 5, y, 10, 40, '#6b4a2f') + `<circle cx="${x}" cy="${y}" r="${r}" fill="#2f9e57"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.35}" fill="#5fd38a"/>`).join('')}
        ${rc(252, 132, 16, 396, '#fff3d6')}${rc(72, 322, 376, 14, '#fff3d6')}
        <path d="M30 96 Q90 300 60 560 H0 V96 Z" fill="#ff6b3d"/><path d="M30 96 Q70 300 40 560" fill="none" stroke="#d94a24" stroke-width="10" opacity=".6"/>
        <path d="M490 96 Q430 300 460 560 H520 V96 Z" fill="#ff6b3d"/><path d="M490 96 Q450 300 480 560" fill="none" stroke="#d94a24" stroke-width="10" opacity=".6"/>
        ${rc(0, 90, 530, 12, '#7a4f2a', 6)}${rc(40, 548, 440, 20, '#f1e2c2', 4)}${plantV(400, 548, 0.42, '#ff5d5d', 'cactus')}${mug(140, 548, '#2fb5ff')}
        ${bunting(560, 1420, 62, 26, ['#ff5d5d', '#ffd84a', '#2fb5ff', '#3ccf7e', '#9b6bff'])}
        ${rc(540, 140, 860, 470, b.lg([[0, '#d99355'], [1, '#a8652f']]), 12)}
        <rect x="566" y="166" width="808" height="418" fill="${b.lg([[0, '#36a06a'], [1, '#1f7a4c']])}"/>
        ${[[600, 420, 520, -24], [1000, 300, 380, -24], [1150, 520, 260, -24]].map(([x, y, w, r]) => `<rect x="${x}" y="${y}" width="${w}" height="26" rx="13" fill="#fff" opacity=".07" transform="rotate(${r} ${x} ${y})"/>`).join('')}
        <text x="600" y="214" font-family="Geist Mono" font-size="28" fill="#fff" opacity=".35">a² + b² = c²</text>
        <path d="M1290 520 a34 34 0 1 1 -1 -1 M1290 486 l40 -30" fill="none" stroke="#fff" stroke-width="3" opacity=".3"/>
        <path d="M1240 176 L1360 176 L1360 300 Z" fill="#ffd27a"/><path d="M1268 190 L1346 190 L1346 268 Z" fill="#36a06a"/>${Array.from({ length: 8 }, (_, i) => rc(1350, 186 + i * 13, 10, 3, '#a8652f')).join('')}
        ${rc(560, 600, 820, 22, '#b8743a', 6)}${hi(574, 603, 300, 5, 0.25)}${rc(640, 588, 64, 16, '#fff', 6)}${rc(720, 590, 46, 12, '#ffd84a', 5)}${rc(780, 590, 40, 12, '#ff9bb3', 5)}${rc(1180, 580, 90, 24, '#3b5bdb', 6)}${rc(1180, 596, 90, 8, '#f4efe4', 3)}
        ${clockW(1500, 140, 58, '#ff5d5d')}
        ${corkBoard(1460, 236, 290, 190, 21)}
        ${mapPoster(1790, 200, 120, 260)}
        ${rc(1440, 520, 480, 18, '#7a4f2a', 4)}${rc(1440, 532, 480, 6, '#5a3a22')}${booksV(1452, 520, 250, 41)}${globe(1760, 460, 0.95)}${plantV(1880, 520, 0.5, '#2fb5ff', 'snake')}
        <polygon points="1200,790 1700,790 1920,1080 1100,1080" fill="#000" opacity=".0"/>
        <rect y="${floorY}" width="1920" height="${1080 - floorY}" fill="${b.lg([[0, '#f2a355'], [1, '#d87a30']])}"/>
        ${Array.from({ length: 27 }, (_, i) => `<line x1="${960 + (i - 13) * 90}" y1="${floorY}" x2="${960 + (i - 13) * 260}" y2="1080" stroke="#c46a26" stroke-width="3" opacity=".55"/>`).join('')}
        ${[825, 870, 930, 1005].map(y => rc(0, y, 1920, 3, '#c46a26', 0, 'opacity=".45"') + rc(0, y + 3, 1920, 3, '#ffc98a', 0, 'opacity=".35"')).join('')}
        <polygon points="300,790 760,790 1260,1080 560,1080" fill="#fff4cc" opacity=".22"/>
        ${beam(b, '110,140 440,140 1300,1080 680,1080', '#fff6d0', 0.26)}${beam(b, '200,180 330,180 780,1080 560,1080', '#fff6d0', 0.18)}
        ${motes(36, 250, 200, 800, 800, 7, '#fff6d0')}
        ${deskW(b, 1420, 660, 420, '#e08a46', mug(1500, 660, '#ff5d5d', true) + booksV(1560, 660, 120, 77) + `<g transform="translate(1720,660)"><circle cx="0" cy="-20" r="20" fill="#ff3b3b"/><path d="M0 -40 q6 -12 14 -10" stroke="#2f9e57" stroke-width="5" fill="none"/><circle cx="-7" cy="-26" r="5" fill="#fff" opacity=".45"/></g>`)}
        ${lampDesk(b, 1790, 660, '#ffd84a')}`;
      const front = `
        ${deskW(f, -60, 920, 620, '#f0a050', `<g transform="translate(140,920)"><path d="M-110 -4 L0 -16 L110 -4 L110 0 L-110 0 Z" fill="#fff"/><path d="M0 -16 V0" stroke="#d8d8e0" stroke-width="3"/>${[0, 1, 2].map(i => rc(-96, -12 + i * 0, 80, 2, '#9fb2d6')).join('')}</g>${rc(330, 906, 150, 10, '#ffd84a', 5)}${rc(470, 906, 16, 10, '#ff9bb3', 3)}`)}
        ${deskW(f, 1380, 930, 640, '#f0a050', rc(1460, 890, 190, 40, '#3b5bdb', 8) + rc(1460, 898, 190, 10, '#2fb5ff', 4))}
        <g transform="translate(1720,1000)">${rc(-90, -150, 180, 170, '#ff5d5d', 40)}${rc(-60, -90, 120, 70, '#e04848', 16)}${hi(-70, -138, 80, 10, 0.25)}${rc(-70, -150, 18, 60, '#c23a3a', 9)}${rc(52, -150, 18, 60, '#c23a3a', 9)}</g>
        ${plantV(80, 1100, 1.5, '#9b6bff')}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { board: [586, 186, 768, 390], window: [72, 132, 376, 396] } };
    },

    cafe() {
      const b = B(), f = B(), floorY = 800;
      const back = `
        <rect width="1920" height="${floorY}" fill="${b.lg([[0, '#ff8f5e'], [1, '#ef5d3e']])}"/>
        ${[[60, 360, 9, 6], [1180, 520, 8, 4]].map(([x0, y0, cols, rows]) => Array.from({ length: cols * rows }, (_, i) => { const r = Math.floor(i / cols), c = i % cols; return rc(x0 + c * 58 + (r % 2) * 29, y0 + r * 30, 52, 24, '#d9472c', 4, 'opacity=".55"'); }).join('')).join('')}
        ${stringLights(0, 1920, 30, 40, 3)}
        ${[400, 960, 1520].map(x => glow(b, x, 300, 260, '#ffd88a', 0.55)).join('')}
        ${rc(600, 110, 720, 330, '#3a2a22', 14)}<rect x="622" y="132" width="676" height="286" rx="6" fill="${b.lg([[0, '#2f2f38'], [1, '#1d1d24']])}"/>
        ${rc(660, 152, 300, 34, '#ffd84a', 8)}<text x="810" y="178" text-anchor="middle" font-family="DM Sans, Arial, Helvetica, sans-serif" font-weight="700" font-size="26" fill="#2b2b33">TODAY'S BREW</text>
        ${[0, 1, 2, 3, 4].map(i => rc(660, 214 + i * 40, 220 + hash(i + 2) * 200, 14, '#fff', 7, 'opacity=".8"') + rc(1180, 212 + i * 40, 80, 18, ['#ff7eb6', '#7fe8ff', '#ffd84a', '#9b6bff', '#3ccf7e'][i], 9)).join('')}
        <g transform="translate(1120,250)" opacity=".7"><path d="M-30 -10 H30 L24 40 H-24 Z" fill="none" stroke="#fff" stroke-width="4"/><path d="M30 0 q20 4 10 22" fill="none" stroke="#fff" stroke-width="4"/><path d="M-10 -24 q-8 -10 0 -20 M8 -24 q-8 -10 0 -20" fill="none" stroke="#fff" stroke-width="3"/></g>
        ${[400, 1520].map(x => `<line x1="${x}" y1="0" x2="${x}" y2="170" stroke="#2b2b33" stroke-width="4"/>`).join('')}
        ${[400, 1520].map(x => `<path d="M${x - 70} 240 Q${x - 66} 170 ${x} 168 Q${x + 66} 170 ${x + 70} 240 Z" fill="#1fc7b6"/><path d="M${x - 70} 240 Q${x - 66} 170 ${x} 168 L${x} 240 Z" fill="#fff" opacity=".14"/><ellipse cx="${x}" cy="242" rx="70" ry="10" fill="#17a597"/><ellipse cx="${x}" cy="246" rx="26" ry="10" fill="#fff6c8"/>`).join('')}
        ${rc(80, 300, 420, 16, '#7a4f2a', 4)}${rc(80, 470, 420, 16, '#7a4f2a', 4)}
        ${jar(120, 300, '#6b3a1f')}${jar(175, 300, '#a8652f')}${jar(230, 300, '#3b1d0f')}${plantV(330, 300, 0.45, '#ffd84a', 'snake')}${[0, 1, 2].map(i => mug(470, 470 - i * 38, ['#f4efe4', '#ffb3c8', '#9fdcff'][i])).join('')}
        ${booksV(96, 470, 200, 63)}${plantV(400, 470, 0.5, '#2fb5ff')}
        ${rc(1380, 110, 480, 520, '#1f5a50', 10)}
        <rect x="1400" y="130" width="440" height="480" fill="${b.lg([[0, '#5b3fa8'], [0.55, '#ff7a6b'], [1, '#ffcf6b']])}"/>
        ${glow(b, 1620, 520, 200, '#fff0b0', 0.8)}<circle cx="1620" cy="520" r="46" fill="#fff3c4"/>
        ${[[1400, 380, 80, '#3d2a78'], [1490, 330, 70, '#4a3388'], [1570, 400, 90, '#3d2a78'], [1670, 300, 80, '#4a3388'], [1760, 360, 80, '#3d2a78']].map(([x, y, w, c], k) => rc(x, y, w, 610 - y, c) + Array.from({ length: Math.floor((610 - y) / 40) * 2 }, (_, i) => `<rect class="${hash(k * 9 + i) > 0.6 ? 'zbl' : ''}" x="${x + 14 + (i % 2) * 34}" y="${y + 16 + Math.floor(i / 2) * 40}" width="18" height="22" fill="${hash(k * 5 + i) > 0.4 ? '#ffd36a' : '#2b1d5a'}"/>`).join('')).join('')}
        ${rc(1608, 130, 24, 480, '#1f5a50')}${rc(1400, 360, 440, 18, '#1f5a50')}${rc(1370, 610, 500, 26, '#17463e', 4)}
        ${plantV(1460, 610, 0.55, '#ff5d5d')}${plantV(1800, 610, 0.5, '#ffd84a', 'cactus')}
        <path d="M1380 110 Q1420 220 1400 320 M1860 110 Q1820 260 1850 380" fill="none" stroke="#2f9e57" stroke-width="8"/>${Array.from({ length: 10 }, (_, i) => `<ellipse cx="${1392 + (i % 2) * 456 + Math.sin(i) * 14}" cy="${130 + i * 26}" rx="14" ry="8" fill="#3fbf6a" transform="rotate(${i * 30} ${1392 + (i % 2) * 456} ${130 + i * 26})"/>`).join('')}
        <rect y="${floorY}" width="1920" height="${1080 - floorY}" fill="#f4e6d0"/>
        ${Array.from({ length: 5 }, (_, r) => { const y0 = floorY + [0, 40, 92, 160, 248][r], y1 = floorY + [40, 92, 160, 248, 290][r], k0 = 1 + r * 0.32, k1 = 1 + (r + 1) * 0.32;
            return Array.from({ length: 30 }, (_, c) => (r + c) % 2 ? `<polygon points="${960 + (c - 15) * 80 * k0},${y0} ${960 + (c - 14) * 80 * k0},${y0} ${960 + (c - 14) * 80 * k1},${y1} ${960 + (c - 15) * 80 * k1},${y1}" fill="#1fa597"/>` : '').join(''); }).join('')}
        <rect y="${floorY}" width="1920" height="${1080 - floorY}" fill="${b.lg([[0, '#3a1d10', 0.25], [1, '#3a1d10', 0]])}"/>
        ${motes(22, 300, 150, 1300, 600, 13, '#fff0c0')}`;
      const front = `
        ${shadow(f, 960, 1000, 620, 40, 0.3)}
        <rect x="380" y="700" width="1160" height="380" fill="${f.lg([[0, '#8a5232'], [1, '#5e341c']])}"/>
        ${Array.from({ length: 14 }, (_, i) => rc(392 + i * 82, 720, 70, 360, '#7a4528', 6) + hi(398 + i * 82, 730, 8, 120, 0.12, 4)).join('')}
        ${rc(360, 676, 1200, 30, '#f4efe4', 8)}${rc(360, 698, 1200, 10, '#d8cdb8', 4)}${hi(380, 680, 520, 7, 0.4)}
        <g transform="translate(1320,676)">${rc(-110, -190, 220, 190, f.lg([[0, '#e6ecf2'], [1, '#9aa8b8']], [0, 0, 1, 0]), 18)}${rc(-90, -170, 180, 64, '#2b2b33', 10)}${rc(-74, -156, 70, 10, '#7fe8ff', 5)}<circle class="zbl" cx="66" cy="-138" r="8" fill="#ff3b3b"/>${rc(-30, -96, 60, 40, '#5a5a66', 6)}${rc(-44, -40, 30, 34, '#fff', 6)}${rc(14, -40, 30, 34, '#fff', 6)}${hi(-96, -182, 18, 150, 0.35, 8)}</g>
        <g transform="translate(700,676)">${rc(-150, -150, 300, 150, '#d8f3ff', 12, 'opacity=".55"')}${rc(-150, -16, 300, 16, '#c9d6e2', 4)}
          ${[[-90, '#ff7eb6'], [0, '#ffd84a'], [90, '#a8652f']].map(([x, c]) => `<path d="M${x - 38} -20 L${x} -88 L${x + 38} -20 Z" fill="${c}"/><path d="M${x - 38} -20 L${x} -88 L${x} -20 Z" fill="#fff" opacity=".2"/><circle cx="${x}" cy="-94" r="9" fill="#ff3b3b"/>`).join('')}${hi(-140, -142, 120, 8, 0.6)}</g>
        ${mug(480, 676, '#ffd84a', true)}${mug(1050, 676, '#2fb5ff', true)}
        <g transform="translate(150,1080)">${rc(-240, -170, 480, 26, '#f4efe4', 13)}${rc(-12, -150, 24, 150, '#3a2a22')}${mug(-80, -170, '#ff5d5d', true)}${mug(70, -170, '#9b6bff')}</g>
        ${plantV(1860, 1100, 1.6, '#3b5bdb')}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { menu: [622, 132, 676, 286], counter: [380, 600, 1160, 80], window: [1400, 130, 440, 480] } };
    },

    newsroom() {
      const b = B(), f = B();
      const back = `
        <rect width="1920" height="1080" fill="${b.lg([[0, '#1b0f66'], [1, '#3a1199']])}"/>
        ${Array.from({ length: 9 * 16 }, (_, i) => { const c = i % 16, r = Math.floor(i / 16), x = c * 122, y = r * 82; const hue = hash(i) > 0.5 ? '#3b5bdb' : '#7a2fd6';
          return `<rect class="${hash(i * 3) > 0.85 ? 'zbl' : ''}" x="${x + 3}" y="${y + 3}" width="116" height="76" rx="6" fill="${hue}" opacity="${(0.18 + hash(i * 7) * 0.3).toFixed(2)}"/>`; }).join('')}
        ${beam(b, '0,0 240,0 760,820 420,820', '#7fe8ff', 0.22)}${beam(b, '1920,0 1680,0 1160,820 1500,820', '#ff7eb6', 0.22)}
        ${glow(b, 960, 400, 760, '#3b8bff', 0.35)}
        ${rc(350, 100, 1220, 580, '#0b0b2a', 18)}
        <rect x="370" y="120" width="1180" height="540" rx="8" fill="${b.lg([[0, '#2a9bff'], [1, '#2b3fd6']])}"/>
        ${Array.from({ length: 30 * 14 }, (_, i) => { const c = i % 30, r = Math.floor(i / 30), x = 400 + c * 38, y = 150 + r * 34;
          const land = (Math.sin(c * 0.45) + Math.cos(r * 0.7 + c * 0.2) + Math.sin(c * 0.13 + r)) > 0.6; return land ? `<circle cx="${x}" cy="${y}" r="6" fill="#bfe8ff" opacity=".55"/>` : ''; }).join('')}
        ${[[620, 300], [1100, 260], [1300, 420], [820, 470]].map(([x, y], i) => `<circle class="zbl" cx="${x}" cy="${y}" r="10" fill="#ffd84a"/><circle cx="${x}" cy="${y}" r="26" fill="#ffd84a" opacity=".25"/>`).join('')}
        ${rc(370, 560, 1180, 100, '#ff3b5c')}${rc(370, 560, 220, 100, '#c4143a')}<text x="480" y="624" text-anchor="middle" font-family="DM Sans, Arial, Helvetica, sans-serif" font-weight="700" font-size="34" fill="#fff">LIVE</text>
        ${[0, 1].map(i => rc(620, 580 + i * 36, 700 - i * 260, 18, '#fff', 9, `opacity="${0.9 - i * 0.3}"`)).join('')}
        ${hi(380, 128, 600, 8, 0.2)}
        ${[[80, 160], [1610, 160]].map(([x, y]) => rc(x, y, 230, 150, '#0b0b2a', 10) + rc(x + 10, y + 10, 210, 130, b.lg([[0, '#ff7eb6'], [1, '#9b6bff']]), 6) + rc(x + 26, y + 30, 110, 12, '#fff', 6, 'opacity=".8"') + rc(x + 26, y + 56, 160, 10, '#fff', 5, 'opacity=".5"') + rc(x + 26, y + 80, 140, 10, '#fff', 5, 'opacity=".5"')).join('')}
        ${glow(b, 1700, 400, 90, '#ff3b3b', 0.6)}${rc(1610, 360, 190, 76, '#c4143a', 14)}<text x="1705" y="410" text-anchor="middle" font-family="DM Sans, Arial, Helvetica, sans-serif" font-weight="700" font-size="34" fill="#fff">ON AIR</text>
        <rect y="760" width="1920" height="320" fill="${b.lg([[0, '#22105c'], [1, '#0f0630']])}"/>
        <rect x="370" y="770" width="1180" height="200" fill="${b.lg([[0, '#2a9bff', 0.25], [1, '#2a9bff', 0]])}"/>
        ${[300, 960, 1620].map(x => `<ellipse cx="${x}" cy="900" rx="220" ry="40" fill="#7fe8ff" opacity=".08"/>`).join('')}`;
      const front = `
        ${shadow(f, 960, 1060, 760, 40, 0.5)}
        <path d="M520 880 Q960 836 1400 880 L1450 1080 H470 Z" fill="${f.lg([[0, '#f4f6ff'], [1, '#aab6e6']])}"/>
        <path d="M520 880 Q960 836 1400 880 L1404 900 Q960 856 516 900 Z" fill="#7fe8ff"/>${glow(f, 960, 870, 420, '#7fe8ff', 0.22)}
        ${[0, 1, 2, 3].map(i => `<rect x="${560 + i * 210}" y="930" width="170" height="150" rx="10" fill="#c3cdf2" opacity=".55"/>`).join('')}
        <circle cx="960" cy="990" r="52" fill="#3b2fd6"/><circle cx="960" cy="990" r="34" fill="none" stroke="#7fe8ff" stroke-width="7"/><path d="M936 990 H984 M960 966 V1014" stroke="#7fe8ff" stroke-width="5"/>
        ${mug(700, 876, '#ff5d5d', true)}${rc(1120, 846, 140, 30, '#2b2b4a', 6)}${rc(1130, 852, 120, 8, '#7fe8ff', 4)}${rc(780, 860, 160, 14, '#fff', 4)}${rc(790, 848, 150, 14, '#ffd84a', 4)}
        ${hi(540, 890, 400, 7, 0.6)}
        <g transform="translate(110,1080)">${rc(-10, -230, 20, 230, '#141024')}<path d="M0 -40 L-90 0 M0 -40 L90 0" stroke="#141024" stroke-width="14"/>${rc(-80, -330, 170, 110, '#1d1838', 14)}${rc(80, -310, 70, 70, '#2a2350', 12)}<circle class="zbl" cx="-56" cy="-306" r="8" fill="#ff3b3b"/></g>
        <g transform="translate(1810,1080)">${rc(-10, -210, 20, 210, '#141024')}${rc(-90, -300, 170, 100, '#1d1838', 14)}${rc(-150, -284, 70, 64, '#2a2350', 12)}<circle class="zbl" cx="56" cy="-280" r="8" fill="#ff3b3b"/></g>
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { wall: [370, 120, 1180, 440], desk: [300, 740, 1320, 120] } };
    },

    space() {
      const b = B(), f = B();
      const back = `
        <rect width="1920" height="1080" fill="${b.rg([[0, '#4a1d8c'], [0.55, '#25104f'], [1, '#0c0626']], [0.5, 0.45, 0.8])}"/>
        ${[[380, 760, 560, '#e0358f'], [1520, 260, 620, '#2f6bff'], [1100, 880, 720, '#8a2fd6'], [700, 200, 420, '#1fc7b6'], [1650, 820, 380, '#ff7a45']].map(([x, y, r, c]) => glow(b, x, y, r, c, 0.42)).join('')}
        <path d="M-100 700 Q500 520 960 600 T2020 380" fill="none" stroke="#1a0a3a" stroke-width="140" opacity=".16" stroke-linecap="round"/>
        ${starsV(260, 3)}
        ${galaxy(300, 220, 1.05, '#5fe0c8', '#2f8fd6', 1)}${galaxy(1650, 300, 0.85, '#ffb020', '#ff5d5d', 2)}${galaxy(400, 860, 0.7, '#ff5d5d', '#ffd84a', 3)}${galaxy(1530, 880, 0.95, '#ffd84a', '#ffb020', 4)}
        ${planet(b, 1280, 150, 46, '#ff9a5e', '#9a3d2a', true)}${planet(b, 160, 560, 30, '#7fd3ff', '#2b5bb8')}${planet(b, 1780, 620, 22, '#c7a6ff', '#5b2fa8')}
        <g class="zcomet"><path d="M820 120 L1060 40" stroke="${b.lg([[0, '#fff', 0], [1, '#fff', 0.9]], [0, 0, 1, 0])}" stroke-width="6" stroke-linecap="round"/><circle cx="1062" cy="40" r="7" fill="#fff"/></g>`;
      return { back: b.svg(back), front: f.svg(vignette(f)), R: { center: [660, 240, 600, 600] } };
    }
  });

  Object.assign(SETSDEF, {
    sciencelab() {
      const b = B(), f = B(), floorY = 800;
      const flaskV = (x, y, c, s, tall) => `<g transform="translate(${x},${y}) scale(${s || 1})">${glow(b, 0, -30, 80, c, 0.35)}` + (tall
        ? `${rc(-14, -120, 28, 120, '#e6f7ff', 8, 'opacity=".8"')}${rc(-11, -70, 22, 66, c, 6)}`
        : `<path d="M-12 -96 V-58 L-46 -6 Q-50 4 -38 4 H38 Q50 4 46 -6 L12 -58 V-96 Z" fill="#e6f7ff" opacity=".8"/><path d="M-30 -24 L-42 -4 Q-44 2 -36 2 H36 Q44 2 42 -4 L30 -24 Z" fill="${c}"/>`) +
        `<circle class="zbub" data-i="${x % 11}" cx="${tall ? 0 : -6}" cy="-20" r="5" fill="#fff" opacity=".7"/>${hi(tall ? -9 : -8, tall ? -112 : -90, 5, tall ? 90 : 28, 0.6, 3)}</g>`;
      const back = `
        <rect width="1920" height="${floorY}" fill="${b.lg([[0, '#6f5cff'], [1, '#4a36d6']])}"/>
        ${rc(0, 470, 1920, 330, '#e9e6ff')}${Array.from({ length: 6 * 30 }, (_, i) => { const r = Math.floor(i / 30), c = i % 30; return rc(c * 66 + (r % 2) * 33 - 20, 476 + r * 54, 60, 48, '#f6f4ff', 6); }).join('')}
        ${rc(0, 462, 1920, 12, '#c9c2ff')}
        ${[0, 1].map(i => rc(0, 30 + i * 26, 1920, 12, i ? '#9b8cff' : '#b3a8ff', 6)).join('')}
        ${[160, 960, 1760].map(x => glow(b, x, 40, 260, '#bff6ff', 0.45) + rc(x - 160, 12, 320, 16, '#e8fbff', 8)).join('')}
        ${rc(70, 120, 560, 320, '#fff', 12)}${rc(70, 120, 560, 40, '#2fb5ff', 12)}${rc(70, 144, 560, 16, '#2fb5ff')}
        <g transform="translate(350,300)" fill="none" stroke-width="6">${[[0, 0], [70, -40], [140, 0], [140, 80], [70, 120], [0, 80]].map(([x, y], i, a) => { const [x2, y2] = a[(i + 1) % a.length]; return `<line x1="${x - 70}" y1="${y - 40}" x2="${x2 - 70}" y2="${y2 - 40}" stroke="#3b3b5c"/>`; }).join('')}
          ${[[-70, -40, '#ff5d5d'], [0, -80, '#2fb5ff'], [70, -40, '#3ccf7e'], [70, 40, '#ffb020'], [0, 80, '#9b6bff'], [-70, 40, '#ff7eb6'], [-150, -80, '#2fb5ff'], [150, -80, '#ff5d5d']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="20" fill="${c}" stroke="none"/><circle cx="${x - 6}" cy="${y - 6}" r="6" fill="#fff" opacity=".5" stroke="none"/>`).join('')}
          <line x1="-70" y1="-40" x2="-150" y2="-80" stroke="#3b3b5c"/><line x1="70" y1="-40" x2="150" y2="-80" stroke="#3b3b5c"/></g>
        ${rc(700, 110, 520, 340, '#2b2448', 12)}${Array.from({ length: 5 * 9 }, (_, i) => { const r = Math.floor(i / 9), c = i % 9; const col = ['#ff5d5d', '#ffb020', '#3ccf7e', '#2fb5ff', '#9b6bff', '#ff7eb6', '#1fc7b6'][(r * 2 + c) % 7];
          return rc(722 + c * 54, 132 + r * 62, 48, 54, col, 6) + rc(730 + c * 54, 140 + r * 62, 18, 10, '#fff', 3, 'opacity=".7"'); }).join('')}
        ${rc(1290, 120, 560, 20, '#8a6a45', 6)}${rc(1290, 300, 560, 20, '#8a6a45', 6)}
        ${flaskV(1340, 120, '#ff5d5d', 0.7)}${flaskV(1420, 120, '#3ccf7e', 0.6, true)}${flaskV(1490, 120, '#2fb5ff', 0.75)}${jar(1580, 120, '#ffb020')}${flaskV(1660, 120, '#9b6bff', 0.6, true)}${trophy(1760, 72, 0.9)}
        ${booksV(1300, 300, 300, 88)}${globe(1660, 240, 0.8)}${plantV(1800, 300, 0.5, '#ff5d5d', 'snake')}
        <g transform="translate(1600,640)">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const y = -i * 26; return `<circle cx="${30 * Math.sin(i * 0.8)}" cy="${y}" r="9" fill="#ff5d5d"/><circle cx="${-30 * Math.sin(i * 0.8)}" cy="${y}" r="9" fill="#2fb5ff"/><line x1="${30 * Math.sin(i * 0.8)}" y1="${y}" x2="${-30 * Math.sin(i * 0.8)}" y2="${y}" stroke="#c9c2ff" stroke-width="4"/>`; }).join('')}</g>
        ${[660, 1255].map(x => `<path d="M${x} 0 V470" stroke="#9aa4b8" stroke-width="18"/><path d="M${x - 5} 0 V470" stroke="#c9d2e2" stroke-width="5"/>${rc(x - 16, 220, 32, 20, '#ffb020', 4)}`).join('')}
        <rect y="${floorY}" width="1920" height="${1080 - floorY}" fill="${b.lg([[0, '#d8d2ff'], [1, '#a99eff']])}"/>
        ${Array.from({ length: 23 }, (_, i) => `<line x1="${960 + (i - 11) * 110}" y1="${floorY}" x2="${960 + (i - 11) * 300}" y2="1080" stroke="#9a8ef2" stroke-width="3" opacity=".6"/>`).join('')}
        ${motes(26, 200, 80, 1500, 600, 31, '#e8fbff')}`;
      const front = `
        ${shadow(f, 960, 1050, 900, 40, 0.35)}
        ${rc(60, 760, 1800, 34, '#eef0ff', 8)}${hi(90, 766, 700, 7, 0.6)}<rect x="90" y="794" width="1740" height="290" fill="${f.lg([[0, '#3b3f6e'], [1, '#262a4f']])}"/>
        ${[0, 1, 2, 3].map(i => rc(130 + i * 430, 830, 380, 200, '#454a80', 12) + rc(290 + i * 430, 850, 60, 10, '#c9d2ff', 5)).join('')}
        ${flaskV(250, 760, '#3ccf7e', 1.1)}${flaskV(360, 760, '#ff5d5d', 0.9, true)}${flaskV(450, 760, '#ffb020', 0.8)}
        <g transform="translate(1400,760)">${rc(-60, -20, 120, 20, '#2b2b3a', 6)}${rc(-12, -150, 24, 130, '#3b3f6e', 8)}${rc(-50, -200, 70, 40, '#3b3f6e', 12)}${rc(-30, -230, 26, 50, '#2b2b3a', 6)}<circle cx="10" cy="-100" r="40" fill="#3b3f6e"/>${hi(-6, -140, 6, 100, 0.25, 3)}</g>
        ${flaskV(1560, 760, '#2fb5ff', 1.2)}${flaskV(1680, 760, '#9b6bff', 0.95, true)}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { board: [70, 160, 560, 280], table: [700, 110, 520, 340], bench: [60, 600, 1800, 160] } };
    },

    rooftop() {
      const b = B(), f = B();
      const city = (y0, h0, col, lit, seed, sc) => Array.from({ length: 14 }, (_, i) => { const w = (90 + hash(seed + i) * 90) * sc, h = (h0 + hash(seed + i * 3) * h0) * sc, x = i * 150 * sc - 40 + hash(seed + i * 7) * 30;
        return rc(x, y0 - h, w, h + 400, col) + (lit ? Array.from({ length: Math.floor(h / 46) * Math.floor(w / 36) }, (_, k) => { const cols = Math.floor(w / 36), cx = x + 12 + (k % cols) * 36, cy = y0 - h + 16 + Math.floor(k / cols) * 46;
          return hash(seed * 3 + i * 31 + k) > 0.45 ? `<rect class="${hash(seed + k * 5 + i) > 0.85 ? 'zbl' : ''}" x="${cx}" y="${cy}" width="16" height="24" rx="2" fill="#ffd36a" opacity="${(0.6 + hash(k) * 0.4).toFixed(2)}"/>` : ''; }).join('') : '') +
          (hash(seed + i * 11) > 0.7 ? `<path d="M${x + w / 2} ${y0 - h} V${y0 - h - 50 * sc}" stroke="${col}" stroke-width="6"/><circle class="zbl" cx="${x + w / 2}" cy="${y0 - h - 52 * sc}" r="6" fill="#ff4d6d"/>` : ''); }).join('');
      const back = `
        <rect width="1920" height="1080" fill="${b.lg([[0, '#3a1a7a'], [0.45, '#c2367a'], [0.75, '#ff7a45'], [1, '#ffc25a']])}"/>
        ${glow(b, 1200, 620, 520, '#ffe08a', 0.75)}<circle cx="1200" cy="640" r="130" fill="#fff0b8"/><circle cx="1200" cy="640" r="96" fill="#fff7d8"/>
        ${starsV(40, 9, 1920, 260)}
        ${[[300, 200], [520, 150], [1500, 220]].map(([x, y], i) => `<g class="zwcl" data-sp="${4 + i}"><ellipse cx="${x}" cy="${y}" rx="130" ry="22" fill="#ff9ec4" opacity=".5"/><ellipse cx="${x + 60}" cy="${y - 12}" rx="80" ry="20" fill="#ffc2d8" opacity=".5"/></g>`).join('')}
        ${[[700, 300], [740, 320], [780, 296]].map(([x, y]) => `<path class="zbird" d="M${x} ${y} q10 -10 20 0 q10 -10 20 0" fill="none" stroke="#3a1a5a" stroke-width="4" stroke-linecap="round"/>`).join('')}
        ${city(900, 220, '#a8457a', false, 3, 0.8)}${city(940, 260, '#6a2a78', true, 5, 1)}${city(1000, 200, '#3e1a5e', true, 7, 1.25)}
        <g transform="translate(420,520)">${rc(-70, 0, 140, 110, '#5a2a4a', 10)}<path d="M-80 0 L0 -50 L80 0 Z" fill="#4a2040"/>${[[-50, 110], [50, 110], [-30, 110], [30, 110]].map(([x, y]) => `<line x1="${x}" y1="${y}" x2="${x * 1.3}" y2="${y + 140}" stroke="#4a2040" stroke-width="8"/>`).join('')}</g>`;
      const front = `
        <rect y="880" width="1920" height="200" fill="${f.lg([[0, '#6a5a8a'], [1, '#3e2f5c']])}"/>${rc(0, 872, 1920, 16, '#8a7aaa')}
        ${Array.from({ length: 33 }, (_, i) => rc(i * 60, 760, 8, 120, '#2a1d40')).join('')}${rc(0, 752, 1920, 14, '#2a1d40', 7)}
        ${stringLights(-20, 1940, 560, 60, 7)}
        <g transform="translate(260,880)">${blk(-160, -170, 320, 170, '#9aa4c0', 12)}${Array.from({ length: 6 }, (_, i) => rc(-140 + i * 50, -150, 30, 110, '#7a84a6', 6)).join('')}<circle cx="100" cy="-90" r="52" fill="#6a7494"/><circle class="zfan" cx="100" cy="-90" r="44" fill="none" stroke="#c9d2e2" stroke-width="8" stroke-dasharray="40 30"/></g>
        <g transform="translate(1600,880)">${rc(-60, -40, 120, 40, '#3e2f5c', 8)}<path d="M0 -40 L-30 -150" stroke="#3e2f5c" stroke-width="10"/><ellipse cx="-40" cy="-180" rx="90" ry="60" fill="#e8ecf7" transform="rotate(-30 -40 -180)"/><ellipse cx="-50" cy="-186" rx="60" ry="36" fill="#c9d2e8" transform="rotate(-30 -40 -180)"/><circle class="zbl" cx="-40" cy="-180" r="8" fill="#ff4d6d"/></g>
        ${plantV(1820, 1000, 1.1, '#ff7a45')}${plantV(560, 900, 0.7, '#2fb5ff', 'snake')}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { sky: [520, 60, 900, 380] } };
    },

    boardroom() {
      const b = B(), f = B(), floorY = 790;
      const back = `
        <rect width="1920" height="${floorY}" fill="${b.lg([[0, '#f2f6ff'], [1, '#d6e2ff']])}"/>
        ${rc(0, 0, 640, floorY, '#2a3a6b')}
        <rect x="20" y="20" width="600" height="${floorY - 40}" fill="${b.lg([[0, '#4fb8ff'], [1, '#bde9ff']])}"/>
        ${Array.from({ length: 9 }, (_, i) => { const w = 50 + hash(i + 3) * 40, h = 200 + hash(i) * 380, x = 20 + i * 68; return rc(x, floorY - 20 - h, w, h, i % 2 ? '#7aa7e6' : '#8fb8f0') + Array.from({ length: Math.floor(h / 40) }, (_, k) => rc(x + 8, floorY - h + k * 40, w - 16, 10, '#d7ecff', 2, 'opacity=".7"')).join(''); }).join('')}
        ${[[160, 140], [440, 110]].map(([x, y], i) => `<g class="zwcl" data-sp="${4 + i * 2}"><ellipse cx="${x}" cy="${y}" rx="70" ry="22" fill="#fff"/><ellipse cx="${x + 36}" cy="${y - 14}" rx="44" ry="22" fill="#fff"/></g>`).join('')}
        ${[220, 420].map(x => rc(x, 20, 14, floorY - 40, '#2a3a6b')).join('')}${rc(20, 380, 600, 12, '#2a3a6b')}
        ${beam(b, '20,60 620,60 1300,1080 700,1080', '#ffffff', 0.18)}
        ${rc(740, 100, 860, 500, '#1d2340', 14)}
        <rect x="760" y="120" width="820" height="460" rx="6" fill="${b.lg([[0, '#ffffff'], [1, '#eef3ff']])}"/>
        ${rc(780, 140, 340, 30, '#3b5bdb', 8)}${[0, 1, 2, 3, 4, 5].map(i => { const h = 80 + hash(i + 9) * 260; return rc(800 + i * 120, 540 - h, 80, h, ['#2fb5ff', '#3ccf7e', '#ffb020', '#ff5d5d', '#9b6bff', '#1fc7b6'][i], 8) + hi(808 + i * 120, 548 - h, 14, Math.min(60, h * 0.4), 0.35, 6); }).join('')}
        ${rc(780, 540, 780, 4, '#1d2340')}<path d="M800 420 L920 360 L1040 390 L1160 280 L1280 300 L1400 200 L1520 230" fill="none" stroke="#ff5d5d" stroke-width="6" stroke-linecap="round"/>
        ${frameArt(b, 1690, 140, 170, 130, '#1d2340', 'sunset')}${clockW(1775, 380, 54, '#3b5bdb')}
        ${plantV(1840, floorY, 1.2, '#ff7a45')}
        ${rc(640, 0, 1280, 30, '#ffffff')}${[900, 1300].map(x => rc(x - 140, 30, 280, 10, '#1d2340', 5) + glow(b, x, 60, 200, '#fff6c8', 0.4)).join('')}
        <rect y="${floorY}" width="1920" height="${1080 - floorY}" fill="${b.lg([[0, '#8fa2d6'], [1, '#6a7fc0']])}"/>
        <rect x="760" y="${floorY}" width="820" height="160" fill="${b.lg([[0, '#ffffff', 0.25], [1, '#ffffff', 0]])}"/>`;
      const front = `
        ${shadow(f, 960, 1060, 900, 40, 0.4)}
        ${[300, 650, 1270, 1620].map((x, i) => `<g transform="translate(${x},880)">${rc(-80, -170, 160, 190, ['#ff5d5d', '#3b5bdb', '#3b5bdb', '#ff5d5d'][i], 40)}${hi(-60, -156, 70, 10, 0.25)}</g>`).join('')}
        <path d="M120 900 H1800 L1920 1080 H0 Z" fill="${f.lg([[0, '#4a2f22'], [1, '#2e1c14']])}"/>${rc(120, 890, 1680, 20, '#6a4632', 6)}${hi(160, 894, 900, 6, 0.35)}
        <path d="M300 905 L1000 905 L1200 1080 L200 1080 Z" fill="#fff" opacity=".05"/>
        ${mug(420, 900, '#ffffff', true)}${mug(1480, 900, '#ffd84a', true)}
        <g transform="translate(960,900)">${rc(-120, -14, 240, 14, '#c9d2e2', 4)}<path d="M-100 -14 L-110 -150 H110 L100 -14 Z" fill="#2b2f45"/><rect x="-96" y="-140" width="192" height="116" rx="4" fill="${f.lg([[0, '#2fb5ff'], [1, '#3b5bdb']])}"/>${glow(f, 0, -80, 160, '#2fb5ff', 0.3)}</g>
        ${rc(640, 880, 160, 16, '#fff', 3)}${rc(650, 868, 150, 16, '#ffd84a', 3)}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { screen: [760, 120, 820, 460] } };
    },

    factory() {
      const b = B(), f = B(), floorY = 800;
      const armV = (x, flip, c) => `<g transform="translate(${x},760) scale(${flip ? -1 : 1},1)">${blk(-70, -50, 140, 50, '#2b3242', 10)}<circle cx="0" cy="-60" r="40" fill="#3b4458"/>` +
        `<g class="zarm" data-i="${x % 5}" data-flip="${flip ? 1 : 0}"><path d="M0 -60 L-40 -260" stroke="${c}" stroke-width="48" stroke-linecap="round"/><path d="M-12 -80 L-44 -240" stroke="#fff" stroke-width="8" opacity=".25" stroke-linecap="round"/><circle cx="-40" cy="-260" r="30" fill="#3b4458"/>` +
        `<path d="M-40 -260 L120 -330" stroke="${c}" stroke-width="40" stroke-linecap="round"/><circle cx="120" cy="-330" r="22" fill="#3b4458"/><path d="M130 -330 l40 -24 M130 -330 l40 24" stroke="#3b4458" stroke-width="14" stroke-linecap="round"/></g></g>`;
      const back = `
        <rect width="1920" height="${floorY}" fill="${b.lg([[0, '#ffcf3a'], [1, '#ff9a2a']])}"/>
        ${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 260 - 20} 0 L${i * 260 + 110} 120 L${i * 260 + 240} 0" fill="#e08a1a" opacity=".55"/>`).join('')}
        ${[0, 1, 2, 3].map(i => rc(140 + i * 460, 150, 280, 190, b.lg([[0, '#d8f6ff'], [1, '#8fdcff']]), 6) + rc(272 + i * 460, 150, 16, 190, '#e08a1a') + rc(140 + i * 460, 236, 280, 14, '#e08a1a') + hi(156 + i * 460, 162, 120, 8, 0.6)).join('')}
        ${[0, 1, 2, 3].map(i => beam(b, `${150 + i * 460},340 ${420 + i * 460},340 ${560 + i * 460},${floorY + 280} ${140 + i * 460},${floorY + 280}`, '#fff6d0', 0.22)).join('')}
        <path d="M0 100 H1920" stroke="#3b4458" stroke-width="28"/><path d="M0 92 H1920" stroke="#5a6478" stroke-width="6"/>
        ${[60, 1860].map(x => `<path d="M${x} 100 V${floorY}" stroke="#3b4458" stroke-width="36"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${x - 18} ${130 + i * 80} L${x + 18} ${170 + i * 80}" stroke="#5a6478" stroke-width="6"/>`).join('')}`).join('')}
        ${[480, 1440].map(x => `<line x1="${x}" y1="100" x2="${x}" y2="420" stroke="#2b3242" stroke-width="5"/><path d="M${x - 70} 470 Q${x} 400 ${x + 70} 470 Z" fill="#3b4458"/><ellipse cx="${x}" cy="472" rx="40" ry="10" fill="#fff6c8"/>${glow(b, x, 520, 200, '#fff0b0', 0.5)}`).join('')}
        <path d="M0 560 H1920" stroke="#3b4458" stroke-width="16"/>${[300, 700, 1200, 1600].map(x => `<circle cx="${x}" cy="560" r="20" fill="#5a6478"/><circle cx="${x}" cy="560" r="10" fill="#ffd84a"/>`).join('')}
        ${rc(800, 380, 320, 120, '#2b3242', 14)}<text x="960" y="456" text-anchor="middle" font-family="DM Sans, Arial, Helvetica, sans-serif" font-weight="700" font-size="44" fill="#ffd84a">LINE 07</text>
        ${[[760, 400, '#3ccf7e'], [1160, 400, '#ff3b3b']].map(([x, y, c]) => `<circle class="zbl" cx="${x}" cy="${y}" r="16" fill="${c}"/><circle cx="${x}" cy="${y}" r="34" fill="${c}" opacity=".25"/>`).join('')}
        <g transform="translate(1600,640)">${blk(-150, -130, 300, 260, '#3b4458', 14)}${rc(-130, -110, 140, 90, b.lg([[0, '#3ccf7e'], [1, '#1f8a55']]), 6)}<path d="M-120 -40 L-90 -70 L-60 -50 L-30 -90 L0 -60" fill="none" stroke="#e8fff0" stroke-width="5"/>
          ${Array.from({ length: 6 }, (_, i) => `<circle class="${i % 2 ? 'zbl' : ''}" cx="${40 + (i % 3) * 36}" cy="${-90 + Math.floor(i / 3) * 40}" r="12" fill="${['#ff5d5d', '#ffd84a', '#2fb5ff'][i % 3]}"/>`).join('')}
          ${rc(-130, 0, 240, 20, '#2b3242', 6)}${[0, 1, 2, 3].map(i => rc(-120 + i * 60, 40, 40, 60, '#5a6478', 8)).join('')}</g>
        <rect y="${floorY}" width="1920" height="${1080 - floorY}" fill="${b.lg([[0, '#8a96a8'], [1, '#5a6478']])}"/>
        ${Array.from({ length: 21 }, (_, i) => `<line x1="${960 + (i - 10) * 130}" y1="${floorY}" x2="${960 + (i - 10) * 330}" y2="1080" stroke="#6f7b8e" stroke-width="4"/>`).join('')}
        ${motes(30, 100, 300, 1700, 600, 51, '#fff6d0')}`;
      const front = `
        ${shadow(f, 960, 900, 1000, 40, 0.4)}
        ${rc(0, 760, 1920, 80, '#2b3242')}${rc(0, 752, 1920, 14, '#5a6478', 7)}${Array.from({ length: 24 }, (_, i) => `<circle class="zroll" cx="${i * 82 + 30}" cy="800" r="20" fill="#5a6478"/><rect class="zroll" x="${i * 82 + 27}" y="782" width="6" height="36" fill="#3b4458"/>`).join('')}
        ${armV(330, false, '#ff5d3a')}${armV(1590, true, '#2fb5ff')}
        ${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 100} 1080 l50 -46 h50 l-50 46 Z" fill="${i % 2 ? '#2b3242' : '#ffcf3a'}"/>`).join('')}
        ${blk(30, 900, 170, 130, '#d9934a', 8)}${blk(60, 820, 120, 80, '#e8a35c', 6)}${rc(80, 940, 90, 10, '#a86b2a', 3)}
        ${blk(1720, 910, 180, 120, '#d9934a', 8)}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { belt: [0, 640, 1920, 120], panel: [1450, 510, 300, 260] } };
    }
  });

  /* ---------- rich worlds v3 (2026-11-26): the EXTREMELY detailed standard. ~300+ drawn shapes per set (ST.shapes),
     a dominant hue of its own, three depth layers, a light profile, and 6+ kinds of loop so every corner moves.
     Built for Ep 2's "chatbot vs agent" stretch; reuse only when the creator asks. ---------- */
  const INKV = '#1d1a2b';
  /** the chatbot robot (a recurring explainer character): feet at (x, y). keys: dangling car keys. */
  const robot = o => { o = Object.assign({ x: 0, y: 0, s: 1, c: '#4DA3FF', keys: false, i: 1 }, o); const c = o.c;
    return `<g transform="translate(${o.x},${o.y}) scale(${o.s})"><ellipse cx="0" cy="0" rx="70" ry="13" fill="#000" opacity=".22"/>
      ${rc(-38, -74, 24, 70, '#5b6478', 10, `stroke="${INKV}" stroke-width="4"`)}${rc(14, -74, 24, 70, '#5b6478', 10, `stroke="${INKV}" stroke-width="4"`)}
      ${rc(-46, -12, 40, 14, '#3b4256', 6)}${rc(6, -12, 40, 14, '#3b4256', 6)}
      <path d="M-62 -150 Q-104 -120 -96 -84" fill="none" stroke="${INKV}" stroke-width="22" stroke-linecap="round"/><path d="M-62 -150 Q-104 -120 -96 -84" fill="none" stroke="${dk(c, 0.1)}" stroke-width="14" stroke-linecap="round"/>
      <g class="zpend" data-px="62" data-py="-150" data-a="10" data-i="${o.i}"><path d="M62 -150 Q104 -130 102 -92" fill="none" stroke="${INKV}" stroke-width="22" stroke-linecap="round"/><path d="M62 -150 Q104 -130 102 -92" fill="none" stroke="${dk(c, 0.1)}" stroke-width="14" stroke-linecap="round"/>
        <circle cx="102" cy="-88" r="14" fill="#e8ecf4" stroke="${INKV}" stroke-width="4"/>
        ${o.keys ? `<g class="zpend" data-px="102" data-py="-76" data-a="22" data-i="${o.i + 3}"><circle cx="102" cy="-62" r="12" fill="none" stroke="#f2c94c" stroke-width="5"/><path d="M96 -52 L90 -20 l8 0 l-2 6 l6 0" fill="none" stroke="#f2c94c" stroke-width="6" stroke-linejoin="round"/><rect x="104" y="-56" width="18" height="26" rx="6" fill="#2b2b3a" stroke="${INKV}" stroke-width="3"/><circle cx="113" cy="-46" r="4" fill="#ff5d5d"/></g>` : ''}</g>
      ${rc(-66, -170, 132, 104, c, 30, `stroke="${INKV}" stroke-width="5"`)}${rc(-66, -96, 132, 30, dk(c, 0.18), 18)}${hi(-52, -160, 60, 8, 0.35)}
      ${rc(-40, -152, 80, 38, '#14213a', 10)}${[0, 1, 2].map(k => `<circle class="zbl" cx="${-22 + k * 22}" cy="-133" r="7" fill="${['#7fe8ff', '#ffd84a', '#ff7eb6'][k]}"/>`).join('')}
      <g class="zbob" data-i="${o.i}"><line x1="0" y1="-284" x2="0" y2="-318" stroke="${INKV}" stroke-width="5"/><circle class="zbl" cx="0" cy="-324" r="10" fill="#ff5d5d" stroke="${INKV}" stroke-width="4"/>
        ${rc(-80, -290, 160, 116, c, 40, `stroke="${INKV}" stroke-width="5"`)}${rc(-98, -250, 22, 40, dk(c, 0.2), 8, `stroke="${INKV}" stroke-width="4"`)}${rc(76, -250, 22, 40, dk(c, 0.2), 8, `stroke="${INKV}" stroke-width="4"`)}
        ${rc(-62, -272, 124, 80, '#0f2236', 24)}${hi(-56, -268, 50, 6, 0.3)}
        <g class="zpeye" data-i="${o.i + 5}">${rc(-40, -254, 22, 30, '#7fe8ff', 10)}${rc(18, -254, 22, 30, '#7fe8ff', 10)}<circle cx="-33" cy="-246" r="4" fill="#fff"/><circle cx="25" cy="-246" r="4" fill="#fff"/></g>
        <path d="M-24 -214 Q0 -198 24 -214" fill="none" stroke="#7fe8ff" stroke-width="5" stroke-linecap="round"/><ellipse cx="-46" cy="-214" rx="9" ry="5" fill="#ff7eb6" opacity=".6"/><ellipse cx="46" cy="-214" rx="9" ry="5" fill="#ff7eb6" opacity=".6"/></g></g>`; };
  const tiles = (y0, rows, cols, c1, c2, vx) => { let o = ''; for (let r = 0; r < rows; r++) { const ya = y0 + Math.pow(r / rows, 1.6) * (1080 - y0), yb = y0 + Math.pow((r + 1) / rows, 1.6) * (1080 - y0);
      const wa = 1920 * (1 + r * 0.22), wb = 1920 * (1 + (r + 1) * 0.22);
      for (let k = 0; k < cols; k++) { const xa1 = vx - wa / 2 + wa * k / cols, xa2 = vx - wa / 2 + wa * (k + 1) / cols, xb1 = vx - wb / 2 + wb * k / cols, xb2 = vx - wb / 2 + wb * (k + 1) / cols;
        o += `<polygon points="${xa1.toFixed(0)},${ya.toFixed(0)} ${xa2.toFixed(0)},${ya.toFixed(0)} ${xb2.toFixed(0)},${yb.toFixed(0)} ${xb1.toFixed(0)},${yb.toFixed(0)}" fill="${(r + k) % 2 ? c1 : c2}"/>`; } } return o; };
  const bricks = (x0, y0, w, h, c, seed) => { let o = rc(x0, y0, w, h, dk(c, 0.3)); for (let r = 0; r * 34 < h; r++) for (let k = -1; k * 92 < w; k++) { const x = x0 + k * 92 + (r % 2) * 46, bw = 84;
      if (x + bw < x0 || x > x0 + w) continue; const cc = hash(seed + r * 31 + k) > 0.8 ? lt(c, 0.12) : hash(seed + r * 17 + k * 3) > 0.85 ? dk(c, 0.12) : c;
      o += rc(Math.max(x0, x), y0 + r * 34 + 2, Math.min(bw, x0 + w - x, x + bw - x0), 30, cc, 3) + (hash(seed + r + k * 7) > 0.6 ? hi(Math.max(x0, x) + 6, y0 + r * 34 + 6, 30, 4, 0.12) : ''); } return o; };
  const pend = (px, py, a, i, inner) => `<g class="zpend" data-px="${px}" data-py="${py}" data-a="${a}" data-i="${i}">${inner}</g>`;
  const cagedLamp = (b, x, y, len, c, i) => glow(b, x, y + len + 30, 150, c, 0.45) + pend(x, 0, 3, i, `<line x1="${x}" y1="0" x2="${x}" y2="${y + len}" stroke="#20242e" stroke-width="4"/>` +
    `<path d="M${x - 34} ${y + len + 40} Q${x} ${y + len - 10} ${x + 34} ${y + len + 40} Z" fill="#2b3142" stroke="${INKV}" stroke-width="3"/><circle cx="${x}" cy="${y + len + 44}" r="16" fill="${c}"/>` +
    [-20, 0, 20].map(d => `<line x1="${x + d}" y1="${y + len + 30}" x2="${x + d * 1.2}" y2="${y + len + 64}" stroke="#20242e" stroke-width="3"/>`).join(''));
  const gauge = (x, y, r, c, i) => `<g transform="translate(${x},${y})"><circle r="${r + 6}" fill="#c9a15a" stroke="${INKV}" stroke-width="3"/><circle r="${r}" fill="#fffaf0"/>` +
    Array.from({ length: 9 }, (_, k) => `<rect x="-1.5" y="${-r + 4}" width="3" height="${k % 2 ? 6 : 11}" fill="${k > 6 ? '#ff3b3b' : '#2b2b3a'}" transform="rotate(${-120 + k * 30})"/>`).join('') +
    `<path d="M${-r * 0.7} ${r * 0.1} A${r * 0.72} ${r * 0.72} 0 0 1 ${r * 0.7} ${r * 0.1}" fill="none" stroke="${c}" stroke-width="5" opacity=".6"/>` +
    `<g class="zgauge" data-i="${i}"><path d="M-3 0 L0 ${-r * 0.82} L3 0 Z" fill="#ff3b3b"/></g><circle r="5" fill="#2b2b3a"/></g>`;
  const valve = (x, y, r, c, sp) => `<g transform="translate(${x},${y})"><g class="zspin" data-sp="${sp}"><circle r="${r}" fill="none" stroke="${c}" stroke-width="8"/>${[0, 60, 120].map(a => `<rect x="-3" y="${-r}" width="6" height="${r * 2}" fill="${c}" transform="rotate(${a})"/>`).join('')}</g><circle r="${r * 0.28}" fill="${dk(c, 0.3)}"/></g>`;
  const pipe = (pts, c, w) => `<path d="${pts}" fill="none" stroke="${dk(c, 0.45)}" stroke-width="${w + 8}" stroke-linejoin="round"/><path d="${pts}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/><path d="${pts}" fill="none" stroke="#fff" stroke-width="${Math.max(2, w * 0.16)}" opacity=".22" transform="translate(0,${-w * 0.22})"/>`;
  const suitcase = (x, y, c, s) => `<g transform="translate(${x},${y}) scale(${s || 1})"><path d="M-14 -96 V-130 H14 V-96" fill="none" stroke="#2b2b3a" stroke-width="6"/>${rc(-34, -100, 68, 92, c, 12, `stroke="${dk(c, 0.35)}" stroke-width="3"`)}${rc(-34, -60, 68, 8, dk(c, 0.2))}${hi(-26, -92, 14, 50, 0.3, 6)}<circle cx="-20" cy="-4" r="7" fill="#2b2b3a"/><circle cx="20" cy="-4" r="7" fill="#2b2b3a"/></g>`;
  const cat = (x, y, s, c, i) => `<g transform="translate(${x},${y}) scale(${s})"><g class="zidle" data-i="${i}" style="transform-origin:0px 0px">` +
    pend(56, -18, 14, i, `<path d="M56 -18 Q110 -30 104 -70" fill="none" stroke="${INKV}" stroke-width="16" stroke-linecap="round"/><path d="M56 -18 Q110 -30 104 -70" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`) +
    `<ellipse cx="0" cy="-30" rx="70" ry="34" fill="${c}" stroke="${INKV}" stroke-width="4"/><ellipse cx="-6" cy="-40" rx="40" ry="12" fill="#fff" opacity=".15"/>` +
    `<circle cx="-58" cy="-46" r="30" fill="${c}" stroke="${INKV}" stroke-width="4"/><path d="M-80 -66 L-84 -92 L-64 -74 Z M-50 -72 L-40 -96 L-34 -70 Z" fill="${c}" stroke="${INKV}" stroke-width="4" stroke-linejoin="round"/>` +
    `<path d="M-74 -46 q6 4 12 0 M-54 -46 q6 4 12 0" fill="none" stroke="${INKV}" stroke-width="3" stroke-linecap="round"/><path d="M-62 -36 l4 3 l4 -3" fill="none" stroke="${INKV}" stroke-width="2.5"/></g></g>`;
  const pennant = (x, y, w, h, c, t, i) => pend(x + w / 2, y, 2.5, i, `<line x1="${x + w / 2}" y1="${y - 40}" x2="${x + w / 2}" y2="${y}" stroke="#7a5a2a" stroke-width="4"/>${rc(x, y, w, h, c, 4)}<path d="M${x} ${y + h} L${x + w / 2} ${y + h + 50} L${x + w} ${y + h} Z" fill="${c}"/>${rc(x, y, w, 10, dk(c, 0.2))}${t ? `<text x="${x + w / 2}" y="${y + h * 0.58}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="${Math.min(30, w / 6)}" fill="#fff8e6">${t}</text>` : ''}${hi(x + 8, y + 16, 8, h * 0.6, 0.2, 4)}`);

  Object.assign(SETSDEF, {
    /* a cosy night study: indigo walls, amber lamp, books to the ceiling, a cat on the rug */
    study() {
      const b = B(), f = B(), fl = 800;
      const back = `
        <rect width="1920" height="${fl}" fill="${b.lg([[0, '#272463'], [1, '#3c3592']])}"/>
        ${Array.from({ length: 14 }, (_, r) => Array.from({ length: 22 }, (_, k) => `<path d="M${k * 90 + (r % 2) * 45} ${r * 44 + 20} l10 12 l-10 12 l-10 -12 Z" fill="#fff" opacity=".05"/>`).join('')).join('')}
        ${rc(0, 560, 1920, fl - 560, '#5a2f3e')}${Array.from({ length: 10 }, (_, i) => rc(20 + i * 192, 586, 168, 190, '#64364a', 8) + rc(32 + i * 192, 598, 144, 166, '#6e3c52', 6) + hi(40 + i * 192, 604, 60, 5, 0.12)).join('')}
        ${rc(0, 548, 1920, 16, '#c99a5a')}${rc(0, 562, 1920, 4, '#8a5a3c')}
        ${rc(100, 90, 460, 470, '#3a2440', 230)}<rect x="122" y="112" width="416" height="448" rx="208" fill="${b.lg([[0, '#0d1238'], [1, '#2e2a7a']])}"/>
        ${starsV(46, 5, 400, 230, 130, 120)}<circle cx="430" cy="200" r="46" fill="#fff6c8"/><circle cx="414" cy="190" r="46" fill="#1a1f52" opacity=".0"/>${glow(b, 430, 200, 140, '#fff6c8', 0.35)}<circle cx="446" cy="214" r="9" fill="#e8dcae"/><circle cx="420" cy="182" r="6" fill="#e8dcae"/>
        ${[[0.25, 0.25], [0.7, 0.4]].map(([a, c2], i) => `<g class="zwcl" data-sp="${4 + i * 3}"><ellipse cx="${122 + 416 * a}" cy="${112 + 448 * c2}" rx="60" ry="14" fill="#8f8ad8" opacity=".55"/></g>`).join('')}
        ${Array.from({ length: 16 }, (_, i) => { const x = 130 + i * 26, h = 80 + hash(i + 3) * 150; return rc(x, 560 - h, 24, h, '#141842') + Array.from({ length: Math.floor(h / 26) }, (_, k) => hash(i * 9 + k) > 0.55 ? `<rect class="${hash(i + k) > 0.8 ? 'zbl' : ''}" x="${x + 6}" y="${560 - h + 10 + k * 26}" width="12" height="10" fill="#ffd36b" opacity=".85"/>` : '').join(''); }).join('')}
        ${rc(318, 112, 14, 448, '#3a2440')}${rc(122, 330, 416, 14, '#3a2440')}
        <path d="M70 70 Q150 300 110 600 H40 V70 Z" fill="#c2304a"/><path d="M70 70 Q130 300 90 600" fill="none" stroke="#8a1f34" stroke-width="12" opacity=".6"/><path d="M590 70 Q510 300 550 600 H620 V70 Z" fill="#c2304a"/><path d="M590 70 Q530 300 570 600" fill="none" stroke="#8a1f34" stroke-width="12" opacity=".6"/>
        ${rc(30, 60, 620, 14, '#c99a5a', 7)}<circle cx="96" cy="360" r="14" fill="#f2c94c"/><circle cx="564" cy="360" r="14" fill="#f2c94c"/>
        ${frameArt(b, 720, 150, 190, 140, '#c99a5a', 'sunset')}${frameArt(b, 960, 210, 120, 160, '#8a5a3c')}${clockW(1150, 180, 52, '#c2304a')}
        ${rc(1240, 60, 680, 740, '#4a2a22')}${rc(1256, 70, 648, 720, '#2e1a16')}
        ${[200, 330, 460, 590, 720].map((y, r) => rc(1250, y, 660, 18, '#6b3f2a', 3) + hi(1258, y + 3, 300, 4, 0.18) + booksV(1268, y, r === 2 ? 330 : 620, 90 + r * 13, ['#e85d4a', '#f2a93b', '#3f8fd6', '#5cbf7a', '#8e6bd6', '#f2d24b', '#e8e2d0', '#2fb5ff', '#ff7eb6'])).join('')}
        ${globe(1760, 440, 0.9)}${jar(1640, 450, '#ff7eb6')}${jar(1690, 452, '#7fe8da', 0.8)}${trophy(1850, 300, 0.8)}${orrery(1800, 640, 0.6)}${plantV(1880, 200, 0.5, '#c2304a', 'snake')}
        ${rc(0, fl, 1920, 1080 - fl, b.lg([[0, '#5a3426'], [1, '#3e2219']]))}${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 170 - 40}" y1="${fl}" x2="${i * 230 - 400}" y2="1080" stroke="#2e1810" stroke-width="3" opacity=".6"/>`).join('')}
        <ellipse cx="960" cy="950" rx="620" ry="100" fill="#8e2f4a"/><ellipse cx="960" cy="950" rx="540" ry="82" fill="none" stroke="#f2c94c" stroke-width="6" stroke-dasharray="18 12"/><ellipse cx="960" cy="950" rx="440" ry="62" fill="#a83a58"/><ellipse cx="960" cy="950" rx="300" ry="40" fill="none" stroke="#ffd9a0" stroke-width="4"/>
        ${glow(b, 1150, 520, 380, '#ffcf7a', 0.55)}
        <g transform="translate(1150,800)"><rect x="-6" y="-330" width="12" height="330" fill="#2b2b3a"/><ellipse cx="0" cy="-2" rx="50" ry="10" fill="#2b2b3a"/><path d="M-70 -330 L-44 -420 H44 L70 -330 Z" fill="#f2c94c" stroke="#a87a24" stroke-width="4"/><path d="M-44 -420 H44 L50 -400 H-50 Z" fill="#fff" opacity=".25"/></g>
        ${beam(b, '1080,470 1220,470 1420,800 880,800', '#ffd99a', 0.22)}${motes(26, 900, 480, 500, 320, 31, '#ffe9b8')}
        <g transform="translate(1320,800)">${rc(-90, -150, 180, 16, '#8a5a3c', 4)}${rc(-80, -134, 14, 134, '#6b3f2a')}${rc(66, -134, 14, 134, '#6b3f2a')}${mug(-50, -150, '#2fb5ff', true)}${booksV(-20, -150, 90, 500)}
          <g transform="translate(0,-210)"><g class="zspin" data-sp="90"><circle r="44" fill="#1d1d24"/><circle r="30" fill="none" stroke="#33333d" stroke-width="2"/><circle r="20" fill="none" stroke="#33333d" stroke-width="2"/><circle r="12" fill="#c2304a"/><rect x="-2" y="-40" width="4" height="10" fill="#fff" opacity=".5"/></g></g></g>`;
      const front = `
        ${cat(1500, 960, 0.9, '#f2a93b', 3)}
        <g transform="translate(260,1080)">${rc(-260, -300, 420, 300, '#1fa39a', 60, `stroke="${INKV}" stroke-width="5"`)}${rc(-230, -240, 360, 120, '#24b8ae', 40)}${hi(-220, -280, 200, 12, 0.25)}${rc(-290, -220, 80, 220, '#178a82', 36, `stroke="${INKV}" stroke-width="5"`)}${rc(130, -220, 80, 220, '#178a82', 36, `stroke="${INKV}" stroke-width="5"`)}</g>
        ${plantV(1840, 1090, 1.6, '#c99a5a')}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { window: [122, 112, 416, 448], shelf: [1256, 70, 648, 720] } };
    },

    /* a grand museum hall: cream marble, red banners, gold frames, a chatbot in a glass case behind velvet ropes */
    museum() {
      const b = B(), f = B(), fl = 760;
      const back = `
        <rect width="1920" height="${fl}" fill="${b.lg([[0, '#fbeed6'], [1, '#ecd6b0']])}"/>
        ${rc(0, 0, 1920, 120, '#e2c590')}${Array.from({ length: 24 }, (_, i) => rc(i * 80 + 6, 96, 68, 24, '#d4b070', 4)).join('')}${rc(0, 118, 1920, 10, '#b08840')}
        <path d="M560 0 Q960 -40 1360 0 V60 H560 Z" fill="#cfe9ff"/>${beam(b, '600,0 1320,0 1460,760 460,760', '#ffffff', 0.32)}${motes(40, 520, 120, 880, 620, 51, '#fff8e0')}
        ${[140, 470, 1450, 1780].map((x, i) => `<g>${rc(x - 50, 128, 100, 26, '#e8d2a8')}${rc(x - 40, 154, 80, fl - 200, '#f6e8cc')}${Array.from({ length: 5 }, (_, k) => rc(x - 32 + k * 15, 160, 6, fl - 214, '#e2cca4', 3)).join('')}${rc(x - 56, fl - 50, 112, 50, '#e8d2a8')}${hi(x - 36, 170, 6, fl - 240, 0.35, 3)}</g>`).join('')}
        ${pennant(250, 170, 130, 300, '#c2304a', 'AI', 1)}${pennant(1540, 170, 130, 300, '#c2304a', 'BOTS', 2)}
        ${[[640, 210, 'LAPTOP', '#3f8fd6'], [960, 170, 'INBOX', '#ffb020'], [1280, 210, 'CARD', '#3ccf7e']].map(([x, y, t, c], i) => `
          ${glow(b, x, y + 120, 200, '#fff3c4', 0.5)}${beam(b, `${x - 30},130 ${x + 30},130 ${x + 150},${y + 300} ${x - 150},${y + 300}`, '#fff6d8', 0.18)}
          ${rc(x - 130, y, 260, 230, '#c9a24a', 6, `stroke="#8a6a24" stroke-width="4"`)}${rc(x - 116, y + 14, 232, 202, '#b08a34', 2)}${rc(x - 104, y + 26, 208, 178, lt(c, 0.55))}
          ${i === 0 ? `${rc(x - 60, y + 70, 120, 74, '#2b3142', 6)}${rc(x - 52, y + 78, 104, 58, c)}${rc(x - 74, y + 144, 148, 12, '#8a93a8', 4)}` : i === 1 ? `${rc(x - 64, y + 70, 128, 86, '#fffaf0', 6, `stroke="${dk(c, 0.3)}" stroke-width="4"`)}<path d="M${x - 64} ${y + 72} L${x} ${y + 120} L${x + 64} ${y + 72}" fill="none" stroke="${dk(c, 0.3)}" stroke-width="4"/><circle cx="${x + 56}" cy="${y + 72}" r="16" fill="#ff3b3b"/><text x="${x + 56}" y="${y + 78}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="16" fill="#fff">9</text>` : `${rc(x - 74, y + 66, 148, 94, c, 12)}${rc(x - 74, y + 84, 148, 18, '#1d2b24')}${rc(x - 58, y + 116, 30, 22, '#f2c94c', 4)}${rc(x - 18, y + 132, 80, 8, '#fff', 4, 'opacity=".7"')}`}
          ${rc(x - 70, y + 248, 140, 34, '#3b2a1c', 4)}<text x="${x}" y="${y + 271}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="18" fill="#f2c94c">${t}</text>`).join('')}
        <text x="960" y="80" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="40" letter-spacing="8" fill="#8a6a24">MUSEUM OF THINGS IT CAN'T TOUCH</text>
        ${tiles(fl, 7, 14, '#f4e6cc', '#c9a87a', 960)}
        <ellipse cx="960" cy="${fl + 160}" rx="420" ry="60" fill="#c2304a" opacity=".9"/><ellipse cx="960" cy="${fl + 160}" rx="380" ry="48" fill="none" stroke="#f2c94c" stroke-width="5"/>
        ${shadow(b, 960, fl + 150, 260, 30, 0.35)}
        <g transform="translate(960,${fl + 150})">${rc(-150, -150, 300, 150, '#f6e8cc', 6, `stroke="#c9a87a" stroke-width="4"`)}${rc(-170, -170, 340, 26, '#e8d2a8', 6)}${rc(-130, -120, 260, 8, '#e2cca4')}${rc(-130, -60, 260, 8, '#e2cca4')}${hi(-140, -164, 160, 8, 0.4)}</g>
        ${robot({ x: 960, y: fl - 20, s: 0.95, c: '#4DA3FF', i: 2 })}
        <g transform="translate(960,${fl - 20})">${rc(-190, -420, 380, 400, '#bfeaff', 10, 'opacity=".22"')}${rc(-190, -420, 380, 400, 'none', 10, `stroke="#e8f8ff" stroke-width="6"`)}<path d="M-150 -400 L-60 -400 L-170 -120 Z" fill="#fff" opacity=".28"/><path d="M110 -400 L150 -400 L60 -180 Z" fill="#fff" opacity=".2"/>${rc(-200, -436, 400, 22, '#c9a24a', 6)}</g>
        ${glow(b, 960, 520, 300, '#fff6d8', 0.35)}`;
      const front = `
        ${[[420, 990], [760, 1040], [1160, 1040], [1500, 990]].map(([x, y]) => `<g transform="translate(${x},${y})"><ellipse cx="0" cy="0" rx="46" ry="12" fill="#000" opacity=".25"/>${rc(-10, -180, 20, 180, '#d4a23a', 6)}${rc(-30, -14, 60, 14, '#b08430', 6)}<circle cx="0" cy="-190" r="18" fill="#f2c94c" stroke="#8a6a24" stroke-width="3"/>${hi(-6, -176, 5, 150, 0.4, 2)}</g>`).join('')}
        ${[[420, 830, 760, 880], [760, 880, 1160, 880], [1160, 880, 1500, 830]].map(([x1, y1, x2, y2], i) => pend((x1 + x2) / 2, y1, 1.5, 7 + i, `<path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 70} ${x2} ${y2}" fill="none" stroke="#6e1020" stroke-width="22" stroke-linecap="round"/><path d="M${x1} ${y1} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 70} ${x2} ${y2}" fill="none" stroke="#c2304a" stroke-width="14" stroke-linecap="round"/><path d="M${x1} ${y1 - 3} Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 64} ${x2} ${y2 - 3}" fill="none" stroke="#ff7b8e" stroke-width="4" opacity=".6"/>`)).join('')}
        <g transform="translate(1330,930) rotate(-3)">${rc(-8, -120, 16, 120, '#3b2a1c')}${rc(-110, -230, 220, 120, '#fffaf0', 10, `stroke="#c2304a" stroke-width="8"`)}<text x="0" y="-178" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="30" fill="#c2304a">DO NOT</text><text x="0" y="-140" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="30" fill="#c2304a">TOUCH</text></g>
        ${plantV(80, 1090, 1.4, '#c9a24a')}${plantV(1860, 1090, 1.4, '#c9a24a')}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { case: [770, 320, 380, 400], frames: [[510, 210, 260, 230], [830, 170, 260, 230], [1150, 210, 260, 230]] } };
    },

    /* a sunny loft: huge grid windows, exposed brick, hanging plants, kitchen island, a dog on its bed */
    loft() {
      const b = B(), f = B(), fl = 790;
      const back = `
        <rect width="1920" height="${fl}" fill="#f4ead8"/>
        ${bricks(1340, 0, 580, fl, '#d9744a', 7)}
        ${rc(60, 60, 1220, 560, '#2b3142', 6)}<rect x="76" y="76" width="1188" height="528" fill="${b.lg([[0, '#ffd0a0'], [0.6, '#ffe8b8'], [1, '#bfe8ff']])}"/>
        ${glow(b, 420, 440, 260, '#fff3b0', 0.9)}<circle cx="420" cy="440" r="70" fill="#fff6c8"/>
        ${[[0.15, 0.2], [0.55, 0.14], [0.85, 0.3]].map(([a, c2], i) => `<g class="zwcl" data-sp="${5 + i * 3}"><ellipse cx="${76 + 1188 * a}" cy="${76 + 528 * c2}" rx="70" ry="18" fill="#fff"/><ellipse cx="${76 + 1188 * a + 40}" cy="${76 + 528 * c2 - 14}" rx="40" ry="20" fill="#fff"/></g>`).join('')}
        ${Array.from({ length: 22 }, (_, i) => { const x = 76 + i * 54, h = 90 + hash(i + 40) * 200, c = ['#8fb3d9', '#a6c4e0', '#7d9fc8'][i % 3]; return rc(x, 604 - h, 50, h, c) + Array.from({ length: Math.floor(h / 30) }, (_, k) => `<rect x="${x + 10}" y="${604 - h + 12 + k * 30}" width="30" height="12" fill="#fff" opacity="${hash(i * 5 + k) > 0.5 ? 0.6 : 0.25}"/>`).join(''); }).join('')}
        ${Array.from({ length: 6 }, (_, i) => rc(76 + i * 198, 76, 10, 528, '#2b3142')).join('')}${[252, 428].map(y => rc(76, y, 1188, 10, '#2b3142')).join('')}
        <path class="zbird" d="M300 200 q10 -10 20 0 q10 -10 20 0" fill="none" stroke="#2b3142" stroke-width="4"/><path class="zbird" d="M200 240 q8 -8 16 0 q8 -8 16 0" fill="none" stroke="#2b3142" stroke-width="3"/>
        ${beam(b, '200,604 700,604 1100,1080 300,1080', '#fff3c4', 0.25)}${beam(b, '760,604 1100,604 1500,1080 1000,1080', '#fff3c4', 0.2)}${motes(40, 200, 300, 1200, 700, 71, '#fff8e0')}
        ${[260, 640, 1020].map((x, i) => pend(x, 0, 3, 10 + i, `<line x1="${x}" y1="0" x2="${x}" y2="120" stroke="#8a5a3c" stroke-width="3"/><path d="M${x - 40} 120 L${x} 190 L${x + 40} 120" fill="none" stroke="#e8d2a8" stroke-width="4"/>${plantV(x, 210, 0.55, ['#ff7eb6', '#2fb5ff', '#ffb020'][i])}`)).join('')}
        ${stringLights(1360, 1900, 40, 30, 9)}
        ${rc(1400, 120, 220, 150, '#ffffff', 4, `stroke="#2b3142" stroke-width="6"`)}${rc(1414, 134, 192, 122, '#ffd84a')}<text x="1510" y="208" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="34" fill="#2b3142">GOOD</text><text x="1510" y="240" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="22" fill="#2b3142">MORNING</text>
        <g transform="translate(1720,300)"><circle r="70" fill="none" stroke="#2b3142" stroke-width="8"/><circle cx="160" r="70" fill="none" stroke="#2b3142" stroke-width="8"/><g class="zspin" data-sp="40">${[0, 30, 60, 90, 120, 150].map(a => `<line x1="-66" y1="0" x2="66" y2="0" stroke="#8a93a8" stroke-width="2" transform="rotate(${a})"/>`).join('')}</g><path d="M0 0 L60 -70 H120 L160 0 M60 -70 L80 0 L0 0" fill="none" stroke="#ff5d5d" stroke-width="10" stroke-linejoin="round"/><path d="M50 -84 H80 M120 -70 l10 -24" stroke="#2b3142" stroke-width="8" stroke-linecap="round"/></g>
        ${rc(0, fl, 1920, 1080 - fl, b.lg([[0, '#e8b47a'], [1, '#c98a52']]))}${Array.from({ length: 16 }, (_, i) => `<line x1="${i * 130}" y1="${fl}" x2="${i * 200 - 600}" y2="1080" stroke="#b27440" stroke-width="3" opacity=".55"/>`).join('')}
        <ellipse cx="700" cy="930" rx="560" ry="90" fill="#2fb5a8"/><ellipse cx="700" cy="930" rx="500" ry="74" fill="none" stroke="#fff3d6" stroke-width="6" stroke-dasharray="30 14"/>
        <g transform="translate(350,800)">${rc(-260, -190, 520, 120, '#ff6b5a', 40, `stroke="${INKV}" stroke-width="4"`)}${rc(-280, -110, 560, 110, '#e8574a', 30, `stroke="${INKV}" stroke-width="4"`)}${[-170, 0, 170].map((x, i) => rc(x - 70, -176, 140, 90, ['#ffd84a', '#2fb5ff', '#fff3d6'][i], 24, `stroke="${INKV}" stroke-width="3"`)).join('')}${hi(-240, -180, 200, 10, 0.3)}</g>
        <g transform="translate(700,880)">${rc(-140, -60, 280, 24, '#8a5a3c', 8)}${rc(-120, -36, 16, 70, '#6b3f2a')}${rc(104, -36, 16, 70, '#6b3f2a')}${mug(-80, -60, '#ff7eb6', true)}${booksV(-30, -60, 70, 300)}<g transform="translate(80,-60)"><circle cx="0" cy="-22" r="24" fill="#ffb020"/><circle cx="-18" cy="-14" r="16" fill="#3ccf7e"/><circle cx="16" cy="-12" r="14" fill="#ff5d5d"/><ellipse cx="0" cy="-4" rx="40" ry="10" fill="#e8d2a8"/></g></g>
        <g transform="translate(1600,800)">${rc(-260, -230, 520, 40, '#fffaf0', 10, `stroke="#c9b8a0" stroke-width="3"`)}${rc(-240, -190, 480, 190, '#2fb5a8', 8)}${[-180, -60, 60, 180].map(x => rc(x - 50, -170, 100, 150, '#29a094', 8) + rc(x - 10, -100, 20, 6, '#1d6e66', 3)).join('')}
          <g transform="translate(-150,-230)">${rc(-40, -110, 80, 110, '#2b3142', 12)}${rc(-28, -96, 56, 30, '#4a5368', 6)}${rc(-12, -40, 24, 30, '#c9a15a', 4)}<path class="zsteam" data-i="4" d="M-4 -120 Q-12 -136 -4 -150 Q4 -164 -4 -178" fill="none" stroke="#fff" stroke-width="5" opacity=".55" stroke-linecap="round"/></g>
          ${mug(0, -230, '#ffd84a')}${mug(60, -230, '#2fb5ff')}<g transform="translate(170,-230)">${rc(-50, -16, 100, 16, '#8a5a3c', 4)}${rc(-40, -26, 80, 10, '#d9a066', 3)}</g></g>
        ${[1440, 1600, 1760].map(x => `<g transform="translate(${x},1000)">${rc(-40, -160, 80, 20, '#ffd84a', 10)}<path d="M-30 -140 L-40 0 M30 -140 L40 0 M-34 -70 H34" stroke="#2b3142" stroke-width="6"/></g>`).join('')}
        <g transform="translate(1110,800)"><ellipse cx="0" cy="-10" rx="110" ry="30" fill="#9b6bff" stroke="${INKV}" stroke-width="4"/><g class="zidle" data-i="9" style="transform-origin:0px -20px">
          ${pend(60, -40, 18, 5, `<path d="M60 -40 Q100 -60 110 -100" fill="none" stroke="${INKV}" stroke-width="16" stroke-linecap="round"/><path d="M60 -40 Q100 -60 110 -100" fill="none" stroke="#e0a060" stroke-width="10" stroke-linecap="round"/>`)}
          <ellipse cx="0" cy="-40" rx="70" ry="30" fill="#e0a060" stroke="${INKV}" stroke-width="4"/><circle cx="-62" cy="-56" r="28" fill="#e0a060" stroke="${INKV}" stroke-width="4"/><ellipse cx="-80" cy="-40" rx="12" ry="22" fill="#a86a30" stroke="${INKV}" stroke-width="3"/><circle cx="-88" cy="-54" r="6" fill="${INKV}"/><path d="M-72 -62 q4 4 8 0" fill="none" stroke="${INKV}" stroke-width="3"/></g></g>`;
      const front = `
        ${plantV(1860, 1095, 1.7, '#ffd84a')}<g transform="translate(60,1080)">${rc(-80, -260, 160, 260, '#2fb5a8', 20)}${rc(-60, -240, 120, 60, '#fff3d6', 10)}</g>
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { window: [76, 76, 1188, 528], island: [1340, 570, 520, 230] } };
    },

    /* an airport terminal: glass wall onto the runway, split-flap departures board, kiosks, travellers */
    airport() {
      const b = B(), f = B(), fl = 780;
      const dests = [['LISBON', 'A4', 'BOARDING'], ['TOKYO', 'B12', 'DELAYED'], ['NAIROBI', 'A9', 'ON TIME'], ['OSLO', 'C2', 'ON TIME'], ['LIMA', 'B3', 'GATE OPEN'], ['MUMBAI', 'A1', 'BOOKED?'], ['DENVER', 'C7', 'ON TIME']];
      const back = `
        <rect width="1920" height="${fl}" fill="${b.lg([[0, '#3aa0ff'], [0.7, '#9fd8ff'], [1, '#e8f6ff']])}"/>
        ${[[300, 160], [900, 120], [1500, 190], [1200, 260]].map(([x, y], i) => `<g class="zcloud" data-sp="${10 + i * 4}"><ellipse cx="${x}" cy="${y}" rx="110" ry="26" fill="#fff"/><ellipse cx="${x + 50}" cy="${y - 20}" rx="60" ry="30" fill="#fff"/><ellipse cx="${x - 40}" cy="${y - 10}" rx="50" ry="22" fill="#fff"/></g>`).join('')}
        <path d="M0 560 Q300 520 600 550 T1200 540 T1920 550 V640 H0 Z" fill="#7fbf8f"/><path d="M0 590 Q400 560 900 590 T1920 585 V640 H0 Z" fill="#5fa874"/>
        ${rc(0, 600, 1920, 60, '#5a6170')}${Array.from({ length: 24 }, (_, i) => rc(i * 90, 626, 50, 6, '#fff', 2)).join('')}
        <g transform="translate(1640,600)">${rc(-24, -260, 48, 260, '#e8ecf4', 4, `stroke="#8a93a8" stroke-width="3"`)}<path d="M-70 -260 H70 L50 -320 H-50 Z" fill="#2fb5ff" stroke="#1d6ea8" stroke-width="3"/>${rc(-50, -318, 100, 40, '#bfeaff', 4, 'opacity=".8"')}<circle class="zbl" cx="0" cy="-334" r="8" fill="#ff3b3b"/></g>
        <g transform="translate(420,600)"><path d="M-200 -30 Q-100 -60 160 -50 Q210 -48 220 -30 Q200 -14 160 -12 H-190 Z" fill="#f4f6fa" stroke="#8a93a8" stroke-width="3"/><path d="M-150 -40 L-200 -110 H-170 L-110 -44 Z" fill="#ff7a45"/><path d="M-20 -40 L-90 0 H-50 L20 -30 Z" fill="#d8dde8"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${-120 + i * 26}" cy="-38" r="5" fill="#3a8fd6"/>`).join('')}</g>
        ${Array.from({ length: 9 }, (_, i) => rc(i * 240 - 12, 0, 24, fl, '#dfe6f0') + rc(i * 240 - 4, 0, 6, fl, '#fff', 0, 'opacity=".6"')).join('')}${[300, 520].map(y => rc(0, y, 1920, 12, '#dfe6f0')).join('')}
        ${Array.from({ length: 6 }, (_, i) => `<path d="M${i * 380 + 100} 330 L${i * 380 + 300} 520" stroke="#fff" stroke-width="16" opacity=".22"/>`).join('')}
        ${rc(0, 0, 1920, 90, '#e8edf5')}${Array.from({ length: 20 }, (_, i) => `<path d="M${i * 100} 90 L${i * 100 + 50} 20 L${i * 100 + 100} 90" fill="none" stroke="#b8c2d2" stroke-width="5"/>`).join('')}${rc(0, 14, 1920, 10, '#b8c2d2')}${rc(0, 86, 1920, 8, '#9aa6ba')}
        ${glow(b, 960, 330, 420, '#bfeaff', 0.4)}
        <g transform="translate(960,130)">${rc(-520, 0, 1040, 330, '#14182a', 14, `stroke="#2b3142" stroke-width="8"`)}${rc(-500, 14, 1000, 42, '#ffb020', 6)}<text x="-480" y="45" font-family="Geist Mono" font-weight="700" font-size="26" fill="#14182a">DEPARTURES</text><text x="300" y="45" font-family="Geist Mono" font-weight="700" font-size="26" fill="#14182a">GATE</text>
          ${dests.map((d, r) => d.map((txt, k) => { const x = [-490, 170, 290][k], w = [640, 100, 200][k], y = 66 + r * 36; return rc(x, y, w, 30, '#232842', 3) + txt.split('').map((ch, j) => `<rect x="${x + 4 + j * 22}" y="${y + 3}" width="20" height="24" rx="2" fill="#2e3456"/><text class="${hash(r * 31 + j + k * 7) > 0.82 ? 'zflap' : ''}" data-ch="${ch}" x="${x + 14 + j * 22}" y="${y + 23}" text-anchor="middle" font-family="Geist Mono" font-weight="700" font-size="20" fill="${k === 2 ? (txt === 'DELAYED' ? '#ff5d5d' : txt === 'BOOKED?' ? '#ffd84a' : '#5dff8a') : '#f4f6fa'}">${ch === ' ' ? '' : ch}</text>`).join(''); }).join('')).join('')}</g>
        ${[[280, 'GATES A1-A20 →'], [1640, '← BAGGAGE']].map(([x, t]) => `<g transform="translate(${x},140)"><line x1="0" y1="-50" x2="0" y2="0" stroke="#5a6170" stroke-width="4"/>${rc(-150, 0, 300, 56, '#ffd84a', 6, `stroke="#2b3142" stroke-width="4"`)}<text x="0" y="38" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="26" fill="#2b3142">${t}</text></g>`).join('')}
        ${rc(0, fl, 1920, 1080 - fl, b.lg([[0, '#dfe6f0'], [1, '#b8c4d6']]))}${Array.from({ length: 14 }, (_, i) => `<line x1="${i * 150}" y1="${fl}" x2="${i * 260 - 840}" y2="1080" stroke="#a8b4c8" stroke-width="3"/>`).join('')}${[840, 920, 1020].map(y => rc(0, y, 1920, 3, '#a8b4c8')).join('')}
        ${[[200, 500], [1700, 520]].map(([x, w]) => `<polygon points="${x - 60},${fl} ${x + 60},${fl} ${x + 140},1080 ${x - 140},1080" fill="#fff" opacity=".18"/>`).join('')}
        ${[460, 960, 1460].map((x, i) => `<g transform="translate(${x},${fl + 20})">${rc(-70, -250, 140, 250, '#e8edf5', 14, `stroke="#8a93a8" stroke-width="4"`)}${rc(-56, -232, 112, 90, '#14182a', 8)}${rc(-46, -222, 92, 70, ['#2fb5ff', '#3ccf7e', '#ff7eb6'][i])}<rect class="zflk" data-i="${i}" x="-46" y="-222" width="92" height="70" fill="#fff" opacity="0"/>${rc(-36, -210, 50, 8, '#fff', 3, 'opacity=".8"')}${rc(-36, -194, 70, 6, '#fff', 3, 'opacity=".5"')}${rc(-30, -120, 60, 10, '#14182a', 4)}${rc(-50, -90, 100, 40, '#c9d2e0', 6)}${Array.from({ length: 6 }, (_, k) => rc(-42 + (k % 3) * 30, -84 + Math.floor(k / 3) * 18, 24, 12, '#fff', 3)).join('')}<text x="0" y="-262" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="20" fill="#2b3142">CHECK-IN ${i + 1}</text></g>`).join('')}
        ${suitcase(300, fl + 120, '#ff5d5d')}${suitcase(1640, fl + 110, '#9b6bff', 1.1)}${suitcase(1720, fl + 120, '#ffb020', 0.8)}
        ${Array.from({ length: 5 }, (_, i) => `<g transform="translate(${640 + i * 80},${fl + 70})">${rc(-34, -60, 68, 50, '#2fb5ff', 10)}${rc(-36, -16, 72, 14, '#1d6ea8', 4)}${rc(-4, -2, 8, 40, '#5a6170')}</g>`).join('')}`;
      const front = `
        ${[80, 1840].map((x, i) => `<g transform="translate(${x},1090)">${rc(-60, -110, 120, 110, '#c9a15a', 10)}${rc(-60, -110, 120, 20, '#a8803a', 6)}${pend(0, -110, 2, 20 + i, Array.from({ length: 7 }, (_, k) => `<path d="M0 -110 Q${(k - 3) * 40} ${-280 - (k % 2) * 40} ${(k - 3) * 90} ${-220 + Math.abs(k - 3) * 30}" fill="none" stroke="#2f9e57" stroke-width="22" stroke-linecap="round"/><path d="M0 -110 Q${(k - 3) * 40} ${-280 - (k % 2) * 40} ${(k - 3) * 90} ${-220 + Math.abs(k - 3) * 30}" fill="none" stroke="#5fd38a" stroke-width="6" stroke-linecap="round"/>`).join('') + rc(-10, -260, 20, 160, '#8a5a3c', 8))}</g>`).join('')}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { board: [440, 130, 1040, 330], kiosk: [890, 550, 140, 250], runway: [0, 520, 1920, 140] } };
    },

    /* the engine room "under the hood": riveted navy walls, pipes, valves and gauges, a furnace, a giant loop track */
    engineroom() {
      const b = B(), f = B(), fl = 840, cx = 1060, cy = 470, R = 300;
      const back = `
        <rect width="1920" height="1080" fill="${b.lg([[0, '#0e2236'], [1, '#183a52']])}"/>
        ${Array.from({ length: 6 }, (_, r) => Array.from({ length: 10 }, (_, k) => rc(k * 196 + 6, r * 140 + 6, 186, 130, (r + k) % 3 ? '#16314a' : '#1a3852', 6) +
          [[14, 14], [172, 14], [14, 116], [172, 116]].map(([dx, dy]) => `<circle cx="${k * 196 + 6 + dx}" cy="${r * 140 + 6 + dy}" r="4" fill="#2a5470"/>`).join('')).join('')).join('')}
        ${pipe('M0 120 H700 Q740 120 740 160 V260', '#ff8a3d', 34)}${pipe('M1920 90 H1500 Q1460 90 1460 130 V300', '#2fb5ff', 30)}${pipe('M0 760 H360 Q400 760 400 720 V400 Q400 360 440 360 H560', '#ffd84a', 26)}${pipe('M1920 720 H1640 Q1600 720 1600 680 V560', '#3ccf7e', 28)}${pipe('M1700 0 V60', '#9b6bff', 40)}${pipe('M220 0 V300 Q220 330 250 330 H320', '#ff7eb6', 22)}
        ${valve(740, 270, 34, '#ff5d5d', 60)}${valve(1460, 310, 30, '#ffd84a', -80)}${valve(560, 360, 26, '#2fb5ff', 120)}${valve(1600, 550, 30, '#ff8a3d', -50)}
        ${gauge(140, 520, 46, '#3ccf7e', 1)}${gauge(1780, 430, 52, '#ff8a3d', 2)}${gauge(1780, 560, 36, '#2fb5ff', 3)}${gauge(300, 180, 34, '#ffd84a', 4)}
        ${[[620, 90], [1360, 60], [1660, 140]].map(([x, y], i) => `<path class="zsteam" data-i="${i + 1}" d="M${x} ${y} Q${x - 10} ${y - 20} ${x} ${y - 40} Q${x + 10} ${y - 60} ${x} ${y - 80}" fill="none" stroke="#e8f4ff" stroke-width="10" opacity=".5" stroke-linecap="round"/>`).join('')}
        ${cagedLamp(b, 520, 0, 70, '#ffd36b', 1)}${cagedLamp(b, 1560, 0, 50, '#ffd36b', 2)}
        ${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 120} ${fl - 30} l60 -30 h60 l-60 30 Z" fill="${i % 2 ? '#1d1d24' : '#ffcf3a'}"/>`).join('')}
        ${glow(b, cx, cy, R + 220, '#2fb5ff', 0.25)}
        <circle cx="${cx}" cy="${cy}" r="${R + 34}" fill="none" stroke="#0a1828" stroke-width="70"/><circle cx="${cx}" cy="${cy}" r="${R + 34}" fill="none" stroke="#2a5470" stroke-width="54"/>
        <circle class="zdash" data-sp="-60" cx="${cx}" cy="${cy}" r="${R + 34}" fill="none" stroke="#7fe8ff" stroke-width="10" stroke-dasharray="26 36" opacity=".7"/>
        ${Array.from({ length: 36 }, (_, i) => { const a = i * Math.PI * 2 / 36; return `<circle cx="${(cx + Math.cos(a) * (R + 66)).toFixed(1)}" cy="${(cy + Math.sin(a) * (R + 66)).toFixed(1)}" r="4" fill="#4a7fa0"/><circle cx="${(cx + Math.cos(a) * (R + 2)).toFixed(1)}" cy="${(cy + Math.sin(a) * (R + 2)).toFixed(1)}" r="4" fill="#4a7fa0"/>`; }).join('')}
        <circle cx="${cx}" cy="${cy}" r="${R - 30}" fill="${b.rg([[0, '#1f4a6a'], [1, '#10273c']])}"/>
        <g transform="translate(${cx},${cy})"><g class="zspin" data-sp="12">${Array.from({ length: 12 }, (_, i) => `<rect x="-10" y="${-R + 50}" width="20" height="44" rx="4" fill="#2a5470" transform="rotate(${i * 30})"/>`).join('')}<circle r="${R - 110}" fill="none" stroke="#2a5470" stroke-width="20"/></g>
          <g class="zspin" data-sp="-30"><circle r="110" fill="#183a52" stroke="#3a6a8a" stroke-width="8"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-12" y="-132" width="24" height="30" rx="4" fill="#3a6a8a" transform="rotate(${i * 45})"/>`).join('')}</g><circle r="54" fill="#ff8a3d"/><circle r="34" fill="#ffd36b"/>${hi(-30, -44, 30, 8, 0.4)}</g>
        ${glow(b, 960, 1000, 520, '#ff8a3d', 0.6)}
        <g transform="translate(960,1080)">${rc(-260, -180, 520, 180, '#2b3142', 20, `stroke="#0a1828" stroke-width="6"`)}<path d="M-200 -30 Q-200 -150 0 -150 Q200 -150 200 -30 Z" fill="#14182a"/><path class="zglow" data-i="3" d="M-170 -30 Q-170 -126 0 -126 Q170 -126 170 -30 Z" fill="${b.rg([[0, '#fff3b0'], [0.5, '#ffb020'], [1, '#ff5a2a']], [0.5, 0.9, 0.7])}"/>${Array.from({ length: 6 }, (_, i) => rc(-150 + i * 60, -150, 12, 130, '#2b3142', 4)).join('')}</g>
        <g transform="translate(1760,760)">${rc(-120, -190, 240, 190, '#22364e', 12, `stroke="#0a1828" stroke-width="5"`)}${Array.from({ length: 12 }, (_, i) => `<circle class="${i % 3 ? 'zbl' : ''}" cx="${-90 + (i % 4) * 60}" cy="${-150 + Math.floor(i / 4) * 44}" r="12" fill="${['#ff5d5d', '#ffd84a', '#3ccf7e', '#2fb5ff'][i % 4]}"/>`).join('')}${rc(-90, -40, 180, 20, '#0a1828', 6)}</g>
        ${rc(0, fl, 1920, 1080 - fl, '#0b1a2a')}${Array.from({ length: 24 }, (_, i) => `<path d="M${i * 80} ${fl} l40 240" stroke="#14304a" stroke-width="4"/>`).join('')}
        ${rc(0, 820, 620, 28, '#5a6478')}${rc(0, 846, 620, 8, '#3b4256')}${Array.from({ length: 16 }, (_, i) => `<line x1="${i * 40}" y1="824" x2="${i * 40 + 20}" y2="846" stroke="#3b4256" stroke-width="3"/>`).join('')}`;
      const front = `
        ${rc(0, 660, 620, 12, '#ffcf3a', 6)}${Array.from({ length: 9 }, (_, i) => rc(i * 76, 660, 10, 170, '#ffcf3a', 4)).join('')}${rc(0, 740, 620, 8, '#d4a020', 4)}
        ${pipe('M1920 980 H1500 Q1460 980 1460 1020 V1080', '#ff5d5d', 40)}${valve(1700, 980, 40, '#ffd84a', 90)}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { loop: [cx, cy, R + 34], stations: [[cx, cy - R - 34], [cx + R + 34, cy], [cx, cy + R + 34], [cx - R - 34, cy]] } };
    }
  });

  /* ---------- global-time animation for every set on the page ---------- */
  function update(t) {
    const g = G0 + t;
    document.querySelectorAll('#zk .zbl, #zflow .zbl').forEach((el, i) => el.setAttribute('opacity', hash(i * 13 + Math.floor(g * 3 + i * 0.37)) > 0.3 ? 1 : 0.25));
    document.querySelectorAll('#zk .zcloud, #zflow .zcloud').forEach(el => { const sp = +el.dataset.sp; el.setAttribute('transform', `translate(${((g * sp) % 2300) - 300},0)`); });
    document.querySelectorAll('.zmote').forEach(el => { const i = +el.dataset.i; el.setAttribute('transform', `translate(${(22 * Math.sin(g * 0.31 + i)).toFixed(1)},${(16 * Math.sin(g * 0.23 + i * 1.7) - 6 * Math.sin(g * 0.11 + i)).toFixed(1)})`); el.setAttribute('opacity', (0.25 + 0.35 * (0.5 + 0.5 * Math.sin(g * 0.9 + i))).toFixed(2)); });
    document.querySelectorAll('.zsteam').forEach(el => { const i = +el.dataset.i, p = ((g * 0.6 + i * 0.37) % 1); el.setAttribute('transform', `translate(${(3 * Math.sin(g * 2 + i)).toFixed(1)},${(-14 * p).toFixed(1)})`); el.setAttribute('opacity', (0.6 * Math.sin(Math.PI * p)).toFixed(2)); });
    document.querySelectorAll('.zhand').forEach(el => el.setAttribute('transform', `rotate(${((g * +el.dataset.sp) % 360).toFixed(1)})`));
    document.querySelectorAll('.zcomet').forEach(el => { const p = (g % 9) / 9; el.setAttribute('transform', `translate(${(-600 + p * 1400).toFixed(0)},${(200 - p * 460).toFixed(0)})`); el.setAttribute('opacity', p < 0.6 ? Math.sin(Math.PI * p / 0.6).toFixed(2) : 0); });
    document.querySelectorAll('.zbub').forEach(el => { const i = +el.dataset.i, p = ((g * 0.7 + i * 0.29) % 1); el.setAttribute('transform', `translate(${(4 * Math.sin(g * 3 + i)).toFixed(1)},${(-40 * p).toFixed(1)})`); el.setAttribute('opacity', (0.8 * (1 - p)).toFixed(2)); });
    document.querySelectorAll('.zarm').forEach(el => { const i = +el.dataset.i; el.setAttribute('transform', `rotate(${(9 * Math.sin(g * 1.1 + i)).toFixed(2)} 0 -60)`); });
    document.querySelectorAll('.zfan').forEach(el => el.setAttribute('transform', `rotate(${((g * 240) % 360).toFixed(1)} 100 -90)`));
    document.querySelectorAll('.zbird').forEach((el, i) => el.setAttribute('transform', `translate(${(((g * 40 + i * 30) % 2400) - 900).toFixed(0)},${(10 * Math.sin(g * 2 + i)).toFixed(1)})`));
    document.querySelectorAll('.zwcl').forEach((el, i) => el.setAttribute('transform', `translate(${(14 * Math.sin(g * 0.035 * +el.dataset.sp + i)).toFixed(1)},${(3 * Math.sin(g * 0.8 + i)).toFixed(1)})`));
    document.querySelectorAll('.zspin').forEach(el => { if (!el.dataset.base) el.dataset.base = el.getAttribute('transform'); el.setAttribute('transform', (el.dataset.base === 'null' ? '' : el.dataset.base) + ` rotate(${((g * +el.dataset.sp) % 360).toFixed(2)})`); });
    document.querySelectorAll('#zk .zsweep').forEach((el, i) => { const cx = +el.dataset.cx; el.setAttribute('transform', `rotate(${(12 * Math.sin(g * 0.6 + i * 2)).toFixed(2)} ${cx} 0)`); });
    /* living sets (2026-11-26): plants sway from the pot, lamp and screen glows breathe, monitors flicker and scan,
       people in sets breathe and shift their weight. Small and slow, all on global time. */
    // v3 loops: swinging / pendulum parts, bobbing heads, gauge needles, marching dashes, split-flap letters, people blink + talk
    document.querySelectorAll('.zpend').forEach(el => { const i = +el.dataset.i, a = +el.dataset.a; el.setAttribute('transform', `rotate(${(a * Math.sin(g * (1.1 + (i % 5) * 0.17) + i * 1.7)).toFixed(2)} ${el.dataset.px} ${el.dataset.py})`); });
    document.querySelectorAll('.zbob').forEach(el => { const i = +el.dataset.i; el.setAttribute('transform', `translate(0,${(5 * Math.sin(g * 2.2 + i)).toFixed(2)}) rotate(${(3 * Math.sin(g * 1.3 + i)).toFixed(2)} 0 -200)`); });
    document.querySelectorAll('.zgauge').forEach(el => { const i = +el.dataset.i; el.setAttribute('transform', `rotate(${(-40 + 50 * Math.sin(g * 0.7 + i) + 6 * Math.sin(g * 9 + i * 3)).toFixed(2)})`); });
    document.querySelectorAll('.zdash').forEach(el => el.setAttribute('stroke-dashoffset', ((g * +el.dataset.sp) % 2000).toFixed(1)));
    const FL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    document.querySelectorAll('.zflap').forEach((el, i) => { const k = Math.floor(g * 10 + i * 3.3), flip = (k % 37) < 4; el.textContent = flip ? FL[Math.floor(hash(k + i) * FL.length)] : el.dataset.ch; });
    document.querySelectorAll('.zpeye').forEach(el => { const i = +el.dataset.i, per = 3.1 + (i % 4) * 0.6, p = ((g + i * 0.77) % per), k = p < 0.14 ? 0.12 : 1, bb = el.getBBox ? el.getBBox() : { y: 0, height: 0 }, cy = bb.y + bb.height / 2;
      el.setAttribute('transform', k === 1 ? '' : `translate(0,${(cy * (1 - k)).toFixed(2)}) scale(1,${k})`); });
    document.querySelectorAll('.zptalk').forEach(el => { const on = (el.dataset.talk || '').split(';').some(r => { const [a, b2] = r.split(',').map(Number); return t >= a && t < b2; });
      el.setAttribute('opacity', on && Math.sin(t * 17) + 0.4 * Math.sin(t * 7) > -0.2 ? 1 : 0); el.setAttribute('ry', on ? (5 + 4 * Math.abs(Math.sin(t * 11))).toFixed(1) : 8); });
    document.querySelectorAll('rect.zroll').forEach(el => { const cx = +el.getAttribute('x') + 3; el.setAttribute('transform', `rotate(${((g * 220) % 360).toFixed(1)} ${cx} 800)`); });
    document.querySelectorAll('.zsway').forEach(el => { const i = +el.dataset.i; el.setAttribute('transform', `rotate(${(2.4 * Math.sin(g * 0.9 + i * 1.3) + 1.1 * Math.sin(g * 2.1 + i)).toFixed(2)} 0 -50)`); });
    document.querySelectorAll('.zglow').forEach(el => { const i = +el.dataset.i; el.setAttribute('opacity', (0.86 + 0.1 * Math.sin(g * 1.3 + i) + 0.04 * Math.sin(g * 7.1 + i * 3)).toFixed(3)); });
    document.querySelectorAll('.zflk').forEach(el => { const i = +el.dataset.i, k = Math.floor(g * 12 + i * 5); el.setAttribute('opacity', hash(k * 1.37 + i) > 0.93 ? 0.16 : 0); });
    document.querySelectorAll('.zscan').forEach(el => { const i = +el.dataset.i; el.setAttribute('transform', `translate(0,${(((g * 0.35 + i * 0.13) % 1) * +el.dataset.h).toFixed(1)})`); });
    document.querySelectorAll('.zidle').forEach(el => { const i = +el.dataset.i, br = 1 + 0.012 * Math.sin(g * 1.8 + i), sw = 1.1 * Math.sin(g * 0.45 + i * 2.3) + 0.5 * Math.sin(g * 1.05 + i);
      el.style.transform = `rotate(${sw.toFixed(2)}deg) scale(1,${br.toFixed(4)})`; });
  }
  /* ---------- light profiles: how each set lights Zeroday (doom.js D.light; FLOW applies them per shot) ----------
     from = direction TO the main light in screen coords, key = rim/edge-light colour, amb = ambient colour he's tinted
     toward (ambK = how much), rim / shade (far-side form shadow) / cast (floor shadow thrown away from the light), 0..1. */
  const LIGHTS = {
    lab:        { from: [-1, -0.25], key: '#7fe8da', amb: '#6d78a8', ambK: 0.18, rim: 0.75, shade: 0.45, cast: 0.7 },   // the holo-screen, screen-left
    classroom:  { from: [-0.8, -0.7], key: '#fff3c4', amb: '#bfe6ee', ambK: 0.14, rim: 0.7, shade: 0.35, cast: 0.8 },  // the window shafts, upper left
    cafe:       { from: [0.6, -0.8], key: '#ffcf7a', amb: '#f0b88a', ambK: 0.22, rim: 0.65, shade: 0.4, cast: 0.75 },   // warm pendants + the window right
    newsroom:   { from: [-0.9, -0.5], key: '#7fe8ff', amb: '#4a6fd8', ambK: 0.26, rim: 0.85, shade: 0.5, cast: 0.6 },   // cyan beam left (pink on the right)
    space:      { from: [0.7, -0.6], key: '#c9b8ff', amb: '#3a2c78', ambK: 0.38, rim: 0.9, shade: 0.6, cast: 0.25 },    // starlight, deep violet ambience
    sciencelab: { from: [-0.2, -1], key: '#d4fbff', amb: '#a8e2cf', ambK: 0.14, rim: 0.6, shade: 0.35, cast: 0.9 },     // overhead lab lights
    rooftop:    { from: [0.9, -0.2], key: '#ffc46a', amb: '#e7889a', ambK: 0.3, rim: 0.95, shade: 0.55, cast: 0.9 },    // low sunset sun, screen right
    boardroom:  { from: [-0.9, -0.6], key: '#ffffff', amb: '#cfd6ea', ambK: 0.12, rim: 0.6, shade: 0.35, cast: 0.8 },   // big window light, upper left
    factory:    { from: [0, -1], key: '#fff0c0', amb: '#8f99b0', ambK: 0.24, rim: 0.55, shade: 0.55, cast: 1 },          // overhead work lamps
    office:     { from: [-0.6, -0.8], key: '#fff6e0', amb: '#a9bccd', ambK: 0.14, rim: 0.5, shade: 0.35, cast: 0.8 },
    servers:    { from: [0.8, -0.4], key: '#7fe8da', amb: '#2a3a68', ambK: 0.32, rim: 0.85, shade: 0.55, cast: 0.5 },
    street:     { from: [0.5, -0.9], key: '#fff6d8', amb: '#b8e0ee', ambK: 0.12, rim: 0.55, shade: 0.35, cast: 0.9 },
    stage:      { from: [0, -1], key: '#ffe9a8', amb: '#5a3d82', ambK: 0.3, rim: 0.85, shade: 0.5, cast: 0.9 },
    home:       { from: [0.7, -0.6], key: '#ffd99a', amb: '#6e6a98', ambK: 0.24, rim: 0.6, shade: 0.45, cast: 0.7 },
    study:      { from: [0.8, -0.4], key: '#ffcf7a', amb: '#5a4aa0', ambK: 0.32, rim: 0.9, shade: 0.55, cast: 0.8 },     // amber floor lamp right, indigo night
    museum:     { from: [0, -1], key: '#fffbe8', amb: '#f0d9b0', ambK: 0.14, rim: 0.7, shade: 0.35, cast: 0.9 },          // skylight straight down
    loft:       { from: [-0.9, -0.45], key: '#fff1b0', amb: '#ffd9a0', ambK: 0.2, rim: 0.85, shade: 0.4, cast: 0.9 },     // big sunny windows, screen-left
    airport:    { from: [0.4, -0.9], key: '#d8f2ff', amb: '#9fc8ea', ambK: 0.16, rim: 0.75, shade: 0.35, cast: 0.7 },     // glass wall daylight
    engineroom: { from: [0.1, 1], key: '#ffb347', amb: '#2a4a6a', ambK: 0.34, rim: 0.95, shade: 0.6, cast: 0.5 }         // furnace glow from below
  };
  /** A flat diagram stage: soft light from above, tinted toward the stage colour. */
  const stageLight = c => ({ from: [-0.3, -1], key: '#ffffff', amb: c, ambK: 0.16, rim: 0.55, shade: 0.3, cast: 0.6 });
  tl.to({ p: 0 }, { p: 1, duration: DUR, ease: 'none', onUpdate() { update(this.time()); } }, 0);

  const ST = {
    person,
    names: Object.keys(SETSDEF),
    lights: LIGHTS, stageLight,
    /** How many looping things a set has (QC: aim for 3+ kinds so no frame sits still). */
    loops(name) { const d = SETSDEF[name](), html = (d.back || '') + (d.front || ''), kinds = {};
      for (const m of html.matchAll(/class="(z(?:bl|cloud|mote|steam|hand|comet|bub|arm|fan|bird|wcl|spin|sweep|roll|sway|glow|flk|scan|pend|bob|gauge|dash|flap|peye|idle))"/g)) kinds[m[1]] = (kinds[m[1]] || 0) + 1;
      return kinds; },
    /** Drawn primitives in a set (QC: the v3 standard is 300+; repeated stars/motes don't count). */
    shapes(name) { const d = SETSDEF[name](), html = (d.back || '') + (d.front || '');
      return (html.match(/<(rect|circle|ellipse|path|polygon|line|text)\b/g) || []).length - (html.match(/class="(zmote|zbl)"[^>]*\/>/g) || []).length; },
    /** The chatbot robot (SVG markup string, feet at x, y): {x, y, s, c, keys, i}. */
    robot,
    /** The raw set {back, front, R} (FLOW shots use this). */
    def: name => { const d = SETSDEF[name]; if (!d) throw new Error('SETS: unknown set ' + name); const r = d(); setTimeout(() => update(0), 0); return r; },
    /** A full-frame cut-away from beat a to the end of beat b: the set, then whatever fn builds, then the set's front layer. */
    cut(Z, a, b, name, fn, o) {
      const def = SETSDEF[name](); if (!def) throw new Error('SETS: unknown set ' + name);
      const s = Z.scene(a, b, Object.assign({ start: Z.t(a, -0.12) }, o || {}));
      s.el.insertAdjacentHTML('afterbegin', def.back);
      if (fn) fn(s, def.R);
      if (def.front) s.el.insertAdjacentHTML('beforeend', def.front);
      setTimeout(() => {}, 0); update(0);
      return s;
    },
    /** People as positioned SVG inside a scene (returns the selector so Z can animate them). */
    people(s, list) { return list.map(p => { const sel = s.html(`<svg viewBox="-200 -460 400 480" width="${400 * (p.s || 1)}" height="${480 * (p.s || 1)}">${person(Object.assign({}, p, { x: 0, y: 0, s: 1 }))}</svg>`,
      { cx: p.x, cy: p.y - 220 * (p.s || 1), rot: p.rot }); const el = document.querySelector(sel); if (el) { el.classList.add('zsubj'); const sv = el.querySelector('svg'); if (sv && p.idle !== false) { sv.classList.add('zidle'); sv.dataset.i = (p.seed || 1) % 17; sv.style.transformOrigin = '50% 96%'; } } if (window.__zsubj) window.__zsubj(el); return sel; }); }
  };
  return ST;
};

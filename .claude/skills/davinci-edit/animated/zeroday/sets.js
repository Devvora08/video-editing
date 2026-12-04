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
  const dkP = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(v * (1 - (k || 0.3))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); };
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
      cap: `<path d="M-46,-326 Q-44,-376 0,-376 Q44,-376 46,-326 Z" fill="${o.capColor || '#FF6B5A'}" ${S}/><path d="M10,-332 H78 Q78,-322 66,-320 H10 Z" fill="${o.capColor || '#FF6B5A'}" ${S}/>`,
      // caricature hair (Ep 3): tousled fringe, swept-back volume with grey streaks, a crown of curls, a close crop
      tousled: `<path d="M-45,-314 Q-52,-366 -12,-375 Q30,-384 47,-350 Q51,-332 45,-314 Q38,-338 24,-336 Q12,-352 -2,-340 Q-18,-352 -30,-334 Q-40,-334 -45,-314 Z" fill="${hair}" ${S}/><path d="M-8,-372 q8,-18 20,-8 M12,-377 q12,-12 20,2 M-30,-366 q-2,-14 10,-14" fill="none" stroke="${hair}" stroke-width="7" stroke-linecap="round"/>`,
      swept: `<path d="M-45,-316 Q-52,-372 -6,-388 Q46,-396 52,-346 Q53,-330 46,-316 Q44,-350 16,-364 Q-16,-370 -40,-342 Z" fill="${hair}" ${S}/><path d="M-30,-364 Q4,-388 42,-364 M-22,-356 Q10,-380 46,-350 M-36,-350 Q-10,-372 22,-372" fill="none" stroke="#b8b8c2" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>`,
      curly: [[-44, -322], [-46, -342], [-38, -360], [-24, -372], [-6, -378], [12, -376], [28, -368], [40, -354], [46, -334], [-30, -350], [-12, -362], [6, -362], [24, -352]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${hair}" ${S} stroke-width="3"/>`).join('') + `<path d="M-30,-362 q6,-6 10,2 M0,-370 q6,-6 10,2 M24,-362 q6,-6 10,2" fill="none" stroke="#5a4636" stroke-width="2.5"/>`,
      bowl: `<path d="M-47,-300 Q-52,-380 0,-381 Q52,-380 47,-300 L41,-300 Q40,-330 22,-332 L-22,-332 Q-40,-330 -41,-300 Z" fill="${hair}" ${S}/>`,
      part: `<path d="M-45,-314 Q-50,-376 0,-380 Q50,-376 45,-314 Q42,-348 14,-356 Q-18,-350 -45,-314 Z" fill="${hair}" ${S}/><path d="M-14,-376 Q-18,-360 -16,-348" stroke="${dkP(hair, 0.4)}" stroke-width="3" fill="none"/>`,
      crop: `<path d="M-43,-322 Q-42,-364 0,-366 Q42,-364 43,-322 Q34,-346 0,-348 Q-34,-346 -43,-322 Z" fill="${hair}" ${S}/>`
    }[o.hairStyle] || '';
    const beard = o.beard ? `<path d="M-40,-312 Q-40,-272 0,-266 Q40,-272 40,-312 Q34,-288 14,-284 Q0,-300 -14,-284 Q-34,-288 -40,-312 Z" fill="${o.beard}" ${S} stroke-width="3"/>` : '';
    const eyesWide = o.eyes === 'wide' ? `<circle cx="-14" cy="-318" r="10" fill="#fff" ${S} stroke-width="3"/><circle cx="14" cy="-318" r="10" fill="#fff" ${S} stroke-width="3"/>` : '';
    const jacket = o.jacket === 'leather' ? `<path d="M-28,-276 L-6,-206 L-18,-150 M28,-276 L6,-206 L18,-150" fill="none" stroke="#4a4a56" stroke-width="7" stroke-linejoin="round"/><path d="M-6,-206 L0,-200 L6,-206" fill="#141418"/><rect x="-46" y="-256" width="10" height="70" rx="5" fill="#fff" opacity=".14"/><rect x="30" y="-246" width="6" height="40" rx="3" fill="#fff" opacity=".1"/><rect x="-18" y="-276" width="36" height="40" rx="6" fill="#26262c"/>`
      : o.jacket === 'crew' ? `<path d="M-22,-276 Q0,-258 22,-276" fill="none" stroke="${dkP(top)}" stroke-width="6" stroke-linecap="round"/>`
      : o.jacket === 'zip' ? `<path d="M-20,-278 L0,-258 L20,-278" fill="none" stroke="${dkP(top)}" stroke-width="6"/><path d="M0,-258 V-140" stroke="#c9ccd6" stroke-width="3"/><rect x="-4" y="-246" width="8" height="12" rx="2" fill="#c9ccd6"/>`
      : o.jacket === 'apron' ? `<path d="M-36,-250 H36 V-130 H-36 Z" fill="#fffaf0" ${S} stroke-width="3"/><path d="M-36,-250 L-46,-276 M36,-250 L46,-276" stroke="#fffaf0" stroke-width="6"/><rect x="-20" y="-200" width="40" height="24" rx="4" fill="#e8e2d0"/>`
      : o.jacket === 'tape' ? `<path d="M-60,-232 L-44,-238 M-62,-210 L-46,-214 M48,-228 L64,-232" stroke="#e8e2d0" stroke-width="8" stroke-linecap="round"/><path d="M-22,-276 Q0,-262 22,-276" fill="none" stroke="${dkP(top)}" stroke-width="5"/>`
      : o.jacket === 'collar' ? `<path d="M-24,-278 L-4,-256 L-14,-246 Z M24,-278 L4,-256 L14,-246 Z" fill="#eef2f8" ${S} stroke-width="2.5"/>` : '';
    const prop = o.prop === 'phone' || o.pose === 'phone' ? `<rect x="10" y="-236" width="34" height="56" rx="6" fill="${INK}"/><rect x="14" y="-230" width="26" height="42" rx="3" fill="#9BD8FF"/>` :
      o.prop === 'monocle' ? `<circle cx="14" cy="-318" r="12" fill="none" stroke="${INK}" stroke-width="3"/><path d="M26,-316 L30,-280" stroke="${INK}" stroke-width="2"/>` :
      o.prop === 'glasses' ? `<circle cx="-14" cy="-318" r="11" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="14" cy="-318" r="11" fill="none" stroke="${INK}" stroke-width="3"/><path d="M-3,-318 H3" stroke="${INK}" stroke-width="3"/>` :
      o.prop === 'rect' ? `<rect x="-33" y="-330" width="28" height="22" rx="5" fill="#2b2b3a" fill-opacity=".55" stroke="${INK}" stroke-width="4"/><rect x="5" y="-330" width="28" height="22" rx="5" fill="#2b2b3a" fill-opacity=".55" stroke="${INK}" stroke-width="4"/><path d="M-5,-320 H5 M-33,-322 H-44 M33,-322 H44" stroke="${INK}" stroke-width="4"/><path d="M-28,-326 L-20,-314" stroke="#fff" stroke-width="2.5" opacity=".5"/>` :
      o.prop === 'big' ? `<rect x="-36" y="-334" width="32" height="30" rx="10" fill="#fff" fill-opacity=".18" stroke="${INK}" stroke-width="4"/><rect x="4" y="-334" width="32" height="30" rx="10" fill="#fff" fill-opacity=".18" stroke="${INK}" stroke-width="4"/><path d="M-4,-322 H4" stroke="${INK}" stroke-width="4"/>` :
      o.prop === 'suit' ? `<path d="M-30,-268 L0,-212 L30,-268" fill="#fff" ${S} stroke-width="3"/><path d="M0,-252 L-7,-226 L0,-196 L7,-226 Z" fill="#c9544b" ${S} stroke-width="2.5"/>` : '';
    return `<g transform="translate(${o.x},${o.y}) scale(${o.s})">
      <rect x="-40" y="-152" width="32" height="150" rx="10" fill="${pants}" ${S}/><rect x="8" y="-152" width="32" height="150" rx="10" fill="${pants}" ${S}/>
      <ellipse cx="-26" cy="-4" rx="26" ry="11" fill="${INK}"/><ellipse cx="26" cy="-4" rx="26" ry="11" fill="${INK}"/>
      ${limb(A[0] || '', top, 24)}
      <path d="M-56,-262 Q-60,-150 -50,-136 H50 Q60,-150 56,-262 Q40,-280 0,-280 Q-40,-280 -56,-262 Z" fill="${top}" ${S}/>
      ${o.prop === 'suit' ? prop : ''}${jacket}
      ${limb(A[1] || '', top, 24)}${hand(A[0] || '')}${hand(A[1] || '')}
      <rect x="-12" y="-292" width="24" height="18" fill="${skin}" ${S} stroke-width="3"/>
      <circle cx="0" cy="-318" r="42" fill="${skin}" ${S}/>
      ${beard}${hairD}${eyesWide}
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
      cp(x, y, w, h, r) { const id = 'zw' + (++GID); defs.push(`<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r || 0}"/></clipPath>`); return `url(#${id})`; },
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

  /* ---------- Ep 3 worlds (2026-11-27, "ChatGPT is four"): 23 new sets at the v3 standard (300+ shapes, 6+ loop kinds),
     plus caricatures of real people (ST.celeb) recognisable from hair, clothes and one prop, never photoreal.
     New loops: zrain (falling streaks), zconf (confetti), zjig (crowd heads bob), zlaser (sweeping beams), zrev (revolving door). ---------- */
  const CELEB = {
    sam: { skin: '#F2C9A5', hair: '#6b4a2e', hairStyle: 'tousled', top: '#7d8b74', jacket: 'crew', pants: '#3b4256', eyes: 'wide', mood: 'smile', seed: 41 },
    jensen: { skin: '#E3B48C', hair: '#c4c6ce', hairStyle: 'swept', top: '#1b1b20', jacket: 'leather', pants: '#1f2430', prop: 'rect', mood: 'grin', seed: 42 },
    dario: { skin: '#F2C9A5', hair: '#2b2118', hairStyle: 'curly', top: '#3d5a8a', jacket: 'collar', pants: '#2f3b52', prop: 'glasses', mood: 'neutral', seed: 43 },
    // Ep 4 (Jensen character study): Jensen at six ages + the people in his story. Our own design (silver swept hair, rectangular dark glasses, leather jacket).
    jensen9: { skin: '#E3B48C', hair: '#16161c', hairStyle: 'bowl', top: '#e85d4a', jacket: 'crew', pants: '#2f4a6b', mood: 'neutral', seed: 50 },
    jensen15: { skin: '#E3B48C', hair: '#16161c', hairStyle: 'part', top: '#f2d24b', jacket: 'crew', pants: '#3b4256', prop: 'big', mood: 'smile', seed: 51 },
    jensen20: { skin: '#E3B48C', hair: '#16161c', hairStyle: 'part', top: '#5a7a9a', jacket: 'collar', pants: '#3b4256', prop: 'big', mood: 'smile', seed: 52 },
    jensen30: { skin: '#E3B48C', hair: '#1d1d24', hairStyle: 'part', top: '#3f6a9a', jacket: 'collar', pants: '#2b2f3a', prop: 'big', mood: 'grin', seed: 53 },
    jensen45: { skin: '#E3B48C', hair: '#4a4a52', hairStyle: 'swept', top: '#1b1b20', jacket: 'leather', pants: '#1f2430', prop: 'rect', mood: 'smile', seed: 54 },
    jensen60: { skin: '#E3B48C', hair: '#c4c6ce', hairStyle: 'swept', top: '#1b1b20', jacket: 'leather', pants: '#1f2430', prop: 'rect', mood: 'grin', seed: 42 },
    lori: { skin: '#F2C9A5', hair: '#7a4a2a', hairStyle: 'long', top: '#ff7eb6', jacket: 'crew', pants: '#3b4256', mood: 'smile', seed: 55 },
    chris: { skin: '#F2C9A5', hair: '#6b4a2e', hairStyle: 'short', beard: '#6b4a2e', top: '#3fa86a', jacket: 'collar', pants: '#3b4256', mood: 'smile', seed: 56 },
    curtis: { skin: '#F2C9A5', hair: '#5a4a3a', hairStyle: 'part', top: '#8e6bd6', jacket: 'crew', pants: '#3b4256', prop: 'glasses', mood: 'neutral', seed: 57 },
    valentine: { skin: '#F2C9A5', hair: '#e8e8ee', hairStyle: 'short', top: '#2b3142', pants: '#2b3142', prop: 'suit', mood: 'neutral', seed: 58 },
    irimajiri: { skin: '#E3B48C', hair: '#8c8c94', hairStyle: 'part', top: '#3b4256', pants: '#2b3142', prop: 'suit', mood: 'neutral', seed: 59 },
    roommate: { skin: '#E0A982', hair: '#5a3a22', hairStyle: 'crop', top: '#e8e2d0', jacket: 'tape', pants: '#3b4256', mood: 'frown', seed: 60 },
    alex: { skin: '#F2C9A5', hair: '#5a3a22', hairStyle: 'short', top: '#3f6a8a', jacket: 'crew', pants: '#3b4256', mood: 'smile', seed: 61 },
    ilya: { skin: '#F2C9A5', hair: '#2b2118', hairStyle: 'bald', top: '#2b2b3a', jacket: 'crew', pants: '#3b4256', mood: 'neutral', seed: 62 },
    geoff: { skin: '#F2C9A5', hair: '#e8e8ee', hairStyle: 'bald', top: '#8a6a4a', jacket: 'collar', pants: '#3b4256', prop: 'glasses', mood: 'smile', seed: 63 },
    satya: { skin: '#B57F55', hair: '#2a2622', hairStyle: 'crop', beard: '#3a332e', top: '#2f3b52', jacket: 'zip', pants: '#3b4256', prop: 'glasses', mood: 'smile', seed: 44 }
  };
  const SKN = ['#F2C9A5', '#E0A982', '#C68A62', '#9C6644', '#6F4A33'], HRN = ['#2b2118', '#5a3a22', '#b8862f', '#1a1a1a', '#8c8c8c', '#a3472a'];
  /** rows of simple audience heads that bob on their own */
  const crowd = (x0, x1, y, rows, seed, sc, pal, dim) => { pal = pal || PAL; let o = '';
    for (let r = 0; r < rows; r++) { const yy = y + r * 46 * sc, n = Math.floor((x1 - x0) / (48 * sc));
      for (let k = 0; k < n; k++) { const x = (x0 + k * 48 * sc + (r % 2) * 24 * sc + hash(seed + r * 31 + k) * 8).toFixed(0), c = pal[Math.floor(hash(seed + k * 7 + r) * pal.length)],
          sk = SKN[Math.floor(hash(seed + k + r * 3) * 5)], hr = HRN[Math.floor(hash(seed + k * 5 + r) * 6)];
        o += `<g class="zjig" data-i="${(seed + k * 3 + r * 7) % 23}"><ellipse cx="${x}" cy="${yy + 34 * sc}" rx="${23 * sc}" ry="${28 * sc}" fill="${dim ? dk(c, dim) : c}"/><circle cx="${x}" cy="${yy}" r="${16 * sc}" fill="${dim ? dk(sk, dim) : sk}"/><path d="M${x - 16 * sc} ${yy - 1} Q${x} ${yy - 26 * sc} ${+x + 16 * sc} ${yy - 1} Z" fill="${hr}"/></g>`; } }
    return o; };
  const rain = (n, seed, x, y, w, h, c, sp) => Array.from({ length: n }, (_, i) => { const px = x + hash(seed + i) * w, py = y + hash(seed + i * 3) * h, l = 18 + hash(seed + i * 7) * 26;
    return `<line class="zrain" data-i="${i}" data-sp="${sp || 900}" data-h="${h}" x1="${px.toFixed(0)}" y1="${(py - h).toFixed(0)}" x2="${(px - l * 0.18).toFixed(0)}" y2="${(py - h + l).toFixed(0)}" stroke="${c || '#bfe2ff'}" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>`; }).join('');
  const confetti = (n, seed, x, w, h) => Array.from({ length: n }, (_, i) => `<rect class="zconf" data-i="${i + seed}" data-h="${h}" x="${(x + hash(seed + i) * w).toFixed(0)}" y="-40" width="${10 + hash(i + seed) * 10 | 0}" height="${6 + hash(i * 3 + seed) * 8 | 0}" rx="2" fill="${PAL[i % PAL.length]}"/>`).join('');
  const sky = (b, h, st) => `<rect width="1920" height="${h}" fill="${b.lg(st)}"/>`;
  const cloud = (x, y, s, c, sp) => `<g class="zcloud" data-sp="${sp || 6}"><g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="0" rx="90" ry="34" fill="${c || '#fff'}"/><circle cx="-36" cy="-18" r="34" fill="${c || '#fff'}"/><circle cx="20" cy="-30" r="44" fill="${c || '#fff'}"/><circle cx="60" cy="-6" r="28" fill="${c || '#fff'}"/><ellipse cx="0" cy="14" rx="86" ry="14" fill="#000" opacity=".06"/><ellipse cx="6" cy="-44" rx="26" ry="8" fill="#fff" opacity=".5"/></g></g>`;
  /** a window: frame, sky, panes, sill, highlight */
  const win = (b, x, y, w, h, st, frame, inner) => rc(x - 12, y - 12, w + 24, h + 24, frame || '#e8e2d0', 6) + rc(x, y, w, h, b.lg(st || [[0, '#5ec8ff'], [1, '#c9f0ff']])) + (inner ? `<g clip-path="${b.cp(x, y, w, h)}">${inner}</g>` : '') +
    rc(x + w / 2 - 5, y, 10, h, frame || '#e8e2d0') + rc(x, y + h / 2 - 5, w, 10, frame || '#e8e2d0') + rc(x - 20, y + h + 8, w + 40, 16, dk(frame || '#e8e2d0', 0.12), 4) + `<path d="M${x + 14} ${y + h - 20} L${x + w * 0.32} ${y + 16}" stroke="#fff" stroke-width="10" opacity=".22" stroke-linecap="round"/>`;
  /** a skyline with lit windows (x from 0, width ~1920) */
  const skyline = (y0, h0, col, lit, seed, sc, n) => Array.from({ length: n || 15 }, (_, i) => { const w = (90 + hash(seed + i) * 80) * sc, h = (h0 + hash(seed + i * 3) * h0) * sc, x = i * 1920 / (n || 15) - 30 + hash(seed + i * 7) * 30;
    return rc(x, y0 - h, w, h + 600, col) + rc(x + w * 0.78, y0 - h, w * 0.22, h + 600, dk(col, 0.15)) + (lit ? Array.from({ length: Math.floor(h / 44) * Math.max(1, Math.floor(w / 34)) }, (_, k) => { const cols = Math.max(1, Math.floor(w / 34)), cx = x + 10 + (k % cols) * 34, cy = y0 - h + 14 + Math.floor(k / cols) * 44;
      return hash(seed * 3 + i * 31 + k) > 0.5 ? `<rect class="${hash(seed + k * 5 + i) > 0.86 ? 'zbl' : ''}" x="${cx.toFixed(0)}" y="${cy.toFixed(0)}" width="14" height="22" rx="2" fill="${lit}" opacity="${(0.55 + hash(k + i) * 0.45).toFixed(2)}"/>` : ''; }).join('') : '') +
      (hash(seed + i * 11) > 0.72 ? `<path d="M${x + w / 2} ${y0 - h} V${y0 - h - 44 * sc}" stroke="${col}" stroke-width="5"/><circle class="zbl" cx="${x + w / 2}" cy="${y0 - h - 46 * sc}" r="5" fill="#ff4d6d"/>` : ''); }).join('');
  const lamppost = (b, x, y, c, i) => glow(b, x, y - 290, 120, c || '#ffe39a', 0.55) + `<g>${rc(x - 7, y - 290, 14, 290, '#2b3142', 6)}${rc(x - 22, y - 12, 44, 12, '#2b3142', 4)}<path d="M${x - 26} ${y - 300} Q${x} ${y - 340} ${x + 26} ${y - 300} Z" fill="#2b3142"/><circle class="zglow" data-i="${i || 1}" cx="${x}" cy="${y - 292}" r="13" fill="${c || '#ffe39a'}"/>${hi(x - 4, y - 280, 4, 240, 0.25, 2)}</g>`;
  const awning = (x, y, w, c1, c2) => Array.from({ length: Math.ceil(w / 40) }, (_, k) => `<path d="M${x + k * 40} ${y} h40 l-6 54 q-14 12 -28 0 Z" fill="${k % 2 ? c2 : c1}"/>`).join('') + rc(x - 6, y - 10, w + 12, 14, dk(c1, 0.25), 4);
  const balloon = (x, y, c, i, s) => `<g transform="translate(${x},${y}) scale(${s || 1})"><g class="zpend" data-px="0" data-py="0" data-a="5" data-i="${i}"><path d="M0 0 Q-10 40 4 80 Q14 120 0 150" fill="none" stroke="#fff" stroke-width="2.5" opacity=".7"/><ellipse cx="0" cy="-50" rx="40" ry="50" fill="${c}"/><path d="M-6 0 L6 0 L0 -8 Z" fill="${dk(c, 0.2)}"/><ellipse cx="-14" cy="-70" rx="9" ry="16" fill="#fff" opacity=".4"/></g></g>`;
  const tree = (x, y, s, c, i) => `<g transform="translate(${x},${y}) scale(${s || 1})">${rc(-12, -150, 24, 150, '#7a4f2a', 8)}<g class="zsway" data-i="${i || 2}"><circle cx="0" cy="-200" r="78" fill="${c || '#3fbf6a'}"/><circle cx="-56" cy="-160" r="54" fill="${dk(c || '#3fbf6a', 0.12)}"/><circle cx="58" cy="-168" r="58" fill="${dk(c || '#3fbf6a', 0.08)}"/><circle cx="-20" cy="-236" r="30" fill="#fff" opacity=".14"/>${[[-30, -190], [24, -214], [40, -150], [-50, -140]].map(([a, d]) => `<circle cx="${a}" cy="${d}" r="7" fill="${dk(c || '#3fbf6a', 0.25)}"/>`).join('')}</g></g>`;
  const planks = (x, y, w, h, c, seed, vert) => { let o = rc(x, y, w, h, c); for (let k = 0; vert ? k * 46 < w : k * 34 < h; k++) o += vert ? rc(x + k * 46, y, 3, h, dk(c, 0.22)) + (hash(seed + k) > 0.5 ? `<circle cx="${x + k * 46 + 22}" cy="${y + hash(seed + k * 3) * h}" r="4" fill="${dk(c, 0.3)}"/>` : '') : rc(x, y + k * 34, w, 3, dk(c, 0.22)) + rc(x + hash(seed + k) * w * 0.8, y + k * 34, 3, 34, dk(c, 0.18)); return o; };
  const sign = (x, y, w, h, c, t, fs, tc) => rc(x - w / 2, y - h / 2, w, h, c, 10) + rc(x - w / 2 + 8, y - h / 2 + 8, w - 16, h - 16, 'none', 6, `stroke="${lt(c, 0.35)}" stroke-width="3"`) + (t ? `<text x="${x}" y="${y + (fs || 30) * 0.36}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="${fs || 30}" fill="${tc || '#fff8e6'}">${t}</text>` : '') + hi(x - w / 2 + 10, y - h / 2 + 6, w * 0.4, 5, 0.25);
  const bulbs = (x1, y1, x2, y2, n, c, seed) => Array.from({ length: n }, (_, i) => { const t = n === 1 ? 0 : i / (n - 1); return `<circle class="${hash(seed + i) > 0.4 ? 'zbl' : ''}" cx="${(x1 + (x2 - x1) * t).toFixed(0)}" cy="${(y1 + (y2 - y1) * t).toFixed(0)}" r="6" fill="${c}"/>`; }).join('');
  const laser = (b, x, y, len, c, i, a) => `<g class="zlaser" data-x="${x}" data-y="${y}" data-a="${a || 26}" data-i="${i}"><polygon points="${x - 5},${y} ${x + 5},${y} ${x + 60},${y - len} ${x - 60},${y - len}" fill="${b.lg([[0, c, 0.75], [1, c, 0]], [0, 1, 0, 0])}"/></g>`;
  const car = (x, y, c, s, flip) => `<g transform="translate(${x},${y}) scale(${(flip ? -1 : 1) * (s || 1)},${s || 1})"><ellipse cx="0" cy="6" rx="120" ry="12" fill="#000" opacity=".25"/>${rc(-120, -60, 240, 56, c, 18)}<path d="M-70 -60 Q-50 -110 10 -110 Q60 -110 80 -60 Z" fill="${c}"/><path d="M-56 -64 Q-40 -100 6 -100 L6 -64 Z M16 -64 V-100 Q54 -98 68 -64 Z" fill="#bfe8ff"/>${rc(-120, -24, 240, 10, dk(c, 0.2))}<circle cx="-70" cy="-4" r="24" fill="#2b2b3a"/><circle cx="70" cy="-4" r="24" fill="#2b2b3a"/><circle cx="-70" cy="-4" r="10" fill="#c9ccd6"/><circle cx="70" cy="-4" r="10" fill="#c9ccd6"/><circle cx="112" cy="-40" r="8" fill="#fff6c8"/><rect x="-124" y="-44" width="10" height="12" fill="#ff5d5d"/>${hi(-100, -54, 120, 6, 0.3)}</g>`;
  const crt = (x, y, s, scr) => `<g transform="translate(${x},${y}) scale(${s || 1})">${rc(-70, -120, 140, 110, '#e6dcc2', 12)}${rc(-56, -108, 112, 82, '#2b3142', 8)}${rc(-50, -102, 100, 70, scr || '#3fa86a', 6)}${[0, 1, 2].map(k => rc(-42, -94 + k * 16, 60 - k * 12, 6, '#fff', 3, 'opacity=".55"')).join('')}<rect class="zbl" x="-42" y="-46" width="10" height="8" fill="#fff"/>${rc(-50, -10, 100, 20, '#d4c8aa', 6)}${rc(-80, 12, 160, 18, '#e6dcc2', 5)}${Array.from({ length: 8 }, (_, k) => rc(-74 + k * 19, 15, 14, 7, '#c4b894', 2)).join('')}${hi(-62, -114, 50, 5, 0.4)}</g>`;
  const slot = (x, y, c, i) => `<g transform="translate(${x},${y})">${rc(-60, -260, 120, 260, c, 16)}${rc(-60, -260, 120, 40, dk(c, 0.2), 16)}${bulbs(-48, -240, 48, -240, 6, '#ffe27a', i)}${rc(-46, -200, 92, 70, '#fffaf0', 8)}${[0, 1, 2].map(k => `<circle cx="${-28 + k * 28}" cy="-165" r="11" fill="${['#ff3b3b', '#ffd84a', '#3ccf7e'][(k + i) % 3]}"/>`).join('')}${rc(-46, -110, 92, 26, '#2b2b3a', 6)}<text x="0" y="-91" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="16" fill="#ffd84a">777</text>${rc(-50, -70, 100, 60, dk(c, 0.1), 8)}<g class="zpend" data-px="62" data-py="-150" data-a="6" data-i="${i}"><path d="M62 -150 V-210" stroke="#c9ccd6" stroke-width="6"/><circle cx="62" cy="-214" r="12" fill="#ff3b3b"/></g>${hi(-50, -250, 14, 200, 0.18, 6)}</g>`;
  const door = (x, y, w, h, c, k) => rc(x - 10, y - 10, w + 20, h + 10, dk(c, 0.35), 6) + rc(x, y, w, h, c, 4) + rc(x + 14, y + 14, w - 28, h * 0.4, dk(c, 0.1), 4) + rc(x + 14, y + h * 0.52, w - 28, h * 0.4, dk(c, 0.1), 4) + `<circle cx="${x + w - 22}" cy="${y + h * 0.52}" r="8" fill="#f2c94c"/>` + (k ? `<text x="${x + w / 2}" y="${y + h * 0.3}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="${w * 0.36}" fill="#f2c94c">${k}</text>` : '') + hi(x + 6, y + 6, w * 0.4, 5, 0.22);

  Object.assign(SETSDEF, {
    /* 2022 dorm room at night: posters, bunk bed, ramen, rain on the window, one glowing laptop */
    dorm() {
      const b = B(), f = B(), fl = 760;
      const back = `
        ${sky(b, fl, [[0, '#2d2160'], [1, '#4a3388']])}${Array.from({ length: 12 }, (_, r) => Array.from({ length: 24 }, (_, k) => `<circle cx="${k * 82 + (r % 2) * 41}" cy="${30 + r * 62}" r="4" fill="#fff" opacity=".06"/>`).join('')).join('')}
        ${win(b, 1300, 130, 420, 380, [[0, '#0d1238'], [1, '#2a2f6a']], '#3a2c5a', skyline(510, 90, '#151a3e', '#ffd36b', 7, 0.7, 9) + rain(60, 3, 1300, 130, 420, 380, '#9fc8ff', 700))}
        ${stringLights(80, 1240, 70, 30, 5)}
        ${[[180, 160, '#ff5d5d', -4], [430, 130, '#2fb5ff', 3], [700, 170, '#ffd84a', -2], [960, 120, '#3ccf7e', 4]].map(([x, y, c, r], i) => `<g transform="rotate(${r} ${x + 90} ${y + 120})">${rc(x, y, 180, 240, c, 4)}${rc(x + 14, y + 14, 152, 150, lt(c, 0.4), 3)}<circle cx="${x + 90}" cy="${y + 90}" r="${34 + i * 4}" fill="${dk(c, 0.2)}"/>${[0, 1, 2].map(k => rc(x + 20, y + 180 + k * 16, 140 - k * 30, 8, '#fff', 3, 'opacity=".6"')).join('')}<circle cx="${x + 90}" cy="${y + 6}" r="7" fill="#c9ccd6"/></g>`).join('')}
        ${rc(1180, 560, 520, 18, '#8a5a3c', 4)}${booksV(1190, 560, 500, 23)}
        ${planks(0, fl, 1920, 1080 - fl, '#7a4f3a', 9)}${rc(0, fl, 1920, 10, '#5a3a2a')}
        <ellipse cx="960" cy="${fl + 170}" rx="560" ry="110" fill="#c2367a" opacity=".85"/><ellipse cx="960" cy="${fl + 170}" rx="500" ry="90" fill="none" stroke="#ffd84a" stroke-width="6" stroke-dasharray="20 14"/>
        <g>${rc(60, 320, 30, 600, '#5b6478', 6)}${rc(500, 320, 30, 600, '#5b6478', 6)}${rc(70, 420, 450, 70, '#e8e2d0', 16)}${rc(70, 470, 450, 30, '#3f8fd6', 10)}${rc(90, 396, 120, 44, '#fffaf0', 18)}${rc(70, 700, 450, 80, '#e8e2d0', 16)}${rc(70, 750, 450, 40, '#ff7a45', 10)}${rc(96, 674, 130, 50, '#fffaf0', 20)}${[0, 1, 2, 3, 4].map(k => rc(84, 540 + k * 30, 422, 6, '#5b6478', 3)).join('')}${hi(80, 428, 200, 8, 0.3)}</g>
        ${shadow(b, 960, fl + 30, 380, 26, 0.35)}${deskW(b, 640, 600, 640, '#c98a4a', '')}
        ${glow(b, 960, 520, 300, '#9fe8ff', 0.45)}
        <g transform="translate(960,600)">${rc(-130, -170, 260, 168, '#2b3142', 12)}${rc(-116, -158, 232, 144, b.lg([[0, '#dff7ff'], [1, '#9fe0ff']]), 6)}${rc(-100, -140, 150, 14, '#2fb5ff', 7)}${[0, 1, 2].map(k => rc(-100, -112 + k * 22, 180 - k * 40, 10, '#5a7a9a', 5, 'opacity=".6"')).join('')}<rect class="zbl" x="-100" y="-46" width="12" height="16" fill="#2b3142"/>${rc(-160, -4, 320, 16, '#c9ccd6', 6)}</g>
        ${mug(740, 600, '#ff5d5d', true)}${mug(1180, 600, '#ffd84a', true)}${lampDesk(b, 680, 600, '#ff7eb6')}${clockW(1110, 300, 44, '#ffd84a')}${plantV(1240, 600, 0.8, '#3fa86a')}`;
      const front = `${rc(820, 880, 280, 200, '#2b3142', 30)}${rc(840, 900, 240, 40, '#3b4256', 16)}<path d="M0 1050 Q400 990 820 1010" fill="none" stroke="#1d1a2b" stroke-width="8"/>${motes(20, 400, 200, 1100, 600, 33, '#cbbcff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { laptop: [844, 442, 232, 144], window: [1300, 130, 420, 380] } };
    },

    /* a cosy 2022 living room: sad film-thumbnail TV, sofa, laptop that talks back */
    living() {
      const b = B(), f = B(), fl = 700;
      const back = `
        ${sky(b, fl, [[0, '#1f6a72'], [1, '#2f8a8f']])}${Array.from({ length: 26 }, (_, k) => rc(k * 76, 0, 38, fl, '#fff', 0, 'opacity=".035"')).join('')}
        ${win(b, 110, 120, 340, 320, [[0, '#101a3a'], [1, '#2a3a6a']], '#e8e2d0', skyline(440, 70, '#18224a', '#ffd36b', 13, 0.6, 7) + `<circle cx="380" cy="190" r="26" fill="#fff6c8"/>`)}
        ${frameArt(b, 560, 150, 220, 150, '#c9a24a', 'sunset')}${frameArt(b, 820, 120, 150, 200, '#e8e2d0')}
        <g transform="translate(1460,520)">${rc(-300, -20, 600, 40, '#5a3a22', 6)}${rc(-280, 20, 560, 120, '#7a4f2a', 8)}${[0, 1, 2].map(k => rc(-260 + k * 184, 36, 160, 90, '#8a5f3a', 6) + `<circle cx="${-180 + k * 184}" cy="80" r="6" fill="#f2c94c"/>`).join('')}</g>
        <g>${rc(1170, 200, 580, 330, '#141824', 14)}${rc(1186, 214, 548, 300, b.lg([[0, '#2a3354'], [1, '#141a30']]), 6)}
          ${Array.from({ length: 12 }, (_, k) => { const x = 1204 + (k % 4) * 132, y = 236 + Math.floor(k / 4) * 92; return rc(x, y, 118, 74, PAL[(k * 3) % PAL.length], 6) + rc(x, y + 54, 118, 20, '#000', 0, 'opacity=".35"') + rc(x + 8, y + 60, 60, 6, '#fff', 3, 'opacity=".6"') + `<path d="M${x + 50} ${y + 18} l18 12 l-18 12 Z" fill="#fff" opacity=".7"/>`; }).join('')}
          <rect class="zflk" data-i="4" x="1186" y="214" width="548" height="300" fill="#fff" opacity="0"/>${rc(1440, 530, 40, 30, '#141824')}</g>
        ${glow(b, 1460, 360, 340, '#7f9cff', 0.25)}
        ${rc(0, fl, 1920, 1080 - fl, b.lg([[0, '#b07a4a'], [1, '#8a5a34']]))}${Array.from({ length: 22 }, (_, k) => rc(k * 90, fl, 4, 380, '#7a4f2a', 0, 'opacity=".5"')).join('')}
        <ellipse cx="760" cy="${fl + 220}" rx="620" ry="120" fill="#ffb020" opacity=".85"/>${Array.from({ length: 9 }, (_, k) => `<ellipse cx="760" cy="${fl + 220}" rx="${580 - k * 60}" ry="${110 - k * 11}" fill="none" stroke="${k % 2 ? '#ff7a45' : '#fff3c4'}" stroke-width="5" opacity=".7"/>`).join('')}
        ${lampDesk(b, 1020, 700, '#ffd84a')}<g>${rc(1006, 380, 10, 320, '#2b2b3a')}<path d="M960 380 L1060 380 L1040 300 L980 300 Z" fill="#ffd84a"/>${glow(b, 1010, 360, 200, '#ffe39a', 0.5)}</g>
        ${shadow(b, 620, 880, 420, 30, 0.35)}
        <g>${rc(240, 560, 760, 220, '#c2367a', 40)}${rc(240, 520, 760, 120, '#d8508f', 40)}${rc(200, 600, 110, 220, '#a82a68', 40)}${rc(930, 600, 110, 220, '#a82a68', 40)}${rc(300, 640, 300, 110, '#e0609a', 26)}${rc(620, 640, 300, 110, '#e0609a', 26)}${rc(300, 530, 160, 120, '#ffd84a', 30)}${rc(780, 536, 140, 110, '#2fb5ff', 30)}${hi(260, 530, 300, 10, 0.3)}${rc(260, 780, 30, 50, '#5a2a44', 6)}${rc(950, 780, 30, 50, '#5a2a44', 6)}</g>
        <g transform="translate(640,640)">${rc(-110, -130, 220, 130, '#2b3142', 10)}${rc(-98, -120, 196, 108, b.lg([[0, '#eaffff'], [1, '#a8ecff']]), 5)}${[0, 1, 2].map(k => rc(-86, -106 + k * 26, 150 - k * 30, 14, k === 1 ? '#3ccf7e' : '#2fb5ff', 7, 'opacity=".75"')).join('')}${rc(-140, -2, 280, 14, '#c9ccd6', 6)}</g>
        ${glow(b, 640, 560, 220, '#9ff0ff', 0.4)}${cat(1180, 900, 0.9, '#f2a93b', 4)}
        ${plantV(1840, 980, 1.3, '#ff7a45')}${plantV(80, 960, 1.1, '#3f8fd6', 'snake')}`;
      const front = `<g transform="translate(1060,960)">${rc(-180, -60, 360, 30, '#7a4f2a', 8)}${rc(-160, -30, 20, 90, '#5a3a22')}${rc(140, -30, 20, 90, '#5a3a22')}${mug(-80, -60, '#3ccf7e', true)}${mug(60, -60, '#ff5d5d', true)}</g>${motes(18, 200, 150, 1500, 600, 61, '#fff3c4')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { tv: [1186, 214, 548, 300], laptop: [542, 520, 196, 108], sofa: [240, 520, 760, 260] } };
    },

    /* a bright racetrack: packed stands, flags, scoreboard, curving lanes, chequered line */
    racetrack() {
      const b = B(), f = B();
      const back = `
        ${sky(b, 520, [[0, '#3aa6ff'], [1, '#bfe8ff']])}${cloud(300, 110, 1.1)}${cloud(1300, 80, 0.9, '#fff', 4)}${cloud(1700, 150, 0.7, '#fff', 8)}
        ${rc(0, 200, 1920, 340, '#3b4256')}${rc(0, 196, 1920, 18, '#ff5d5d')}${Array.from({ length: 24 }, (_, k) => rc(k * 80, 214, 6, 320, '#2b3142')).join('')}
        ${crowd(0, 1920, 250, 6, 11, 0.95)}
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => pennant(70 + k * 220, 40, 70, 80, PAL[k % PAL.length], '', 10 + k)).join('')}
        <g>${rc(740, 70, 440, 170, '#1d2233', 14)}${rc(756, 86, 408, 138, '#0b1020', 8)}${bulbs(756, 78, 1164, 78, 18, '#ffd84a', 3)}<text x="960" y="140" text-anchor="middle" font-family="Geist Mono" font-weight="700" font-size="34" fill="#ffd84a">FASTEST TO</text><text x="960" y="196" text-anchor="middle" font-family="Geist Mono" font-weight="700" font-size="44" fill="#3ccf7e">100,000,000</text></g>
        ${rc(0, 520, 1920, 560, '#3ccf7e')}${Array.from({ length: 30 }, (_, k) => rc(k * 64, 520, 32, 560, '#36bd72')).join('')}
        <path d="M-50 640 Q960 560 1970 640 L1970 1080 L-50 1080 Z" fill="#d9573e"/>
        ${[0, 1, 2, 3, 4].map(k => `<path d="M-50 ${680 + k * 80} Q960 ${600 + k * 96} 1970 ${680 + k * 80}" fill="none" stroke="#fff" stroke-width="${6 + k * 2}" opacity=".85"/>`).join('')}
        <path d="M-50 640 Q960 560 1970 640" fill="none" stroke="#fff" stroke-width="12"/>
        ${Array.from({ length: 10 }, (_, r) => Array.from({ length: 3 }, (_, k) => rc(1500 + k * 28 + r * 4, 610 + r * 46, 28, 46, (r + k) % 2 ? '#fff' : '#1d1a2b')).join('')).join('')}
        ${Array.from({ length: 14 }, (_, k) => `<g transform="translate(${60 + k * 140},560)">${rc(-4, -60, 8, 60, '#c9ccd6')}${rc(-30, -60, 60, 14, k % 2 ? '#ffd84a' : '#ff5d5d', 3)}</g>`).join('')}`;
      const front = `${rc(0, 1000, 1920, 80, '#2b3142')}${Array.from({ length: 20 }, (_, k) => rc(k * 100, 990, 60, 20, k % 2 ? '#ff5d5d' : '#fff', 4)).join('')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { board: [756, 86, 408, 138], track: [0, 600, 1920, 400] } };
    },

    /* a wood-panelled courtroom: tall windows with light shafts, the bench, the seal, rows of pews */
    courtroom() {
      const b = B(), f = B(), fl = 720;
      const back = `
        ${sky(b, fl, [[0, '#7a4a2a'], [1, '#9a623a']])}
        ${Array.from({ length: 12 }, (_, k) => rc(k * 160 + 10, 380, 140, 330, '#8a5632', 6) + rc(k * 160 + 24, 394, 112, 140, '#a06a40', 4) + rc(k * 160 + 24, 548, 112, 150, '#a06a40', 4) + hi(k * 160 + 30, 400, 50, 5, 0.18)).join('')}
        ${rc(0, 360, 1920, 20, '#c99a5a')}
        ${[200, 520, 1400, 1720].map(x => win(b, x - 90, 60, 180, 270, [[0, '#e8f6ff'], [1, '#bfe0ff']], '#5a3a22') + beam(b, `${x - 90},60 ${x + 90},60 ${x + 260},${fl} ${x - 40},${fl}`, '#fff6d8', 0.22)).join('')}
        ${motes(40, 150, 80, 1600, 600, 7, '#fff6d8')}
        <g>${rc(620, 330, 680, 60, '#5a3a22', 8)}${rc(640, 390, 640, 270, '#6e4428', 6)}${[0, 1, 2, 3].map(k => rc(664 + k * 156, 410, 136, 230, '#7a4f2e', 6) + hi(670 + k * 156, 416, 40, 5, 0.2)).join('')}
          <circle cx="960" cy="230" r="86" fill="#c9a24a"/><circle cx="960" cy="230" r="70" fill="#e8c86a"/><circle cx="960" cy="230" r="70" fill="none" stroke="#8a6a24" stroke-width="5" stroke-dasharray="8 8"/>
          <path d="M960 180 V280 M920 200 H1000" stroke="#8a6a24" stroke-width="7"/><g class="zpend" data-px="960" data-py="200" data-a="6" data-i="2"><path d="M920 200 L905 240 H935 Z M1000 200 L985 240 H1015 Z" fill="#8a6a24"/></g></g>
        ${[[560, '#3b5bdb'], [1360, '#c2304a']].map(([x, c], i) => `<g>${rc(x - 4, 140, 8, 520, '#c9a24a')}<circle cx="${x}" cy="136" r="10" fill="#f2c94c"/>${pend(x, 160, 2.4, 20 + i, `<path d="M${x + 4} 160 h${i ? -110 : 110} q${i ? -14 : 14} 60 0 120 h${i ? 110 : -110} Z" fill="${c}"/><path d="M${x + 4} 200 h${i ? -110 : 110}" stroke="#fff" stroke-width="10" opacity=".6"/>`)}</g>`).join('')}
        ${clockW(960, 80, 40, '#c9a24a')}
        ${rc(0, fl, 1920, 1080 - fl, b.lg([[0, '#5a3a22'], [1, '#3a2414']]))}${tiles(fl, 6, 14, '#6e4428', '#5a3820', 960)}
        ${rc(760, 660, 400, 30, '#c2304a', 6)}`;
      const front = `
        ${crowd(-20, 1960, 830, 2, 101, 1.1, ['#3b3550', '#2f4a6b', '#4e3b2e', '#555b66', '#7a2a3a'])}
        ${[0, 1].map(r => `<g>${rc(-20, 880 + r * 110, 1960, 34, '#6e4428', 8)}${rc(-20, 914 + r * 110, 1960, 60, '#5a3820')}${Array.from({ length: 10 }, (_, k) => rc(k * 200 + 40, 900 + r * 110, 8, 70, '#4a2e18')).join('')}${hi(0, 884 + r * 110, 900, 6, 0.2)}</g>`).join('')}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { bench: [640, 390, 640, 270], seal: [874, 144, 172, 172] } };
    },

    /* a busy high street: five shopfronts with striped awnings and blank sign boards (R.signs), lamps, bunting */
    highstreet() {
      const b = B(), f = B(), fl = 780;
      const SH = [[20, 360, '#e85d4a', '#fff3c4'], [400, 360, '#3f8fd6', '#fff'], [780, 360, '#ffb020', '#fff8e0'], [1160, 360, '#5cbf7a', '#fff'], [1540, 360, '#9b6bff', '#fff3c4']];
      const back = `
        ${sky(b, 500, [[0, '#4cb8ff'], [1, '#d4f1ff']])}${cloud(400, 90, 0.9)}${cloud(1500, 60, 0.8, '#fff', 5)}
        ${SH.map(([x, w, c, c2], i) => `<g>${bricks(x, 120 + (i % 2) * 40, w, fl - 120 - (i % 2) * 40, dk(c, 0.05), 30 + i)}
          ${[0, 1].map(k => win(b, x + 50 + k * 150, 170 + (i % 2) * 40, 110, 120, [[0, '#cfefff'], [1, '#8fd2ff']], '#fffaf0')).join('')}
          ${rc(x + 10, 400, w - 20, 70, '#1d1a2b', 8)}${rc(x + 16, 406, w - 32, 58, '#fffaf0', 6)}
          ${awning(x + 10, 480, w - 20, c, c2)}
          ${rc(x + 30, 550, w * 0.55, 220, b.lg([[0, '#dff6ff'], [1, '#9fd8f0']]), 4)}${[0, 1, 2].map(k => rc(x + 50 + k * 50, 690, 36, 60, PAL[(i + k * 2) % PAL.length], 6)).join('')}${hi(x + 40, 560, 60, 160, 0.25, 6)}
          ${door(x + w * 0.62 + 20, 560, w * 0.28, 210, dk(c, 0.2))}</g>`).join('')}
        ${bunting(0, 1920, 110, 30, PAL)}
        ${rc(0, fl, 1920, 120, '#c9ccd6')}${Array.from({ length: 24 }, (_, k) => rc(k * 82, fl, 3, 120, '#a8acb8')).join('')}${rc(0, fl + 120, 1920, 200, '#4a4f5c')}${Array.from({ length: 12 }, (_, k) => rc(k * 170 + 40, fl + 210, 90, 12, '#fff', 3, 'opacity=".8"')).join('')}
        ${[200, 960, 1720].map((x, i) => lamppost(b, x, fl + 110, '#fff6c8', i)).join('')}`;
      const front = `${tree(80, 1060, 1.1, '#3fbf6a', 3)}${tree(1850, 1080, 1.2, '#2f9e57', 5)}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { signs: SH.map(([x, w]) => [x + w / 2, 435]), signW: 320 } };
    },

    /* gold-rush town at sunset: wooden fronts, the SHOVELS shop dead centre, cacti, barrels, mountains */
    goldtown() { return goldtownV(false); },
    goldtownNight() { return goldtownV(true); },

    /* a keynote arena: giant screen, lasers, speaker stacks, a sea of heads */
    keynote() {
      const b = B(), f = B();
      const back = `
        <rect width="1920" height="1080" fill="${b.lg([[0, '#0b0a24'], [1, '#1f1450']])}"/>${starsV(40, 9, 1920, 300)}
        ${[[300, '#2fb5ff'], [700, '#ff7eb6'], [1220, '#3ccf7e'], [1620, '#ffd84a']].map(([x, c], i) => laser(b, x, 700, 760, c, i, 22)).join('')}
        ${rc(450, 80, 1020, 500, '#05060f', 16)}${rc(470, 100, 980, 460, b.lg([[0, '#1a2a6a'], [1, '#0e1640']]), 8)}${bulbs(470, 92, 1450, 92, 30, '#7fe8ff', 2)}
        ${[[200, 1], [1720, 2]].map(([x, i]) => `<g>${rc(x - 90, 300, 180, 420, '#15162a', 10)}${[0, 1, 2].map(k => `<circle cx="${x}" cy="${380 + k * 120}" r="44" fill="#2b2d4a"/><circle cx="${x}" cy="${380 + k * 120}" r="20" fill="#0a0b18"/><circle cx="${x}" cy="${380 + k * 120}" r="44" fill="none" stroke="#3b3f6a" stroke-width="5"/>`).join('')}${hi(x - 80, 310, 30, 300, 0.1, 8)}</g>`).join('')}
        ${rc(300, 620, 1320, 120, '#1d1a3a', 8)}${rc(300, 620, 1320, 14, '#7fe8ff')}${bulbs(320, 700, 1600, 700, 34, '#ffd84a', 7)}
        ${glow(b, 960, 600, 420, '#7f9cff', 0.25)}`;
      const front = `${crowd(-20, 1960, 800, 6, 21, 1.35, ['#2b2d4a', '#3b3f6a', '#1d1a3a', '#4a3f7a'], 0)}${Array.from({ length: 14 }, (_, k) => `<rect class="zbl" x="${80 + k * 132}" y="${790 + (k % 3) * 40}" width="10" height="16" rx="3" fill="#fff"/>`).join('')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { screen: [470, 100, 980, 460], stage: [300, 520, 1320, 120] } };
    },

    /* a marble HQ lobby with a revolving door, reception desk, plants and a lift */
    lobby() {
      const b = B(), f = B(), fl = 800;
      const back = `
        ${sky(b, fl, [[0, '#e8ecf4'], [1, '#cfd6e6']])}${Array.from({ length: 8 }, (_, k) => rc(k * 260, 0, 6, fl, '#b8c0d4')).join('')}
        ${rc(560, 90, 800, 610, '#2b3142', 10)}${rc(576, 106, 768, 578, b.lg([[0, '#7fc8ff'], [1, '#d8f0ff']]), 4)}${skyline(684, 120, '#9fb8d8', '', 5, 0.8, 8)}
        <g>${rc(700, 200, 520, 500, 'none', 260, 'stroke="#c9ccd6" stroke-width="14"')}${rc(700, 186, 520, 30, '#2b3142', 8)}
          ${[0, 1, 2, 3].map(k => `<g class="zrev" data-cx="960" data-i="${k}" data-sp="0.9"><rect x="958" y="226" width="250" height="460" fill="#bfeaff" opacity=".35" stroke="#e8f8ff" stroke-width="5"/></g>`).join('')}${rc(950, 216, 20, 480, '#2b3142', 6)}</g>
        ${rc(560, 70, 800, 28, '#2b3142', 6)}<text x="960" y="62" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="34" letter-spacing="10" fill="#2b3142">HEADQUARTERS</text>
        ${[0, 1].map(k => `<g>${rc(120 + k * 1480, 260, 200, 440, '#9aa3b8', 6)}${rc(132 + k * 1480, 272, 86, 428, '#c9d0de')}${rc(222 + k * 1480, 272, 86, 428, '#c9d0de')}${rc(170 + k * 1480, 230, 100, 24, '#1d2233', 6)}<text x="${220 + k * 1480}" y="249" text-anchor="middle" font-family="Geist Mono" font-weight="700" font-size="18" fill="#3ccf7e">${k ? '42' : '7'}</text></g>`).join('')}
        ${clockW(1500, 140, 50, '#2b3142')}${frameArt(b, 380, 300, 120, 160, '#2b3142', 'sunset')}${frameArt(b, 1420, 300, 120, 160, '#2b3142')}
        ${crowd(560, 1360, 660, 1, 121, 0.7, ['#2b3142', '#3b5bdb', '#c2304a', '#5b6478'])}
        ${tiles(fl, 6, 12, '#f4f6fb', '#d8deea', 960)}${shadow(b, 960, fl + 40, 420, 30, 0.25)}`;
      const front = `
        <g>${rc(80, 760, 420, 160, '#3b5bdb', 16)}${rc(80, 740, 420, 30, '#2b3f9a', 10)}${rc(100, 790, 380, 10, '#fff', 4, 'opacity=".3"')}${mug(150, 740, '#ffd84a', true)}</g>
        ${plantV(560, 1040, 1.6, '#c9ccd6')}${plantV(1380, 1040, 1.6, '#c9ccd6', 'snake')}${plantV(1840, 1030, 1.3, '#2b3142')}
        ${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { door: [700, 200, 520, 500] } };
    },

    /* a desert construction site: cranes with swinging hooks, half-built halls, heat, trucks, a banner */
    desert() {
      const b = B(), f = B(), hz = 620;
      const back = `
        ${sky(b, hz, [[0, '#ffb35a'], [0.6, '#ffd98a'], [1, '#fff0c4']])}<circle cx="1560" cy="180" r="90" fill="#fff6c8"/>${glow(b, 1560, 180, 300, '#fff6c8', 0.55)}
        <path d="M0 ${hz} L180 500 L320 540 L440 470 L640 ${hz} Z" fill="#e0905a"/><path d="M1200 ${hz} L1380 520 L1500 560 L1660 480 L1920 ${hz} Z" fill="#d98050"/>
        ${[[300, 1], [1500, 2]].map(([x, i]) => `<g>${Array.from({ length: 12 }, (_, k) => rc(x - 14, 60 + k * 46, 28, 46, k % 2 ? '#ffb020' : '#e89a10', 0) + `<path d="M${x - 14} ${60 + k * 46} L${x + 14} ${106 + k * 46}" stroke="#a86a00" stroke-width="3"/>`).join('')}
          ${rc(x - 260, 50, 620, 26, '#ffb020')}${Array.from({ length: 13 }, (_, k) => `<path d="M${x - 260 + k * 48} 50 L${x - 236 + k * 48} 76" stroke="#a86a00" stroke-width="3"/>`).join('')}${rc(x - 40, 20, 80, 40, '#2b3142', 6)}
          ${pend(x + 300, 76, 5, i, `<line x1="${x + 300}" y1="76" x2="${x + 300}" y2="360" stroke="#2b3142" stroke-width="4"/><path d="M${x + 288} 360 h24 v20 q-12 22 -24 0 Z" fill="#ff5d5d"/>${rc(x + 250, 384, 100, 40, '#8a93a8', 4)}`)}</g>`).join('')}
        ${[[560, 300], [960, 360], [1360, 280]].map(([x, h], i) => `<g>${rc(x - 170, hz - h, 340, h, '#c9ccd6')}${Array.from({ length: 8 }, (_, k) => rc(x - 170 + k * 48, hz - h, 6, h, '#8a93a8')).join('')}${Array.from({ length: Math.floor(h / 50) }, (_, k) => rc(x - 170, hz - h + k * 50, 340, 6, '#8a93a8')).join('')}${rc(x - 170, hz - h * 0.45, 340 * (0.4 + i * 0.2), h * 0.45, '#e8ecf4')}${Array.from({ length: 6 }, (_, k) => `<rect class="${k % 3 ? '' : 'zbl'}" x="${x - 150 + k * 52}" y="${hz - 60}" width="30" height="20" fill="#2fb5ff"/>`).join('')}</g>`).join('')}
        ${rc(0, hz, 1920, 1080 - hz, b.lg([[0, '#f2c27a'], [1, '#e0a05a']]))}${Array.from({ length: 40 }, (_, k) => `<ellipse cx="${hash(k + 4) * 1920}" cy="${hz + 30 + hash(k * 3) * 380}" rx="${20 + hash(k) * 40}" ry="5" fill="#d08a4a" opacity=".5"/>`).join('')}
        ${Array.from({ length: 8 }, (_, k) => `<path d="M${200 + k * 210} ${hz + 120} l14 -40 l14 40 Z" fill="#ff7a1a"/><rect x="${204 + k * 210}" y="${hz + 96}" width="20" height="6" fill="#fff"/>`).join('')}
        ${[[300, '#ffd84a'], [1600, '#ff7a45']].map(([x, c], i) => `<g transform="translate(${x},${hz + 260}) scale(${i ? -1.1 : 1.1},1.1)">${rc(-120, -90, 170, 80, c, 10)}${rc(50, -120, 90, 110, dk(c, 0.1), 10)}${rc(66, -108, 60, 44, '#bfe8ff', 6)}<circle cx="-70" cy="0" r="28" fill="#2b2b3a"/><circle cx="90" cy="0" r="28" fill="#2b2b3a"/><circle cx="-70" cy="0" r="10" fill="#c9ccd6"/><circle cx="90" cy="0" r="10" fill="#c9ccd6"/>${hi(-110, -84, 90, 6, 0.3)}</g>`).join('')}
        ${[660, 1260].map(x => rc(x - 6, 120, 12, 300, '#7a5a2a')).join('')}`;
      const front = `${Array.from({ length: 28 }, (_, k) => rc(k * 72, 960, 8, 120, '#c9ccd6') + rc(k * 72, 980, 72, 4, '#c9ccd6')).join('')}${motes(30, 0, 300, 1920, 600, 17, '#fff0c4')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { banner: [660, 140, 600, 120], halls: [390, 260, 1140, 360] } };
    },

    /* a trading floor: a wall of red/green screens, a ticker, desks, and a fish tank in the middle */
    trading() {
      const b = B(), f = B(), fl = 700;
      const back = `
        ${sky(b, fl, [[0, '#14182a'], [1, '#22284a']])}
        ${Array.from({ length: 24 }, (_, k) => { const x = 60 + (k % 8) * 228, y = 70 + Math.floor(k / 8) * 150; return monitorW(b, x, y, 190, 110, (k * 7) % 3 ? '#1f8a4a' : '#c2304a'); }).join('')}
        ${rc(0, 520, 1920, 54, '#05060f')}${'NVDA +3.2  MSFT +1.1  ORCL +4.8  AMZN +0.9  META +2.2  GOOG +1.4  AI ++++ '.split('').map((ch, i) => `<text class="zflap" data-ch="${ch}" x="${20 + i * 25}" y="558" font-family="Geist Mono" font-weight="700" font-size="30" fill="${i % 14 < 7 ? '#3ccf7e' : '#ffd84a'}">${ch}</text>`).join('')}
        ${rc(0, fl, 1920, 1080 - fl, '#2a3150')}${Array.from({ length: 14 }, (_, k) => rc(k * 140, fl, 70, 380, '#323a5e')).join('')}
        ${[[720, 0.9], [820, 1.05]].map(([y, s], r) => Array.from({ length: 6 }, (_, k) => { const x = 140 + k * 320 + r * 60; return x > 760 && x < 1160 ? '' : `<g>${rc(x - 120 * s, y, 240 * s, 22, '#5a6478', 6)}${rc(x - 110 * s, y + 22, 220 * s, 60, '#3b4256')}${rc(x - 90 * s, y - 80 * s, 80 * s, 56 * s, '#1d2233', 4)}${rc(x - 84 * s, y - 74 * s, 68 * s, 44 * s, k % 2 ? '#3ccf7e' : '#ff5d5d', 3)}${rc(x + 10 * s, y - 80 * s, 80 * s, 56 * s, '#1d2233', 4)}${rc(x + 16 * s, y - 74 * s, 68 * s, 44 * s, '#2fb5ff', 3)}${mug(x + 100 * s, y, PAL[k % 5], false)}</g>`; }).join('')).join('')}
        <g>${rc(800, 560, 320, 260, '#2b3142', 10)}${rc(812, 572, 296, 236, b.lg([[0, '#7fe8ff', 0.8], [1, '#1f7ab0', 0.9]]), 6)}${Array.from({ length: 12 }, (_, k) => `<circle class="zbub" data-i="${k}" cx="${830 + hash(k + 3) * 260}" cy="${790 - hash(k) * 40}" r="${4 + hash(k * 3) * 6}" fill="#fff" opacity=".6"/>`).join('')}${[0, 1, 2, 3, 4].map(k => `<path d="M${830 + k * 60} 808 q10 -40 0 -70 q-10 -30 6 -60" fill="none" stroke="#3ccf7e" stroke-width="8"/>`).join('')}${rc(800, 548, 320, 20, '#3b4256', 6)}${hi(820, 580, 60, 200, 0.2, 6)}</g>
        ${[300, 960, 1620].map((x, i) => cagedLamp(b, x, 0, 40, '#fff6c8', 30 + i)).join('')}`;
      const front = `${Array.from({ length: 7 }, (_, k) => rc(k * 300 - 40, 960, 220, 120, '#3b4256', 30)).join('')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { tank: [812, 572, 296, 236], wall: [40, 60, 1840, 450] } };
    },

    /* a candle-lit restaurant: wine racks, a chandelier, a long table set for a dinner with reporters */
    restaurant() {
      const b = B(), f = B(), fl = 720;
      const back = `
        ${sky(b, fl, [[0, '#4a1f2a'], [1, '#6e2c3a']])}${Array.from({ length: 20 }, (_, k) => `<path d="M${k * 100} 0 q50 40 0 80 q-50 40 0 80 q50 40 0 80 q-50 40 0 80 q50 40 0 80 q-50 40 0 80" fill="none" stroke="#fff" stroke-width="3" opacity=".05"/>`).join('')}
        ${[[60, '#3a1a20'], [1540, '#3a1a20']].map(([x, c]) => `<g>${rc(x, 120, 320, 560, c, 6)}${Array.from({ length: 8 }, (_, r) => Array.from({ length: 6 }, (_, k) => `<circle cx="${x + 30 + k * 52}" cy="${150 + r * 66}" r="20" fill="#1d0c10"/><circle cx="${x + 30 + k * 52}" cy="${150 + r * 66}" r="12" fill="${['#5a1020', '#2f5a2a', '#7a5a1a'][(r + k) % 3]}"/>`).join('')).join('')}</g>`).join('')}
        ${win(b, 500, 140, 360, 380, [[0, '#0e1236'], [1, '#2a2f6a']], '#c9a24a', skyline(520, 80, '#1a1f4a', '#ffd36b', 19, 0.6, 8))}${win(b, 1060, 140, 360, 380, [[0, '#0e1236'], [1, '#2a2f6a']], '#c9a24a', skyline(520, 70, '#1a1f4a', '#ffd36b', 23, 0.6, 8))}
        ${pend(960, 0, 2, 4, `<line x1="960" y1="0" x2="960" y2="120" stroke="#c9a24a" stroke-width="4"/><path d="M840 150 Q960 110 1080 150 Q960 200 840 150 Z" fill="#c9a24a"/>${[-100, -50, 0, 50, 100].map(d => `<rect x="${956 + d}" y="${120 + Math.abs(d) * 0.1}" width="8" height="26" fill="#fff8e6"/><ellipse class="zglow" data-i="${(d + 100) / 50}" cx="${960 + d}" cy="${114 + Math.abs(d) * 0.1}" rx="5" ry="9" fill="#ffd84a"/>`).join('')}${[-80, -30, 30, 80].map(d => `<line x1="${960 + d}" y1="150" x2="${960 + d * 1.1}" y2="190" stroke="#c9a24a" stroke-width="3"/><circle cx="${960 + d * 1.1}" cy="194" r="6" fill="#ffe9a8"/>`).join('')}`)}${glow(b, 960, 160, 260, '#ffd84a', 0.4)}
        ${rc(0, fl, 1920, 1080 - fl, b.lg([[0, '#3a1a14'], [1, '#22100c']]))}${tiles(fl, 6, 12, '#4a2418', '#3a1a10', 960)}
        ${shadow(b, 960, 820, 640, 40, 0.4)}
        <g>${rc(320, 600, 1280, 40, '#fffaf0', 8)}${rc(320, 636, 1280, 150, '#f0e8d8')}${Array.from({ length: 16 }, (_, k) => `<path d="M${320 + k * 80} 640 q40 30 80 0" fill="none" stroke="#d8cbb0" stroke-width="3"/>`).join('')}
          ${Array.from({ length: 8 }, (_, k) => `<ellipse cx="${400 + k * 160}" cy="612" rx="44" ry="12" fill="#fff" stroke="#c9ccd6" stroke-width="3"/><path d="M${446 + k * 160} 612 l8 -40 h14 l8 40 Z" fill="#cfefff" opacity=".7"/><path d="M${448 + k * 160} 590 h26" stroke="#7a1a2a" stroke-width="10" opacity=".8"/>`).join('')}
          ${[560, 960, 1360].map((x, i) => `<rect x="${x - 6}" y="540" width="12" height="60" fill="#fff8e6"/><ellipse class="zglow" data-i="${i + 3}" cx="${x}" cy="532" rx="7" ry="13" fill="#ffd84a"/>${glow(b, x, 532, 90, '#ffd84a', 0.5)}`).join('')}</g>`;
      const front = `${Array.from({ length: 6 }, (_, k) => `<g>${rc(340 + k * 240, 820, 120, 200, '#5a2a1a', 20)}${rc(354 + k * 240, 834, 92, 160, '#7a3a24', 14)}${hi(360 + k * 240, 840, 40, 5, 0.2)}</g>`).join('')}${motes(24, 300, 100, 1300, 500, 77, '#ffd84a')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { table: [320, 560, 1280, 80] } };
    },

    /* a sunny suburban street with a kid's lemonade stand */
    lemonade() {
      const b = B(), f = B(), fl = 720;
      const back = `
        ${sky(b, 560, [[0, '#4ab8ff'], [1, '#dff4ff']])}<circle cx="1700" cy="130" r="70" fill="#fff3a0"/>${glow(b, 1700, 130, 220, '#fff3a0', 0.5)}${cloud(300, 120, 1)}${cloud(1100, 80, 0.8, '#fff', 4)}
        ${Array.from({ length: 4 }, (_, k) => `<path class="zbird" d="M${200 + k * 60} ${200 + k * 20} q12 -10 24 0 q12 -10 24 0" fill="none" stroke="#2b3142" stroke-width="4"/>`).join('')}
        ${[[100, '#ff7a45', '#c2304a'], [720, '#ffd84a', '#3f8fd6'], [1340, '#9b6bff', '#2f6f8f']].map(([x, c, r], i) => `<g>${rc(x, 300, 480, 320, c)}${Array.from({ length: 9 }, (_, k) => rc(x, 300 + k * 36, 480, 3, dk(c, 0.15))).join('')}<path d="M${x - 40} 310 L${x + 240} 150 L${x + 520} 310 Z" fill="${r}"/>${Array.from({ length: 5 }, (_, k) => `<path d="M${x - 40 + k * 56} ${310 - k * 32} L${x + 520 - k * 56} ${310 - k * 32}" stroke="${dk(r, 0.2)}" stroke-width="3"/>`).join('')}${win(b, x + 50, 370, 110, 110, null, '#fff')}${win(b, x + 320, 370, 110, 110, null, '#fff')}${door(x + 200, 460, 80, 160, dk(r, 0.1))}${rc(x + 360, 190, 40, 80, '#8a3a2a')}</g>`).join('')}
        ${rc(0, 610, 1920, 120, '#5cbf7a')}${Array.from({ length: 60 }, (_, k) => `<g>${rc(k * 32, 560, 20, 90, '#fffaf0', 4)}<path d="M${k * 32} 560 l10 -14 l10 14 Z" fill="#fffaf0"/></g>`).join('')}${rc(0, 600, 1920, 10, '#e8e2d0')}
        ${rc(0, fl, 1920, 120, '#d8dce6')}${Array.from({ length: 16 }, (_, k) => rc(k * 120, fl, 3, 120, '#b8bcc8')).join('')}${rc(0, fl + 120, 1920, 240, '#4a4f5c')}${Array.from({ length: 10 }, (_, k) => rc(k * 200 + 30, fl + 230, 110, 12, '#ffd84a', 3)).join('')}
        ${car(1500, fl + 200, '#ff5d5d', 1)}
        <g>${rc(780, 540, 360, 30, '#ffd84a', 6)}${awning(780, 470, 360, '#ffd84a', '#fff')}${rc(790, 570, 340, 200, '#ffb020', 6)}${rc(800, 580, 320, 30, '#e8a92a')}${rc(780, 470, 12, 300, '#c98a4a')}${rc(1128, 470, 12, 300, '#c98a4a')}<text x="960" y="680" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="44" fill="#fff8e6">LEMONADE</text>${rc(880, 700, 160, 40, '#fff8e6', 6)}<text x="960" y="730" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="28" fill="#c2304a">25¢</text>
          ${jar(860, 540, '#ffd84a', 1.1)}${jar(1060, 540, '#3ccf7e', 1)}<g transform="translate(960,540)">${rc(-30, -70, 60, 70, '#fff6c8', 8, 'opacity=".85"')}${rc(-26, -40, 52, 36, '#ffe066', 6)}</g></g>`;
      const front = `${tree(100, 1080, 1.4, '#3fbf6a', 2)}${tree(1820, 1080, 1.2, '#2f9e57', 6)}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { stand: [780, 470, 360, 300] } };
    },

    /* a neon casino: marquee bulbs, slot machines, a spinning roulette wheel, a green felt table */
    casino() {
      const b = B(), f = B(), fl = 700;
      const back = `
        ${sky(b, fl, [[0, '#1a0a3a'], [1, '#3a0f5a']])}${Array.from({ length: 12 }, (_, k) => `<path d="M${k * 170} 0 L${k * 170 + 85} 120 L${k * 170 + 170} 0" fill="none" stroke="#ff7eb6" stroke-width="3" opacity=".25"/>`).join('')}
        ${rc(560, 50, 800, 110, '#2a0a3a', 20)}${bulbs(580, 60, 1340, 60, 28, '#ffe27a', 1)}${bulbs(580, 150, 1340, 150, 28, '#ffe27a', 9)}<text x="960" y="128" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="64" letter-spacing="10" fill="#ff4fa3">JACKPOT</text>
        ${Array.from({ length: 8 }, (_, k) => slot(150 + k * 230 + (k > 3 ? 40 : 0), 640, PAL[(k * 3) % PAL.length], k)).join('')}
        ${[[320, 1], [1600, 2]].map(([x, i]) => cagedLamp(b, x, 0, 60, '#ff9be0', 40 + i)).join('')}
        ${rc(0, fl, 1920, 1080 - fl, '#5a0f2a')}${Array.from({ length: 8 }, (_, r) => Array.from({ length: 16 }, (_, k) => `<circle cx="${k * 128 + (r % 2) * 64}" cy="${fl + 20 + r * 48}" r="14" fill="#ffb020" opacity=".25"/>`).join('')).join('')}
        <g transform="translate(240,820)"><ellipse cx="0" cy="20" rx="190" ry="40" fill="#000" opacity=".3"/><circle r="170" fill="#7a4f2a"/><g class="zspin" data-sp="40">${Array.from({ length: 18 }, (_, k) => `<path d="M0 0 L${(150 * Math.cos(k * Math.PI / 9)).toFixed(1)} ${(150 * Math.sin(k * Math.PI / 9)).toFixed(1)} A150 150 0 0 1 ${(150 * Math.cos((k + 1) * Math.PI / 9)).toFixed(1)} ${(150 * Math.sin((k + 1) * Math.PI / 9)).toFixed(1)} Z" fill="${k % 2 ? '#c2304a' : '#1d1a2b'}"/>`).join('')}<circle r="70" fill="#c9a24a"/><path d="M-60 0 H60 M0 -60 V60" stroke="#8a6a24" stroke-width="10"/></g><circle r="20" fill="#f2c94c"/></g>`;
      const front = `<g>${rc(560, 760, 820, 220, '#1f7a43', 110)}${rc(580, 776, 780, 188, '#2f9e57', 100)}${rc(560, 760, 820, 220, 'none', 110, 'stroke="#7a4f2a" stroke-width="18"')}${Array.from({ length: 6 }, (_, k) => `<g transform="translate(${700 + k * 110},${850 + (k % 2) * 30})">${[0, 1, 2, 3].map(j => `<ellipse cx="0" cy="${-j * 8}" rx="26" ry="9" fill="${PAL[(k + j) % 6]}" stroke="#fff" stroke-width="3"/>`).join('')}</g>`).join('')}</g>${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { table: [580, 776, 780, 188] } };
    },

    /* an old marble bank vault: huge round door, deposit boxes, gold bars */
    vault() {
      const b = B(), f = B(), fl = 760;
      const back = `
        ${sky(b, fl, [[0, '#d8d2c4'], [1, '#bdb5a2']])}
        ${Array.from({ length: 8 }, (_, r) => Array.from({ length: 12 }, (_, k) => `<g>${rc(820 + k * 88, 100 + r * 76, 80, 68, '#c9a24a', 4)}${rc(828 + k * 88, 108 + r * 76, 64, 52, '#e2c06a', 3)}<circle cx="${860 + k * 88}" cy="${134 + r * 76}" r="7" fill="#8a6a24"/></g>`).join('')).join('')}
        <g transform="translate(400,420)"><circle r="330" fill="#8a93a8"/><circle r="300" fill="#b8c0d0"/><circle r="250" fill="#9aa3b8"/>${Array.from({ length: 16 }, (_, k) => `<circle cx="${(276 * Math.cos(k * Math.PI / 8)).toFixed(0)}" cy="${(276 * Math.sin(k * Math.PI / 8)).toFixed(0)}" r="14" fill="#6e7690"/>`).join('')}
          <g class="zspin" data-sp="14"><circle r="110" fill="#c9ccd6" stroke="#6e7690" stroke-width="8"/>${Array.from({ length: 6 }, (_, k) => `<rect x="-10" y="-200" width="20" height="90" rx="10" fill="#6e7690" transform="rotate(${k * 60})"/>`).join('')}${Array.from({ length: 24 }, (_, k) => `<rect x="-2" y="-106" width="4" height="${k % 2 ? 10 : 18}" fill="#2b3142" transform="rotate(${k * 15})"/>`).join('')}</g><circle r="30" fill="#2b3142"/>${hi(-220, -240, 200, 14, 0.3)}</g>
        ${[[60, 0], [1860, 0]].map(([x]) => `<g>${rc(x - 40, 0, 80, fl, '#e8e2d0')}${Array.from({ length: 4 }, (_, k) => rc(x - 30 + k * 18, 0, 6, fl, '#cfc6b0', 3)).join('')}</g>`).join('')}
        ${tiles(fl, 6, 12, '#e8e2d0', '#b8ae96', 960)}
        ${[[1080, 900], [1500, 940]].map(([x, y], j) => Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 - r }, (_, k) => `<g transform="translate(${x + (k - (3 - r) / 2) * 96},${y - r * 44})"><path d="M-44 0 L-34 -40 H34 L44 0 Z" fill="#f2c94c"/><path d="M-34 -40 H34 L28 -30 H-28 Z" fill="#ffe27a"/><path d="M-44 0 L-34 -40 L-28 -30 L-38 0 Z" fill="#c9a24a"/></g>`).join('')).join('')).join('')}`;
      const front = `${[[220, 1060], [1700, 1060]].map(([x, y], i) => `<g transform="translate(${x},${y})">${rc(-8, -200, 16, 200, '#c9a24a')}${rc(-30, -12, 60, 12, '#8a6a24', 4)}<circle cx="0" cy="-208" r="16" fill="#f2c94c"/></g>`).join('')}${pend(960, 940, 1.2, 9, `<path d="M220 860 Q960 980 1700 860" fill="none" stroke="#6e1020" stroke-width="22" stroke-linecap="round"/><path d="M220 860 Q960 980 1700 860" fill="none" stroke="#c2304a" stroke-width="14" stroke-linecap="round"/>`)}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { center: [700, 200, 900, 560], door: [70, 90, 660, 660] } };
    },

    /* a party hall: streamers, balloons, a disco ball, a long table for a birthday cake */
    party() {
      const b = B(), f = B(), fl = 720;
      const back = `
        ${sky(b, fl, [[0, '#5a2a8a'], [1, '#8a3aa8']])}${Array.from({ length: 10 }, (_, r) => Array.from({ length: 20 }, (_, k) => `<path d="M${k * 100 + (r % 2) * 50} ${40 + r * 70} l12 12 l-12 12 l-12 -12 Z" fill="#ffd84a" opacity=".08"/>`).join('')).join('')}
        ${[0, 1, 2].map(k => bunting(-20, 1940, 40 + k * 60, 40 + k * 10, PAL.slice(k * 3))).join('')}${stringLights(0, 1920, 250, 40, 11)}
        <g transform="translate(960,90)"><line x1="0" y1="-90" x2="0" y2="0" stroke="#c9ccd6" stroke-width="4"/><g class="zspin" data-sp="30"><circle r="60" fill="#c9d4e6"/>${Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, k) => rc(-54 + k * 18, -54 + r * 18, 16, 16, (r + k) % 3 ? '#e8f0ff' : '#8fa8d8', 2)).join('')).join('')}</g></g>
        ${[120, 300, 1620, 1800].map((x, i) => [0, 1, 2].map(k => balloon(x + k * 50 - 50, 520 - (k % 2) * 60, PAL[(i * 3 + k) % 8], i * 3 + k, 1)).join('')).join('')}
        ${rc(0, fl, 1920, 1080 - fl, b.lg([[0, '#3a1a5a'], [1, '#22103a']]))}${Array.from({ length: 6 }, (_, r) => Array.from({ length: 12 }, (_, k) => rc(k * 160 + (r % 2) * 80, fl + r * 60, 80, 60, ['#ff7eb6', '#7fe8ff', '#ffd84a'][(r + k) % 3], 0, 'opacity=".22"')).join('')).join('')}
        ${[[300, 1], [700, 2], [1220, 3], [1620, 4]].map(([x, i]) => laser(b, x, 720, 700, ['#ff7eb6', '#7fe8ff', '#ffd84a', '#3ccf7e'][i - 1], i + 4, 18)).join('')}
        ${shadow(b, 960, 860, 520, 36, 0.4)}
        <g>${rc(460, 640, 1000, 40, '#fff3fb', 8)}${rc(460, 676, 1000, 160, '#ffd6ec')}${Array.from({ length: 12 }, (_, k) => `<path d="M${460 + k * 84} 680 q42 34 84 0" fill="none" stroke="#ff7eb6" stroke-width="5"/>`).join('')}
          ${[[560, '#3f8fd6'], [640, '#ff5d5d'], [1300, '#3ccf7e'], [1380, '#ffd84a']].map(([x, c]) => `<g>${rc(x - 34, 572, 68, 68, c, 6)}${rc(x - 6, 572, 12, 68, '#fff', 0, 'opacity=".8"')}<path d="M${x} 572 q-24 -26 -30 0 M${x} 572 q24 -26 30 0" fill="none" stroke="#fff" stroke-width="6"/></g>`).join('')}</g>`;
      const front = `${confetti(70, 5, 0, 1920, 1200)}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { table: [460, 560, 1000, 100], cake: [960, 640] } };
    },

    /* an amusement park at dusk: ferris wheel, striped tents, string lights; a coaster is drawn by the page */
    amusement() {
      const b = B(), f = B(), fl = 820;
      const back = `
        ${sky(b, fl, [[0, '#2a1a5a'], [0.5, '#c2367a'], [1, '#ffb35a']])}${starsV(30, 13, 1920, 300)}
        <g transform="translate(1560,420)">${rc(-10, 0, 20, 400, '#5b2a6a')}<path d="M0 0 L-160 400 M0 0 L160 400" stroke="#5b2a6a" stroke-width="14"/>
          <g class="zspin" data-sp="10"><circle r="300" fill="none" stroke="#ffd84a" stroke-width="8"/><circle r="250" fill="none" stroke="#ffd84a" stroke-width="3"/>${Array.from({ length: 12 }, (_, k) => `<line x1="0" y1="0" x2="${(300 * Math.cos(k * Math.PI / 6)).toFixed(0)}" y2="${(300 * Math.sin(k * Math.PI / 6)).toFixed(0)}" stroke="#ffd84a" stroke-width="4"/><circle class="zbl" cx="${(300 * Math.cos(k * Math.PI / 6)).toFixed(0)}" cy="${(300 * Math.sin(k * Math.PI / 6)).toFixed(0)}" r="9" fill="#fff6c8"/>`).join('')}</g>
          ${Array.from({ length: 12 }, (_, k) => `<g class="zfw" data-k="${k}">${rc(-30, 0, 60, 46, PAL[k % 8], 10)}${rc(-22, 6, 44, 18, '#bfe8ff', 4)}</g>`).join('')}<circle r="26" fill="#ffd84a"/></g>
        ${[[200, '#ff5d5d'], [560, '#3f8fd6']].map(([x, c], i) => `<g>${Array.from({ length: 8 }, (_, k) => `<path d="M${x} ${560 - i * 40} L${x - 200 + k * 50} ${fl} L${x - 150 + k * 50} ${fl} Z" fill="${k % 2 ? c : '#fff'}"/>`).join('')}${pennant(x - 12, 500 - i * 40, 24, 30, '#ffd84a', '', 50 + i)}</g>`).join('')}
        ${stringLights(0, 1100, 470, 40, 31)}${stringLights(700, 1920, 520, 30, 41)}
        ${rc(0, fl, 1920, 260, '#3a2a4a')}${Array.from({ length: 20 }, (_, k) => rc(k * 100, fl, 50, 260, '#43314f')).join('')}
        ${[100, 900, 1800].map((x, i) => lamppost(b, x, fl + 60, '#ffe39a', i + 5)).join('')}
        <g>${rc(980, 640, 180, 180, '#ffd84a', 6)}<path d="M960 640 L1070 560 L1180 640 Z" fill="#c2304a"/>${rc(1010, 680, 120, 70, '#2b3142', 6)}<text x="1070" y="730" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="26" fill="#ffd84a">TICKETS</text></g>`;
      const front = `${crowd(-20, 1960, 990, 2, 51, 1.2, ['#3a2a4a', '#4a3a5a', '#2a1a3a'])}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { track: [120, 160, 1300, 620] } };
    },

    /* a rain-soaked city street at night: skyline, a giant video billboard, wet reflections, rain */
    raincity() {
      const b = B(), f = B(), fl = 760;
      const back = `
        ${sky(b, fl, [[0, '#0a0f24'], [1, '#1f2a50']])}${skyline(fl, 260, '#141c3a', '#ffd36b', 61, 1, 13)}
        <g>${rc(1020, 110, 760, 420, '#05060f', 12)}${rc(1036, 126, 728, 388, b.lg([[0, '#2a0a1a'], [1, '#5a0f2a']]), 6)}${bulbs(1036, 118, 1764, 118, 26, '#ff5d5d', 13)}${rc(1380, 530, 30, 230, '#2b3142')}</g>
        ${rc(0, fl, 1920, 320, b.lg([[0, '#1d2440'], [1, '#0e1226']]))}${Array.from({ length: 30 }, (_, k) => `<rect x="${hash(k + 7) * 1900}" y="${fl + 20 + hash(k * 3) * 280}" width="${40 + hash(k) * 120}" height="5" rx="2" fill="${['#ffd36b', '#ff5d5d', '#7fe8ff'][k % 3]}" opacity=".35"/>`).join('')}
        ${Array.from({ length: 8 }, (_, k) => rc(k * 260 + 60, fl + 130, 140, 16, '#fff', 3, 'opacity=".55"')).join('')}
        ${[220, 760, 1300, 1840].map((x, i) => lamppost(b, x, fl + 40, '#ffe39a', i + 8)).join('')}
        ${car(500, fl + 230, '#3b5bdb', 0.9)}${car(1500, fl + 280, '#ffb020', 1, true)}
        ${[[700, 1000], [1250, 980]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="140" ry="18" fill="#7fe8ff" opacity=".18"/>`).join('')}`;
      const front = `${rain(150, 11, 0, 0, 1920, 1080, '#bfe2ff', 1300)}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { billboard: [1036, 126, 728, 388] } };
    },

    /* a stock-exchange balcony in a thunderstorm: tall windows, lightning, columns, the opening bell, a ticker */
    exchange() {
      const b = B(), f = B(), fl = 760;
      const back = `
        ${sky(b, fl, [[0, '#2a3150'], [1, '#3b4468']])}
        ${[200, 620, 1300, 1720].map((x, i) => `<g>${rc(x - 130, 70, 260, 480, '#14182e', 130)}${rc(x - 116, 84, 232, 452, b.lg([[0, '#1a2040'], [1, '#3a4470']]), 116)}${rain(14, i * 7, x - 110, 90, 220, 440, '#9fb8e0', 500)}
          <path class="zflk" data-i="${i * 3}" d="M${x + 20} 110 L${x - 30} 260 L${x + 10} 260 L${x - 40} 440" fill="none" stroke="#fff" stroke-width="7" opacity="0"/><rect class="zflk" data-i="${i * 3}" x="${x - 116}" y="84" width="232" height="452" rx="116" fill="#e8f0ff" opacity="0"/>
          ${rc(x - 130, 300, 260, 10, '#14182e')}${rc(x - 4, 84, 8, 452, '#14182e')}</g>`).join('')}
        ${[410, 1510].map(x => `<g>${rc(x - 50, 40, 100, fl - 40, '#e8e2d0')}${Array.from({ length: 5 }, (_, k) => rc(x - 40 + k * 18, 60, 6, fl - 80, '#cfc6b0', 3)).join('')}${rc(x - 64, 30, 128, 30, '#d8cfb6')}</g>`).join('')}
        <g>${rc(860, 330, 200, 170, '#7a4f2a', 8)}${rc(840, 310, 240, 30, '#5a3a22', 8)}<g transform="translate(960,250)">${pend(0, -60, 8, 4, `<line x1="0" y1="-60" x2="0" y2="-20" stroke="#5a3a22" stroke-width="5"/><path d="M-50 40 Q-46 -26 0 -26 Q46 -26 50 40 Z" fill="#f2c94c"/><rect x="-56" y="36" width="112" height="12" rx="6" fill="#c9a24a"/><circle cx="0" cy="54" r="10" fill="#8a6a24"/>`)}</g></g>
        ${rc(0, 560, 1920, 54, '#05060f')}${'OPENING BELL  ANT  $83  ++  NASDAQ  ++  '.split('').map((ch, i) => `<text class="zflap" data-ch="${ch}" x="${30 + i * 46}" y="600" font-family="Geist Mono" font-weight="700" font-size="34" fill="#3ccf7e">${ch}</text>`).join('')}
        ${rc(0, fl, 1920, 320, '#2b2f44')}`;
      const front = `${crowd(-20, 1960, 760, 3, 111, 1, ['#2b3142', '#3b4256', '#1f2a50', '#c2304a', '#3f8fd6'])}<g>${rc(-20, 820, 1960, 26, '#c9a24a', 8)}${Array.from({ length: 33 }, (_, k) => rc(k * 60, 846, 14, 140, '#c9a24a', 7)).join('')}${rc(-20, 980, 1960, 100, '#8a6a24')}</g>${confetti(60, 9, 300, 1300, 1100)}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { bell: [860, 160, 200, 340] } };
    },

    /* a strange hotel corridor in one-point perspective with three numbered doors at the end */
    hallway() {
      const b = B(), f = B(), vx = 960, vy = 470;
      const back = `
        <rect width="1920" height="1080" fill="#3a1f2a"/>
        <polygon points="0,0 1920,0 ${vx + 340},${vy - 230} ${vx - 340},${vy - 230}" fill="#e8d8b8"/>${Array.from({ length: 8 }, (_, k) => { const t = k / 8; return `<line x1="${t * 1920}" y1="0" x2="${vx - 340 + t * 680}" y2="${vy - 230}" stroke="#d4c09a" stroke-width="3"/>`; }).join('')}
        <polygon points="0,0 ${vx - 340},${vy - 230} ${vx - 340},${vy + 230} 0,1080" fill="${b.lg([[0, '#8a2a3a'], [1, '#6a1f2e']], [0, 0, 1, 0])}"/><polygon points="1920,0 ${vx + 340},${vy - 230} ${vx + 340},${vy + 230} 1920,1080" fill="${b.lg([[0, '#8a2a3a'], [1, '#6a1f2e']], [1, 0, 0, 0])}"/>
        ${Array.from({ length: 14 }, (_, k) => { const t = k / 14, x = t * (vx - 340), y1 = t * (vy - 230), y2 = 1080 - t * (1080 - vy - 230); return `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#a83a4c" stroke-width="5" opacity=".6"/><line x1="${1920 - x}" y1="${y1}" x2="${1920 - x}" y2="${y2}" stroke="#a83a4c" stroke-width="5" opacity=".6"/>`; }).join('')}
        ${[0.18, 0.42, 0.62].map((t, i) => { const x = t * (vx - 340), w = 120 * (1 - t), y = t * (vy - 230) + 300 * (1 - t), h = 520 * (1 - t); return `${rc(x + 20, y, w, h, '#5a3a22', 4)}${rc(1920 - x - 20 - w, y, w, h, '#5a3a22', 4)}${glow(b, x + 20 + w + 40 * (1 - t), y - 20, 90 * (1 - t), '#ffd36b', 0.7)}${glow(b, 1920 - x - 60 * (1 - t) - w, y - 20, 90 * (1 - t), '#ffd36b', 0.7)}<circle class="zglow" data-i="${i}" cx="${x + 20 + w + 40 * (1 - t)}" cy="${y - 20}" r="${12 * (1 - t)}" fill="#ffe9a8"/><circle class="zglow" data-i="${i + 3}" cx="${1920 - x - 60 * (1 - t) - w}" cy="${y - 20}" r="${12 * (1 - t)}" fill="#ffe9a8"/>`; }).join('')}
        ${[0.08, 0.3, 0.52, 0.72].map((t, i) => { const x = t * (vx - 340) + 40 * (1 - t), w = 90 * (1 - t), y = t * (vy - 230) + 170 * (1 - t), h = 110 * (1 - t); return frameArt(b, x, y, w, h, '#c9a24a', i % 2 ? 'sunset' : '') + frameArt(b, 1920 - x - w, y, w, h, '#c9a24a', i % 2 ? '' : 'sunset'); }).join('')}
        ${Array.from({ length: 10 }, (_, r) => Array.from({ length: 6 }, (_, k) => { const t = k / 6 + 0.04, x = t * (vx - 340), y = t * (vy - 230) + (100 + r * 90) * (1 - t); return `<path d="M${x} ${y} l${8 * (1 - t)} ${10 * (1 - t)} l-${8 * (1 - t)} ${10 * (1 - t)} l-${8 * (1 - t)} -${10 * (1 - t)} Z" fill="#ffd36b" opacity=".18"/><path d="M${1920 - x} ${y} l${8 * (1 - t)} ${10 * (1 - t)} l-${8 * (1 - t)} ${10 * (1 - t)} l-${8 * (1 - t)} -${10 * (1 - t)} Z" fill="#ffd36b" opacity=".18"/>`; }).join('')).join('')}
        <rect x="${vx - 340}" y="${vy - 230}" width="680" height="460" fill="#c9b48a"/>${Array.from({ length: 10 }, (_, k) => rc(vx - 340 + k * 68, vy - 230, 3, 460, '#b8a27a')).join('')}
        ${[[690, '1'], [885, '2'], [1080, '3']].map(([x, k]) => door(x, 360, 150, 300, '#7a2a3a', k)).join('')}
        <polygon points="0,1080 ${vx - 340},${vy + 230} ${vx + 340},${vy + 230} 1920,1080" fill="#5a1a2a"/>
        ${Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, k) => { const t1 = r / 9, t2 = (r + 1) / 9, y1 = vy + 230 + (1080 - vy - 230) * t1 * t1, y2 = vy + 230 + (1080 - vy - 230) * t2 * t2, wa = 680 + (1920 - 680) * t1 * t1, wb = 680 + (1920 - 680) * t2 * t2;
          return (r + k) % 2 ? `<polygon points="${vx - wa / 2 + wa * k / 9},${y1} ${vx - wa / 2 + wa * (k + 1) / 9},${y1} ${vx - wb / 2 + wb * (k + 1) / 9},${y2} ${vx - wb / 2 + wb * k / 9},${y2}" fill="#ffb020" opacity=".35"/>` : ''; }).join('')).join('')}`;
      const front = `<rect class="zflk" data-i="7" width="1920" height="1080" fill="#000" opacity="0"/>${motes(20, 600, 300, 700, 500, 81, '#ffe9a8')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { doors: [[690, 360, 150, 300], [885, 360, 150, 300], [1080, 360, 150, 300]] } };
    },

    /* a year-2000 office: beige cubicles, CRT monitors, a water cooler, a HAPPY Y2K banner */
    office2000() {
      const b = B(), f = B(), fl = 700;
      const back = `
        ${sky(b, fl, [[0, '#e8dcc2'], [1, '#d8caa8']])}${Array.from({ length: 6 }, (_, k) => rc(k * 330, 0, 300, 60, '#f4f0e4', 4) + rc(k * 330 + 10, 10, 280, 40, '#fffdf4', 4)).join('')}
        ${rc(560, 110, 800, 380, '#fffdf4', 6)}${rc(560, 110, 800, 380, 'none', 6, 'stroke="#a8946a" stroke-width="8"')}${Array.from({ length: 6 }, (_, k) => rc(580, 160 + k * 60, 760, 2, '#d8caa8')).join('')}
        ${pend(960, 70, 1.5, 3, `<path d="M520 70 Q960 120 1400 70 L1400 110 Q960 160 520 110 Z" fill="#3f8fd6"/><text x="960" y="112" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="34" fill="#fff">HAPPY Y2K!</text>`)}
        ${clockW(1560, 180, 50, '#a8946a')}${[[150, '#c9ccd6'], [1700, '#c9ccd6']].map(([x, c]) => `<g>${rc(x - 70, 330, 140, 370, c, 4)}${[0, 1, 2, 3].map(k => rc(x - 60, 340 + k * 90, 120, 80, dk(c, 0.08), 4) + rc(x - 20, 374 + k * 90, 40, 10, '#6e7690', 4)).join('')}</g>`).join('')}
        <g>${rc(1820, 440, 70, 260, '#e8ecf4', 8)}${rc(1810, 300, 90, 150, '#9fd8ff', 30, 'opacity=".85"')}${Array.from({ length: 6 }, (_, k) => `<circle class="zbub" data-i="${k + 20}" cx="${1840 + hash(k) * 50}" cy="${430 - hash(k + 2) * 20}" r="${5 + hash(k) * 5}" fill="#fff" opacity=".7"/>`).join('')}</g>
        ${rc(0, fl, 1920, 1080 - fl, '#6e7f9a')}${Array.from({ length: 10 }, (_, r) => Array.from({ length: 24 }, (_, k) => `<rect x="${k * 80 + (r % 2) * 40}" y="${fl + r * 38}" width="4" height="4" fill="#5a6a84"/>`).join('')).join('')}
        ${[0, 1, 2, 3].map(k => `<g>${rc(60 + k * 470, 560, 440, 200, '#a8946a', 4)}${rc(70 + k * 470, 570, 420, 180, '#c4b28a', 2)}${Array.from({ length: 14 }, (_, j) => rc(76 + k * 470 + j * 30, 576, 3, 170, '#b4a27a')).join('')}${crt(260 + k * 470, 660, 0.9, ['#3fa86a', '#2f6fd6', '#7a3aa8', '#3fa86a'][k])}${mug(380 + k * 470, 660, PAL[k + 1], k % 2 === 0)}</g>`).join('')}`;
      const front = `${Array.from({ length: 4 }, (_, k) => `<g>${rc(150 + k * 470, 900, 140, 180, '#2b3142', 30)}${rc(160 + k * 470, 910, 120, 60, '#3b4256', 20)}</g>`).join('')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { wall: [580, 130, 760, 340] } };
    },

    /* a cutaway under a city street: cars above, soil layers, pipes, roots, and a bundle of dark fibre cables */
    fibre() {
      const b = B(), f = B(), gl = 290;
      const back = `
        ${sky(b, gl, [[0, '#4ab8ff'], [1, '#bfe8ff']])}${skyline(gl - 60, 70, '#8fa8d0', '', 71, 0.8, 14)}
        ${rc(0, gl - 70, 1920, 70, '#4a4f5c')}${Array.from({ length: 10 }, (_, k) => rc(k * 200 + 30, gl - 40, 100, 8, '#fff', 3, 'opacity=".8"')).join('')}
        <g class="zcar" data-sp="140" data-w="2400">${car(0, gl - 70, '#ff5d5d', 0.6)}</g><g class="zcar" data-sp="200" data-w="2400" data-o="900">${car(0, gl - 70, '#3ccf7e', 0.55)}</g><g class="zcar" data-sp="110" data-w="2400" data-o="1600">${car(0, gl - 70, '#ffd84a', 0.6)}</g>
        ${rc(0, gl, 1920, 30, '#c9ccd6')}
        ${[[gl + 30, '#8a5a34'], [gl + 220, '#7a4a2a'], [gl + 470, '#6a3e22'], [gl + 680, '#5a321c']].map(([y, c], i) => `<path d="M0 ${y} ${Array.from({ length: 13 }, (_, k) => `Q${k * 160 + 80} ${y + (hash(i * 9 + k) - 0.5) * 50} ${(k + 1) * 160} ${y}`).join(' ')} V1080 H0 Z" fill="${c}"/>`).join('')}
        ${Array.from({ length: 170 }, (_, k) => `<ellipse cx="${(hash(k + 31) * 1920).toFixed(0)}" cy="${(gl + 60 + hash(k * 3 + 1) * 720).toFixed(0)}" rx="${8 + hash(k) * 26}" ry="${6 + hash(k * 5) * 14}" fill="${['#a8784a', '#5a3a22', '#c9a27a', '#7a5a3a'][k % 4]}"/>`).join('')}
        ${Array.from({ length: 6 }, (_, k) => `<path class="zsway" data-i="${k}" d="M${200 + k * 300} ${gl + 30} q-30 60 10 120 q30 50 -10 110" fill="none" stroke="#5a3a22" stroke-width="${8 - k % 3}" stroke-linecap="round"/>`).join('')}
        ${pipe(`M0 ${gl + 420} H1920`, '#3f8fd6', 46)}${pipe(`M0 ${gl + 160} H700 Q740 ${gl + 160} 740 ${gl + 200} V${gl + 300} H1920`, '#ffb020', 30)}${valve(740, gl + 250, 26, '#ff5d5d', 0)}
        ${rc(0, gl + 560, 1920, 120, '#3a2616', 30)}${Array.from({ length: 14 }, (_, k) => `<path d="M0 ${gl + 580 + k * 7} C480 ${gl + 560 + k * 7} 1440 ${gl + 640 + k * 7} 1920 ${gl + 590 + k * 7}" fill="none" stroke="#2b3142" stroke-width="5"/>`).join('')}
        <path d="M1500 ${gl + 880} q20 -16 40 0 q20 16 40 0 q20 -16 40 0" fill="none" stroke="#ff9bb0" stroke-width="12" stroke-linecap="round"/>
        <g transform="translate(320,${gl + 760})"><path d="M0 0 q30 -40 60 0 q-30 30 -60 0 Z M8 -4 q22 -22 44 0" fill="none" stroke="#e8dcc2" stroke-width="4"/></g>`;
      const front = `${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { cable: [0, gl + 570, 1920, 110], surface: [0, 0, 1920, gl] } };
    },

    /* a moonlit field of switched-off data centres: dark boxes in rows, pylons, wind in the grass */
    darkfield() {
      const b = B(), f = B(), hz = 560;
      const back = `
        ${sky(b, hz, [[0, '#070b20'], [1, '#1c2a52']])}${starsV(90, 23, 1920, 480)}<circle cx="1500" cy="160" r="64" fill="#f4f0d8"/><circle cx="1480" cy="146" r="10" fill="#d8d2b4"/><circle cx="1520" cy="180" r="14" fill="#d8d2b4"/>${glow(b, 1500, 160, 260, '#f4f0d8', 0.3)}${cloud(300, 200, 0.9, '#2a3560', 3)}${cloud(1100, 120, 0.7, '#2a3560', 5)}
        <path d="M0 ${hz} Q480 ${hz - 60} 960 ${hz - 20} Q1440 ${hz + 10} 1920 ${hz - 40} V1080 H0 Z" fill="#14243a"/>
        ${Array.from({ length: 5 }, (_, r) => Array.from({ length: 8 - r }, (_, k) => { const s = 0.4 + r * 0.22, x = 120 + k * (1680 / (7 - r)) + r * 40, y = hz + 20 + r * r * 34;
          return `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${s.toFixed(2)})">${rc(-150, -120, 300, 120, '#1f2a40')}${rc(-150, -120, 300, 16, '#2b3654')}${Array.from({ length: 6 }, (_, j) => rc(-130 + j * 44, -90, 30, 50, '#141a2a', 3)).join('')}${rc(-30, -150, 60, 30, '#2b3654')}${hi(-140, -116, 120, 5, 0.08)}</g>`; }).join('')).join('')}
        ${[[300, 0.9], [1650, 1.1]].map(([x, s]) => `<g transform="translate(${x},${hz + 40}) scale(${s})"><path d="M-50 0 L0 -320 L50 0 M-34 -100 H34 M-20 -200 H20 M-80 -260 H80 M-60 -300 H60" fill="none" stroke="#3a4668" stroke-width="7"/></g>`).join('')}<path d="M300 ${hz - 220} Q980 ${hz - 120} 1650 ${hz - 290}" fill="none" stroke="#3a4668" stroke-width="3"/><path d="M300 ${hz - 260} Q980 ${hz - 160} 1650 ${hz - 330}" fill="none" stroke="#3a4668" stroke-width="3"/>
        ${Array.from({ length: 30 }, (_, k) => rc(k * 66, 900, 6, 120, '#2a3654') + rc(k * 66, 930, 66, 4, '#2a3654')).join('')}`;
      const front = `${Array.from({ length: 70 }, (_, k) => `<path class="zsway" data-i="${k % 9}" d="M${(k * 28 + hash(k) * 20).toFixed(0)} 1080 q-6 -60 ${(hash(k * 3) * 30 - 15).toFixed(0)} -${(70 + hash(k * 7) * 70).toFixed(0)}" fill="none" stroke="${k % 2 ? '#1f3a3a' : '#2a4a44'}" stroke-width="7" stroke-linecap="round"/>`).join('')}${motes(26, 0, 300, 1920, 600, 91, '#9fb8e0')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { field: [0, 560, 1920, 400] } };
    },

    /* a town square at dusk: a fountain, shops with lit signs (R.signs), bunting; the parade balloon is the page's */
    parade() {
      const b = B(), f = B(), fl = 760;
      const back = `
        ${sky(b, fl, [[0, '#3a2a7a'], [0.6, '#c25a8a'], [1, '#ffb070']])}
        ${[[0, 380, '#c96a4a'], [380, 400, '#5a6ab0'], [780, 360, '#d49a3a'], [1140, 400, '#4a9a7a'], [1540, 380, '#a85a8a']].map(([x, w, c], i) => `<g>${rc(x, 160 + (i % 2) * 60, w, fl, c)}${rc(x, 140 + (i % 2) * 60, w, 24, dk(c, 0.2))}
          ${Array.from({ length: 6 }, (_, k) => `<rect class="${hash(i * 5 + k) > 0.7 ? 'zbl' : ''}" x="${x + 40 + (k % 3) * (w - 80) / 3}" y="${220 + (i % 2) * 60 + Math.floor(k / 3) * 110}" width="${(w - 80) / 3 - 30}" height="80" rx="6" fill="${hash(i + k * 3) > 0.4 ? '#ffd36b' : dk(c, 0.3)}"/>`).join('')}
          ${rc(x + 30, 470, w - 60, 60, '#1d1a2b', 8)}${rc(x + 36, 476, w - 72, 48, '#fff8e6', 6)}${awning(x + 20, 540, w - 40, lt(c, 0.2), '#fff')}${rc(x + 40, 600, w - 80, 160, '#3a2a4a')}${rc(x + 50, 610, (w - 100) * 0.5, 140, '#ffd36b', 4, 'opacity=".7"')}</g>`).join('')}
        ${bunting(0, 1920, 120, 40, PAL)}${stringLights(0, 1920, 160, 30, 63)}
        ${tiles(fl, 6, 12, '#c9b48a', '#a8946a', 960)}
        <g transform="translate(960,960)"><ellipse cx="0" cy="0" rx="260" ry="54" fill="#8a93a8"/><ellipse cx="0" cy="-10" rx="230" ry="42" fill="#7fc8ff"/>${rc(-20, -200, 40, 190, '#8a93a8')}<ellipse cx="0" cy="-200" rx="90" ry="20" fill="#8a93a8"/>${Array.from({ length: 8 }, (_, k) => `<circle class="zbub" data-i="${k + 40}" cx="${-70 + k * 20}" cy="-190" r="7" fill="#bfeaff"/>`).join('')}<path d="M0 -210 Q-80 -280 -120 -20 M0 -210 Q80 -280 120 -20" fill="none" stroke="#bfeaff" stroke-width="10" opacity=".7"/></g>
        ${[150, 1770].map((x, i) => lamppost(b, x, fl + 120, '#ffe39a', i + 12)).join('')}`;
      const front = `${crowd(-20, 520, 960, 2, 71, 1.2)}${crowd(1400, 1960, 960, 2, 73, 1.2)}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { signs: [190, 580, 960, 1340, 1730].map(x => [x, 500]), sky: [400, 160, 1120, 400] } };
    }
  });
  /* ---------- Ep 4 worlds (2026-11-29, Jensen Huang character study): 35 new sets for a life story, 1960s -> 2026.
     No lab in this episode; Zeroday narrates from the bottom-right corner, so keep x > 1600, y > 560 calm-ish (no key props there).
     New helpers: tube (flickering tube light), booth (diner booth), crate, hill, pine, lantern, boat, plane, ship, crane2, tome. ---------- */
  const tube = (b, x, y, w, i) => glow(b, x + w / 2, y + 30, w * 0.7, '#e8fff8', 0.32) + rc(x, y, w, 14, '#d8e8e4', 7) + rc(x + 6, y + 3, w - 12, 8, '#f4fffb', 4) + `<rect class="zflk" data-i="${i}" x="0" y="0" width="1920" height="1080" fill="#000" opacity="0"/>`;
  const booth = (x, y, c, s) => `<g transform="translate(${x},${y}) scale(${s || 1})">${rc(-150, -230, 50, 230, dk(c, 0.2), 14)}${rc(-150, -230, 50, 200, c, 14)}${hi(-140, -220, 10, 150, 0.25, 5)}${rc(-150, -70, 120, 60, c, 12)}${rc(100, -230, 50, 230, dk(c, 0.2), 14)}${rc(100, -230, 50, 200, c, 14)}${rc(30, -70, 120, 60, c, 12)}${[0, 1, 2, 3].map(k => rc(-146, -210 + k * 44, 42, 4, dk(c, 0.25), 2)).join('')}${[0, 1, 2, 3].map(k => rc(104, -210 + k * 44, 42, 4, dk(c, 0.25), 2)).join('')}</g>`;
  const crate = (x, y, w, h, c, t) => blk(x, y, w, h, c, 4) + `<path d="M${x} ${y} L${x + w} ${y + h} M${x + w} ${y} L${x} ${y + h}" stroke="${dk(c, 0.25)}" stroke-width="5"/>` + rc(x, y, w, 8, dk(c, 0.2)) + (t ? `<text x="${x + w / 2}" y="${y + h / 2 + 8}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="${Math.min(26, w / 5)}" fill="#fff8e6">${t}</text>` : '');
  const hill = (b, y, h, c1, c2, seed, amp) => { let d = `M0 ${y}`; for (let k = 0; k <= 12; k++) d += ` Q${k * 160 + 80} ${y - h * (0.5 + hash(seed + k) * (amp || 0.8))} ${k * 160 + 160} ${y - h * 0.3 * hash(seed + k * 3)}`; return `<path d="${d} V1080 H0 Z" fill="${b.lg([[0, c1], [1, c2]])}"/>`; };
  const pine = (x, y, s, c, i) => `<g transform="translate(${x},${y}) scale(${s || 1})">${rc(-8, -40, 16, 40, '#5a3a22')}<g class="zsway" data-i="${i || 3}">${[0, 1, 2].map(k => `<path d="M${-60 + k * 12} ${-40 - k * 50} L0 ${-140 - k * 50} L${60 - k * 12} ${-40 - k * 50} Z" fill="${k % 2 ? dk(c, 0.1) : c}"/>`).join('')}<path d="M0 -240 L-14 -200 L0 -206 Z" fill="#fff" opacity=".18"/></g></g>`;
  const lantern = (x, y, c, i) => pend(x, y - 40, 5, i, `<line x1="${x}" y1="${y - 40}" x2="${x}" y2="${y - 14}" stroke="#3a2a22" stroke-width="3"/><ellipse cx="${x}" cy="${y + 10}" rx="24" ry="30" fill="${c}"/><ellipse cx="${x}" cy="${y + 10}" rx="24" ry="30" fill="#ffe9a0" opacity=".3"/>${rc(x - 12, y - 22, 24, 8, '#3a2a22', 2)}${rc(x - 12, y + 38, 24, 6, '#3a2a22', 2)}<path d="M${x - 10} ${y - 4} Q${x - 14} ${y + 10} ${x - 10} ${y + 26}" stroke="#fff" stroke-width="3" opacity=".4" fill="none"/>`);
  const boat = (x, y, c, s, i) => `<g transform="translate(${x},${y}) scale(${s || 1})"><g class="zbob" data-i="${i}"><path d="M-160 -20 Q0 40 170 -40 L150 0 Q0 50 -150 10 Z" fill="${c}"/><path d="M-150 -6 Q0 46 160 -30" fill="none" stroke="${dk(c, 0.3)}" stroke-width="6"/>${rc(-40, -70, 80, 40, '#f2d24b', 6)}${rc(-30, -62, 26, 20, '#9fe0ff', 3)}<path d="M170 -40 L190 -70" stroke="${dk(c, 0.3)}" stroke-width="6"/></g></g>`;
  const plane = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s || 1})"><path d="M-260 0 Q-250 -40 -150 -40 H220 Q280 -30 280 0 Q280 26 220 30 H-150 Q-250 30 -260 0 Z" fill="${c || '#eef2f8'}"/><path d="M-200 -40 L-250 -130 H-200 L-120 -40 Z" fill="#e85d4a"/><path d="M-40 10 L-140 120 H-80 L60 10 Z" fill="${dk(c || '#eef2f8', 0.12)}"/>${Array.from({ length: 12 }, (_, k) => `<circle cx="${-120 + k * 26}" cy="-12" r="7" fill="#2f6f8f"/>`).join('')}<path d="M220 -34 Q260 -30 266 -10 H230 Z" fill="#2f6f8f"/>${rc(-150, 4, 370, 6, '#e85d4a')}${hi(-120, -34, 260, 5, 0.4)}</g>`;
  const ship = (x, y, s, c, i) => `<g transform="translate(${x},${y}) scale(${s || 1})"><g class="zbob" data-i="${i}"><path d="M-380 -60 H380 L330 40 H-340 Z" fill="${c}"/>${rc(-380, -60, 760, 16, dk(c, 0.3))}${Array.from({ length: 18 }, (_, k) => crate(-350 + (k % 9) * 76, -130 - Math.floor(k / 9) * 64, 70, 60, ['#e85d4a', '#3f8fd6', '#3ccf7e', '#ffb020', '#8e6bd6'][(k * 3 + i) % 5])).join('')}${rc(250, -230, 90, 170, '#eef2f8', 6)}${[0, 1, 2].map(k => rc(262, -214 + k * 40, 66, 18, '#9fe0ff', 3)).join('')}${rc(286, -280, 18, 50, '#e85d4a')}</g></g>`;
  const crane2 = (x, y, c, i) => `<g transform="translate(${x},${y})">${rc(-20, -520, 40, 520, c)}${Array.from({ length: 12 }, (_, k) => `<path d="M-20 ${-40 * k} L20 ${-40 * k - 40}" stroke="${dk(c, 0.3)}" stroke-width="4"/>`).join('')}${rc(-300, -560, 520, 36, c)}${Array.from({ length: 12 }, (_, k) => `<path d="M${-300 + k * 43} -560 L${-278 + k * 43} -524" stroke="${dk(c, 0.3)}" stroke-width="4"/>`).join('')}${rc(140, -600, 80, 50, dk(c, 0.15), 4)}${pend(-200, -524, 4, i, `<line x1="-200" y1="-524" x2="-200" y2="-300" stroke="#2b2b3a" stroke-width="4"/>${crate(-250, -300, 100, 70, '#3ccf7e', '')}`)}</g>`;
  const tome = (x, y, w, h, c) => blk(x, y, w, h, c, 4) + rc(x + 6, y + h - 14, w - 12, 8, '#fffaf0', 2) + rc(x + w * 0.2, y + h * 0.25, w * 0.6, 6, lt(c, 0.5), 3);
  const chipG = (x, y, s, c, i) => `<g transform="translate(${x},${y}) scale(${s || 1})"><g class="zbob" data-i="${i || 1}">${glow({ rg: () => 'none' }, 0, 0, 0, c)}${rc(-50, -50, 100, 100, c || '#3ccf7e', 12)}${rc(-28, -28, 56, 56, '#121016', 6)}${rc(-18, -18, 16, 16, '#7fe8da', 2)}${[-30, -10, 10, 30].map(v => `<path d="M${v} -66 V-50 M${v} 50 V66 M-66 ${v} H-50 M50 ${v} H66" stroke="#c9a24a" stroke-width="7"/>`).join('')}${hi(-42, -44, 40, 6, 0.35)}</g></g>`;
  const fridgeHum = (x, y) => `<g transform="translate(${x},${y})">${blk(-50, -200, 100, 200, '#dfe6ea', 10)}${rc(-50, -130, 100, 4, '#aeb8c0')}${rc(30, -186, 6, 40, '#8a96a0', 3)}${rc(30, -114, 6, 50, '#8a96a0', 3)}</g>`;
  const neon = (x, y, t, c, fs, i) => `<g class="zglow" data-i="${i || 3}"><text x="${x}" y="${y}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="${fs}" fill="none" stroke="${c}" stroke-width="10" opacity=".35">${t}</text><text x="${x}" y="${y}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="${fs}" fill="#fff" stroke="${c}" stroke-width="3">${t}</text></g>`;
  const people4 = (n, seed, x0, x1, y, sc, pal) => Array.from({ length: n }, (_, k) => person({ x: x0 + (x1 - x0) * (n === 1 ? 0.5 : k / (n - 1)), y, s: sc, seed: seed + k, pose: ['stand', 'phone', 'stand', 'wave', 'shrug'][(seed + k) % 5], hairStyle: ['short', 'long', 'bun', 'cap', 'short', 'bald'][(seed + k * 3) % 6], top: pal ? pal[k % pal.length] : undefined })).map((p, k) => `<g class="zidle" data-i="${(seed + k) % 17}" style="transform-origin:${(x0 + (x1 - x0) * (n === 1 ? 0.5 : k / (n - 1))).toFixed(0)}px ${y}px">${p}</g>`).join('');

  Object.assign(SETSDEF, {
    /* 1973 airport arrivals hall at night: rain on the glass wall, split-flap board, baggage belt, people waiting */
    arrivals() {
      const b = B(), f = B(), fl = 720;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#0f1630'], [1, '#2a3560']])}"/>
        ${win(b, 80, 60, 1760, 400, [[0, '#0a0f24'], [1, '#1d2a4a']], '#3a4466', skyline(460, 70, '#121a34', '#ffd36b', 13, 0.6, 18) + plane(1300, 360, 0.7, '#dfe6ee') + rain(120, 4, 80, 60, 1760, 400, '#9fc8ff', 800) + Array.from({ length: 20 }, (_, k) => `<circle class="zbl" cx="${100 + k * 90}" cy="${430 + (k % 3) * 6}" r="5" fill="${k % 2 ? '#ffd36b' : '#ff6b5a'}"/>`).join(''))}
        ${Array.from({ length: 9 }, (_, k) => rc(80 + k * 220, 60, 12, 400, '#3a4466')).join('')}
        ${rc(560, 470, 800, 150, '#141826', 10)}${rc(574, 484, 772, 30, '#2b3142', 4)}<text x="960" y="508" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="22" fill="#ffd84a">ARRIVALS</text>
        ${[0, 1, 2].map(r => Array.from({ length: 22 }, (_, k) => `${rc(580 + k * 34, 524 + r * 30, 30, 26, '#1d2233', 3)}<text class="zflap" data-ch="${'TPE 1730 LANDED SEA00'.charAt((k + r * 5) % 21)}" x="${595 + k * 34}" y="${544 + r * 30}" text-anchor="middle" font-family="Geist Mono" font-weight="700" font-size="18" fill="#f4efe4">${'TPE 1730 LANDED SEA00'.charAt((k + r * 5) % 21)}</text>`).join('')).join('')}
        ${tiles(fl, 7, 14, '#c9b28a', '#b49c74', 960)}
        ${rc(0, fl - 20, 1920, 20, '#5a4a3a')}${[300, 960, 1620].map(x => tube(b, x - 140, 30, 280, x % 7)).join('')}
        <g>${rc(200, 760, 700, 60, '#4a4f5e', 26)}${rc(210, 766, 680, 20, '#6a7080', 10)}${Array.from({ length: 16 }, (_, k) => rc(220 + k * 42, 788, 34, 22, '#3a3f4e', 4)).join('')}${suitcase(330, 770, '#e85d4a', 0.8)}${suitcase(520, 770, '#3f8fd6', 0.7)}${suitcase(760, 770, '#f2d24b', 0.75)}</g>
        ${people4(5, 140, 1080, 1560, 800, 0.62, ['#7a5a3a', '#3f8fd6', '#a0602e', '#5b6478', '#c98a4a'])}
        ${clockW(1760, 560, 52, '#e8e2d0')}${glow(b, 960, 540, 380, '#ffd36b', 0.16)}`;
      const front = `${rc(0, 1000, 1920, 80, '#1d1a2b')}${[[120, '#6b4a2f'], [1500, '#3b4256']].map(([x, c]) => rc(x, 930, 300, 40, c, 10) + rc(x + 10, 970, 20, 60, '#2b2b3a') + rc(x + 270, 970, 20, 60, '#2b2b3a')).join('')}${motes(30, 200, 200, 1500, 600, 41, '#ffe9b0')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { board: [560, 470, 800, 150], floor: [400, 780, 1100, 200] } };
    },
    /* a bleak 1970s dorm bathroom: tiled walls, stalls, a flickering tube light, a dripping tap, a mop bucket */
    reformbath() {
      const b = B(), f = B(), fl = 760;
      let tilesW = ''; for (let r = 0; r < 22; r++) for (let k = 0; k < 40; k++) tilesW += rc(k * 48 + (r % 2) * 0, r * 36, 46, 34, hash(r * 41 + k) > 0.92 ? '#b8c8b4' : hash(r * 13 + k) > 0.85 ? '#c9d6c4' : '#d4e0cf', 2);
      const back = `<rect width="1920" height="${fl}" fill="#9fb09a"/>${`<g clip-path="${b.cp(0, 0, 1920, fl)}">${tilesW}</g>`}
        ${rc(0, 420, 1920, 14, '#6e8a6a')}
        ${[0, 1, 2, 3].map(k => `<g>${rc(1000 + k * 210, 220, 200, 540, '#6e8a9a', 6)}${rc(1006 + k * 210, 226, 188, 528, '#7f9aaa', 4)}${hi(1012 + k * 210, 232, 10, 400, 0.2, 4)}${rc(1170 + k * 210, 480, 14, 30, '#c9a24a', 3)}${rc(1000 + k * 210, 740, 200, 20, '#5a6e7a')}</g>`).join('')}
        ${[0, 1, 2].map(k => `<g transform="translate(${200 + k * 240},0)">${rc(0, 560, 200, 30, '#eef2ee', 8)}<ellipse cx="100" cy="572" rx="80" ry="12" fill="#c9d6d4"/>${rc(90, 520, 20, 40, '#c9ccd6', 4)}${rc(60, 520, 80, 10, '#c9ccd6', 4)}${rc(40, 280, 120, 200, '#8a9aa4', 8)}${rc(48, 288, 104, 184, b.lg([[0, '#dfe9f0'], [1, '#a9bccd']]), 6)}<path d="M60 300 L100 460" stroke="#fff" stroke-width="8" opacity=".3"/>${rc(30, 590, 140, 170, '#d4dcd8', 6)}<circle class="zbub" data-i="${k + 3}" cx="100" cy="566" r="5" fill="#9fd8ff"/></g>`).join('')}
        ${tiles(fl, 6, 16, '#bcc7c0', '#a8b4ac', 960)}${rc(0, fl, 1920, 10, '#6e7a72')}
        <ellipse cx="760" cy="${fl + 160}" rx="200" ry="40" fill="#9fd8ff" opacity=".35"/><ellipse cx="760" cy="${fl + 160}" rx="140" ry="24" fill="#c9ecff" opacity=".4"/>
        ${tube(b, 300, 40, 380, 5)}${tube(b, 1200, 40, 380, 9)}
        ${rc(1700, 120, 120, 90, '#e8e2d0', 6)}<text x="1760" y="175" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="22" fill="#8a2a2a">BOYS</text>`;
      const front = `${pend(1100, 0, 3, 4, `<line x1="1100" y1="0" x2="1100" y2="120" stroke="#5a6670" stroke-width="3"/><circle cx="1100" cy="124" r="8" fill="#5a6670"/>`)}${Array.from({ length: 4 }, (_, k) => `<path class="zsteam" data-i="${k + 20}" d="M${1100 + k * 200} 300 q-10 -40 0 -80 q10 -40 0 -80" stroke="#fff" stroke-width="14" fill="none" opacity=".3" stroke-linecap="round"/>`).join('')}<g transform="translate(1440,1000)">${rc(-90, -150, 180, 150, '#8a96a0', 18)}${rc(-90, -150, 180, 24, '#a9b4bc', 12)}<ellipse cx="0" cy="-140" rx="80" ry="14" fill="#6a9aaa"/>${rc(-100, -80, 20, 40, '#5a6670', 6)}${rc(80, -80, 20, 40, '#5a6670', 6)}${hi(-80, -130, 14, 100, 0.25, 6)}</g>${motes(24, 100, 100, 1700, 700, 61, '#ffffff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { floor: [500, 780, 700, 220], mirror: [240, 280, 680, 200] } };
    },
    /* the Denny's-style booth at night, 1993 (generic diner, no real branding): neon, booths, coffee, a window on the car park */
    diner93() {
      const b = B(), f = B(), fl = 700;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#3a1a1f'], [1, '#6e2a2a']])}"/>
        ${Array.from({ length: 12 }, (_, k) => rc(k * 170, 0, 85, fl, '#4a2026', 0, 'opacity=".5"')).join('')}
        ${win(b, 140, 120, 1240, 330, [[0, '#0b0f26'], [1, '#26305a']], '#c9a24a', skyline(330, 40, '#151a34', '#ffd36b', 31, 0.5, 14) + car(400, 320, '#3f8fd6', 0.6) + car(900, 320, '#e85d4a', 0.6, true) + lamppost(b, 1100, 330, '#ffe39a', 4) + rain(70, 9, 140, 120, 1240, 330, '#9fc8ff', 700))}
        ${neon(1640, 230, 'OPEN 24H', '#ff4d6d', 64, 2)}${neon(1640, 330, 'COFFEE', '#4dd8ff', 52, 5)}
        ${rc(0, 470, 1920, 18, '#c9a24a')}${rc(0, 488, 1920, 212, '#e8d8b8')}${Array.from({ length: 24 }, (_, k) => rc(k * 80, 488, 40, 212, '#d8c4a0', 0)).join('')}
        ${tiles(fl, 6, 18, '#efe6d2', '#2b2b3a', 960)}
        ${[[240, '#c43a3a'], [760, '#c43a3a'], [1280, '#c43a3a']].map(([x, c]) => booth(x, 760, c, 1)).join('')}
        ${[240, 760, 1280].map((x, k) => `${rc(x - 90, 620, 180, 16, '#e8e2d0', 6)}${rc(x - 8, 636, 16, 120, '#8a96a0')}${mug(x - 40, 620, '#fffaf0', true)}${mug(x + 40, 620, '#fffaf0', k !== 1)}${rc(x + 60, 596, 16, 24, '#ffd84a', 3)}${rc(x + 80, 600, 12, 20, '#e85d4a', 3)}`).join('')}
        ${[200, 520, 840, 1160, 1480].map((x, i) => cagedLamp(b, x, 0, 60, '#ffb020', i)).join('')}
        ${rc(1500, 460, 380, 240, '#8a2a2a', 10)}${rc(1510, 470, 360, 30, '#c9a24a', 6)}${[0, 1, 2, 3].map(k => `<g transform="translate(${1540 + k * 90},620)"><circle r="26" fill="#ffdd9a"/><path d="M-26 0 A26 26 0 0 0 26 0 Z" fill="#c98a4a"/><path d="M-20 -6 h40" stroke="#fff" stroke-width="4" opacity=".6"/></g>`).join('')}
        ${clockW(1700, 90, 46, '#ffd84a')}`;
      const front = `${rc(0, 990, 1920, 90, '#2b1a1a')}${rc(0, 980, 1920, 14, '#c9a24a')}${motes(26, 100, 100, 1700, 600, 71, '#ffd9a0')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { table: [670, 560, 180, 80], window: [140, 120, 1240, 330] } };
    },
    /* 1960s Taiwan street at dusk: shopfronts, paper lanterns, scooters, signboards (no real text) */
    taiwan60() {
      const b = B(), f = B(), fl = 740;
      const back = `${sky(b, fl, [[0, '#ff9a6b'], [0.6, '#ffc98a'], [1, '#ffe3b0']])}${cloud(300, 120, 1, '#ffd6c0', 5)}${cloud(1400, 90, 1.2, '#ffd6c0', 7)}
        ${Array.from({ length: 7 }, (_, k) => { const x = k * 280 - 20, c = ['#c98a4a', '#e8a95a', '#b0703a', '#d4c4a0', '#a86b3c', '#c9a15a', '#b87a40'][k], h = 420 + (k % 3) * 60;
          return `<g>${blk(x, fl - h, 270, h, c, 2)}${rc(x, fl - h, 270, 20, dk(c, 0.3))}${[0, 1].map(r => [0, 1, 2].map(cl => rc(x + 24 + cl * 80, fl - h + 50 + r * 90, 60, 60, '#3a2a1c', 3) + rc(x + 30 + cl * 80, fl - h + 56 + r * 90, 48, 48, hash(k + r + cl) > 0.5 ? '#ffd36b' : '#5a4a3a', 2)).join('')).join('')}${awning(x + 10, fl - 200, 250, ['#e85d4a', '#3f8fd6', '#3ccf7e', '#ffb020'][k % 4], '#fff6e0')}${rc(x + 30, fl - 150, 210, 150, '#2b2118', 4)}${rc(x + 40, fl - 140, 190, 130, '#ffcf7a', 3, 'opacity=".8"')}${rc(x + 110, fl - h - 60, 40, 200, ['#e85d4a', '#2f6f8f', '#c9a24a'][k % 3], 4)}${[0, 1, 2].map(z => rc(x + 118, fl - h - 44 + z * 56, 24, 30, '#fff6e0', 3)).join('')}</g>`; }).join('')}
        ${stringLights(0, 1920, 330, 40, 81)}${[180, 520, 860, 1200, 1540].map((x, i) => lantern(x, 400 + (i % 2) * 30, '#ff4d4d', i)).join('')}
        ${planks(0, fl, 1920, 1080 - fl, '#9a8a70', 7)}${rc(0, fl, 1920, 10, '#6a5a44')}
        ${[[480, '#3f8fd6'], [1080, '#3ccf7e']].map(([x, c], i) => `<g class="zcar" data-sp="${60 + i * 30}" data-w="2400" data-o="${i * 900}"><g transform="translate(${x},860)"><circle cx="-50" cy="0" r="30" fill="#2b2b3a"/><circle cx="50" cy="0" r="30" fill="#2b2b3a"/><path d="M-60 -10 Q-40 -60 20 -60 L50 -10 Z" fill="${c}"/>${person({ x: 0, y: -10, s: 0.45, seed: 160 + i, pose: 'stand', hairStyle: 'cap' })}</g></g>`).join('')}
        ${people4(4, 170, 200, 1700, 980, 0.6, ['#e8e2d0', '#3f8fd6', '#c9544b', '#5b6478'])}`;
      const front = `${motes(30, 0, 200, 1920, 700, 91, '#ffe9b0')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { street: [300, 760, 1300, 300] } };
    },
    /* a Bangkok canal market: long-tail boats, stilt houses, fruit, a temple roof far away */
    canal() {
      const b = B(), f = B(), wl = 700;
      const back = `${sky(b, wl, [[0, '#ffb36b'], [1, '#ffe0a0']])}<circle cx="1500" cy="220" r="90" fill="#fff1b0"/>${glow(b, 1500, 220, 260, '#ffe39a', 0.5)}
        <path d="M800 320 L960 200 L1120 320 Z M840 320 L960 240 L1080 320 Z" fill="#c9a24a"/>${rc(860, 320, 200, 120, '#e8c06a')}<path d="M960 120 V200" stroke="#c9a24a" stroke-width="8"/>
        ${Array.from({ length: 8 }, (_, k) => { const x = k * 250 - 40, c = ['#b0703a', '#c98a4a', '#8a5a3c', '#d49a5a'][k % 4]; return `<g>${[0, 1, 2, 3].map(z => rc(x + 20 + z * 60, wl - 40, 10, 140, '#5a3a22')).join('')}${blk(x, wl - 240, 230, 200, c, 2)}<path d="M${x - 20} ${wl - 240} L${x + 115} ${wl - 330} L${x + 250} ${wl - 240} Z" fill="${dk(c, 0.3)}"/>${rc(x + 30, wl - 200, 60, 70, '#3a2a1c', 3)}${rc(x + 130, wl - 200, 70, 70, '#ffcf7a', 3, 'opacity=".7"')}${plantV(x + 200, wl - 40, 0.6, '#c98a4a')}</g>`; }).join('')}
        <rect x="0" y="${wl}" width="1920" height="${1080 - wl}" fill="${b.lg([[0, '#3a8a7a'], [1, '#1f5a5a']])}"/>
        ${Array.from({ length: 40 }, (_, k) => `<path class="zsway" data-i="${k % 9}" d="M${(k * 97) % 1920} ${wl + 30 + (k * 37) % 300} q20 -6 40 0" stroke="#bfe8e0" stroke-width="3" fill="none" opacity=".5"/>`).join('')}
        ${boat(420, wl + 120, '#e85d4a', 1, 2)}${boat(1300, wl + 200, '#3f8fd6', 1.1, 5)}
        ${[[400, '#ffb020'], [460, '#3ccf7e'], [1260, '#ff7eb6'], [1340, '#ffd84a']].map(([x, c], k) => `<g class="zbob" data-i="${k + 2}">${Array.from({ length: 5 }, (_, z) => `<circle cx="${x + z * 12}" cy="${wl + 90 + (k > 1 ? 80 : 0) - (z % 2) * 10}" r="10" fill="${c}"/>`).join('')}</g>`).join('')}
        ${person({ x: 420, y: wl + 100, s: 0.5, seed: 180, pose: 'wave', hairStyle: 'cap', capColor: '#e8c06a' })}${person({ x: 1290, y: wl + 180, s: 0.55, seed: 181, pose: 'stand', hairStyle: 'long' })}
        ${Array.from({ length: 6 }, (_, k) => `<path class="zbird" d="M${200 + k * 60} ${120 + (k % 2) * 30} q12 -12 24 0 q12 -12 24 0" stroke="#3a2a22" stroke-width="3" fill="none"/>`).join('')}`;
      const front = `${tree(80, 1080, 1.4, '#3fbf6a', 5)}${tree(1860, 1080, 1.3, '#2f9e57', 6)}${motes(20, 0, 200, 1920, 600, 101, '#fff1b0')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { water: [300, 720, 1300, 300] } };
    },
    /* a grey rainy Tacoma porch, 1973: clapboard house, station wagon, puddles */
    tacoma() {
      const b = B(), f = B(), fl = 780;
      const back = `${sky(b, fl, [[0, '#5a6678'], [1, '#9aa6b4']])}${cloud(300, 100, 1.4, '#7a8698', 3)}${cloud(1100, 140, 1.6, '#6a7688', 4)}${cloud(1700, 80, 1.2, '#7a8698', 5)}
        ${[200, 1700].map((x, i) => pine(x, fl, 1.6, '#2f6a4a', i + 4)).join('')}${[80, 380, 1600, 1840].map((x, i) => pine(x, fl - 30, 1.1, '#3a7a5a', i + 7)).join('')}
        <g>${rc(560, 280, 900, 500, '#c9d6e0')}${Array.from({ length: 14 }, (_, k) => rc(560, 290 + k * 36, 900, 4, '#a9b8c4')).join('')}<path d="M520 290 L1010 120 L1500 290 Z" fill="#5a4a4a"/>${rc(520, 284, 980, 12, '#3a2a2a')}
          ${win(b, 620, 380, 180, 160, [[0, '#ffe7a8'], [1, '#ffcf7a']], '#fffaf0')}${win(b, 1220, 380, 180, 160, [[0, '#ffe7a8'], [1, '#ffcf7a']], '#fffaf0')}
          ${door(940, 500, 140, 280, '#7a3a2a')}${rc(880, 470, 260, 20, '#8a96a0')}${[0, 1, 2, 3, 4].map(k => rc(900 + k * 56, 490, 10, 290, '#eef2f6')).join('')}${rc(880, 760, 260, 20, '#8a96a0')}${glow(b, 1010, 560, 140, '#ffe39a', 0.35)}</g>
        <rect x="0" y="${fl}" width="1920" height="${1080 - fl}" fill="${b.lg([[0, '#4a5a4a'], [1, '#2a3a2a']])}"/>${Array.from({ length: 8 }, (_, k) => `<ellipse cx="${150 + k * 230}" cy="${fl + 80 + (k % 3) * 60}" rx="${60 + (k % 3) * 20}" ry="12" fill="#9aa6b4" opacity=".55"/>`).join('')}
        ${car(1520, 900, '#8a6a4a', 1.2)}${rain(160, 13, 0, 0, 1920, 1080, '#c9d8e8', 1000)}`;
      const front = `${Array.from({ length: 48 }, (_, k) => `<path d="M${k * 40} 1000 V930 l10 -14 l10 14 V1000 Z" fill="#eef2f6"/>` + rc(k * 40, 950, 40, 8, '#c9d6e0')).join('')}${Array.from({ length: 12 }, (_, k) => `<circle class="zbub" data-i="${k + 30}" cx="${150 + k * 150}" cy="${860 + (k % 3) * 50}" r="6" fill="#c9d8e8"/>`).join('')}<g transform="translate(380,900)">${rc(-6, -80, 12, 80, '#5a3a22')}${rc(-40, -120, 80, 44, '#3f6a8a', 18)}${rc(30, -118, 6, 30, '#e85d4a')}</g>${pend(1300, 470, 8, 6, `<line x1="1300" y1="470" x2="1300" y2="500" stroke="#8a8a8a" stroke-width="2"/>${[0, 1, 2, 3].map(z => rc(1288 + z * 7, 500, 4, 30 + z * 6, '#c9a24a', 2)).join('')}`)}${Array.from({ length: 4 }, (_, k) => `<path class="zbird" d="M${300 + k * 64} ${200 + (k % 2) * 24} q10 -10 20 0 q10 -10 20 0" stroke="#2b2b3a" stroke-width="3" fill="none"/>`).join('')}${rc(0, 1040, 1920, 40, '#1d2a1d')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { porch: [880, 600, 260, 200] } };
    },
    /* rural Kentucky: rolling hills, a white chapel-like school, a wooden sign, a fence, a big oak */
    kentucky() {
      const b = B(), f = B(), fl = 760;
      const back = `${sky(b, fl, [[0, '#7fb8e8'], [1, '#d8ecf8']])}${cloud(260, 120, 1.2, '#fff', 6)}${cloud(900, 80, 1, '#fff', 8)}${cloud(1500, 150, 1.4, '#fff', 5)}
        ${hill(b, 520, 160, '#6aa860', '#4a8a48', 3)}${hill(b, 620, 140, '#5a9a50', '#3f7a3f', 7)}
        ${Array.from({ length: 30 }, (_, k) => tree(60 + k * 64, 560 + (k % 3) * 14, 0.35, ['#3fbf6a', '#2f9e57', '#4aa860'][k % 3], k)).join('')}
        <g>${rc(700, 380, 520, 300, '#f4f1ea')}${Array.from({ length: 9 }, (_, k) => rc(700, 390 + k * 32, 520, 3, '#d8d2c4')).join('')}<path d="M670 390 L960 250 L1250 390 Z" fill="#8a3a2a"/>${rc(930, 160, 60, 120, '#f4f1ea')}<path d="M920 160 L960 100 L1000 160 Z" fill="#8a3a2a"/><path d="M960 60 V100 M948 74 H972" stroke="#c9a24a" stroke-width="6"/>
          ${[0, 1, 2, 3].map(k => win(b, 730 + k * 120, 440, 70, 100, [[0, '#9fd8ff'], [1, '#d8f2ff']], '#fff')).join('')}${door(910, 560, 100, 120, '#5a3a22')}${rc(890, 540, 140, 14, '#c9b28a')}</g>
        <rect x="0" y="${fl - 80}" width="1920" height="${1160 - fl}" fill="${b.lg([[0, '#7ab868'], [1, '#4a8a48']])}"/>
        ${Array.from({ length: 24 }, (_, k) => rc(k * 84, fl - 40, 10, 90, '#a07a4a') + rc(k * 84, fl - 20, 84, 8, '#a07a4a') + rc(k * 84, fl + 20, 84, 8, '#a07a4a')).join('')}
        <g transform="translate(380,${fl + 40})">${rc(-8, -170, 16, 170, '#6b4a2f')}${rc(-170, -260, 340, 100, '#c9a15a', 8)}${rc(-160, -250, 320, 80, '#e8c88a', 6)}<text x="0" y="-216" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="30" fill="#5a3a22">ONEIDA BAPTIST</text><text x="0" y="-184" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="24" fill="#5a3a22">INSTITUTE</text></g>
        ${people4(4, 190, 1240, 1560, 860, 0.5, ['#5b6478', '#7a5a3a', '#3b4256', '#8a3a2a'])}
        ${Array.from({ length: 5 }, (_, k) => `<path class="zbird" d="M${300 + k * 70} ${160 + (k % 2) * 26} q10 -10 20 0 q10 -10 20 0" stroke="#2b2b3a" stroke-width="3" fill="none"/>`).join('')}`;
      const front = `${tree(1820, 1080, 2.2, '#2f9e57', 9)}${Array.from({ length: 40 }, (_, k) => `<path class="zsway" data-i="${k % 9}" d="M${k * 50} 1080 q4 -40 10 -60" stroke="#3f7a3f" stroke-width="5" fill="none"/>`).join('')}${motes(20, 0, 300, 1920, 600, 111, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { school: [700, 250, 520, 430] } };
    },
    /* the 1970s dorm room: two bunks, a single bulb, peeling wallpaper, a window to the night, a footlocker */
    dorm70() {
      const b = B(), f = B(), fl = 760;
      let wp = ''; for (let r = 0; r < 18; r++) for (let k = 0; k < 26; k++) wp += `<circle cx="${k * 76 + (r % 2) * 38}" cy="${r * 44 + 20}" r="7" fill="#c9b06a" opacity=".5"/>`;
      const back = `<rect width="1920" height="${fl}" fill="#d8c48a"/>${wp}${[300, 1400].map(x => `<path d="M${x} 0 L${x + 40} 160 L${x - 20} 200 Z" fill="#b8a46a"/>`).join('')}
        ${win(b, 820, 120, 280, 260, [[0, '#0d1238'], [1, '#2a2f6a']], '#8a6a4a', starsV(30, 5, 280, 260, 820, 120) + `<circle cx="1040" cy="170" r="30" fill="#fff6c8"/>`)}
        ${pend(960, 0, 3, 2, `<line x1="960" y1="0" x2="960" y2="160" stroke="#2b2b3a" stroke-width="3"/><circle cx="960" cy="176" r="18" fill="#fff6c8"/>`)}${glow(b, 960, 176, 420, '#ffe39a', 0.45)}
        ${[[160, '#3f6a8a'], [1320, '#6a4a3a']].map(([x, c]) => `<g>${rc(x, 260, 26, 520, '#5b6478', 4)}${rc(x + 414, 260, 26, 520, '#5b6478', 4)}${rc(x + 10, 400, 420, 60, '#e8e2d0', 12)}${rc(x + 10, 440, 420, 24, c, 8)}${rc(x + 20, 380, 110, 40, '#fffaf0', 16)}${rc(x + 10, 680, 420, 60, '#e8e2d0', 12)}${rc(x + 10, 720, 420, 24, c, 8)}${rc(x + 26, 656, 110, 40, '#fffaf0', 16)}${[0, 1, 2, 3, 4, 5].map(k => rc(x + 30 + k * 70, 470, 6, 200, '#5b6478')).join('')}</g>`).join('')}
        ${planks(0, fl, 1920, 1080 - fl, '#8a6a4a', 17)}${rc(0, fl, 1920, 10, '#5a3a22')}
        ${crate(860, 800, 200, 110, '#5a6a3a', '')}${rc(880, 790, 160, 14, '#7a8a5a', 4)}${tome(900, 770, 60, 24, '#e85d4a')}${tome(966, 774, 50, 20, '#3f8fd6')}
        ${corkBoard(620, 420, 160, 120, 7)}${clockW(1200, 160, 38, '#8a6a4a')}`;
      const front = `${motes(30, 300, 100, 1300, 700, 121, '#ffe9b0')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { topbunk: [1330, 300, 420, 120], floor: [600, 780, 700, 200] } };
    },
    /* a Kentucky tobacco field at noon: rows of broad leaves, a drying barn, heat shimmer */
    tobacco() {
      const b = B(), f = B(), fl = 560;
      let rows = ''; for (let r = 0; r < 7; r++) { const y = fl + 40 + Math.pow(r / 7, 1.4) * 460, s = 0.4 + r * 0.16; for (let k = 0; k < 18 - r; k++) { const x = (k + 0.5) * 1920 / (18 - r) + (r % 2) * 30;
        rows += `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${s.toFixed(2)})"><g class="zsway" data-i="${(r * 5 + k) % 9}">${[-50, -20, 20, 50].map((a, z) => `<ellipse cx="${a * 0.6}" cy="-60" rx="22" ry="62" fill="${z % 2 ? '#5aa848' : '#7ac05a'}" transform="rotate(${a} 0 -10)"/>`).join('')}<path d="M0 0 V-120" stroke="#3f7a3f" stroke-width="6"/></g></g>`; } }
      const back = `${sky(b, fl, [[0, '#6ab8f0'], [1, '#e8f4ff']])}<circle cx="1640" cy="120" r="70" fill="#fff8c8"/>${glow(b, 1640, 120, 300, '#fff1a0', 0.55)}${cloud(400, 140, 0.8, '#fff', 4)}
        ${hill(b, 480, 90, '#8ab860', '#6a9a48', 11)}
        <g>${rc(1300, 300, 420, 280, '#8a3a2a')}${Array.from({ length: 12 }, (_, k) => rc(1300 + k * 36, 300, 4, 280, '#6a2a1a')).join('')}<path d="M1270 310 L1510 200 L1750 310 Z" fill="#5a4a4a"/>${rc(1460, 420, 100, 160, '#3a1a12')}</g>
        <rect x="0" y="${fl}" width="1920" height="${1080 - fl}" fill="${b.lg([[0, '#b89a5a'], [1, '#8a6a3a']])}"/>${rows}`;
      const front = `${Array.from({ length: 6 }, (_, k) => `<path class="zbird" d="M${500 + k * 64} ${150 + (k % 2) * 24} q10 -10 20 0 q10 -10 20 0" stroke="#2b2b3a" stroke-width="3" fill="none"/>`).join('')}<g transform="translate(380,700)"><g class="zbob" data-i="3">${rc(-6, -200, 12, 200, '#6b4a2f')}${rc(-90, -170, 180, 12, '#6b4a2f')}${rc(-50, -170, 100, 110, '#3f6a8a', 10)}<circle cx="0" cy="-200" r="34" fill="#e8c88a"/><path d="M-50 -214 L0 -260 L50 -214 Z" fill="#c9a15a"/></g></g>${Array.from({ length: 30 }, (_, k) => `<circle cx="${(k * 131) % 1920}" cy="${560 + (k % 5) * 6}" r="6" fill="#8ab860"/>`).join('')}${motes(40, 0, 100, 1920, 800, 131, '#fff8c8')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { field: [300, 600, 1300, 400] } };
    },
    /* a crowded 1970s school corridor: lockers, a trophy case, a bulletin board, kids pushing past */
    corridor70() {
      const b = B(), f = B(), fl = 760;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#e8dcc0'], [1, '#d4c4a0']])}"/>
        ${Array.from({ length: 26 }, (_, k) => `<g>${rc(k * 74, 300, 70, 460, ['#3f6a8a', '#4a7a9a'][k % 2], 3)}${rc(k * 74 + 10, 330, 50, 8, '#2b4a6a', 2)}${rc(k * 74 + 10, 346, 50, 8, '#2b4a6a', 2)}${rc(k * 74 + 52, 520, 8, 30, '#c9ccd6', 2)}${hi(k * 74 + 6, 310, 6, 400, 0.15, 3)}</g>`).join('')}
        ${rc(0, 280, 1920, 20, '#8a6a4a')}${corkBoard(260, 70, 420, 180, 17)}${rc(1240, 60, 420, 200, '#8a5a3c', 8)}${rc(1256, 76, 388, 168, '#c9ecff', 4, 'opacity=".6"')}${[0, 1, 2, 3].map(k => trophy(1300 + k * 90, 190, 0.8)).join('')}
        ${tiles(fl, 7, 14, '#c9b48a', '#a8946a', 960)}${[400, 1300].map((x, i) => tube(b, x - 160, 20, 320, i + 2)).join('')}${clockW(960, 150, 50, '#e8e2d0')}`;
      const front = `${people4(3, 220, 120, 520, 1060, 0.95, ['#e85d4a', '#5b6478', '#3ccf7e'])}${motes(20, 200, 200, 1500, 600, 141, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { hall: [600, 500, 800, 400] } };
    },
    /* Oregon: a small apartment door among tall pines, early evening, a car with luggage */
    oregon() {
      const b = B(), f = B(), fl = 780;
      const back = `${sky(b, fl, [[0, '#4a5aa8'], [0.6, '#c87a9a'], [1, '#ffc08a']])}${starsV(20, 7, 1920, 300)}
        ${Array.from({ length: 14 }, (_, k) => pine(k * 150 - 20, 600, 1.4 + (k % 3) * 0.2, ['#2a4a4a', '#1f3a3a'][k % 2], k)).join('')}
        <g>${rc(460, 330, 1000, 450, '#d8c4a0')}${rc(460, 320, 1000, 20, '#8a5a3c')}${[0, 1, 2, 3].map(k => win(b, 520 + k * 240, 400, 140, 120, [[0, '#ffe7a8'], [1, '#ffcf7a']], '#fffaf0')).join('')}${door(880, 560, 160, 220, '#3f6a8a', '3B')}${glow(b, 960, 620, 200, '#ffe39a', 0.35)}${rc(860, 540, 200, 14, '#8a5a3c')}${lamppost(b, 1100, 780, '#ffe39a', 3)}</g>
        <rect x="0" y="${fl}" width="1920" height="${1080 - fl}" fill="${b.lg([[0, '#5a6a5a'], [1, '#3a4a3a']])}"/>${rc(300, fl + 40, 1300, 60, '#8a8a8a', 6)}
        ${car(1500, 920, '#c9a15a', 1.1)}${suitcase(1300, 940, '#e85d4a', 0.8)}${suitcase(1380, 940, '#3f8fd6', 0.7)}
        ${plantV(560, fl, 0.8, '#c98a4a')}${plantV(1380, fl, 0.7, '#3f8fd6', 'snake')}`;
      const front = `${[0, 1, 2, 3].map(k => win(b, 520 + k * 240, 345, 140, 0.001, [[0, '#3a3a5a'], [1, '#3a3a5a']], '#d8c4a0')).join('')}${Array.from({ length: 48 }, (_, k) => rc(k * 40, 820, 10, 70, '#8a6a4a') + rc(k * 40, 840, 40, 6, '#8a6a4a')).join('')}${Array.from({ length: 30 }, (_, k) => `<path class="zsway" data-i="${k % 9}" d="M${(k * 67) % 1920} 1080 q-20 -40 -10 -80 M${(k * 67) % 1920} 1080 q20 -40 10 -80 M${(k * 67) % 1920} 1080 V990" stroke="#2f6a4a" stroke-width="6" fill="none"/>`).join('')}${Array.from({ length: 16 }, (_, k) => `<circle class="zglow" data-i="${k}" cx="${100 + (k * 113) % 1700}" cy="${640 + (k * 37) % 300}" r="5" fill="#fff6a0"/>`).join('')}<g transform="translate(380,840)">${rc(-4, -80, 8, 80, '#5a3a22')}${[0, 1, 2].map(z => rc(-60 + z * 42, -120, 38, 40, ['#3f6a8a', '#e85d4a', '#3ccf7e'][z], 8)).join('')}</g>${clockW(1700, 380, 30, '#e8e2d0')}${Array.from({ length: 5 }, (_, k) => `<path class="zbird" d="M${600 + k * 64} ${120 + (k % 2) * 24} q10 -10 20 0 q10 -10 20 0" stroke="#2b2b3a" stroke-width="3" fill="none"/>`).join('')}${pine(60, 1080, 2.4, '#1f3a3a', 12)}${pine(1860, 1080, 2.2, '#1f3a3a', 13)}${motes(24, 0, 200, 1920, 700, 151, '#ffe9b0')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { door: [880, 560, 160, 220] } };
    },
    /* a 1970s kitchen: wood cabinets, avocado fridge, checked floor, a table with a magazine, a radio */
    kitchen70() {
      const b = B(), f = B(), fl = 720;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#f2d88a'], [1, '#e8c070']])}"/>${Array.from({ length: 40 }, (_, k) => rc(k * 48, 0, 24, fl, '#f8e4a0', 0, 'opacity=".5"')).join('')}
        ${[0, 1, 2, 3, 4].map(k => blk(240 + k * 200, 80, 190, 200, '#a0602e', 6) + rc(320 + k * 200, 250, 30, 8, '#c9a24a', 4)).join('')}
        ${rc(240, 450, 1000, 270, '#a0602e')}${[0, 1, 2, 3, 4].map(k => rc(250 + k * 200, 470, 180, 230, '#b8743a', 6) + rc(320 + k * 200, 490, 30, 8, '#c9a24a', 4)).join('')}${rc(220, 420, 1040, 36, '#e8e2d0', 4)}
        ${win(b, 560, 120, 300, 220, [[0, '#7fc8ff'], [1, '#d8f2ff']], '#fffaf0', cloud(700, 200, 0.6, '#fff', 4))}${plantV(560, 420, 0.5, '#e85d4a')}${jar(900, 420, '#e85d4a')}${jar(960, 420, '#ffb020')}${jar(1020, 420, '#3ccf7e')}
        <g>${blk(1320, 200, 220, 520, '#8aa848', 14)}${rc(1320, 400, 220, 6, '#6a8a38')}${rc(1500, 240, 14, 120, '#e8e2d0', 6)}${rc(1500, 440, 14, 160, '#e8e2d0', 6)}</g>
        ${mug(380, 420, '#3f8fd6', true)}${clockW(1700, 160, 56, '#e85d4a')}${rc(1640, 360, 200, 120, '#8a5a3c', 10)}${rc(1660, 380, 120, 80, '#d4c4a0', 6)}${[0, 1, 2].map(k => `<circle cx="${1810}" cy="${390 + k * 30}" r="9" fill="#2b2b3a"/>`).join('')}
        ${Array.from({ length: 9 }, (_, r) => Array.from({ length: 22 }, (_, k) => rc(k * 88, fl + r * 40, 88, 40, (r + k) % 2 ? '#e85d4a' : '#fffaf0')).join('')).join('')}
        <g>${rc(560, 720, 800, 30, '#c98a4a', 8)}${rc(600, 750, 24, 220, '#8a5a3c')}${rc(1300, 750, 24, 220, '#8a5a3c')}</g>`;
      const front = `${chairBack(400, 860, '#c98a4a')}${chairBack(1500, 860, '#c98a4a')}${motes(20, 200, 100, 1500, 600, 161, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { table: [600, 640, 720, 90] } };
    },
    /* an Oregon high-school gym: bleachers with a crowd, banners, hard lights, a table-tennis table */
    gym() {
      const b = B(), f = B(), fl = 640;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#3a4a6a'], [1, '#5a6a8a']])}"/>
        ${Array.from({ length: 6 }, (_, k) => rc(0, 320 + k * 54, 1920, 50, k % 2 ? '#8a6a4a' : '#9a7a5a')).join('')}${crowd(-20, 1960, 300, 6, 37, 1.0)}
        ${[260, 760, 1260, 1660].map((x, i) => pennant(x - 80, 60, 160, 110, ['#e85d4a', '#3f8fd6', '#ffb020', '#3ccf7e'][i], ['GO', 'TEAM', '#1', 'WIN'][i], i)).join('')}
        ${[300, 960, 1620].map((x, i) => `<g>${rc(x - 70, 0, 140, 40, '#2b2b3a', 4)}${glow(b, x, 40, 280, '#fff6d8', 0.4)}<rect class="zflk" data-i="${i + 20}" x="${x - 70}" y="0" width="140" height="40" fill="#000" opacity="0"/></g>`).join('')}
        ${planks(0, fl, 1920, 1080 - fl, '#d4a060', 27, true)}<ellipse cx="960" cy="${fl + 220}" rx="420" ry="90" fill="none" stroke="#e85d4a" stroke-width="8"/>${rc(0, fl + 60, 1920, 6, '#3f8fd6')}
        <g transform="translate(960,${fl + 220})">${shadow(b, 0, 120, 480, 30, 0.4)}${rc(-420, -30, 840, 40, '#2f7a4a', 6)}${rc(-420, -30, 840, 8, '#fff')}${rc(-4, -90, 8, 70, '#fff')}${rc(-420, -70, 840, 6, '#e8e2d0', 0, 'opacity=".7"')}${rc(-380, 10, 20, 130, '#2b2b3a')}${rc(360, 10, 20, 130, '#2b2b3a')}</g>`;
      const front = `${motes(30, 0, 100, 1920, 800, 171, '#fff6d8')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { table: [540, 830, 840, 60] } };
    },
    /* a busy 1978 diner kitchen at night: steam, stacked plates, an order rail, a pass window to the dining room */
    dinerKitchen() {
      const b = B(), f = B(), fl = 760;
      let tw = ''; for (let r = 0; r < 12; r++) for (let k = 0; k < 30; k++) tw += rc(k * 64, 60 + r * 40, 62, 38, (r + k) % 2 ? '#eef2ee' : '#dfe6e2', 2);
      const back = `<rect width="1920" height="${fl}" fill="#cfd8d4"/>${tw}
        ${rc(560, 120, 800, 260, '#3a2a2a', 8)}${rc(576, 136, 768, 228, b.lg([[0, '#6e2a2a'], [1, '#3a1a1f']]), 4)}${booth(760, 360, '#c43a3a', 0.5)}${booth(1160, 360, '#c43a3a', 0.5)}${people4(3, 230, 700, 1220, 360, 0.4)}
        ${rc(540, 380, 840, 24, '#c9ccd6', 4)}${rc(600, 100, 720, 10, '#8a96a0')}${Array.from({ length: 8 }, (_, k) => pend(640 + k * 90, 110, 6, k, `<line x1="${640 + k * 90}" y1="110" x2="${640 + k * 90}" y2="124" stroke="#8a96a0" stroke-width="2"/>${rc(620 + k * 90, 124, 40, 56, '#fffaf0', 2)}${[0, 1, 2].map(z => rc(626 + k * 90, 132 + z * 12, 28 - z * 6, 4, '#7a7a8a', 2)).join('')}`)).join('')}
        ${rc(0, 460, 520, 300, '#8a96a0', 6)}${rc(20, 440, 480, 30, '#b8c0c8', 4)}${[0, 1, 2, 3].map(k => `<circle cx="${80 + k * 120}" cy="455" r="40" fill="#2b2b3a"/><circle cx="${80 + k * 120}" cy="455" r="26" fill="#ff6b3a" opacity=".6"/><path class="zsteam" data-i="${k}" d="M${70 + k * 120} 400 q-10 -30 0 -60 q10 -30 0 -60" stroke="#fff" stroke-width="8" fill="none" opacity=".5" stroke-linecap="round"/>`).join('')}
        ${rc(1420, 440, 500, 320, '#8a96a0', 6)}${rc(1440, 460, 460, 140, '#9fc8d8', 6, 'opacity=".7"')}${Array.from({ length: 6 }, (_, k) => `<ellipse cx="${1520 + (k % 3) * 120}" cy="${560 - Math.floor(k / 3) * 22}" rx="50" ry="10" fill="#fffaf0" stroke="#c9ccd6" stroke-width="3"/>`).join('')}
        ${Array.from({ length: 10 }, (_, k) => `<ellipse cx="1600" cy="${420 - k * 10}" rx="60" ry="10" fill="#fffaf0" stroke="#c9ccd6" stroke-width="3"/>`).join('')}
        ${tiles(fl, 6, 16, '#d84a3a', '#2b2b3a', 960)}${[300, 1600].map((x, i) => tube(b, x - 150, 20, 300, i + 11)).join('')}`;
      const front = `${Array.from({ length: 6 }, (_, k) => `<path class="zsteam" data-i="${k + 7}" d="M${200 + k * 300} 1000 q-20 -60 0 -120 q20 -60 0 -120" stroke="#fff" stroke-width="18" fill="none" opacity=".3" stroke-linecap="round"/>`).join('')}${motes(20, 0, 100, 1920, 800, 181, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { pass: [560, 120, 800, 260], floor: [600, 780, 800, 250] } };
    },
    /* a 1980s university electronics lab: benches, green oscilloscopes, breadboards, coils of wire, posters */
    eelab() {
      const b = B(), f = B(), fl = 720;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#c9d6c4'], [1, '#a9bca4']])}"/>${Array.from({ length: 6 }, (_, k) => rc(0, 100 + k * 100, 1920, 3, '#9aaa94')).join('')}
        ${[[120, '#3f8fd6'], [1500, '#e85d4a']].map(([x, c], i) => poster(x, 80, 260, 340, c, i ? 3 : -2)).join('')}${mapPoster(460, 90, 300, 200)}${clockW(1260, 140, 48, '#e8e2d0')}
        ${rc(0, 460, 1920, 30, '#6a7a6a')}${Array.from({ length: 8 }, (_, k) => `<g transform="translate(${140 + k * 230},460)">${rc(-90, -120, 180, 120, '#c9ccd6', 8)}${rc(-76, -108, 110, 90, '#0f2a1a', 6)}<path d="M-70 -64 q14 -30 28 0 t28 0 t28 0 t26 0" stroke="#5aff8a" stroke-width="3" fill="none" class="zdash" data-sp="${40 + k * 9}" stroke-dasharray="14 6"/>${[0, 1, 2].map(z => `<circle cx="52" cy="${-92 + z * 28}" r="9" fill="#2b2b3a"/>`).join('')}</g>`).join('')}
        ${rc(0, fl - 200, 1920, 34, '#3a3a2a')}${rc(0, fl - 166, 1920, 166, '#5a5a4a')}${Array.from({ length: 12 }, (_, k) => `<g transform="translate(${100 + k * 160},${fl - 200})">${rc(-40, -40, 80, 40, '#fffaf0', 4)}${Array.from({ length: 12 }, (_, z) => `<circle cx="${-34 + (z % 6) * 13}" cy="${-30 + Math.floor(z / 6) * 16}" r="3" fill="#2b2b3a"/>`).join('')}<path d="M-30 -36 q20 -30 40 0" stroke="${PAL[k % 10]}" stroke-width="4" fill="none"/></g>`).join('')}
        ${tiles(fl, 6, 14, '#e8e2d0', '#c9c2b0', 960)}${[300, 960, 1620].map((x, i) => tube(b, x - 140, 20, 280, i + 30)).join('')}${glow(b, 960, 420, 520, '#5aff8a', 0.12)}`;
      const front = `${rc(0, 960, 1920, 120, '#3a3a2a')}${rc(0, 950, 1920, 16, '#6a6a5a')}${[[240, '#e85d4a'], [1700, '#3f8fd6']].map(([x, c]) => `<g transform="translate(${x},960)">${Array.from({ length: 6 }, (_, k) => `<ellipse cx="0" cy="${-20 - k * 8}" rx="60" ry="14" fill="none" stroke="${c}" stroke-width="6"/>`).join('')}</g>`).join('')}${motes(20, 200, 100, 1500, 600, 191, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { bench: [400, 420, 1100, 120] } };
    },
    /* a 1980s chip-design office: giant circuit plots on the walls, beige CRT workstations, a dot-matrix printer */
    chipoffice() {
      const b = B(), f = B(), fl = 720;
      const plot = (x, y, w, h, s) => rc(x, y, w, h, '#fffaf0', 2) + Array.from({ length: 40 }, (_, k) => { const px = x + 10 + hash(s + k) * (w - 40), py = y + 10 + hash(s + k * 3) * (h - 40); return `<rect x="${px.toFixed(0)}" y="${py.toFixed(0)}" width="${(10 + hash(s + k * 7) * 40).toFixed(0)}" height="${(6 + hash(s + k * 9) * 20).toFixed(0)}" fill="${['#3f8fd6', '#e85d4a', '#3ccf7e', '#ffb020'][k % 4]}" opacity=".7"/>`; }).join('') + rc(x - 6, y - 6, w + 12, 10, '#c9a24a', 2);
      const back = `<rect width="1920" height="${fl}" fill="#e8e0cc"/>${plot(60, 60, 520, 380, 3)}${plot(640, 40, 640, 300, 7)}${plot(1340, 60, 520, 380, 11)}
        ${rc(0, 470, 1920, 20, '#a0907a')}${[260, 760, 1260].map((x, i) => deskW(b, x - 170, 520, 380, '#c9b28a', crt(x, 520, 1.1, ['#3fa86a', '#e8a92a', '#3f8fd6'][i]) + mug(x + 140, 520, '#e85d4a', i === 1))).join('')}
        <g transform="translate(1640,520)">${rc(-100, -80, 200, 80, '#e6dcc2', 8)}${rc(-80, -100, 160, 24, '#d4c8aa', 4)}${Array.from({ length: 8 }, (_, k) => `<path d="M${-70 + k * 4} ${-100 - k * 22} h140" stroke="#fffaf0" stroke-width="20"/>`).join('')}${Array.from({ length: 8 }, (_, k) => `<circle cx="-76" cy="${-100 - k * 22}" r="3" fill="#8a8a8a"/>`).join('')}</g>
        ${tiles(fl, 6, 16, '#8a8a9a', '#7a7a8a', 960)}${[300, 960, 1620].map((x, i) => tube(b, x - 140, 0, 280, i + 40)).join('')}${plantV(60, fl, 1, '#c98a4a', 'snake')}${clockW(1880, 520, 36, '#e8e2d0')}`;
      const front = `${chairBack(500, 880, '#3f6a8a')}${chairBack(1100, 900, '#3f6a8a')}${motes(20, 0, 100, 1920, 700, 201, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { wall: [640, 40, 640, 300] } };
    },
    /* a 1993 venture-capital office: wood panels, a big window over golden hills, leather chairs, a desk with a phone */
    vcoffice() {
      const b = B(), f = B(), fl = 740;
      const back = `<rect width="1920" height="${fl}" fill="#6a4a2f"/>${Array.from({ length: 16 }, (_, k) => rc(k * 120, 0, 116, fl, k % 2 ? '#7a5a3a' : '#6e4e32') + rc(k * 120 + 10, 40, 96, 200, dk('#7a5a3a', 0.1), 4) + rc(k * 120 + 10, 300, 96, 360, dk('#7a5a3a', 0.1), 4)).join('')}
        ${win(b, 560, 80, 800, 440, [[0, '#ffcf8a'], [1, '#ffe7c0']], '#3a2a1c', hill(b, 440, 120, '#c9a15a', '#a8803a', 21) + Array.from({ length: 10 }, (_, k) => tree(600 + k * 80, 470, 0.3, '#6a8a3a', k)).join('') + cloud(800, 160, 0.7, '#fff', 3) + `<circle cx="1200" cy="200" r="50" fill="#fff6c8"/>`)}
        ${[180, 1740].map((x, i) => `<g>${rc(x - 120, 120, 240, 420, '#5a3a22', 6)}${[0, 1, 2].map(r => rc(x - 110, 140 + r * 130, 220, 14, '#8a5a3c')).join('')}${[0, 1, 2].map(r => booksV(x - 104, 136 + r * 130, 210, 40 + r + i * 5)).join('')}${trophy(x, 520, 0.7)}</g>`).join('')}
        ${planks(0, fl, 1920, 1080 - fl, '#4a2f1c', 29)}<ellipse cx="960" cy="${fl + 180}" rx="620" ry="110" fill="#8a2a2a"/><ellipse cx="960" cy="${fl + 180}" rx="560" ry="90" fill="none" stroke="#c9a24a" stroke-width="5"/>
        ${deskW(b, 620, 640, 680, '#5a3a22', `<g transform="translate(760,640)">${rc(-40, -30, 80, 30, '#2b2b3a', 8)}${rc(-30, -50, 60, 20, '#2b2b3a', 10)}</g>${lampDesk(b, 1180, 640, '#2f6a4a')}${rc(900, 610, 140, 30, '#fffaf0', 3)}${rc(910, 600, 120, 10, '#e8e2d0', 3)}`)}
        ${globe(1460, 640, 1)}`;
      const front = `${clockW(960, 40, 30, '#c9a24a')}${mug(1240, 640, '#fffaf0', true)}${pend(1600, 0, 2, 7, `<line x1="1600" y1="0" x2="1600" y2="60" stroke="#3a2a1c" stroke-width="3"/><path d="M1560 100 Q1600 50 1640 100 Z" fill="#c9a24a"/>`)}${[[300, '#3a1a12'], [1620, '#3a1a12']].map(([x, c]) => chairBack(x, 880, c) + hi(x - 60, 890, 20, 80, 0.12, 8)).join('')}${motes(30, 400, 100, 1100, 600, 211, '#ffe9b0')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { desk: [620, 560, 680, 80], window: [560, 80, 800, 440] } };
    },
    /* a 1995 computer store: aisles of beige boxes, a bargain bin, a sale banner, fluorescent light */
    pcstore() {
      const b = B(), f = B(), fl = 720;
      const box = (x, y, w, h, c, s) => blk(x, y, w, h, c, 3) + rc(x + 8, y + 10, w - 16, h * 0.35, lt(c, 0.4), 2) + rc(x + 8, y + h * 0.55, w * 0.5, 8, dk(c, 0.3), 3) + `<path d="M${x + w * 0.6} ${y + h * 0.7} l${w * 0.2} ${-h * 0.15} l0 ${h * 0.2} Z" fill="${dk(c, 0.3)}"/>`;
      const back = `<rect width="1920" height="${fl}" fill="#dfe6ee"/>${rc(0, 0, 1920, 70, '#3f6a8a')}${rc(0, 70, 1920, 12, '#ffb020')}
        ${[0, 1, 2, 3].map(r => rc(0, 160 + r * 140, 1920, 14, '#8a96a0') + Array.from({ length: 16 }, (_, k) => box(20 + k * 120, 160 + r * 140 - 100 - (k % 3) * 6, 100, 100 + (k % 3) * 6, ['#e8e2d0', '#d4c8aa', '#3f8fd6', '#e85d4a', '#8e6bd6', '#3ccf7e'][(k + r * 2) % 6])).join('')).join('')}
        ${rc(600, 90, 720, 50, '#e85d4a', 8)}<text x="960" y="126" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="32" fill="#fff">MULTIMEDIA SALE</text>
        ${tiles(fl, 7, 16, '#f2efe6', '#dcd6c8', 960)}${[300, 960, 1620].map((x, i) => tube(b, x - 140, 76, 280, i + 50)).join('')}
        <g transform="translate(960,${fl + 150})">${rc(-260, -110, 520, 200, '#ffd84a', 10)}${rc(-260, -110, 520, 30, '#e8b82a', 10)}<text x="0" y="40" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="40" fill="#8a2a2a">BARGAIN BIN</text></g>`;
      const front = `${people4(3, 240, 260, 1640, 1080, 0.9, ['#3f8fd6', '#e85d4a', '#5b6478'])}${motes(20, 0, 100, 1920, 700, 221, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { bin: [700, 760, 520, 200], shelf: [400, 300, 1100, 300] } };
    },
    /* a 1990s Tokyo office meeting room at night: neon city through the glass, a long table, a covered prototype */
    tokyoroom() {
      const b = B(), f = B(), fl = 760;
      const back = `<rect width="1920" height="${fl}" fill="#1a1830"/>${win(b, 60, 60, 1800, 500, [[0, '#0a0a24'], [1, '#2a1a4a']], '#2b2b3a', skyline(560, 160, '#14142e', '#ffd36b', 41, 0.9, 16) + Array.from({ length: 14 }, (_, k) => `<rect class="zglow" data-i="${k}" x="${100 + k * 130}" y="${300 + (k % 4) * 40}" width="${30 + (k % 3) * 20}" height="${60 + (k % 2) * 40}" rx="4" fill="${['#ff4d8d', '#4dd8ff', '#ffd84a', '#7fff8a'][k % 4]}" opacity=".85"/>`).join('') + `<path d="M60 520 H1860" stroke="#3a3a6a" stroke-width="6"/>` + `<g class="zcar" data-sp="220" data-w="2600">${rc(0, 500, 300, 30, '#e8e2d0', 8)}${Array.from({ length: 6 }, (_, k) => rc(20 + k * 46, 506, 30, 16, '#ffd36b', 3)).join('')}</g>`)}
        ${Array.from({ length: 6 }, (_, k) => rc(60 + k * 360, 60, 14, 500, '#2b2b3a')).join('')}
        ${planks(0, fl, 1920, 1080 - fl, '#3a2a2a', 33)}
        <g>${shadow(b, 960, 900, 700, 40, 0.4)}${rc(300, 760, 1320, 40, '#5a3a22', 10)}${rc(300, 790, 1320, 12, '#3a2a1c', 6)}${rc(360, 800, 30, 160, '#3a2a1c')}${rc(1530, 800, 30, 160, '#3a2a1c')}</g>
        <g transform="translate(960,760)"><path d="M-140 0 Q-150 -150 0 -160 Q150 -150 140 0 Z" fill="#e8e2d0"/><path d="M-140 0 Q-120 -40 -90 -10 Q-60 -40 -30 -10 Q0 -40 30 -10 Q60 -40 90 -10 Q120 -40 140 0" fill="#d4c8aa"/>${hi(-100, -140, 40, 10, 0.4)}</g>
        ${[500, 1420].map(x => mug(x, 760, '#fffaf0', true)).join('')}${[640, 1280].map(x => rc(x - 60, 740, 120, 20, '#fffaf0', 3)).join('')}${glow(b, 960, 200, 600, '#7f6aff', 0.18)}`;
      const front = `${Array.from({ length: 24 }, (_, k) => rc(80 + (k % 12) * 150, 20 + Math.floor(k / 12) * 18, 100, 8, '#fff6e0', 3, 'opacity=".7"')).join('')}${rc(1640, 600, 240, 160, '#2b2b3a', 6)}${[0, 1].map(r => rc(1650, 610 + r * 70, 220, 10, '#4a4a5a')).join('')}${booksV(1652, 670, 210, 77, ['#3f6a8a', '#e8e2d0', '#8a96a0', '#c9544b'])}${booksV(1652, 740, 210, 79, ['#3f6a8a', '#e8e2d0', '#8a96a0', '#c9544b'])}${Array.from({ length: 10 }, (_, k) => `<g transform="translate(${420 + k * 120},752)">${rc(-10, -26, 20, 26, '#c9ecff', 4, 'opacity=".7"')}${rc(-8, -12, 16, 10, '#7fc8ff', 2)}${rc(14, -18, 40, 18, '#fffaf0', 2)}</g>`).join('')}${plantV(120, 760, 1.2, '#2b2b3a', 'snake')}${clockW(1760, 120, 40, '#e8e2d0')}${chairBack(500, 900, '#2b2b3a')}${chairBack(1420, 900, '#2b2b3a')}${motes(20, 0, 100, 1920, 700, 231, '#c9b8ff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { table: [300, 700, 1320, 80] } };
    },
    /* a cramped Nvidia-style startup office at 3 AM, 1997: pizza boxes, cots, glowing monitors, a whiteboard countdown */
    nightoffice() {
      const b = B(), f = B(), fl = 720;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#1d2448'], [1, '#2b3460']])}"/>
        ${win(b, 1460, 80, 380, 300, [[0, '#060a20'], [1, '#18204a']], '#3a4466', starsV(30, 11, 380, 300, 1460, 80) + skyline(380, 60, '#10142e', '#ffd36b', 51, 0.5, 6))}
        <g>${rc(160, 80, 720, 380, '#eef2f6', 6)}${rc(150, 70, 740, 16, '#8a96a0', 4)}<text x="520" y="180" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="52" fill="#e85d4a">DAYS LEFT</text>${[0, 1, 2, 3, 4].map(k => `<path d="M${220 + k * 60} 260 v120" stroke="#2b3142" stroke-width="8"/>`).join('')}<path d="M200 360 L520 260" stroke="#2b3142" stroke-width="8"/>${[0, 1, 2].map(k => rc(580, 240 + k * 50, 240, 10, '#3f8fd6', 4)).join('')}</g>
        ${clockW(1100, 160, 54, '#ffd84a')}${corkBoard(980, 260, 300, 180, 23)}
        ${rc(0, fl - 230, 1920, 24, '#5a6478')}${[200, 620, 1040, 1460].map((x, i) => deskW(b, x - 180, fl - 230, 380, '#8a7a6a', monitorW(b, x - 90, fl - 400, 180, 140, ['#3f8fd6', '#3ccf7e', '#8e6bd6', '#e85d4a'][i]) + mug(x + 140, fl - 230, '#fffaf0', i % 2 === 0))).join('')}
        ${tiles(fl, 6, 14, '#4a4f6a', '#3a3f5a', 960)}
        ${[[300, 0], [1500, 1]].map(([x, i]) => `<g transform="translate(${x},${fl + 220})">${rc(-180, -30, 360, 50, '#5a6a3a', 8)}${rc(-180, -40, 360, 20, '#7a8a5a', 8)}${rc(-170, -60, 80, 30, '#fffaf0', 12)}</g>`).join('')}
        ${Array.from({ length: 6 }, (_, k) => `<g transform="translate(${760 + (k % 3) * 70},${fl + 220 - Math.floor(k / 3) * 20}) rotate(${(k % 3) * 6 - 6})">${rc(-60, -10, 120, 20, '#e8c06a', 3)}${rc(-60, -10, 120, 6, '#c9a04a', 2)}</g>`).join('')}
        ${glow(b, 960, 500, 520, '#7fb8ff', 0.16)}`;
      const front = `${motes(30, 0, 100, 1920, 800, 241, '#bfe0ff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { board: [160, 80, 720, 380], floor: [400, 760, 1100, 250] } };
    },
    /* a 1999 basement LAN party: CRTs on folding tables, cable spaghetti, soda cans, posters, a lava lamp */
    lanparty() {
      const b = B(), f = B(), fl = 700;
      const back = `<rect width="1920" height="${fl}" fill="#2a2440"/>${bricks(0, 0, 1920, fl, '#5a4a6a', 3)}
        ${[[120, '#e85d4a'], [1560, '#3ccf7e']].map(([x, c], i) => poster(x, 80, 240, 320, c, i ? -3 : 3)).join('')}${stringLights(380, 1540, 60, 30, 61)}
        ${rc(0, fl - 230, 1920, 20, '#8a8a9a')}${[220, 620, 1020, 1420, 1780].map((x, i) => `${crt(x, fl - 230, 1.3, ['#3f8fd6', '#e85d4a', '#3ccf7e', '#8e6bd6', '#ffb020'][i])}${rc(x - 50, fl - 228, 100, 14, '#d4c8aa', 4)}${rc(x + 80, fl - 260, 14, 30, ['#e85d4a', '#3f8fd6', '#3ccf7e'][i % 3], 3)}`).join('')}
        ${Array.from({ length: 6 }, (_, k) => `<path d="M${100 + k * 320} ${fl - 210} q60 120 160 60 t160 60" stroke="${['#2b2b3a', '#e8e2d0', '#3f8fd6'][k % 3]}" stroke-width="6" fill="none"/>`).join('')}
        <g transform="translate(1180,${fl - 230})">${rc(-20, -10, 40, 10, '#c9a24a')}<path d="M-16 -10 L-24 -110 Q0 -130 24 -110 L16 -10 Z" fill="#ff7eb6" opacity=".8"/>${[0, 1, 2].map(k => `<circle class="zbub" data-i="${k + 9}" cx="${-6 + k * 6}" cy="${-40 - k * 20}" r="${8 - k}" fill="#ffd84a"/>`).join('')}</g>
        ${planks(0, fl, 1920, 1080 - fl, '#5a4a3a', 37)}${glow(b, 960, 400, 700, '#7f6aff', 0.2)}`;
      const front = `${crowd(-20, 1960, 930, 3, 47, 1.4, ['#2b2d4a', '#3b3f6a', '#5a3a2a', '#3a5a3a'], 0)}${motes(20, 0, 100, 1920, 700, 251, '#c9b8ff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { tables: [100, 400, 1700, 120] } };
    },
    /* a 2001 living room: chunky console under a CRT TV, sofa, coffee table, family photos, a cat */
    living01() {
      const b = B(), f = B(), fl = 700;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#4a6a8a'], [1, '#3a5a7a']])}"/>${Array.from({ length: 24 }, (_, k) => rc(k * 80, 0, 4, fl, '#5a7a9a')).join('')}
        ${[[200, 160], [400, 120], [1500, 150], [1680, 110]].map(([x, y], i) => frameArt(b, x, y, 140, 110, '#c9a24a', i % 2 ? 'sunset' : '')).join('')}
        ${win(b, 820, 80, 280, 240, [[0, '#0d1238'], [1, '#2a2f6a']], '#e8e2d0', starsV(20, 17, 280, 240, 820, 80))}
        <g>${rc(660, 380, 600, 320, '#5a3a22', 8)}${rc(690, 400, 540, 280, '#2b2b3a', 20)}${rc(720, 420, 480, 240, b.lg([[0, '#5ec8ff'], [1, '#3f6aff']]), 14)}${rc(740, 560, 200, 60, '#3ccf7e', 6)}<circle cx="1080" cy="480" r="40" fill="#ffd84a"/>${rc(700, 690, 520, 10, '#3a2a1c')}${rc(820, 720, 280, 60, '#1d1d24', 10)}<circle class="zbl" cx="1060" cy="750" r="6" fill="#3ccf7e"/>${rc(860, 734, 120, 8, '#3a3a44', 3)}</g>
        ${glow(b, 960, 540, 520, '#5ec8ff', 0.35)}${planks(0, fl, 1920, 1080 - fl, '#a0703a', 43)}<ellipse cx="960" cy="${fl + 200}" rx="640" ry="110" fill="#c9544b" opacity=".85"/>
        ${plantV(180, fl, 1.1, '#e85d4a')}${lampDesk(b, 1500, fl, '#ffb020')}${cat(1640, fl + 40, 0.7, '#ffb020', 3)}`;
      const front = `${rc(1280, 300, 300, 400, '#6b4a2f', 6)}${[0, 1, 2, 3].map(r => rc(1290, 360 + r * 90, 280, 12, '#8a5a3c') + booksV(1294, 360 + r * 90, 272, 83 + r)).join('')}${Array.from({ length: 14 }, (_, k) => rc(380 + k * 86, 830, 50, 6, '#e8a0a0', 3)).join('')}${[[120, 0], [1780, 1]].map(([x, i]) => pend(x, 40, 2, i + 3, `<path d="M${x - 70} 40 Q${x - 80} 340 ${x - 60} 640 H${x + 60} Q${x + 80} 340 ${x + 70} 40 Z" fill="#c9544b"/>${[0, 1, 2, 3].map(z => `<path d="M${x - 50 + z * 30} 60 V620" stroke="#a03a3a" stroke-width="4"/>`).join('')}`)).join('')}${clockW(560, 120, 40, '#e8e2d0')}${mug(1120, 690, '#ffd84a', true)}<g>${rc(260, 880, 1400, 200, '#3f6a8a', 40)}${rc(260, 840, 1400, 80, '#4a7a9a', 30)}${[0, 1, 2].map(k => rc(320 + k * 440, 860, 400, 60, '#5a8aaa', 24)).join('')}</g>${people4(3, 260, 640, 1280, 1000, 0.75, ['#e85d4a', '#3ccf7e', '#ffd84a'])}${motes(20, 0, 100, 1920, 700, 261, '#bfe8ff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { tv: [720, 420, 480, 240], console: [820, 720, 280, 60] } };
    },
    /* a 2006 university research lab: hoodies, server rack, whiteboards of equations, code on screens */
    unilab() {
      const b = B(), f = B(), fl = 720;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#e8eef6'], [1, '#c9d6e6']])}"/>
        <g>${rc(80, 60, 760, 340, '#fffaf0', 6)}${rc(70, 50, 780, 14, '#8a96a0')}${Array.from({ length: 9 }, (_, k) => `<text x="${110 + (k % 3) * 250}" y="${120 + Math.floor(k / 3) * 100}" font-family="Geist Mono" font-size="30" fill="${['#2f6fd6', '#e85d4a', '#2b3142'][k % 3]}">${['∇f(x)', 'Σ wᵢxᵢ', 'Ax=b', 'λ→0', 'dy/dx', '∫ e⁻ˣ', 'GPU', 'n=10⁶', 'O(n)'][k]}</text>`).join('')}</g>
        ${win(b, 1000, 60, 420, 300, [[0, '#7fc8ff'], [1, '#d8f2ff']], '#e8e2d0', tree(1100, 360, 0.7, '#3fbf6a', 2) + tree(1320, 360, 0.6, '#2f9e57', 4) + cloud(1200, 120, 0.5, '#fff', 4))}
        <g transform="translate(1640,${fl})">${rc(-140, -560, 280, 560, '#2b3142', 8)}${Array.from({ length: 12 }, (_, k) => rc(-124, -540 + k * 44, 248, 36, '#3b4256', 4) + `<circle class="zbl" cx="${-100}" cy="${-522 + k * 44}" r="5" fill="${k % 3 ? '#3ccf7e' : '#ffd84a'}"/>` + rc(-80, -528 + k * 44, 160, 10, '#1d2233', 3)).join('')}</g>
        ${rc(0, fl - 210, 1520, 24, '#8a96a0')}${[220, 620, 1020].map((x, i) => deskW(b, x - 170, fl - 210, 360, '#c9b28a', monitorW(b, x - 110, fl - 380, 220, 150, ['#2b3142', '#1d2233', '#2b3142'][i]) + mug(x + 130, fl - 210, '#3f8fd6', i === 1))).join('')}
        ${tiles(fl, 6, 14, '#dfe3e8', '#c9ced6', 960)}${glow(b, 600, 500, 500, '#3ccf7e', 0.12)}`;
      const front = `${Array.from({ length: 20 }, (_, k) => rc(k * 96, 0, 2, 40, '#a9b4c4')).join('')}${rc(0, 40, 1920, 4, '#a9b4c4')}${Array.from({ length: 8 }, (_, k) => `<path d="M${1500 + k * 10} ${300 + k * 40} q-200 100 -400 ${200 - k * 10}" stroke="${PAL[k]}" stroke-width="5" fill="none"/>`).join('')}${[[880, '#3ccf7e'], [940, '#ffd84a']].map(([x, c]) => poster(x, 420, 50, 60, c, 0)).join('')}${clockW(920, 90, 36, '#e8e2d0')}${corkBoard(1460, 420, 120, 90, 41)}${people4(3, 270, 300, 1100, 1080, 0.85, ['#5b6478', '#3ccf7e', '#8e6bd6'])}${motes(20, 0, 100, 1920, 700, 271, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { board: [80, 60, 760, 340], rack: [1500, 160, 280, 560] } };
    },
    /* a 2006 game shop: shelves of boxed games and graphics cards, a price board, a demo screen */
    gameshop() {
      const b = B(), f = B(), fl = 720;
      const back = `<rect width="1920" height="${fl}" fill="#2a1a3a"/>${rc(0, 0, 1920, 90, '#e85d4a')}<text x="960" y="62" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="44" fill="#fff">GAMES · HARDWARE</text>
        ${[0, 1, 2, 3].map(r => rc(60, 180 + r * 130, 1300, 12, '#8a96a0') + Array.from({ length: 20 }, (_, k) => blk(70 + k * 64, 100 + r * 130, 56, 80, PAL[(k + r * 3) % 10], 3) + rc(76 + k * 64, 110 + r * 130, 44, 30, '#fff', 2, 'opacity=".5"')).join('')).join('')}
        ${monitorW(b, 1440, 120, 400, 260, '#8e6bd6')}${glow(b, 1640, 250, 300, '#b08aff', 0.4)}
        ${rc(1420, 420, 440, 300, '#1d1a2b', 10)}${Array.from({ length: 6 }, (_, k) => `<g transform="translate(${1480 + (k % 3) * 140},${480 + Math.floor(k / 3) * 120})">${chipG(0, 0, 0.5, '#3ccf7e', k)}${rc(-40, 40, 80, 24, '#ffd84a', 4)}</g>`).join('')}
        ${tiles(fl, 7, 16, '#3a2a4a', '#2a1a3a', 960)}${[300, 960].map((x, i) => tube(b, x - 140, 96, 280, i + 60)).join('')}`;
      const front = `${people4(3, 280, 300, 1100, 1080, 0.9, ['#2b2b3a', '#e85d4a', '#3f8fd6'])}${motes(20, 0, 100, 1920, 700, 281, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { cards: [1420, 420, 440, 300] } };
    },
    /* a 2008 trading floor in a storm: rows of red screens, paper flying, phones, rain on huge windows */
    crashfloor() {
      const b = B(), f = B(), fl = 700;
      const back = `<rect width="1920" height="${fl}" fill="#1a1a2a"/>${win(b, 40, 40, 1840, 280, [[0, '#14182a'], [1, '#2a3048']], '#2b2b3a', skyline(320, 80, '#0f1222', '#ff6b6b', 61, 0.7, 16) + rain(140, 21, 40, 40, 1840, 280, '#9fb8d8', 900))}
        ${Array.from({ length: 2 }, (_, r) => Array.from({ length: 10 }, (_, k) => `<g transform="translate(${120 + k * 186},${400 + r * 150})">${rc(-80, -60, 160, 100, '#2b2b3a', 6)}${rc(-72, -52, 144, 84, '#3a0a14', 4)}<path d="M-64 -40 L-30 -20 L0 -30 L30 0 L64 26" stroke="#ff4d4d" stroke-width="5" fill="none"/>${rc(-72, -52, 144, 84, '#ff1a3a', 4, 'class="zglow" data-i="' + (k + r * 3) + '" opacity=".15"')}</g>`).join('')).join('')}
        ${rc(0, fl - 60, 1920, 60, '#3a3a4a')}${tiles(fl, 6, 14, '#2b2b3a', '#22222e', 960)}
        ${Array.from({ length: 24 }, (_, k) => `<rect class="zconf" data-i="${k + 300}" data-h="1100" x="${(k * 83) % 1920}" y="-40" width="40" height="30" rx="2" fill="#fffaf0"/>`).join('')}`;
      const front = `${people4(5, 290, 160, 1760, 1080, 0.8, ['#2b3142', '#3b4256', '#5b6478', '#2b3142', '#3b4256'])}${motes(20, 0, 100, 1920, 700, 291, '#ff9a9a')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { screens: [40, 340, 1840, 300] } };
    },
    /* a long empty road at dusk: telephone poles, fields, a single walker, mile markers */
    lonelyroad() {
      const b = B(), f = B(), hz = 560;
      const back = `${sky(b, hz, [[0, '#3a2a6a'], [0.5, '#c86a7a'], [1, '#ffb36b']])}<circle cx="960" cy="${hz - 30}" r="80" fill="#ffd36b"/>${glow(b, 960, hz - 30, 360, '#ffb36b', 0.5)}${starsV(30, 23, 1920, 260)}
        ${hill(b, hz, 50, '#5a3a5a', '#3a2a4a', 31, 0.6)}<rect x="0" y="${hz}" width="1920" height="${1080 - hz}" fill="${b.lg([[0, '#6a5a3a'], [1, '#3a2a1a']])}"/>
        <polygon points="930,${hz} 990,${hz} 1500,1080 420,1080" fill="#3a3a44"/>${Array.from({ length: 10 }, (_, k) => { const t = Math.pow(k / 10, 1.8), y = hz + t * (1080 - hz), w = 4 + t * 20, h = 8 + t * 60; return rc(960 - w / 2, y, w, h, '#ffd84a', 2); }).join('')}
        ${Array.from({ length: 8 }, (_, k) => { const t = Math.pow((k + 1) / 9, 1.6), y = hz + t * (1080 - hz), x = 960 - 60 - t * 760, h = 40 + t * 380; return `${rc(x - 3 - t * 6, y - h, 6 + t * 12, h, '#2b1a1a')}${rc(x - 20 - t * 40, y - h + 10, 40 + t * 80, 4 + t * 6, '#2b1a1a')}`; }).join('')}
        <path d="${Array.from({ length: 8 }, (_, k) => { const t = Math.pow((k + 1) / 9, 1.6), y = hz + t * (1080 - hz), x = 960 - 60 - t * 760, h = 40 + t * 380; return (k ? 'L' : 'M') + `${x.toFixed(0)} ${(y - h + 12).toFixed(0)}`; }).join(' ')}" stroke="#2b1a1a" stroke-width="2" fill="none"/>
        ${Array.from({ length: 5 }, (_, k) => `<path class="zbird" d="M${400 + k * 70} ${180 + (k % 2) * 26} q10 -10 20 0 q10 -10 20 0" stroke="#2b1a2a" stroke-width="3" fill="none"/>`).join('')}
        ${Array.from({ length: 40 }, (_, k) => `<path class="zsway" data-i="${k % 9}" d="M${(k * 53) % 1920 < 900 ? (k * 53) % 400 : 1500 + (k * 53) % 420} 1080 q4 -50 12 -80" stroke="#5a4a2a" stroke-width="6" fill="none"/>`).join('')}`;
      const front = `${Array.from({ length: 60 }, (_, k) => { const t = Math.pow((k % 30 + 1) / 31, 1.5), y = 560 + t * 520, x = k < 30 ? 960 + 40 + t * 820 : 960 - 40 - t * 820, h = 10 + t * 70; return rc(x - 2 - t * 4, y - h, 4 + t * 8, h, '#4a3a2a') + (k % 30 ? rc(Math.min(x, x) - 2, y - h * 0.7, 4 + t * 50, 3 + t * 3, '#4a3a2a') : ''); }).join('')}${Array.from({ length: 50 }, (_, k) => `<path d="M${k < 25 ? 0 : 1100} ${600 + (k % 25) * 20} Q${k < 25 ? 400 : 1500} ${590 + (k % 25) * 20} ${k < 25 ? 850 : 1920} ${600 + (k % 25) * 21}" stroke="${k % 2 ? '#7a6a4a' : '#5a4a2a'}" stroke-width="3" fill="none" opacity=".6"/>`).join('')}<g transform="translate(1500,540)">${rc(-60, -60, 120, 60, '#5a3a3a')}<path d="M-70 -60 L0 -100 L70 -60 Z" fill="#3a2a2a"/>${rc(-40, -40, 20, 20, '#ffd36b')}${rc(20, -40, 20, 20, '#ffd36b')}${rc(40, -120, 14, 40, '#3a2a2a')}<path class="zsteam" data-i="5" d="M47 -130 q-10 -20 0 -40" stroke="#fff" stroke-width="6" fill="none" opacity=".4"/></g>${cloud(400, 120, 1.2, '#8a5a8a', 3)}${cloud(1400, 90, 1, '#8a5a8a', 4)}${Array.from({ length: 6 }, (_, k) => `<g transform="translate(${1180 + k * 120},${720 + k * 50}) scale(${0.4 + k * 0.15})">${rc(-4, -80, 8, 80, '#6b6b6b')}${rc(-30, -110, 60, 30, '#3f8a4a', 4)}${rc(-24, -104, 48, 6, '#fff', 2, 'opacity=".7"')}</g>`).join('')}${motes(30, 0, 200, 1920, 800, 301, '#ffd9a0')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { road: [700, 700, 520, 380] } };
    },
    /* a cosy cluttered Toronto grad-student room, 2012: snow outside, an open PC with two glowing cards, posters, mugs */
    toronto() {
      const b = B(), f = B(), fl = 720;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#4a3a5a'], [1, '#5a4a6a']])}"/>
        ${win(b, 1240, 80, 520, 380, [[0, '#2a3a6a'], [1, '#6a7aaa']], '#e8e2d0', skyline(460, 80, '#3a4a7a', '#ffd36b', 71, 0.6, 8) + Array.from({ length: 80 }, (_, k) => `<circle class="zrain" data-i="${k}" data-sp="60" data-h="380" cx="${1240 + hash(k + 3) * 520}" cy="${80 + hash(k * 7) * 380 - 380}" r="${2 + hash(k) * 3}" fill="#fff"/>`).join(''))}
        ${[[120, '#3f8fd6'], [420, '#ffb020']].map(([x, c], i) => poster(x, 80, 240, 300, c, i ? 2 : -3)).join('')}${corkBoard(740, 90, 380, 220, 29)}
        ${rc(100, 440, 1000, 18, '#8a5a3c')}${booksV(110, 440, 980, 31)}
        ${deskW(b, 300, 560, 1100, '#a0703a', `<g transform="translate(640,560)">${rc(-180, -260, 360, 260, '#2b2b3a', 10)}${rc(-166, -246, 332, 232, '#1d1d24', 6)}${[0, 1].map(k => `<g>${rc(-140, -200 + k * 90, 280, 50, '#2f7a4a', 6)}${rc(-130, -190 + k * 90, 260, 30, '#3ccf7e', 4)}${glow(b, 0, -175 + k * 90, 160, '#3ccf7e', 0.4)}<g class="zspin" data-sp="${600 + k * 200}" transform="translate(${100},${-175 + k * 90})"><circle r="18" fill="#2b2b3a"/><path d="M0 -16 V16 M-16 0 H16" stroke="#8a8a9a" stroke-width="4"/></g></g>`).join('')}</g>${monitorW(b, 920, 380, 300, 180, '#2b3142')}${mug(1260, 560, '#e85d4a', true)}${mug(1320, 560, '#3f8fd6', false)}${lampDesk(b, 400, 560, '#ffb020')}`)}
        ${planks(0, fl, 1920, 1080 - fl, '#7a5a3a', 47)}${glow(b, 640, 400, 400, '#3ccf7e', 0.2)}`;
      const front = `${rc(0, 960, 1920, 120, '#3a2a2a')}${cat(1600, 1000, 0.8, '#8a8a9a', 5)}${motes(20, 0, 100, 1920, 700, 311, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { pc: [460, 300, 360, 260], monitor: [920, 380, 300, 180] } };
    },
    /* a small 2016 San Francisco loft office: whiteboards, bean bags, plants, brick, a big window on the bay */
    sfloft() {
      const b = B(), f = B(), fl = 720;
      const back = `<rect width="1920" height="${fl}" fill="#e8dcc8"/>${bricks(0, 0, 640, fl, '#b0603a', 7)}
        ${win(b, 700, 60, 1100, 440, [[0, '#7fc8ff'], [1, '#d8f2ff']], '#2b2b3a', hill(b, 440, 80, '#6a8aaa', '#4a6a8a', 41) + `<path d="M760 380 L900 300 L1040 380 M900 300 V420 M1200 380 L1340 300 L1480 380 M1340 300 V420" stroke="#e85d4a" stroke-width="8" fill="none"/><path d="M700 380 H1800" stroke="#e85d4a" stroke-width="10"/>` + cloud(900, 120, 0.8, '#fff', 5) + cloud(1500, 160, 0.6, '#fff', 7))}
        ${Array.from({ length: 4 }, (_, k) => rc(700 + k * 275, 60, 10, 440, '#2b2b3a')).join('')}
        <g>${rc(60, 120, 520, 320, '#fffaf0', 6)}${Array.from({ length: 6 }, (_, k) => `<circle cx="${140 + (k % 3) * 160}" cy="${200 + Math.floor(k / 3) * 120}" r="30" fill="none" stroke="${['#2f6fd6', '#e85d4a', '#3ccf7e'][k % 3]}" stroke-width="5"/>`).join('')}<path d="M170 200 H270 M330 200 H430 M170 320 H270 M330 320 H430 M140 230 V290" stroke="#2b3142" stroke-width="4"/></g>
        ${planks(0, fl, 1920, 1080 - fl, '#c9a06a', 53)}${[[300, '#e85d4a'], [1500, '#3f8fd6'], [1720, '#ffb020']].map(([x, c]) => `<ellipse cx="${x}" cy="${fl + 120}" rx="110" ry="70" fill="${c}"/><ellipse cx="${x - 20}" cy="${fl + 90}" rx="50" ry="20" fill="#fff" opacity=".2"/>`).join('')}
        ${plantV(620, fl, 1.3, '#c98a4a')}${plantV(1860, fl, 1.1, '#3ccf7e', 'snake')}${stringLights(700, 1800, 30, 20, 91)}`;
      const front = `${mug(240, 1010, '#e85d4a', true)}${clockW(560, 520, 34, '#2b2b3a')}${Array.from({ length: 5 }, (_, k) => `<path class="zbird" d="M${900 + k * 64} ${140 + (k % 2) * 24} q10 -10 20 0 q10 -10 20 0" stroke="#2b2b3a" stroke-width="3" fill="none"/>`).join('')}${motes(30, 600, 100, 1300, 700, 321, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { floor: [600, 740, 900, 300], board: [60, 120, 520, 320] } };
    },
    /* a vast night port: container ships, cranes, queues of trucks, glowing chip crates */
    port() {
      const b = B(), f = B(), wl = 640;
      const back = `${sky(b, wl, [[0, '#0b0a24'], [1, '#2a2a6a']])}${starsV(60, 31, 1920, 400)}<circle cx="300" cy="140" r="50" fill="#fff6c8"/>
        ${skyline(wl - 40, 60, '#14142e', '#ffd36b', 81, 0.5, 20)}${[300, 900, 1500].map((x, i) => crane2(x, wl, ['#e85d4a', '#ffb020', '#3f8fd6'][i], i + 1)).join('')}
        <rect x="0" y="${wl}" width="1920" height="${1080 - wl}" fill="${b.lg([[0, '#1a2a4a'], [1, '#0a1428']])}"/>${Array.from({ length: 30 }, (_, k) => `<path class="zsway" data-i="${k % 9}" d="M${(k * 131) % 1920} ${wl + 20 + (k * 37) % 120} q20 -6 40 0" stroke="#5a7aaa" stroke-width="3" fill="none" opacity=".5"/>`).join('')}
        ${ship(960, wl + 40, 1.1, '#2b3142', 3)}
        ${rc(0, 840, 1920, 240, '#3a3a44')}${Array.from({ length: 6 }, (_, k) => `<g class="zcar" data-sp="${80 + k * 6}" data-w="2400" data-o="${k * 400}"><g transform="translate(0,930)">${rc(0, -80, 220, 80, ['#e85d4a', '#3f8fd6', '#ffb020'][k % 3], 6)}${rc(220, -60, 70, 60, '#eef2f6', 6)}<circle cx="40" cy="4" r="18" fill="#2b2b3a"/><circle cx="240" cy="4" r="18" fill="#2b2b3a"/><text x="110" y="-30" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="22" fill="#fff">CHIPS</text></g></g>`).join('')}
        ${Array.from({ length: 10 }, (_, k) => lamppost(b, 100 + k * 200, 840, '#ffd36b', k + 20)).join('')}${glow(b, 960, 600, 500, '#3ccf7e', 0.18)}`;
      const front = `${motes(30, 0, 200, 1920, 700, 331, '#c9ffd8')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { ship: [580, 480, 760, 200] } };
    },
    /* a huge arena keynote (different from Ep 3's): curved LED wall, catwalk, spotlights on trusses, a sea of phones */
    arena() {
      const b = B(), f = B();
      const back = `<rect width="1920" height="1080" fill="${b.lg([[0, '#05050f'], [1, '#120a2a']])}"/>
        <path d="M120 540 Q960 380 1800 540 V140 Q960 0 120 140 Z" fill="#0a0a1a"/><path d="M160 520 Q960 370 1760 520 V160 Q960 30 160 160 Z" fill="${b.lg([[0, '#0f3a2a'], [0.5, '#1a6a4a'], [1, '#0a2a1a']], [0, 0, 1, 0])}"/>
        ${Array.from({ length: 30 }, (_, k) => `<rect class="zglow" data-i="${k}" x="${200 + k * 52}" y="${200 + Math.abs(15 - k) * 4}" width="40" height="${180 - Math.abs(15 - k) * 2}" fill="#3ccf7e" opacity=".25"/>`).join('')}
        ${rc(0, 40, 1920, 30, '#2b2b3a')}${Array.from({ length: 24 }, (_, k) => `<path d="M${k * 80} 40 L${k * 80 + 40} 70 L${k * 80 + 80} 40" stroke="#3b3b4a" stroke-width="4" fill="none"/>`).join('')}
        ${[200, 520, 840, 1080, 1400, 1720].map((x, i) => laser(b, x, 70, 900, ['#ffffff', '#7fe8ff', '#3ccf7e'][i % 3], i, 18)).join('')}
        <polygon points="760,560 1160,560 1360,1080 560,1080" fill="#1d1d2e"/>${rc(560, 540, 800, 30, '#2b2b3a')}${bulbs(580, 548, 1340, 548, 30, '#3ccf7e', 3)}
        ${glow(b, 960, 640, 300, '#ffffff', 0.3)}`;
      const front = `${Array.from({ length: 12 }, (_, k) => `<rect class="zflk" data-i="${k + 70}" x="${160 + k * 133}" y="160" width="133" height="360" fill="#000" opacity="0"/>`).join('')}${motes(30, 300, 100, 1300, 500, 401, '#bfffd8')}${crowd(-20, 1960, 760, 7, 51, 1.3, ['#1d1a3a', '#2b2d4a', '#151530'], 0)}${Array.from({ length: 30 }, (_, k) => `<rect class="zbl" x="${(k * 67) % 1900}" y="${760 + (k % 5) * 50}" width="16" height="26" rx="3" fill="#bfe8ff"/>`).join('')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { wall: [160, 160, 1600, 360], stage: [560, 540, 800, 300] } };
    },
    /* a medieval castle built of server racks with a moat of glowing code; banners, a drawbridge, rival knights */
    castle() {
      const b = B(), f = B(), gl = 760;
      const tower = (x, w, h, c) => `${rc(x, gl - h, w, h, c)}${Array.from({ length: Math.floor(h / 50) }, (_, r) => Array.from({ length: Math.floor(w / 40) }, (_, k) => rc(x + 6 + k * 40, gl - h + 10 + r * 50, 28, 36, '#1d2233', 3) + `<circle class="zbl" cx="${x + 14 + k * 40}" cy="${gl - h + 20 + r * 50}" r="3" fill="${(r + k) % 3 ? '#3ccf7e' : '#ffd84a'}"/>`).join('')).join('')}${Array.from({ length: Math.floor(w / 40) }, (_, k) => rc(x + k * 40, gl - h - 30, 26, 30, c)).join('')}`;
      const back = `${sky(b, gl, [[0, '#2a1a5a'], [1, '#8a5aa8']])}${starsV(40, 41, 1920, 400)}<circle cx="1600" cy="140" r="60" fill="#fff6c8"/>${cloud(400, 160, 1, '#b08ad8', 3)}
        ${tower(560, 240, 520, '#3b4256')}${tower(1120, 240, 520, '#3b4256')}${tower(800, 320, 380, '#4a5266')}${rc(800, gl - 160, 320, 160, '#2b2b3a')}<path d="M840 ${gl} V${gl - 120} Q960 ${gl - 200} 1080 ${gl - 120} V${gl} Z" fill="#1a1a22"/>
        ${[620, 1180].map((x, i) => `<path d="M${x + 60} ${gl - 550} V${gl - 640}" stroke="#2b2b3a" stroke-width="6"/>` + pend(x + 60, gl - 640, 4, i, `<path d="M${x + 60} ${gl - 640} h90 l-20 24 l20 24 h-90 Z" fill="#3ccf7e"/>`)).join('')}
        <rect x="0" y="${gl}" width="1920" height="140" fill="${b.lg([[0, '#0a3a2a'], [1, '#1a6a4a']])}"/>${Array.from({ length: 40 }, (_, k) => `<text class="zglow" data-i="${k}" x="${(k * 97) % 1920}" y="${gl + 30 + (k % 4) * 30}" font-family="Geist Mono" font-size="20" fill="#7fffb0" opacity=".8">${['{ }', '01', 'cu', '<<<', '>>>', 'f()', '10'][k % 7]}</text>`).join('')}
        <path d="M860 ${gl} L1060 ${gl - 40}" stroke="#6b4a2f" stroke-width="24"/>${[0, 1].map(k => `<path d="M${860 + k * 200} ${gl - k * 40} L${960} ${gl - 200}" stroke="#2b2b3a" stroke-width="4"/>`).join('')}
        <rect x="0" y="${gl + 140}" width="1920" height="${1080 - gl - 140}" fill="${b.lg([[0, '#4a6a3a'], [1, '#2a4a2a']])}"/>`;
      const knight = (x, c, i) => `<g transform="translate(${x},1000)"><g class="zbob" data-i="${i}">${rc(-30, -120, 60, 90, '#c9ccd6', 10)}${rc(-34, -170, 68, 56, '#a9b0bc', 20)}${rc(-24, -150, 48, 8, '#2b2b3a', 3)}${rc(-6, -200, 12, 34, c, 4)}${rc(-30, -30, 24, 30, '#8a96a0')}${rc(6, -30, 24, 30, '#8a96a0')}<path d="M40 -150 V-40" stroke="#8a96a0" stroke-width="6"/>${rc(-70, -110, 40, 60, c, 10)}</g></g>`;
      const front = `${knight(260, '#e85d4a', 1)}${knight(420, '#3f8fd6', 2)}${knight(1400, '#ffb020', 3)}${motes(20, 0, 100, 1920, 700, 341, '#c9ffd8')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { gate: [840, 560, 240, 200] } };
    },
    /* a neon-lit tattoo parlour: flash art on the walls, a chair, a lamp, a mirror */
    tattoo() {
      const b = B(), f = B(), fl = 720;
      const flash = (x, y, i) => rc(x, y, 130, 160, '#fffaf0', 3) + `<g transform="translate(${x + 65},${y + 80})">${[`<path d="M0 -40 Q40 -40 30 0 Q20 30 0 40 Q-20 30 -30 0 Q-40 -40 0 -40 Z" fill="#e85d4a"/>`, `<path d="M-40 0 L0 -40 L40 0 L0 40 Z" fill="#3f8fd6"/>`, `<circle r="34" fill="#ffb020"/><circle r="16" fill="#e85d4a"/>`, `<path d="M-40 20 Q0 -60 40 20" stroke="#3ccf7e" stroke-width="12" fill="none"/>`][i % 4]}</g>`;
      const back = `<rect width="1920" height="${fl}" fill="#1a1020"/>${bricks(0, 0, 1920, fl, '#3a1a2a', 13)}
        ${Array.from({ length: 12 }, (_, k) => flash(80 + (k % 6) * 160, 60 + Math.floor(k / 6) * 190, k)).join('')}
        ${neon(1500, 160, 'INK', '#ff4dd8', 110, 4)}${neon(1500, 290, 'OPEN', '#4dd8ff', 60, 6)}
        ${rc(1100, 380, 300, 300, '#8a96a0', 10)}${rc(1116, 396, 268, 268, b.lg([[0, '#3a3a5a'], [1, '#1a1a2a']]), 6)}<path d="M1140 420 L1240 640" stroke="#fff" stroke-width="10" opacity=".2"/>
        ${planks(0, fl, 1920, 1080 - fl, '#2a1a1a', 59)}
        <g transform="translate(700,${fl + 200})">${shadow(b, 0, 40, 300, 30, 0.5)}${rc(-260, -120, 420, 70, '#2b2b3a', 30)}${rc(120, -230, 70, 160, '#2b2b3a', 26)}${rc(-20, -50, 40, 90, '#8a96a0')}${rc(-100, 40, 200, 16, '#8a96a0', 6)}</g>
        ${cagedLamp(b, 520, 0, 140, '#ff9be0', 1)}${glow(b, 1500, 200, 400, '#ff4dd8', 0.3)}`;
      const front = `${clockW(900, 640, 30, '#ff9be0')}${mug(300, 700, '#2b2b3a', true)}${bulbs(80, 470, 1060, 470, 20, '#ffd84a', 13)}${Array.from({ length: 6 }, (_, k) => `<rect class="zflk" data-i="${k + 80}" x="${1340 + k * 50}" y="60" width="50" height="260" fill="#000" opacity="0"/>`).join('')}<g transform="translate(1100,1000)">${rc(-120, -60, 240, 60, '#3a3a44', 8)}${Array.from({ length: 6 }, (_, k) => `<circle cx="${-90 + k * 36}" cy="-74" r="12" fill="${PAL[k]}"/>`).join('')}</g>${motes(20, 0, 100, 1920, 700, 351, '#ffb8e8')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { chair: [440, 800, 460, 120] } };
    },
    /* a warm wooden university lecture hall: tiered rows of students, a lectern, a projector screen */
    lecture() {
      const b = B(), f = B();
      const back = `<rect width="1920" height="1080" fill="${b.lg([[0, '#6a3a2a'], [1, '#3a1f16']])}"/>${Array.from({ length: 20 }, (_, k) => rc(k * 100, 0, 96, 420, k % 2 ? '#7a4a32' : '#6e422c')).join('')}
        ${rc(560, 60, 800, 360, '#fffaf0', 6)}${rc(560, 60, 800, 360, b.lg([[0, '#fffaf0'], [1, '#e8e2d0']]), 6)}${glow(b, 960, 240, 500, '#fff6c8', 0.25)}
        <g transform="translate(960,560)">${rc(-90, -120, 180, 120, '#5a3a22', 8)}${rc(-100, -130, 200, 20, '#8a5a3c', 6)}<path d="M0 -130 L40 -170" stroke="#2b2b3a" stroke-width="5"/><circle cx="44" cy="-174" r="8" fill="#2b2b3a"/></g>
        ${Array.from({ length: 6 }, (_, r) => rc(0, 600 + r * 80, 1920, 80, r % 2 ? '#8a5a3c' : '#7a4a32') + rc(0, 600 + r * 80, 1920, 8, '#5a3a22')).join('')}
        ${crowd(-20, 1960, 600, 6, 61, 1.25, ['#3f8fd6', '#e85d4a', '#3ccf7e', '#ffb020', '#8e6bd6', '#e8e2d0'], 0)}
        ${[200, 1720].map((x, i) => lampDesk(b, x, 420, '#ffb020')).join('')}`;
      const front = `${clockW(1820, 120, 40, '#e8e2d0')}${bulbs(560, 440, 1360, 440, 24, '#ffd36b', 17)}${Array.from({ length: 6 }, (_, k) => `<rect class="zflk" data-i="${k + 90}" x="${560 + k * 133}" y="60" width="133" height="360" fill="#000" opacity="0"/>`).join('')}${motes(30, 0, 100, 1920, 700, 361, '#ffe9b0')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { screen: [560, 60, 800, 360] } };
    },
    /* a storm-lashed cliff at night: a lighthouse made of chips, huge waves, lightning */
    stormcliff() {
      const b = B(), f = B();
      const back = `<rect width="1920" height="1080" fill="${b.lg([[0, '#0a0a1a'], [1, '#1a2a3a']])}"/>${cloud(300, 120, 2, '#2a2a3a', 3)}${cloud(1100, 80, 2.4, '#22222e', 4)}${cloud(1700, 160, 1.8, '#2a2a3a', 5)}
        <path class="zglow" data-i="7" d="M1300 0 L1240 200 L1300 200 L1220 420" stroke="#fff6c8" stroke-width="8" fill="none" opacity=".9"/>
        <path d="M0 640 L300 560 L620 600 L760 700 L760 1080 L0 1080 Z" fill="#2a2a34"/><path d="M0 660 L300 580 L620 620 L740 700" stroke="#3a3a48" stroke-width="10" fill="none"/>
        <g transform="translate(360,580)">${rc(-50, -360, 100, 360, '#fffaf0')}${[0, 1, 2].map(k => rc(-50, -300 + k * 100, 100, 40, '#e85d4a')).join('')}${rc(-70, -400, 140, 50, '#2b2b3a', 6)}${chipG(0, -430, 0.6, '#3ccf7e', 4)}<path d="M-70 -400 Q0 -480 70 -400 Z" fill="#2b2b3a"/></g>
        ${laser(b, 360, 150, 1400, '#fff6c8', 2, 30)}
        <rect x="0" y="760" width="1920" height="320" fill="${b.lg([[0, '#1f3a5a'], [1, '#0a1a2a']])}"/>${Array.from({ length: 14 }, (_, k) => `<path class="zsway" data-i="${k % 9}" d="M${700 + k * 90} ${800 + (k % 3) * 60} q40 -50 80 0 q40 -50 80 0" stroke="#bfe0ff" stroke-width="6" fill="none" opacity=".6"/>`).join('')}
        ${rain(160, 31, 0, 0, 1920, 1080, '#9fb8d8', 1200)}`;
      const front = `${Array.from({ length: 50 }, (_, k) => `<ellipse cx="${(k * 37) % 760}" cy="${700 + (k * 53) % 380}" rx="${20 + (k % 5) * 10}" ry="${12 + (k % 4) * 6}" fill="${k % 2 ? '#3a3a48' : '#30303c'}"/>`).join('')}${Array.from({ length: 50 }, (_, k) => `<circle class="zbub" data-i="${k + 50}" cx="${800 + (k * 97) % 1100}" cy="${700 + (k * 31) % 120}" r="${3 + k % 4}" fill="#d8ecff"/>`).join('')}${Array.from({ length: 30 }, (_, k) => `<path class="zsway" data-i="${k % 9}" d="M${20 + k * 24} ${620 - Math.abs(15 - k) * 2} q4 -30 10 -46" stroke="#4a5a3a" stroke-width="5" fill="none"/>`).join('')}${Array.from({ length: 4 }, (_, k) => `<path class="zbird" d="M${1000 + k * 64} ${300 + (k % 2) * 24} q10 -10 20 0 q10 -10 20 0" stroke="#2b2b3a" stroke-width="3" fill="none"/>`).join('')}<path d="M1000 1080 Q1200 700 1500 760 Q1700 800 1920 680 V1080 Z" fill="#2a5a8a" opacity=".85"/><path d="M1000 1080 Q1200 720 1500 780" stroke="#fff" stroke-width="12" fill="none" opacity=".5"/>${motes(30, 0, 100, 1920, 900, 371, '#bfe0ff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { sea: [800, 760, 1100, 300], tower: [300, 160, 120, 420] } };
    },
    /* a quiet glass HQ lobby at dawn: tall glass, a long reception desk, a single nameplate, plants, empty */
    hqdawn() {
      const b = B(), f = B(), fl = 760;
      const back = `${sky(b, fl, [[0, '#5a7ab8'], [0.6, '#e8a8b8'], [1, '#ffd8b0']])}${skyline(fl - 100, 90, '#8aa0c8', '#fff6c8', 91, 0.7, 14)}
        ${Array.from({ length: 10 }, (_, k) => rc(k * 200, 0, 14, fl, '#3a4a6a') + rc(k * 200 + 14, 0, 186, fl, '#ffffff', 0, 'opacity=".06"')).join('')}${rc(0, 300, 1920, 10, '#3a4a6a')}
        ${Array.from({ length: 12 }, (_, k) => `<path d="M${k * 180} 0 L${k * 180 + 300} ${fl}" stroke="#fff" stroke-width="20" opacity=".05"/>`).join('')}
        ${tiles(fl, 7, 14, '#e8e6ee', '#d4d2dc', 960)}
        <g>${shadow(b, 960, fl + 160, 560, 26, 0.3)}${rc(460, fl - 40, 1000, 180, '#2b3142', 14)}${rc(460, fl - 50, 1000, 26, '#eef2f6', 10)}${hi(480, fl - 46, 500, 6, 0.4)}${rc(900, fl - 90, 120, 40, '#c9a24a', 4)}${rc(910, fl - 84, 100, 28, '#2b2b3a', 2)}</g>
        ${plantV(300, fl + 100, 1.6, '#2b3142', 'snake')}${plantV(1620, fl + 100, 1.6, '#2b3142', 'snake')}${glow(b, 960, 300, 600, '#ffd8b0', 0.3)}`;
      const front = `${Array.from({ length: 40 }, (_, k) => `<circle cx="${50 + (k % 20) * 96}" cy="${16 + Math.floor(k / 20) * 30}" r="7" fill="#fff6e0"/>`).join('')}${Array.from({ length: 30 }, (_, k) => rc(100 + k * 60, 900, 30, 120, '#fff', 0, 'opacity=".05"')).join('')}${[0, 1, 2, 3, 4, 5].map(k => `<g transform="translate(${200 + k * 300},1000)">${rc(-6, -110, 12, 110, '#8a96a0', 4)}${rc(-60, -90, 120, 14, '#c9ccd6', 6, 'opacity=".6"')}${rc(-6, -116, 12, 10, '#3ccf7e', 3)}</g>`).join('')}${[[300, '#3a4a6a'], [1620, '#3a4a6a']].map(([x, c]) => rc(x - 160, 820, 320, 80, c, 20) + rc(x - 160, 790, 320, 50, dk(c, -0.2), 20)).join('')}${clockW(1760, 120, 40, '#eef2f6')}${Array.from({ length: 4 }, (_, k) => `<path class="zbird" d="M${400 + k * 64} ${160 + (k % 2) * 24} q10 -10 20 0 q10 -10 20 0" stroke="#2b2b3a" stroke-width="3" fill="none"/>`).join('')}${motes(30, 0, 100, 1920, 700, 381, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { desk: [460, 660, 1000, 180], plate: [900, 670, 120, 40] } };
    },
    /* Kentucky in spring, 2019: the school with a new brick building, blossom trees, kids running, bunting */
    kyspring() {
      const b = B(), f = B(), fl = 760;
      const back = `${sky(b, fl, [[0, '#6ac0ff'], [1, '#d8f2ff']])}${cloud(300, 120, 1, '#fff', 6)}${cloud(1200, 90, 1.3, '#fff', 8)}
        ${hill(b, 540, 140, '#7ac868', '#5aa850', 17)}${Array.from({ length: 24 }, (_, k) => tree(80 + k * 78, 580 + (k % 3) * 10, 0.32, ['#ff9ec0', '#3fbf6a', '#ffc0d8'][k % 3], k)).join('')}
        <g>${bricks(560, 360, 800, 400, '#b0503a', 11)}<path d="M520 370 L960 220 L1400 370 Z" fill="#3a3a4a"/>${[0, 1, 2, 3, 4].map(k => win(b, 620 + k * 150, 430, 90, 110, [[0, '#9fd8ff'], [1, '#d8f2ff']], '#fffaf0')).join('')}${door(900, 600, 120, 160, '#2f6a4a')}${rc(880, 580, 160, 14, '#e8e2d0')}${bunting(560, 1360, 370, 30, PAL)}</g>
        <rect x="0" y="${fl}" width="1920" height="${1080 - fl}" fill="${b.lg([[0, '#7ac868'], [1, '#4a8a48']])}"/>${rc(860, fl, 200, 320, '#d8c8a8')}
        ${Array.from({ length: 6 }, (_, k) => `<g class="zbob" data-i="${k}">${person({ x: 300 + k * 260 + (k > 2 ? 200 : 0), y: 960, s: 0.5, seed: 400 + k, pose: ['cheer', 'wave', 'stand'][k % 3], mood: 'smile', hairStyle: ['long', 'bun', 'short'][k % 3] })}</g>`).join('')}
        ${Array.from({ length: 5 }, (_, k) => `<path class="zbird" d="M${200 + k * 70} ${160 + (k % 2) * 26} q10 -10 20 0 q10 -10 20 0" stroke="#2b2b3a" stroke-width="3" fill="none"/>`).join('')}`;
      const front = `${tree(80, 1080, 2.2, '#ff9ec0', 9)}${confetti(30, 71, 0, 1920, 1100)}${motes(20, 0, 200, 1920, 600, 391, '#fff')}${vignette(f)}`;
      return { back: b.svg(back), front: f.svg(front), R: { school: [560, 220, 800, 540] } };
    }
  });

  /* ---------- Ep 5 worlds ("A TV Stick Didn't Hack GTA 6"): hotel room, evidence store, spire town, pirate harbour, job centre, ... ---------- */
  const room5 = (b, fl, w1, w2, t1, t2, cols) => `<rect width="1920" height="${fl}" fill="${b.lg([[0, w1], [1, w2]])}"/>${tiles(fl, 7, cols || 16, t1, t2, 960)}${rc(0, fl - 26, 1920, 26, dk(w2, 0.3))}${hi(0, fl - 26, 1920, 5, 0.2, 0)}`;
  const stripes5 = (y, h, n, c, o) => Array.from({ length: n }, (_, k) => rc(k * 1920 / n, y, 1920 / n / 2, h, c, 0, `opacity="${o || 0.1}"`)).join('');
  const diam5 = (y0, rows, c, o) => Array.from({ length: rows * 20 }, (_, k) => { const x = (k % 20) * 100 + (Math.floor(k / 20) % 2) * 50, y = y0 + Math.floor(k / 20) * 70; return `<path d="M${x} ${y} l22 30 l-22 30 l-22 -30 Z" fill="${c}" opacity="${o || 0.12}"/>`; }).join('');
  const curtain5 = (x, w, h, c, i) => `<g class="zpend" data-px="${x + w / 2}" data-py="0" data-a=".7" data-i="${i}">${Array.from({ length: Math.round(w / 26) }, (_, k) => rc(x + k * 26, 0, 26, h, k % 2 ? c : dk(c, 0.14), 6) + hi(x + k * 26 + 5, 14, 5, h - 50, 0.12, 3)).join('')}</g>`;
  const bed5 = (b, x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s})">${shadow(b, 260, 190, 330, 30, 0.4)}${blk(-20, -190, 560, 190, '#7a4a30', 22)}${[0, 1, 2, 3, 4].map(k => rc(2 + k * 104, -170, 96, 130, '#8f5a3a', 12) + hi(12 + k * 104, -160, 40, 6, 0.2)).join('')}${blk(0, -20, 520, 200, '#fff4e6', 24)}${blk(20, -62, 220, 70, '#fffaf2', 30)}${blk(270, -62, 220, 70, '#fffaf2', 30)}${blk(-6, 50, 532, 150, c, 22)}${[0, 1, 2, 3, 4, 5, 6].map(k => rc(10 + k * 74, 60, 34, 128, lt(c, 0.18), 8, 'opacity=".6"')).join('')}${rc(-6, 108, 532, 12, dk(c, 0.2))}</g>`;
  const kettle5 = (x, y, s, i) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-44 0 L-36 -96 Q0 -124 36 -96 L44 0 Z" fill="#e9eef4"/><path d="M8 -112 Q24 -106 36 -96 L44 0 H14 Z" fill="#c3ccd8"/><path d="M36 -84 Q84 -84 78 -34 Q74 -10 42 -14" fill="none" stroke="#2b2b3a" stroke-width="13"/><path d="M-36 -78 L-72 -100 L-64 -70 L-40 -56 Z" fill="#c3ccd8"/><circle cx="0" cy="-118" r="10" fill="#2b2b3a"/>${hi(-26, -88, 9, 66, 0.8, 5)}${rc(-50, -4, 100, 16, '#2b2b3a', 8)}<circle class="zbl" cx="0" cy="4" r="4" fill="#ff5d5d"/><path class="zsteam" data-i="${i || 2}" d="M-66 -110 Q-78 -130 -66 -150 Q-54 -170 -66 -190 M-50 -116 Q-60 -136 -50 -156" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>`;
  const biscuits5 = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="8" rx="90" ry="22" fill="#eef4fa"/><ellipse cx="0" cy="4" rx="66" ry="14" fill="#d4dee8"/>${[-30, 34].map(dx => `<ellipse cx="${dx}" cy="-4" rx="42" ry="18" fill="#a8682c"/><ellipse cx="${dx}" cy="-9" rx="42" ry="18" fill="#dca058"/>${[[-18, -12], [0, -4], [16, -14], [4, -18]].map(([a, d]) => `<circle cx="${dx + a}" cy="${d}" r="3.5" fill="#7a431a"/>`).join('')}`).join('')}</g>`;
  const tv5 = (b, x, y, w, h, scr) => glow(b, x + w / 2, y + h / 2, w * 0.8, scr, 0.5) + rc(x - 16, y - 16, w + 32, h + 32, '#171923', 12) + rc(x, y, w, h, b.lg([[0, lt(scr, 0.2)], [1, dk(scr, 0.35)]], [0, 0, 1, 1])) + `<rect class="zscan" data-i="3" data-h="${h * 0.94}" x="${x}" y="${y}" width="${w}" height="${h * 0.05}" fill="#fff" opacity=".14"/>` + hi(x + 12, y - 10, w * 0.5, 4, 0.25) + `<path d="M${x + 14} ${y + h - 14} L${x + w * 0.3} ${y + 12} H${x + w * 0.44} L${x + w * 0.16} ${y + h - 14} Z" fill="#fff" opacity=".08"/><circle class="zbl" cx="${x + w - 20}" cy="${y + h + 8}" r="4" fill="#ff5d5d"/>`;
  const lampTall = (b, x, y, c, i) => glow(b, x, y - 330, 260, '#ffd58a', 0.6) + `<g>${rc(x - 5, y - 300, 10, 300, '#5a3a2a', 4)}${rc(x - 44, y - 12, 88, 14, '#5a3a2a', 7)}<path d="M${x - 46} ${y - 390} H${x + 46} L${x + 78} ${y - 290} H${x - 78} Z" fill="${c}"/><path d="M${x + 10} ${y - 390} H${x + 46} L${x + 78} ${y - 290} H${x + 24} Z" fill="${dk(c, 0.12)}"/><circle class="zglow" data-i="${i}" cx="${x}" cy="${y - 286}" r="18" fill="#fff6c8"/></g>`;
  const puddles = (b, n, y, c) => Array.from({ length: n }, (_, k) => `<ellipse cx="${(hash(k + 5) * 1920).toFixed(0)}" cy="${(y + hash(k * 3 + 2) * 220).toFixed(0)}" rx="${(60 + hash(k) * 120).toFixed(0)}" ry="${(8 + hash(k * 7) * 12).toFixed(0)}" fill="${c}" opacity=".22"/>`).join('');
  const rack5 = (x, y, w, h, c, seed, led) => `${rc(x, y, w, h, c, 6)}${rc(x + w * 0.82, y, w * 0.18, h, dk(c, 0.2), 4)}${Array.from({ length: Math.floor(h / 30) }, (_, k) => `${rc(x + 8, y + 8 + k * 30, w - 16, 22, dk(c, 0.35), 3)}<circle class="zbl" cx="${x + 18}" cy="${y + 19 + k * 30}" r="4" fill="${led[(k + seed) % led.length]}"/><circle cx="${x + 32}" cy="${y + 19 + k * 30}" r="4" fill="${led[(k * 3 + seed) % led.length]}"/>${rc(x + 46, y + 16 + k * 30, Math.max(10, w - 76), 5, lt(c, 0.2), 2, 'opacity=".6"')}`).join('')}`;
  const bag5 = (x, y, s, c, inner, i) => pend(x, y - 130 * s, 3, i, `<g transform="translate(${x},${y}) scale(${s})">${rc(-70, -120, 140, 170, '#dff2ff', 10, 'opacity=".55"')}${rc(-70, -120, 140, 34, c, 8)}${rc(-58, -112, 80, 8, '#fff', 3, 'opacity=".8"')}${rc(-58, -98, 50, 5, '#fff', 2, 'opacity=".5"')}${inner}${hi(-60, -80, 10, 110, 0.5, 5)}</g>`);
  const house5 = (b, x, y, w, h, c, dc, lit, seed) => `${bricks(x, y - h, w, h, c, seed)}<path d="M${x - 16} ${y - h} L${x + w / 2} ${y - h - 110} L${x + w + 16} ${y - h} Z" fill="${dk(c, 0.5)}"/><path d="M${x + w / 2} ${y - h - 110} L${x + w + 16} ${y - h} H${x + w / 2} Z" fill="${dk(c, 0.58)}"/>${rc(x + w * 0.72, y - h - 110, 34, 70, dk(c, 0.3))}${win(b, x + 24, y - h + 40, w - 48, 90, lit ? [[0, '#ffe39a'], [1, '#ffb74d']] : [[0, '#1d2a55'], [1, '#34457a']], '#e8e2d0')}${door(x + w * 0.28, y - 170, w * 0.44, 170, dc)}${rc(x + w * 0.2, y - 10, w * 0.6, 14, '#b8b0a4', 3)}${rc(x + w * 0.42, y - 110, w * 0.16, 10, '#f2c94c', 3)}`;
  const cloudN = (x, y, s, c, sp) => cloud(x, y, s, c, sp);
  const chair5 = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s})">${blk(-50, -170, 100, 110, c, 16)}${blk(-58, -70, 116, 34, dk(c, 0.1), 12)}${rc(-50, -38, 12, 60, '#3b2a22', 4)}${rc(38, -38, 12, 60, '#3b2a22', 4)}</g>`;

  Object.assign(SETSDEF, {
    /* the hotel room, hot pink opener: TV on the wall, bed, kettle tray, curtains, lamps */
    hotelpink() { return hotel5('#ff2f92', '#8a1466', '#ff9a3d', '#ffd84a', '#c21d74', '#a3145f', '#ffe14a', '#2fd3ff'); },
    hotelblue() { return hotel5('#24428f', '#172a66', '#3f63c9', '#5b7bdc', '#1b2c6a', '#16245a', '#4b3bd0', '#8fd8ff'); },
    /* a police evidence store: steel shelves of tagged boxes, hanging bags, a lit steel table */
    evidence() {
      const b = B(), f = B(), fl = 700;
      const back = room5(b, fl, '#0f6a6e', '#0a4a58', '#1a7f80', '#157072') +
        [0, 1, 2, 3].map(k => `${rc(40 + k * 480, 60, 420, 560, '#0c3a48', 6)}${[0, 1, 2, 3].map(r => `${rc(50 + k * 480, 186 + r * 134, 400, 14, '#9fb8c0', 3)}${[0, 1, 2, 3].map(c => { const cc = ['#e8b060', '#d99a4a', '#f2c27a', '#c98a44'][(c + r + k) % 4], h = 70 + hash(k * 31 + r * 7 + c) * 36; return blk(60 + k * 480 + c * 98, 186 + r * 134 - h, 86, h, cc, 4) + rc(74 + k * 480 + c * 98, 186 + r * 134 - h * 0.62, 56, 24, '#fffaf0', 2) + rc(80 + k * 480 + c * 98, 186 + r * 134 - h * 0.54, 36, 4, '#e8413a'); }).join('')}`).join('')}`).join('') +
        [380, 960, 1540].map((x, i) => tube(b, x - 160, 24, 320, i * 3 + 2)).join('') + beam(b, '700,40 1220,40 1560,1000 360,1000', '#d8fffb', 0.22) +
        `${shadow(b, 960, 1010, 820, 40, 0.5)}${blk(180, 780, 1460, 60, '#b9cbd2', 10)}${rc(220, 840, 40, 220, '#7f949c', 4)}${rc(1560, 840, 40, 220, '#7f949c', 4)}${hi(220, 788, 900, 10, 0.5)}`;
      return { back: b.svg(back), front: f.svg(motes(26, 200, 60, 1500, 800, 31, '#d8fffb') + vignette(f)), R: { table: [180, 560, 1460, 220] } };
    },
    /* a split high street: the court steps on the left, a midnight game shop on the right */
    courtshop() {
      const b = B(), f = B(), fl = 760;
      const back = sky(b, fl, [[0, '#2a1a6a'], [0.6, '#d14a8a'], [1, '#ffb05a']]) + starsV(30, 61, 1920, 260) + cloudN(300, 200, 1.1, '#ff9ab8', 7) + cloudN(1200, 130, 0.8, '#ffb8a0', 5) + skyline(fl, 130, '#4a2a7a', '#ffd36b', 61, 0.8, 18) +
        `${blk(60, 300, 800, 460, '#e8dcc4', 4)}<path d="M30 300 L460 110 L890 300 Z" fill="#d8c8a8"/><path d="M110 284 L460 136 L810 284 Z" fill="#c4b08a"/><circle cx="460" cy="230" r="34" fill="#f2c94c"/>${[0, 1, 2, 3, 4, 5].map(k => `${rc(100 + k * 130, 320, 56, 420, '#f6eedc', 8)}${rc(138 + k * 130, 320, 18, 420, '#cfc0a0', 4)}${rc(90 + k * 130, 306, 76, 20, '#e8dcc4', 4)}`).join('')}${door(390, 470, 150, 270, '#7a3a22')}${[0, 1, 2, 3].map(k => rc(40 - k * 14, 736 + k * 20, 840 + k * 28, 22, k % 2 ? '#d8c8a8' : '#c8b694', 3)).join('')}` +
        `${bricks(960, 240, 800, 520, '#5a2a9a', 71)}${awning(960, 400, 800, '#ff2f92', '#ffe14a')}${win(b, 1000, 470, 460, 230, [[0, '#2fd3ff'], [1, '#7b2ff2']], '#ffd84a', Array.from({ length: 14 }, (_, k) => rc(1010 + (k % 7) * 64, 490 + Math.floor(k / 7) * 106, 50, 80, PAL[k % PAL.length], 4) + rc(1018 + (k % 7) * 64, 500 + Math.floor(k / 7) * 106, 34, 20, '#fff', 2, 'opacity=".7"')).join(''))}${door(1540, 460, 150, 290, '#ff7e3d')}${neon(1340, 340, 'MIDNIGHT LAUNCH', '#2fd3ff', 70, 4)}${bulbs(980, 270, 1740, 270, 22, '#ffe14a', 3)}` +
        tiles(fl, 6, 18, '#6a4a9a', '#5c3f8c', 960) + lamppost(b, 920, 790, '#ffd58a', 2);
      return { back: b.svg(back), front: f.svg(crowd(1020, 1640, 960, 2, 91, 1.2) + motes(20, 0, 100, 1920, 700, 41, '#ffd8a0') + vignette(f)), R: { court: [390, 470, 150, 270], shop: [1540, 460, 150, 290] } };
    },
    /* an English spire town at dusk, one lit attic window */
    spiretown() {
      const b = B(), f = B(), fl = 800;
      const spire = (x, y, w, h, c) => `${blk(x, y - h, w, h, c, 2)}<path d="M${x - 8} ${y - h} L${x + w / 2} ${y - h - w * 2.1} L${x + w + 8} ${y - h} Z" fill="${dk(c, 0.2)}"/><path d="M${x + w / 2} ${y - h - w * 2.1} L${x + w + 8} ${y - h} H${x + w / 2} Z" fill="${dk(c, 0.32)}"/>${[0, 1, 2].map(k => `<path d="M${x + w * 0.3} ${y - h + 70 + k * 90} v-30 q${w * 0.2} -30 ${w * 0.4} 0 v30 Z" fill="${hash(x + k) > 0.5 ? '#ffd36b' : '#3a2a5a'}"/>`).join('')}`;
      const back = sky(b, fl, [[0, '#1c2470'], [0.55, '#8a3f9a'], [1, '#ff8f6a']]) + starsV(46, 81, 1920, 320) + `<circle cx="1500" cy="180" r="70" fill="#fff0c8"/>` + glow(b, 1500, 180, 240, '#fff0c8', 0.5) + cloudN(200, 240, 1.2, '#b86aa8', 6) + cloudN(1100, 320, 0.9, '#d8809a', 8) +
        [[60, 60, 330], [210, 90, 250], [430, 70, 430], [1180, 80, 400], [1400, 60, 300], [1600, 90, 360], [1780, 60, 270]].map(([x, w, h], i) => spire(x, fl - 60, w, h, ['#6a4a9a', '#7a559f', '#5c4190'][i % 3])).join('') + hill(b, fl - 10, 70, '#3f2f74', '#2a1d58', 83, 0.8) +
        [0, 1, 2, 3, 4].map(k => house5(b, 60 + k * 250, fl + 60, 210, 260, ['#b05a4a', '#c9744a', '#8f4a5a', '#a8624a', '#b86a50'][k], PAL[(k * 3) % 8], false, 85 + k)).join('') + house5(b, 1310, fl + 60, 240, 330, '#a85a4a', '#3b5bdb', true, 97) + glow(b, 1430, fl - 190, 260, '#ffcf6a', 0.55) +
        tiles(fl + 60, 4, 18, '#4a3a6a', '#40325e', 960) + lamppost(b, 1270, fl + 120, '#ffd58a', 3) + lamppost(b, 330, fl + 130, '#ffd58a', 5);
      return { back: b.svg(back), front: f.svg(tree(80, 1080, 1.1, '#4a3a8a', 4) + cat(1010, 1010, 0.7, '#2b2b4a', 3) + motes(24, 0, 100, 1920, 700, 87, '#ffd8a0') + vignette(f)), R: { window: [1334, fl - 230, 192, 90] } };
    },
    /* a storybook harbour: a pirate ship with a megaphone sails past three locked harbour gates */
    pirateharbour() {
      const b = B(), f = B(), fl = 640;
      const gate = (x, c, t) => `${blk(x, 300, 250, 350, '#8a96b8', 8)}${[0, 1, 2, 3].map(k => rc(x - 6 + k * 68, 276, 46, 40, '#a8b4d0', 4)).join('')}${bricks(x + 10, 330, 230, 300, '#9aa8c8', x)}<path d="M${x + 45} 640 V470 q80 -110 160 0 V640 Z" fill="${c}"/>${[0, 1, 2, 3, 4].map(k => rc(x + 66 + k * 28, 440, 7, 200, dk(c, 0.4), 3)).join('')}${rc(x + 100, 520, 50, 44, '#f2c94c', 8)}<path d="M${x + 110} 520 v-18 q15 -20 30 0 v18" fill="none" stroke="#f2c94c" stroke-width="8"/>${sign(x + 125, 380, 210, 56, dk(c, 0.2), t, 32)}${pennant(x + 98, 240, 54, 50, c, '', x % 7)}`;
      const back = sky(b, fl, [[0, '#1fb5e8'], [1, '#b8f2ff']]) + `<circle cx="300" cy="150" r="80" fill="#fff6b8"/>` + glow(b, 300, 150, 260, '#fff6b8', 0.6) + cloudN(420, 180, 1.3, '#fff', 9) + cloudN(1100, 110, 1, '#fff', 6) + cloudN(1600, 240, 0.8, '#fff', 8) + hill(b, fl, 150, '#2fae7a', '#1f8a6a', 101, 0.9) +
        gate(880, '#3b5bdb', 'SAMSUNG') + gate(1170, '#3ccf7e', 'NVIDIA') + gate(1460, '#ff7a45', 'MICROSOFT') + `<rect y="${fl}" width="1920" height="440" fill="${b.lg([[0, '#1a8fd0'], [1, '#0d4f9a']])}"/>` +
        Array.from({ length: 60 }, (_, k) => `<path class="zwcl" data-sp="${20 + k % 20}" d="M${(hash(k) * 1900).toFixed(0)} ${(fl + 14 + hash(k * 3) * 400).toFixed(0)} q26 -12 52 0 t52 0" fill="none" stroke="#8fe0ff" stroke-width="${3 + k % 3}" opacity=".5" stroke-linecap="round"/>`).join('');
      const ship5 = `<g class="zbob" data-i="2"><path d="M120 740 H800 Q770 930 640 940 H280 Q150 930 120 740 Z" fill="#8a4b22"/>${Array.from({ length: 6 }, (_, k) => `<path d="M${130 + k * 10} ${762 + k * 28} H${790 - k * 12}" stroke="#6a3616" stroke-width="5"/>`).join('')}${[0, 1, 2, 3, 4].map(k => `<circle cx="${240 + k * 110}" cy="830" r="22" fill="#3a1d0c"/><circle cx="${240 + k * 110}" cy="830" r="14" fill="#ffd36b"/>`).join('')}${rc(440, 260, 18, 490, '#6a3616')}${rc(250, 380, 14, 370, '#6a3616')}<path d="M456 300 Q720 340 700 560 Q580 600 456 570 Z" fill="#2b2140"/><path d="M264 400 Q410 430 400 600 Q340 620 264 600 Z" fill="#3a2d58"/><g transform="translate(580,445)"><circle r="46" fill="#fff"/><circle cx="-16" cy="-4" r="11" fill="#2b2140"/><circle cx="16" cy="-4" r="11" fill="#2b2140"/>${rc(-24, 30, 48, 26, '#fff', 4)}<path d="M-12 32 v22 M0 32 v22 M12 32 v22" stroke="#2b2140" stroke-width="4"/></g>${pend(449, 260, 8, 3, '<path d="M449 250 h120 l-26 26 l26 26 h-120 Z" fill="#ff2f92"/>')}<g transform="translate(700,700) rotate(-12)"><path d="M0 -20 L150 -86 V86 L0 20 Z" fill="#ffd84a"/><path d="M0 4 L150 20 V86 L0 20 Z" fill="#e0a82a"/>${rc(-40, -20, 44, 40, '#e8413a', 8)}<ellipse cx="150" cy="0" rx="20" ry="86" fill="#c98a1a"/></g></g>`;
      return { back: b.svg(back), front: f.svg(ship5 + crowd(200, 660, 716, 1, 111, 1) + Array.from({ length: 16 }, (_, k) => `<path class="zwcl" data-sp="${30 + k}" d="M${k * 130 - 40} ${960 + (k % 3) * 30} q40 -26 80 0 t80 0" fill="none" stroke="#d8f6ff" stroke-width="8" opacity=".6" stroke-linecap="round"/>`).join('') + vignette(f)), R: { ship: [120, 260, 700, 680] } };
    },
    /* a cheerful job centre: noticeboard wall, plants, desk, bunting, queue ropes */
    jobcentre() {
      const b = B(), f = B(), fl = 740;
      const back = room5(b, fl, '#ffc93c', '#ff9f43', '#ffd98a', '#ffcf74') + stripes5(0, fl - 26, 26, '#fff', 0.16) + bunting(40, 1880, 40, 34, PAL) +
        `${rc(260, 130, 1180, 500, '#a86b3c', 12)}${rc(280, 150, 1140, 460, '#e0b076', 4)}${Array.from({ length: 34 }, (_, k) => { const x = 296 + (k % 12) * 94, y = 164 + Math.floor(k / 12) * 148; return k === 4 || k === 5 || k === 6 || k === 16 || k === 17 || k === 18 || k === 28 || k === 29 || k === 30 ? '' : `<g transform="rotate(${(hash(k) * 10 - 5).toFixed(1)} ${x + 40} ${y + 60})">${rc(x, y, 80, 116, ['#fffaf0', '#8fe0ff', '#ffb3c8', '#b8f2c2', '#fff3a8'][k % 5], 3)}${rc(x + 8, y + 12, 64, 16, PAL[k % PAL.length], 2)}${[0, 1, 2, 3].map(q => rc(x + 10, y + 40 + q * 16, 58 - q * 9, 5, '#8a7a6a', 2)).join('')}<circle cx="${x + 40}" cy="${y + 4}" r="6" fill="${PAL[(k + 3) % 9]}"/></g>`; }).join('')}` +
        plantV(150, fl + 40, 1.5, '#e8413a') + plantV(1560, fl + 30, 1.3, '#3b5bdb', 'snake') + clockW(1600, 220, 70, '#3b5bdb') + sign(1600, 400, 230, 80, '#e8413a', 'JOBS', 50) + [500, 960, 1420].map((x, i) => lampHang(x, ['#e8413a', '#3b5bdb', '#1fc7b6'][i])).join('');
      return { back: b.svg(back), front: f.svg([0, 1, 2, 3].map(k => `${rc(120 + k * 260, 880, 14, 130, '#c9a24a', 5)}<circle cx="${127 + k * 260}" cy="874" r="16" fill="#f2c94c"/>${k < 3 ? `<path d="M${127 + k * 260} 892 q130 70 260 0" fill="none" stroke="#c22a56" stroke-width="16"/>` : ''}`).join('') + motes(20, 0, 100, 1920, 800, 121, '#fff') + vignette(f)), R: { board: [660, 160, 300, 440] } };
    },
    /* seven terraced doors before dawn, blue police light sweeping */
    sevendoors() {
      const b = B(), f = B(), fl = 790;
      const back = sky(b, fl, [[0, '#0a1242'], [1, '#2b3fa0']]) + starsV(40, 131, 1920, 180) + [0, 1, 2, 3, 4, 5, 6].map(k => house5(b, 20 + k * 236, fl, 226, 480, ['#a83f5a', '#c9564a', '#8f3f7a', '#b84a56', '#a04a6a', '#c0504a', '#93406a'][k], ['#ffd84a', '#1fc7b6', '#ff7eb6', '#3ccf7e', '#ff9f43', '#2fb5ff', '#9b6bff'][k], false, 133 + k)).join('') +
        tiles(fl, 6, 20, '#34407e', '#2c3670', 960) + rc(0, fl + 60, 1920, 16, '#8a94c8', 3) + puddles(b, 8, 900, '#6fa8ff') + lamppost(b, 1700, fl + 40, '#ffd58a', 2);
      return { back: b.svg(back), front: f.svg(`<g class="zglow" data-i="4">${glow(f, 1500, 1000, 620, '#2f6bff', 0.5)}</g>` + `<g transform="translate(1440,1040)">${rc(-260, -150, 560, 150, '#f4f8ff', 26)}<path d="M-180 -150 Q-140 -250 0 -250 H120 Q200 -240 230 -150 Z" fill="#f4f8ff"/><path d="M-150 -156 Q-116 -230 -10 -230 V-156 Z M16 -156 V-230 H110 Q170 -222 190 -156 Z" fill="#243a7a"/>${Array.from({ length: 10 }, (_, k) => rc(-250 + k * 56, -104 + (k % 2) * 30, 56, 30, k % 2 ? '#ffe14a' : '#2f6bff')).join('')}${rc(-40, -284, 130, 34, '#2f8bff', 10)}<circle class="zbl" cx="-10" cy="-268" r="16" fill="#9fd0ff"/><circle class="zbl" cx="60" cy="-268" r="16" fill="#fff"/><circle cx="-160" cy="0" r="56" fill="#1d2233"/><circle cx="200" cy="0" r="56" fill="#1d2233"/><circle cx="-160" cy="0" r="24" fill="#c9ccd6"/><circle cx="200" cy="0" r="24" fill="#c9ccd6"/></g>` + vignette(f)), R: { d0: [83, fl - 170, 100, 170] } };
    },
    /* a roadside hotel by the motorway, night rain, neon, passing cars */
    motorwayhotel() {
      const b = B(), f = B(), fl = 780;
      const back = sky(b, fl, [[0, '#0b0f34'], [1, '#3a2a6a']]) + cloudN(200, 160, 1.5, '#2a2a5a', 5) + cloudN(1200, 120, 1.7, '#2f2c62', 4) + skyline(fl, 60, '#1a1a48', '#ff9ad0', 141, 0.5, 26) +
        `${blk(260, 300, 1160, 480, '#e8d8c8', 4)}${rc(240, 270, 1200, 44, '#2f5bd0', 6)}${hi(250, 276, 800, 8, 0.3)}${Array.from({ length: 24 }, (_, k) => { const x = 300 + (k % 8) * 140, y = 340 + Math.floor(k / 8) * 136, on = [2, 9, 14, 21].includes(k); return rc(x - 6, y - 6, 102, 92, '#8a7a6a', 3) + rc(x, y, 90, 80, on ? b.lg([[0, '#ffe39a'], [1, '#ffb74d']]) : b.lg([[0, '#1d2a55'], [1, '#3a4a80']]), 2) + rc(x + 42, y, 6, 80, '#8a7a6a') + rc(x, y, 18, 80, on ? '#e8705a' : '#2f3a6a') + rc(x - 8, y + 86, 106, 8, '#c8b8a8', 2); }).join('')}` +
        `${rc(1470, 200, 24, 580, '#4a4a6a')}${rc(1350, 140, 280, 170, '#1f3fae', 16)}${rc(1362, 152, 256, 146, 'none', 10, 'stroke="#ff5dc8" stroke-width="5"')}${neon(1490, 222, 'HOTEL', '#ff5dc8', 62, 3)}${neon(1490, 280, 'VACANCY', '#5dffd0', 40, 5)}${glow(b, 1490, 230, 330, '#ff5dc8', 0.4)}` +
        tiles(fl, 6, 18, '#22264e', '#1d2146', 960) + rc(0, 880, 1920, 120, '#14162e') + Array.from({ length: 14 }, (_, k) => rc(30 + k * 140, 934, 80, 10, '#ffe14a', 3)).join('') + puddles(b, 12, 800, '#ff8ad8') + `<g class="zcar" data-sp="420" data-w="2600" data-o="0">${car(0, 910, '#e8413a', 0.9)}</g><g class="zcar" data-sp="300" data-w="2600" data-o="1300">${car(0, 985, '#1fc7b6', 1.1)}</g>`;
      return { back: b.svg(back), front: f.svg(rain(150, 143, 0, 0, 1990, 1080, '#bfd8ff', 1300) + vignette(f)), R: { room: [580, 340, 90, 80] } };
    },
    /* a maker's bench: blueprint table seen from the front, pegboard of tools, lamps */
    blueprint() {
      const b = B(), f = B(), fl = 620;
      const back = `<rect width="1920" height="1080" fill="${b.lg([[0, '#5a3ad0'], [1, '#3a22a0']])}"/>` + Array.from({ length: 12 * 5 }, (_, k) => `<circle cx="${80 + (k % 20) * 92}" cy="${40 + Math.floor(k / 20) * 60}" r="5" fill="#2f1a8a"/>`).join('') +
        [['#ff9f43', 180], ['#ff5d8f', 330], ['#2fd3ff', 480], ['#ffe14a', 1400], ['#3ccf7e', 1550], ['#ff7a45', 1700]].map(([c, x], i) => pend(x, 70, 4, i, `${rc(x - 12, 70, 24, 120, c, 8)}${rc(x - 8, 180, 16, 70, '#d8dce8', 4)}${hi(x - 7, 80, 5, 90, 0.4, 3)}<circle cx="${x}" cy="66" r="7" fill="#ffd84a"/>`)).join('') + [620, 780, 940, 1100, 1260].map((x, k) => valve(x, 110, 44, PAL[k + 1], (k % 2 ? -1 : 1) * 30)).join('') +
        `${rc(120, 260, 1500, 700, '#c9a06a', 18)}${rc(150, 286, 1440, 640, '#1f5fd8', 8)}${Array.from({ length: 35 }, (_, k) => rc(150 + k * 42, 286, 2, 640, '#6aa2ff', 0, 'opacity=".4"')).join('')}${Array.from({ length: 15 }, (_, k) => rc(150, 300 + k * 44, 1440, 2, '#6aa2ff', 0, 'opacity=".4"')).join('')}${[[180, 320], [1540, 320], [180, 890], [1540, 890]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#ffd84a"/><circle cx="${x - 4}" cy="${y - 4}" r="5" fill="#fff" opacity=".7"/>`).join('')}` + rc(0, 960, 1920, 120, '#7a4a2a') + hi(0, 962, 1920, 8, 0.2, 0) + booksV(40, 960, 80, 151) + lampDesk(b, 1640, 960, '#ff5d8f') + mug(1830, 960, '#ffe14a', 1);
      return { back: b.svg(back), front: f.svg(motes(26, 100, 100, 1500, 800, 151, '#cfe0ff') + vignette(f)), R: { paper: [150, 286, 1440, 640] } };
    },
    /* a city built of server racks under a teal sky, data trains */
    datacity() {
      const b = B(), f = B(), fl = 860, L = ['#3cffb0', '#2fd3ff', '#ffe14a', '#ff5dc8'];
      const back = sky(b, 1080, [[0, '#06243f'], [0.6, '#0f7a8a'], [1, '#4be0b8']]) + glow(b, 960, 700, 900, '#7dffdc', 0.4) + starsV(40, 161, 1920, 300) +
        Array.from({ length: 12 }, (_, k) => { const h = 260 + hash(k + 161) * 300; return rack5(k * 164 - 20, fl - h - 60, 130, h + 60, '#1a5a78', k, L); }).join('') + Array.from({ length: 8 }, (_, k) => { const h = 260 + hash(k * 3 + 5) * 260; return rack5(k * 250 + 10, fl - h + 20, 190, h, '#12406a', k * 2, L); }).join('') +
        [520, 640].map((y, k) => `<path class="zdash" data-sp="${k ? 160 : -200}" d="M0 ${y} Q480 ${y - 70} 960 ${y} T1920 ${y}" fill="none" stroke="${L[k]}" stroke-width="7" stroke-dasharray="60 46" opacity=".85"/>`).join('') + tiles(fl, 5, 20, '#0d3a56', '#0f4462', 960);
      return { back: b.svg(back), front: f.svg(Array.from({ length: 5 }, (_, k) => cloud(k * 420, 1040 + (k % 2) * 30, 1.6, '#bffff0', 10 + k * 2)).join('') + motes(30, 0, 100, 1920, 800, 163, '#bfffe8') + vignette(f)), R: {} };
    },
    /* one enormous house front, all windows, at golden hour */
    bighouse() {
      const b = B(), f = B(), fl = 860;
      const W5 = []; for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) W5.push([330 + k * 240, 190 + r * 200]);
      const back = sky(b, fl, [[0, '#ff7eb6'], [0.6, '#ffb36b'], [1, '#ffe39a']]) + cloudN(200, 160, 1.3, '#ffd8e8', 8) + cloudN(1300, 100, 1, '#ffe8d8', 6) + hill(b, fl, 110, '#5ac878', '#3aa860', 171, 0.8) +
        `${bricks(260, 140, 1240, 720, '#f2705a', 173)}<path d="M200 150 L880 -70 L1560 150 Z" fill="#7a2f5a"/><path d="M880 -70 L1560 150 H880 Z" fill="#6a2650"/>${W5.map(([x, y], k) => k === 12 ? '' : win(b, x, y, 120, 130, [[0, '#8fe0ff'], [1, '#e8fbff']], '#fff4e0') + curtainMini(x, y, PAL[k % 9])).join('')}${door(815, 640, 130, 220, '#3b5bdb')}${awning(780, 600, 200, '#ffd84a', '#fff')}` +
        tiles(fl, 5, 18, '#6ad088', '#5cc07a', 960) + [120, 1640, 1800].map((x, i) => tree(x, fl + 30, 1.1, '#3fbf6a', i + 2)).join('') + plantV(740, fl + 10, 1, '#ff7a45') + plantV(1020, fl + 10, 1, '#ff7a45');
      return { back: b.svg(back), front: f.svg(cat(560, 980, 0.8, '#ff9f43', 2) + motes(20, 0, 100, 1920, 700, 175, '#fff6c8') + vignette(f)), R: { w: W5 } };
    },
    /* a dark corporate entrance: giant double doors in a marble wall, red carpet, cameras */
    corpdoor() {
      const b = B(), f = B(), fl = 780;
      const back = room5(b, fl, '#173a5a', '#0c2440', '#1d4a6a', '#183f5c') + Array.from({ length: 10 }, (_, k) => k === 4 || k === 5 ? '' : `${rc(k * 196 - 10, 60, 150, 690, '#1f4a6e', 4)}${rc(k * 196 + 6, 80, 118, 300, '#25567e', 4)}${rc(k * 196 + 6, 400, 118, 330, '#25567e', 4)}${hi(k * 196 + 14, 90, 6, 270, 0.16, 3)}`).join('') +
        `${rc(650, 90, 620, 690, '#c9a24a', 8)}${rc(680, 120, 560, 660, b.lg([[0, '#02060f'], [1, '#0a1830']]))}` + [560, 1360].map((x, i) => `${rc(x - 8, 210, 16, 110, '#c9a24a', 5)}${glow(b, x, 200, 190, '#ffcf6a', 0.55)}<circle cx="${x}" cy="200" r="30" fill="#fff0b8"/>`).join('') + [300, 1560].map((x, i) => `<g class="zpend" data-px="${x}" data-py="70" data-a="16" data-i="${i}">${rc(x - 60, 80, 120, 50, '#e8eef6', 12)}${rc(x - 70, 90, 30, 30, '#1d2233', 8)}<circle class="zbl" cx="${x + 40}" cy="105" r="7" fill="#ff3b3b"/></g>`).join('') +
        `<path d="M720 ${fl} H1200 L1460 1080 H460 Z" fill="#b0203a"/><path d="M740 ${fl} H760 L540 1080 H490 Z M1160 ${fl} H1180 L1430 1080 H1380 Z" fill="#f2c94c"/>` + plantV(420, fl + 60, 1.6, '#c9a24a', 'snake') + plantV(1500, fl + 60, 1.6, '#c9a24a', 'snake');
      return { back: b.svg(back), front: f.svg(motes(24, 400, 100, 1100, 800, 181, '#bfe0ff') + vignette(f)), R: { door: [680, 120, 560, 660] } };
    },
    /* a records archive: walls of filing drawers, ladder, one open and empty */
    archive5() {
      const b = B(), f = B(), fl = 800;
      const back = room5(b, fl, '#3f7a3a', '#24562e', '#8a5a30', '#7a4e28') + Array.from({ length: 15 * 5 }, (_, k) => { const x = 30 + (k % 15) * 124, y = 40 + Math.floor(k / 15) * 146; return k === 37 ? `${rc(x, y, 112, 134, '#0d1a10', 4)}${shadow(b, x + 56, y + 100, 50, 20, 0.6)}` : `${blk(x, y, 112, 134, ['#c98a3a', '#d99a48', '#b87a30', '#c99244'][k % 4], 5)}${rc(x + 26, y + 34, 60, 26, '#fffaf0', 3)}${rc(x + 32, y + 42, 40, 5, '#7a6a5a', 2)}${rc(x + 36, y + 84, 40, 12, '#f2d27a', 6)}`; }).join('') +
        `<g transform="rotate(6 1500 400)">${rc(1440, 60, 16, 780, '#7a4a22', 4)}${rc(1560, 60, 16, 780, '#7a4a22', 4)}${Array.from({ length: 12 }, (_, k) => rc(1440, 100 + k * 62, 136, 12, '#8f5a2c', 4)).join('')}</g>` + [400, 1000].map((x, i) => lampHang(x, ['#ffd84a', '#ff9f43'][i])).join('') + beam(b, '330,200 470,200 760,1000 80,1000', '#fff0b8', 0.2);
      return { back: b.svg(back), front: f.svg(Array.from({ length: 12 }, (_, k) => `<g transform="translate(${120 + k * 120},${1010 - (k % 3) * 20}) rotate(${(hash(k) * 30 - 15).toFixed(0)})">${rc(-50, -34, 100, 68, ['#fffaf0', '#ffe9a8', '#d8f2c8'][k % 3], 3)}${[0, 1, 2].map(q => rc(-38, -20 + q * 16, 70 - q * 14, 5, '#8a8a7a', 2)).join('')}</g>`).join('') + motes(30, 0, 60, 1920, 900, 191, '#fff0b8') + vignette(f)), R: { empty: [30 + 7 * 124, 40 + 2 * 146, 112, 134] } };
    },
    /* a big-city avenue at night with cabs streaming past */
    ridestreet() {
      const b = B(), f = B(), fl = 760;
      const back = sky(b, fl, [[0, '#1a0a3a'], [0.6, '#6a1a6a'], [1, '#ff5d7a']]) + starsV(30, 201, 1920, 250) + skyline(fl, 210, '#2a1450', '#ffb0e0', 203, 0.9, 16) + skyline(fl + 20, 110, '#3f1c66', '#ffe14a', 207, 1, 13) +
        [200, 620, 1040, 1460].map((x, i) => `${sign(x, 480 - (i % 2) * 60, 190, 70, PAL[i + 1], ['NOODLES', 'CINEMA', 'DINER', 'RECORDS'][i], 30)}${bulbs(x - 90, 530 - (i % 2) * 60, x + 90, 530 - (i % 2) * 60, 8, '#fff6b8', i)}`).join('') + tiles(fl, 3, 18, '#3a2a5a', '#34264f', 960) + rc(0, 850, 1920, 230, '#1d1536') + Array.from({ length: 12 }, (_, k) => rc(20 + k * 170, 956, 100, 12, '#ffe14a', 4)).join('') + lamppost(b, 340, 810, '#ffd58a', 1) + lamppost(b, 1240, 810, '#ffd58a', 4) + puddles(b, 10, 860, '#ff7ab8') +
        [[0, '#2b2b3a', 240, 900], [700, '#f4f4f8', 260, 900], [1500, '#2b2b3a', 220, 900]].map(([o, c, sp, y]) => `<g class="zcar" data-sp="${sp}" data-w="2500" data-o="${o}">${car(0, y, c, 1)}</g>`).join('');
      return { back: b.svg(back), front: f.svg(`<g class="zcar" data-sp="330" data-w="2700" data-o="400">${car(0, 1030, '#2b2b3a', 1.5)}</g>` + vignette(f)), R: {} };
    },
    /* an underground market of stolen keys: stalls, hooks, price tags, lanterns */
    keymarket() {
      const b = B(), f = B(), fl = 760;
      const key = (x, y, c, i) => pend(x, y - 60, 12, i, `<line x1="${x}" y1="${y - 60}" x2="${x}" y2="${y - 18}" stroke="#2a1a10" stroke-width="3"/><circle cx="${x}" cy="${y}" r="16" fill="none" stroke="${c}" stroke-width="8"/><path d="M${x} ${y + 16} V${y + 62} M${x} ${y + 42} h14 M${x} ${y + 58} h14" stroke="${c}" stroke-width="8"/>${rc(x + 12, y + 2, 34, 20, '#fffaf0', 3)}${rc(x + 18, y + 9, 22, 5, '#e8413a', 2)}`);
      const back = `<rect width="1920" height="${fl}" fill="#1a0f2a"/>` + bricks(0, 0, 1920, 560, '#4a2a5a', 211) + `<path d="M0 0 H1920 V120 Q960 -60 0 120 Z" fill="#150a22"/>` + [0, 1, 2].map(k => `${awning(60 + k * 560, 250, 480, ['#e8413a', '#1fc7b6', '#ff9f43'][k], '#fff4d8')}${rc(60 + k * 560, 300, 14, 460, '#6a3a1a')}${rc(526 + k * 560, 300, 14, 460, '#6a3a1a')}${rc(74 + k * 560, 316, 452, 12, '#8a4b22')}${Array.from({ length: 8 }, (_, q) => key(104 + k * 560 + q * 56, 388, ['#f2c94c', '#d8dce8', '#e8925a'][(q + k) % 3], q + k)).join('')}${blk(50 + k * 560, 640, 500, 120, '#8a4b22', 8)}${Array.from({ length: 9 }, (_, q) => `<circle cx="${92 + k * 560 + q * 52}" cy="${634 - (q % 2) * 8}" r="22" fill="none" stroke="${PAL[(q + k) % 6]}" stroke-width="10"/>`).join('')}`).join('') +
        tiles(fl, 6, 16, '#5a3f66', '#4c3558', 960) + [320, 880, 1440, 1780].map((x, i) => glow(b, x, 200, 220, '#ffb74d', 0.5) + lantern(x, 190, ['#ff7a45', '#ffd84a', '#ff5d8f', '#ffb020'][i], i)).join('');
      return { back: b.svg(back), front: f.svg(crowd(0, 520, 1010, 1, 213, 1.7, ['#2a1a44', '#3a2456'], 0.3) + motes(30, 0, 100, 1920, 800, 215, '#ffcf8a') + vignette(f)), R: { stall: [620, 320, 452, 420] } };
    },
  });
  const curtainMini = (x, y, c) => `<path d="M${x} ${y} H${x + 40} Q${x + 34} ${y + 60} ${x + 4} ${y + 110} H${x} Z" fill="${c}"/><path d="M${x + 120} ${y} H${x + 80} Q${x + 86} ${y + 60} ${x + 116} ${y + 110} H${x + 120} Z" fill="${dk(c, 0.12)}"/>`;
  function hotel5(w1, w2, t1, t2, c1, c2, bedc, scr) {
    const b = B(), f = B(), fl = 740;
    const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, w1], [1, w2]])}"/>${diam5(10, 10, lt(w1, 0.4), 0.16)}${tiles(fl, 7, 16, c1, c2, 960)}${rc(0, fl - 26, 1920, 26, dk(w2, 0.3))}` +
      win(b, 90, 120, 330, 380, [[0, '#0a0f34'], [1, '#2a2a6a']], '#fff0e0', skyline(500, 60, '#16164a', '#ffd36b', 301, 0.5, 14) + starsV(14, 303, 330, 160, 90, 120) + rain(26, 305, 90, 120, 330, 380, '#9fc8ff', 900)) + curtain5(20, 104, 600, t1, 2) + curtain5(400, 104, 600, t1, 5) +
      tv5(b, 660, 150, 660, 370, scr) + blk(600, 590, 800, 150, '#7a3f2a', 12) + [0, 1, 2].map(k => rc(620 + k * 262, 620, 240, 96, '#8f4d34', 8) + rc(712 + k * 262, 660, 56, 10, '#f2c94c', 5)).join('') + rc(590, 570, 820, 26, '#a35f40', 8) +
      `${rc(1080, 556, 270, 16, '#e8eef4', 8)}${kettle5(1140, 556, 0.8, 3)}${biscuits5(1270, 548, 0.7)}${mug(680, 570, '#fffaf0', 1)}${mug(740, 570, '#8fe0ff')}` + lampTall(b, 540, 780, t2, 2) + frameArt(b, 1470, 180, 200, 140, '#7a4f2a', 'sunset') + door(1700, 300, 170, 440, '#8f4d34', '') + bed5(b, 60, 840, 0.9, bedc);
    return { back: b.svg(back), front: f.svg(motes(26, 0, 100, 1920, 800, 307, '#fff') + vignette(f)), R: { tv: [660, 150, 660, 370], tray: [1060, 440, 310, 130] } };
  }
  Object.assign(SETSDEF, {
    /* a warm evening kitchen: the phone on the table */
    kitchen5() { return kitch5('#ff8f5a', '#d9574a', '#ffe0b0', '#ffd298', false); },
    kitchenAM() { return kitch5('#8fe8d8', '#4fc0c8', '#fff4d8', '#ffe8c0', true); },
    /* a teal bathroom with a full tub */
    bath5() {
      const b = B(), f = B(), fl = 780; let t = ''; for (let r = 0; r < 12; r++) for (let k = 0; k < 24; k++) t += rc(k * 80 + 2, r * 66 + 2, 76, 62, hash(r * 31 + k) > 0.8 ? '#5fd8d0' : hash(r + k * 7) > 0.8 ? '#2fb0b0' : '#42c4c0', 5);
      const back = `<rect width="1920" height="${fl}" fill="#249a9a"/>${t}` + tiles(fl, 6, 18, '#f4fbff', '#1f6f8a', 960) + win(b, 180, 110, 240, 260, [[0, '#0f1b52'], [1, '#3a3f9a']], '#ffffff', starsV(16, 221, 240, 260, 180, 110)) + frameArt(b, 560, 140, 180, 130, '#ff9f43') +
        `${shadow(b, 900, 990, 640, 40, 0.4)}${rc(340, 640, 1120, 300, '#fff', 130)}${rc(340, 800, 1120, 140, '#d8e8f0', 70)}${rc(320, 620, 1160, 60, '#f8fcff', 30)}${hi(380, 630, 700, 10, 0.9)}${Array.from({ length: 34 }, (_, k) => `<circle class="${k % 3 ? '' : 'zbub'}" data-i="${k}" cx="${380 + k * 31}" cy="${618 - hash(k) * 40}" r="${22 + hash(k * 3) * 22}" fill="${k % 2 ? '#fff' : '#e8fbff'}"/>`).join('')}${rc(1400, 420, 24, 210, '#c9d4dc', 8)}<path d="M1412 420 q0 -50 -80 -40" fill="none" stroke="#c9d4dc" stroke-width="24"/>` + `<g class="zbob" data-i="3"><g transform="translate(640,590)"><ellipse rx="50" ry="36" fill="#ffd84a"/><circle cx="32" cy="-40" r="28" fill="#ffd84a"/><circle cx="42" cy="-46" r="5" fill="#2b2b3a"/><path d="M58 -40 l26 8 l-26 8 Z" fill="#ff8a2a"/></g></g>` + booksV(1540, 560, 200, 223) + rc(1520, 560, 260, 16, '#fff', 4) + plantV(1640, 900, 1.3, '#ff7eb6');
      return { back: b.svg(back), front: f.svg(motes(20, 200, 100, 1400, 600, 225, '#fff') + vignette(f)), R: {} };
    },
    /* a violet bedroom at night */
    bedroom5() {
      const b = B(), f = B(), fl = 760;
      const back = room5(b, fl, '#3a1f8a', '#25135e', '#4a2c9a', '#42268c') + diam5(20, 9, '#8a6af0', 0.14) + win(b, 1180, 90, 360, 360, [[0, '#060a30'], [1, '#2a2f8a']], '#d8c8ff', starsV(30, 231, 360, 300, 1180, 90) + `<circle cx="1440" cy="180" r="44" fill="#fff0c8"/>`) + glow(b, 1440, 180, 330, '#bfc8ff', 0.4) + beam(b, '1180,120 1540,120 1200,1000 560,1000', '#bfc8ff', 0.16) + clockW(960, 170, 70, '#ff5dc8') + rc(90, 300, 420, 14, '#7a4fc0', 4) + booksV(100, 300, 400, 233) + rc(90, 480, 420, 14, '#7a4fc0', 4) + booksV(100, 480, 400, 239) + bed5(b, 420, 790, 1.5, '#ff5d8f') + `${blk(1330, 700, 240, 220, '#6a3fa8', 10)}${rc(1350, 740, 200, 60, '#7a4fc0', 6)}${rc(1430, 764, 40, 10, '#ffd84a', 5)}` + lampDesk(b, 1500, 704, '#ffd84a') + stringLights(40, 1880, 30, 30, 235);
      return { back: b.svg(back), front: f.svg(cat(1180, 1010, 0.9, '#ff9f43', 4) + motes(24, 200, 60, 1500, 800, 237, '#cfc8ff') + vignette(f)), R: { table: [1330, 560, 240, 140] } };
    },
    /* a skyscraper in cross-section: every office door shows */
    towercut() {
      const b = B(), f = B(), D5 = [];
      let o = ''; for (let r = 0; r < 6; r++) for (let k = 0; k < 8; k++) { const x = 330 + k * 160, y = 60 + r * 160, c = ['#ff9f43', '#ffd84a', '#ff7eb6', '#8fe0ff', '#b8f2c2', '#c8b0ff'][(r * 3 + k) % 6]; D5.push([x + 44, y + 34, 66, 116]); o += rc(x, y, 150, 150, b.lg([[0, lt(c, 0.25)], [1, dk(c, 0.12)]])) + rc(x, y + 138, 150, 12, dk(c, 0.35)) + rc(x + 40, y + 30, 74, 120, dk(c, 0.45), 4) + (k % 3 === 0 ? plantV(x + 24, y + 138, 0.4, '#e8413a') : rc(x + 8, y + 40, 26, 34, lt(c, 0.6), 2) + rc(x + 12, y + 46, 18, 5, dk(c, 0.3))) + rc(x + 124, y + 70, 12, 20, '#2b2b3a', 2) + `<circle class="zbl" cx="${x + 130}" cy="${y + 78}" r="3" fill="#ff5d5d"/>`; }
      const back = sky(b, 1080, [[0, '#ff6a5a'], [0.5, '#ff9f6a'], [1, '#ffd88a']]) + cloudN(160, 220, 1.2, '#ffd0b8', 8) + cloudN(1500, 340, 1, '#ffe0c8', 6) + skyline(1080, 300, '#c9506a', '#ffe39a', 241, 1, 14) + rc(310, 30, 1300, 1050, '#3a2a5a', 6) + o;
      return { back: b.svg(back), front: f.svg(vignette(f)), R: { doors: D5 } };
    },
    /* the ceiling at 3 a.m. (looking up from the pillow) */
    ceiling5() {
      const b = B(), f = B();
      const back = `<rect width="1920" height="1080" fill="${b.lg([[0, '#1a1458'], [1, '#4a2a9a']])}"/>` + Array.from({ length: 96 }, (_, k) => `<path d="M${(k % 12) * 170} ${Math.floor(k / 12) * 140} l70 46 l-70 46 l-70 -46 Z" fill="#6a4ad0" opacity=".2"/>`).join('') + starsV(70, 251, 1920, 800) + `<g class="zspin" data-sp="40" transform="translate(960,300)">${[0, 72, 144, 216, 288].map(a => `<path transform="rotate(${a})" d="M20 -26 L330 -60 Q360 0 330 46 L20 26 Z" fill="${a % 144 ? '#8a6af0' : '#9b7bff'}"/><path transform="rotate(${a})" d="M20 8 L330 20 L330 46 L20 26 Z" fill="#5a3fc0"/>`).join('')}</g><circle cx="960" cy="300" r="60" fill="#ffd84a"/><circle cx="944" cy="284" r="18" fill="#fff" opacity=".5"/>` + glow(b, 960, 300, 420, '#ffe39a', 0.35);
      return { back: b.svg(back), front: f.svg(`<path d="M-40 1080 V900 Q200 780 480 860 Q800 780 1120 860 Q1420 780 1960 900 V1080 Z" fill="${f.lg([[0, '#ff5d8f'], [1, '#b02a70']])}"/>` + Array.from({ length: 14 }, (_, k) => `<path d="M${k * 140 - 20} 1080 L${k * 140 + 30} ${880 + (k % 2) * 20}" stroke="#ff8ab0" stroke-width="26" opacity=".4"/>`).join('') + motes(30, 0, 60, 1920, 800, 253, '#cfc8ff') + vignette(f)), R: {} };
    },
    /* a government hearing room: flags, horseshoe bench, big report easel */
    hearing() {
      const b = B(), f = B(), fl = 760;
      const back = room5(b, fl, '#7a2a3a', '#4a1426', '#c98a4a', '#b87a3e') + Array.from({ length: 9 }, (_, k) => `${rc(k * 220 - 6, 40, 180, 680, '#8f3646', 6)}${rc(k * 220 + 12, 60, 144, 300, '#a04454', 4)}${rc(k * 220 + 12, 390, 144, 310, '#a04454', 4)}${hi(k * 220 + 20, 70, 6, 270, 0.18, 3)}`).join('') + [['#2f5bd0', 150], ['#f4f4f8', 260], ['#2f5bd0', 1560], ['#e8413a', 1680]].map(([c, x], i) => `${rc(x - 5, 180, 10, 560, '#f2c94c', 4)}${pend(x, 190, 4, i, `<path d="M${x + 5} 190 Q${x + 60} 210 ${x + 100} 196 V400 Q${x + 50} 430 ${x + 5} 400 Z" fill="${c}"/>${[0, 1, 2].map(k => rc(x + 12, 220 + k * 56, 78, 18, '#fff', 3, 'opacity=".4"')).join('')}`)}<circle cx="${x}" cy="176" r="12" fill="#f2c94c"/>`).join('') + [560, 960, 1360].map((x, i) => `${rc(x - 3, 0, 6, 70, '#c9a24a')}${[-70, -35, 0, 35, 70].map((d, q) => `${rc(x + d - 5, 70, 10, 34, '#fff4d8', 4)}<circle class="zglow" data-i="${q + i}" cx="${x + d}" cy="64" r="11" fill="#ffe39a"/>`).join('')}${rc(x - 84, 100, 168, 10, '#c9a24a', 5)}${glow(b, x, 80, 200, '#ffe39a', 0.4)}`).join('');
      return { back: b.svg(back), front: f.svg(`<path d="M-20 1080 V900 Q960 780 1940 900 V1080 Z" fill="${f.lg([[0, '#8a4b22'], [1, '#5a2a10']])}"/><path d="M-20 900 Q960 780 1940 900 V922 Q960 802 -20 922 Z" fill="#c9803a"/>` + [260, 560, 1260].map((x, i) => `${rc(x - 4, 800, 8, 70, '#1d2233', 3)}<ellipse cx="${x}" cy="796" rx="14" ry="22" fill="#2b2b3a"/><circle class="zbl" cx="${x}" cy="872" r="6" fill="#ff3b3b"/>`).join('') + motes(24, 0, 80, 1920, 700, 261, '#ffe0b0') + vignette(f)), R: { easel: [620, 180, 680, 520] } };
    },
    /* the game studio's office at night: rows of monitors, dev kits, posters, nobody home */
    studio5() {
      const b = B(), f = B(), fl = 720, M = [];
      let o = ''; for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) { const x = 130 + k * 300, y = 330 + r * 290; M.push([x, y, 190, 130]); o += deskW(b, x - 50, y + 180, 280, ['#ff7a45', '#2fb5ff', '#ffd84a', '#3ccf7e', '#ff5dc8'][(k + r) % 5], '') + monitorW(b, x, y, 190, 130, ['#3b5bdb', '#1fc7b6', '#9b6bff', '#e8413a', '#ff9f43'][(k * 2 + r) % 5]) + mug(x + 210, y + 180, PAL[(k + r) % 9], k % 2); }
      const back = room5(b, fl, '#12265a', '#0c1840', '#1d3470', '#182c62') + [0, 1, 2, 3, 4].map(k => rc(100 + k * 310, 60, 200, 210, ['#ff5dc8', '#ffe14a', '#2fd3ff', '#ff7a45', '#9b6bff'][k], 6) + `<circle cx="${200 + k * 310}" cy="150" r="54" fill="#fff" opacity=".35"/><path d="M${110 + k * 310} 260 l50 -90 l50 60 l40 -50 l40 80 Z" fill="#12265a" opacity=".6"/>` + rc(120 + k * 310, 76, 110, 12, '#fff', 4, 'opacity=".8"')).join('') + o + plantV(1700, 560, 1.4, '#ff7a45') + stringLights(60, 1860, 20, 24, 271);
      return { back: b.svg(back), front: f.svg(`<g class="zsway" data-i="2">${chair5(380, 1060, 1.1, '#e8413a')}</g>` + chair5(980, 1070, 1.1, '#2fb5ff') + motes(26, 0, 80, 1920, 800, 273, '#9fc8ff') + vignette(f)), R: { mon: M } };
    },
    /* a theatre stage with scaffolding behind the curtain */
    scaffold() {
      const b = B(), f = B(), fl = 800;
      let o = ''; for (let k = 0; k < 8; k++) o += rc(220 + k * 180, 120, 14, 680, '#c9a24a', 4); for (let r = 0; r < 5; r++) o += rc(200, 180 + r * 140, 1320, 14, '#b08a3a', 4) + rc(200, 194 + r * 140, 1320, 18, '#a8622a', 2); for (let k = 0; k < 16; k++) o += `<path d="M${220 + (k % 7) * 180} ${200 + Math.floor(k / 7) * 280} l180 140" stroke="#d8b45a" stroke-width="7"/>`;
      const back = `<rect width="1920" height="${fl}" fill="${b.lg([[0, '#1fb0c8'], [1, '#8ff0e0']])}"/>` + `<circle cx="960" cy="330" r="150" fill="#ffd84a"/>${Array.from({ length: 12 }, (_, k) => `<path transform="rotate(${k * 30} 960 330)" d="M930 150 L960 70 L990 150 Z" fill="#ffb020"/>`).join('')}` + `<path d="M260 800 L520 480 L700 660 L900 420 L1160 800 Z" fill="#5ac8a0" opacity=".9"/><path d="M900 800 L1200 520 L1480 800 Z" fill="none" stroke="#2f8a7a" stroke-width="6" stroke-dasharray="20 14"/>` + o + planks(0, fl, 1920, 280, '#b0703a', 281) + [400, 960, 1520].map((x, i) => `<g class="zsweep" data-cx="${x}">${beam(b, `${x - 30},0 ${x + 30},0 ${x + 240},820 ${x - 240},820`, '#fff6c8', 0.22)}</g>`).join('') + people4(2, 283, 420, 620, 440, 0.4) + people4(2, 287, 1080, 1300, 580, 0.4);
      return { back: b.svg(back), front: f.svg(rc(0, 0, 1920, 70, '#8a1a3a') + Array.from({ length: 24 }, (_, k) => `<path d="M${k * 80} 70 q40 60 80 0 Z" fill="${k % 2 ? '#b0244a' : '#9a1c40'}"/>`).join('') + curtain5(0, 182, 1080, '#b0244a', 3) + curtain5(1738, 182, 1080, '#b0244a', 6) + vignette(f)), R: { stage: [240, 120, 1280, 680] } };
    },
    /* a building site in daylight with a jeering crowd */
    site5() {
      const b = B(), f = B(), fl = 760;
      const back = sky(b, fl, [[0, '#2fa3ff'], [1, '#c9f0ff']]) + cloudN(300, 160, 1.3, '#fff', 8) + cloudN(1200, 220, 1, '#fff', 6) + skyline(fl, 120, '#7ab8e0', null, 291, 0.9, 16) + crane2(1480, fl, '#ffb020', 3) + crane2(300, fl, '#ff7a45', 5) +
        Array.from({ length: 5 }, (_, r) => `${rc(620, 190 + r * 115, 560, 20, '#b8b0a8', 2)}${Array.from({ length: 6 }, (_, k) => `${rc(630 + k * 104, 210 + r * 115, 22, 95, '#c8c0b8', 2)}${rc(646 + k * 104, 210 + r * 115, 6, 95, '#988f86')}`).join('')}${r > 2 ? bricks(660, 210 + r * 115, 300, 95, '#e8705a', 293 + r) : ''}`).join('') + `<path d="M640 190 v-60 M760 190 v-80 M900 190 v-50 M1040 190 v-90 M1160 190 v-60" stroke="#c9564a" stroke-width="8"/>` + tiles(fl, 6, 16, '#e0b070', '#d4a262', 960) + [120, 1260, 1380].map((x, i) => crate(x, fl - 60 + i * 20, 130, 100, '#c98a4a', '')).join('') + Array.from({ length: 10 }, (_, k) => `<path d="M${40 + k * 190} 880 l14 -70 h24 l14 70 Z" fill="#ff7a2a"/>${rc(54 + k * 190, 840, 24, 12, '#fff')}`).join('');
      return { back: b.svg(back), front: f.svg(crowd(0, 1640, 985, 2, 297, 1.5) + vignette(f)), R: { build: [620, 120, 560, 640] } };
    },
    /* the counting room: wall of clocks, a giant till, stacked paper */
    costroom() {
      const b = B(), f = B(), fl = 780;
      const back = room5(b, fl, '#0f8a6a', '#085a4a', '#f2c27a', '#e6b468') + diam5(10, 10, '#4ad8a8', 0.14) + Array.from({ length: 12 }, (_, k) => clockW(150 + (k % 6) * 300, 150 + Math.floor(k / 6) * 190, 74, PAL[k % 9])).join('') +
        `${shadow(b, 900, 1000, 500, 40, 0.4)}${blk(560, 660, 700, 300, '#c22a56', 24)}<path d="M600 660 L680 470 H1140 L1220 660 Z" fill="#e8416a"/><path d="M900 470 H1140 L1220 660 H900 Z" fill="#d0345c"/>${rc(700, 400, 420, 110, '#1d2233', 14)}${Array.from({ length: 20 }, (_, k) => blk(690 + (k % 5) * 92, 526 + Math.floor(k / 5) * 34, 70, 26, ['#fffaf0', '#ffd84a', '#8fe0ff', '#ffb3c8'][k % 4], 6)).join('')}${rc(600, 760, 620, 150, '#a01c44', 12)}${rc(860, 826, 100, 18, '#f2c94c', 9)}` + [120, 300, 1380, 1540].map((x, i) => Array.from({ length: 9 }, (_, k) => blk(x, 960 - k * 22, 150, 20, ['#fffaf0', '#f4e8d0'][k % 2], 2)).join('')).join('');
      return { back: b.svg(back), front: f.svg(motes(22, 0, 80, 1920, 800, 311, '#d8ffe8') + vignette(f)), R: { till: [700, 400, 420, 110] } };
    },
    /* the hotel corridor: patterned carpet, numbered doors, blue light coming */
    hotelhall() {
      const b = B(), f = B();
      const back = `<rect width="1920" height="1080" fill="#2a1450"/><path d="M0 0 H1920 L1160 330 H760 Z" fill="#f2d8b0"/><path d="M0 1080 H1920 L1160 640 H760 Z" fill="#b0305a"/>${Array.from({ length: 12 }, (_, k) => { const t = Math.pow(k / 12, 1.8), y = 640 + t * 440, w = 200 + t * 760; return `<path d="M${960 - w} ${y} L960 ${y + 14 + t * 30} L${960 + w} ${y} L960 ${y - 8} Z" fill="${k % 2 ? '#ffb74d' : '#8a1f48'}" opacity=".75"/>`; }).join('')}<path d="M0 0 L760 330 V640 L0 1080 Z" fill="${b.lg([[0, '#4a2a90'], [1, '#7a4ad0']], [0, 0, 1, 0])}"/><path d="M1920 0 L1160 330 V640 L1920 1080 Z" fill="${b.lg([[0, '#7a4ad0'], [1, '#3f2280']], [0, 0, 1, 0])}"/>` +
        [0, 1, 2, 3].map(k => { const x = [40, 300, 500, 640][k], w = [190, 140, 94, 60][k], p = v => 0.434 * v, y0 = p(x) + [250, 190, 140, 100][k] * 0.8, y1 = 1080 - x * 0.579, yb = 1080 - (x + w) * 0.579, yt = p(x + w) + [250, 190, 140, 100][k] * 0.72; return [0, 1].map(q => { const m = v => q ? 1920 - v : v; return `<path d="M${m(x)} ${y0} L${m(x + w)} ${yt} V${yb} L${m(x)} ${y1} Z" fill="${['#ff9f43', '#1fc7b6', '#ff7eb6', '#ffd84a'][(k + q) % 4]}"/><path d="M${m(x + w * 0.16)} ${y0 + 40} L${m(x + w * 0.84)} ${yt + 34} V${yb - 120 + k * 24} L${m(x + w * 0.16)} ${y1 - 160 + k * 30} Z" fill="#000" opacity=".1"/><circle cx="${m(x + w * 0.85)}" cy="${(yt + yb) / 2 + 40}" r="${10 - k * 2}" fill="#fff6c8"/><text x="${m(x + w / 2)}" y="${y0 + 110 - k * 14}" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="${56 - k * 12}" fill="#2a1450">${101 + k * 2 + q}</text>`; }).join(''); }).join('') + `${rc(820, 370, 280, 270, '#12082a')}${win(b, 860, 400, 200, 180, [[0, '#0a1242'], [1, '#2f4fd0']], '#e8d8ff', rain(20, 321, 860, 400, 200, 180))}` + [0, 1, 2].map(k => `<ellipse class="zglow" data-i="${k}" cx="960" cy="${60 + k * 110}" rx="${200 - k * 60}" ry="${24 - k * 6}" fill="#fff6c8"/>${glow(b, 960, 60 + k * 110, 320 - k * 90, '#ffe39a', 0.4)}`).join('');
      return { back: b.svg(back), front: f.svg(motes(16, 300, 100, 1300, 800, 323, '#fff') + vignette(f)), R: {} };
    },
    /* a calm modern courtroom: twelve jury chairs and two labelled doors */
    jury12() {
      const b = B(), f = B(), fl = 720;
      const back = room5(b, fl, '#2f6a8a', '#1c4664', '#b88a5a', '#a87c4e') + Array.from({ length: 12 }, (_, k) => `${rc(k * 162, 30, 130, 640, '#377596', 4)}${hi(k * 162 + 10, 40, 5, 600, 0.14, 2)}`).join('') + `<circle cx="960" cy="150" r="90" fill="#f2c94c"/><circle cx="960" cy="150" r="72" fill="#1c4664"/><path d="M960 94 V206 M910 116 H1010 M910 116 l-22 44 h44 Z M1010 116 l-22 44 h44 Z" stroke="#f2c94c" stroke-width="7" fill="#f2c94c"/>` + door(260, 250, 230, 450, '#8f4d34') + door(1330, 250, 230, 450, '#8f4d34') + `${blk(560, 600, 720, 130, '#7a4426', 8)}`;
      return { back: b.svg(back), front: f.svg([0, 1].map(r => Array.from({ length: 6 }, (_, k) => chair5(300 + k * 220 - r * 30, 950 + r * 120, 0.95, ['#c22a3a', '#d8404a'][r])).join('')).join('') + motes(18, 0, 60, 1920, 700, 331, '#d8f0ff') + vignette(f)), R: { d1: [260, 250, 230, 450], d2: [1330, 250, 230, 450] } };
    },
    /* a quiet secure-hospital corridor with one high window */
    ward5() {
      const b = B(), f = B(), fl = 760;
      const back = room5(b, fl, '#b8d8d0', '#8fbab8', '#e8e4d0', '#d8d4c0') + rc(0, 470, 1920, 250, '#5fa8a8') + rc(0, 460, 1920, 14, '#e8f4f0') + Array.from({ length: 40 }, (_, k) => rc(k * 48, 478, 3, 236, '#4f9898')).join('') + [100, 420, 1240, 1480].map((x, i) => `${door(x, 260, 170, 460, ['#4a8fb0', '#4a8fb0', '#5a9fb8', '#4a8fb0'][i])}${rc(x + 55, 320, 60, 120, '#d8f2ff', 4)}${Array.from({ length: 6 }, (_, k) => rc(x + 55 + k * 12, 320, 2, 120, '#8ab0c0')).join('')}${rc(x + 40, 230, 90, 22, '#fff', 4)}`).join('') + win(b, 700, 90, 380, 270, [[0, '#8fd8ff'], [1, '#e0f8ff']], '#ffffff', cloud(760, 190, 0.8, '#fff', 4)) + beam(b, '700,120 1080,120 1300,1080 520,1080', '#fffbe0', 0.24) + [300, 960, 1620].map((x, i) => tube(b, x - 150, 14, 300, i)).join('') + `${blk(720, 640, 380, 40, '#c98a4a', 8)}${rc(750, 680, 20, 90, '#8a5a2a')}${rc(1050, 680, 20, 90, '#8a5a2a')}` + plantV(1160, 770, 1.1, '#ff9f43', 'snake');
      return { back: b.svg(back), front: f.svg(motes(24, 400, 100, 1000, 800, 341, '#fffbe0') + vignette(f)), R: { win: [700, 90, 380, 270] } };
    },
    /* an original neon beach city: the finished game's world (no real game's art) */
    neoncity() {
      const b = B(), f = B(), fl = 720;
      const palm = (x, y, s, i) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-12 0 Q10 -180 -6 -340 L12 -340 Q30 -180 14 0 Z" fill="#4a1a5a"/><g class="zpend" data-px="0" data-py="-340" data-a="4" data-i="${i}">${[-150, -115, -70, -30, 10, 45].map(a => `<path transform="translate(0,-340) rotate(${a})" d="M0 0 Q90 -40 190 20 Q100 10 0 14 Z" fill="${a % 2 ? '#1fa88a' : '#22c79a'}"/>`).join('')}</g></g>`;
      const back = sky(b, fl, [[0, '#3a0f8a'], [0.45, '#e8308a'], [0.8, '#ff8a3d'], [1, '#ffe14a']]) + starsV(50, 351, 1920, 260) + `<circle cx="960" cy="560" r="230" fill="${b.lg([[0, '#fff09a'], [1, '#ff5d8f']])}"/>${[0, 1, 2, 3].map(k => rc(720, 560 + k * 44, 480, 8 + k * 5, '#e8308a', 0, 'opacity=".55"')).join('')}` + skyline(fl, 170, '#5a1a8a', '#7dfcff', 353, 0.9, 18) + [180, 560, 1340, 1700].map((x, i) => neon(x, 470 - (i % 2) * 70, ['PLAY', 'OCEAN', 'CLUB', 'DISCO'][i], ['#2fffe0', '#ffe14a', '#ff5dc8', '#7dfcff'][i], 64, i)).join('') + `<rect y="${fl}" width="1920" height="130" fill="${b.lg([[0, '#ff7a6a'], [1, '#8a1f9a']])}"/>` + Array.from({ length: 40 }, (_, k) => `<path class="zwcl" data-sp="${20 + k % 16}" d="M${(hash(k) * 1900).toFixed(0)} ${fl + 10 + hash(k * 3) * 110} h${40 + hash(k) * 90}" stroke="#ffe9a0" stroke-width="5" opacity=".55" stroke-linecap="round"/>`).join('') + rc(0, 850, 1920, 230, '#3a1466') + Array.from({ length: 13 }, (_, k) => rc(k * 160, 952, 96, 12, '#2fffe0', 5)).join('') + [80, 420, 1480, 1760].map((x, i) => palm(x, 870, 1 + (i % 2) * 0.3, i)).join('') + `<g class="zcar" data-sp="460" data-w="2500" data-o="200">${car(0, 930, '#ff2f92', 1.2)}</g><g class="zcar" data-sp="380" data-w="2500" data-o="1500">${car(0, 1030, '#2fd3ff', 1.4)}</g>`;
      return { back: b.svg(back), front: f.svg(confetti(40, 355, 0, 1920, 1120) + vignette(f)), R: {} };
    },
    /* the court's plain side door in ordinary daylight */
    sidedoor() {
      const b = B(), f = B(), fl = 800;
      const back = sky(b, fl, [[0, '#7ac8ff'], [1, '#e8f8ff']]) + cloudN(300, 120, 1.1, '#fff', 8) + bricks(240, 120, 1300, 680, '#d98a5a', 361) + rc(220, 90, 1340, 40, '#f4e8d0', 4) + [300, 560, 1180].map((x, i) => win(b, x, 220, 180, 240, [[0, '#8fd8ff'], [1, '#e0f8ff']], '#fff4e0')).join('') + rc(840, 330, 240, 470, '#8a5a3a', 4) + rc(860, 350, 200, 450, b.lg([[0, '#2a1a30'], [1, '#5a3a4a']])) + rc(820, 310, 280, 24, '#f4e8d0', 4) + sign(960, 270, 190, 46, '#3b5bdb', 'EXIT', 30) + tiles(fl, 6, 18, '#d8ccb8', '#cabda8', 960) + [120, 1640, 1800].map((x, i) => tree(x, fl + 60, 1.2, ['#ff9f43', '#ffb84a', '#e8703a'][i], i)).join('') + lamppost(b, 1120, fl + 60, '#fff6c8', 3) + Array.from({ length: 24 }, (_, k) => `<ellipse cx="${(hash(k + 361) * 1900).toFixed(0)}" cy="${(850 + hash(k * 3) * 190).toFixed(0)}" rx="14" ry="6" fill="${['#ff9f43', '#e8703a', '#ffb84a'][k % 3]}"/>`).join('');
      return { back: b.svg(back), front: f.svg(confetti(14, 363, 0, 1920, 1120).replace(/fill="#[0-9a-f]+"/g, 'fill="#ff9f43"') + vignette(f)), R: { door: [860, 350, 200, 450] } };
    },
    /* a long street of doors at blue hour; the last one is warm */
    doorstreet() {
      const b = B(), f = B(), fl = 800;
      const back = sky(b, fl, [[0, '#14205a'], [1, '#5a6ad0']]) + starsV(60, 371, 1920, 300) + glow(b, 1330, 620, 560, '#ffb74d', 0.6) + [0, 1, 2, 3, 4, 5, 6].map(k => `${bricks(20 + k * 215, 260, 200, 540, ['#3f5aa8', '#4a50a0', '#385a9a', '#4f5ab0', '#40549c', '#4a5fae', '#8a5a6a'][k], 373 + k)}${win(b, 60 + k * 215, 320, 120, 100, k === 6 ? [[0, '#ffe39a'], [1, '#ffb74d']] : [[0, '#14205a'], [1, '#2f3f8a']], '#c8d0f0')}${door(62 + k * 215, 540, 116, 260, k === 6 ? '#ff9f43' : '#2a3a7a')}${k < 6 ? rc(98 + k * 215, 690, 44, 34, '#8a94b8', 6) + `<path d="M${106 + k * 215} 690 v-14 q14 -16 28 0 v14" fill="none" stroke="#8a94b8" stroke-width="7"/>` : ''}${rc(10 + k * 215, 240, 220, 28, '#26357a', 3)}`).join('') + tiles(fl, 6, 18, '#2f3f84', '#2a3878', 960) + `<path d="M1310 800 L1500 800 L1660 1080 H1160 Z" fill="#ffcf8a" opacity=".35"/>` + lamppost(b, 660, fl + 40, '#cfd8ff', 2);
      return { back: b.svg(back), front: f.svg(motes(30, 900, 300, 800, 700, 377, '#ffd8a0') + vignette(f)), R: { last: [1352, 540, 116, 260] } };
    },
    /* a study with a rotary phone and a fax machine */
    faxstudy() {
      const b = B(), f = B(), fl = 780;
      const back = room5(b, fl, '#c94a2a', '#8a2a1a', '#7a3a1a', '#6e3216') + stripes5(0, 750, 30, '#ffb36b', 0.12) + [0, 1, 2].map(r => `${rc(60, 190 + r * 170, 560, 16, '#5a2a12', 4)}${booksV(70, 190 + r * 170, 540, 381 + r)}`).join('') + [0, 1, 2].map(r => `${rc(1300, 190 + r * 170, 560, 16, '#5a2a12', 4)}${booksV(1310, 190 + r * 170, 540, 387 + r)}`).join('') + frameArt(b, 720, 90, 220, 150, '#f2c94c', 'sunset') + clockW(1120, 170, 80, '#f2c94c') + globe(1200, 560, 0.9) +
        `${shadow(b, 960, 1030, 760, 40, 0.5)}${blk(240, 760, 1300, 70, '#a8622a', 14)}${rc(290, 830, 1200, 250, '#7a421a')}${[0, 1, 2].map(k => rc(330 + k * 400, 860, 340, 150, '#8f5022', 8) + rc(470 + k * 400, 924, 60, 14, '#f2c94c', 7)).join('')}` + lampDesk(b, 1380, 760, '#3ccf7e');
      const front = `<g transform="translate(640,760)">${rc(-150, -50, 300, 60, '#1d2233', 20)}<path d="M-130 -50 Q-100 -150 0 -150 Q100 -150 130 -50 Z" fill="#e8413a"/><circle cx="0" cy="-84" r="56" fill="#fff4e0"/><g class="zspin" data-sp="30">${''}</g><g transform="translate(0,-84)">${Array.from({ length: 10 }, (_, k) => `<circle cx="${(38 * Math.cos(k * 0.6)).toFixed(0)}" cy="${(38 * Math.sin(k * 0.6)).toFixed(0)}" r="8" fill="#1d2233"/>`).join('')}<circle r="18" fill="#f2c94c"/></g></g><g transform="translate(1120,760)">${blk(-170, -130, 340, 130, '#e8e0cc', 16)}${rc(-140, -110, 150, 60, '#1d3a2a', 6)}<rect class="zbl" x="-128" y="-98" width="90" height="10" fill="#3cff9a"/>${Array.from({ length: 12 }, (_, k) => rc(30 + (k % 4) * 30, -110 + Math.floor(k / 4) * 26, 22, 18, ['#ff5d5d', '#fff', '#8fe0ff'][k % 3], 4)).join('')}<g class="zbob" data-i="2">${rc(-120, -250, 220, 130, '#fffaf0', 2)}${[0, 1, 2, 3].map(k => rc(-100, -232 + k * 24, 170 - k * 30, 8, '#9a8a7a', 3)).join('')}</g></g>`;
      return { back: b.svg(back), front: f.svg(front + motes(24, 0, 80, 1920, 700, 391, '#ffd8a0') + vignette(f)), R: { phone: [490, 600, 300, 160] } };
    },
    /* an enormous future fortress, a tiny gate */
    fortress5() {
      const b = B(), f = B(), fl = 840;
      const tower = (x, w, h, c) => `${rc(x, fl - h, w, h, b.lg([[0, lt(c, 0.15)], [1, dk(c, 0.2)]]))}${rc(x + w * 0.75, fl - h, w * 0.25, h, dk(c, 0.25))}${Array.from({ length: Math.floor(w / 40) }, (_, k) => rc(x + k * 40, fl - h - 30, 24, 34, c)).join('')}${Array.from({ length: Math.floor(h / 70) }, (_, k) => `${rc(x + w * 0.2, fl - h + 30 + k * 70, w * 0.45, 10, '#3cffe0', 5, 'opacity=".8"')}<circle class="zbl" cx="${x + w * 0.5}" cy="${fl - h + 60 + k * 70}" r="6" fill="#ff5dc8"/>`).join('')}`;
      const back = sky(b, fl, [[0, '#0a2a4a'], [0.6, '#1f8a8a'], [1, '#b8f2a0']]) + starsV(60, 401, 1920, 300) + planet(b, 1500, 200, 110, '#ff7eb6', '#8a2a8a', true) + [0, 1, 2, 3, 4, 5, 6, 7].map(k => tower(k * 240 - 40, 250, 300 + hash(k + 401) * 180, '#2a5a7a')).join('') + [100, 520, 1180, 1560].map((x, i) => tower(x, 200, 520 + (i % 2) * 90, '#34709a')).join('') + [300, 900, 1400].map((x, i) => laser(b, x, 420, 520, '#3cffe0', i, 20)).join('') + bricks(0, fl - 190, 1920, 190, '#3a6a8a', 403) + `${rc(850, fl - 260, 240, 260, '#1a3a5a', 10)}${rc(872, fl - 238, 196, 238, '#0d2238', 6)}` + tiles(fl, 5, 18, '#2a5a66', '#245058', 960);
      return { back: b.svg(back), front: f.svg(motes(26, 0, 80, 1920, 800, 405, '#bfffe8') + vignette(f)), R: { gate: [872, fl - 238, 196, 238] } };
    },
  });
  function kitch5(w1, w2, t1, t2, am) {
    const b = B(), f = B(), fl = 760;
    const back = room5(b, fl, w1, w2, t1, t2) + Array.from({ length: 60 }, (_, k) => rc(560 + (k % 20) * 66, 330 + Math.floor(k / 20) * 66, 62, 62, k % 3 ? lt(w1, 0.35) : lt(w1, 0.55), 5)).join('') + win(b, 130, 110, 340, 300, am ? [[0, '#ffd88a'], [1, '#fff6d8']] : [[0, '#14143a'], [1, '#4a2a6a']], '#ffffff', am ? `<circle cx="300" cy="300" r="70" fill="#fff6b8"/>` + cloud(260, 190, 0.6, '#fff', 4) : starsV(20, 411, 340, 300, 130, 110)) + (am ? beam(b, '130,120 470,120 1200,1080 420,1080', '#fff6c8', 0.34) : glow(b, 960, 300, 600, '#ffcf8a', 0.3)) +
      [560, 820, 1080, 1340, 1600].map((x, k) => blk(x, 60, 240, 220, ['#fff4e0', '#ffe6c8'][k % 2], 10) + rc(x + 18, 78, 204, 184, dk('#fff4e0', 0.06), 8) + rc(x + 190, 160, 12, 50, '#c9a24a', 5)).join('') + `${blk(540, 520, 1300, 40, '#fffaf2', 6)}${[0, 1, 2, 3, 4].map(k => blk(560 + k * 256, 566, 236, 170, '#3f8fa8', 8) + rc(650 + k * 256, 590, 60, 10, '#f2c94c', 5)).join('')}` + kettle5(1500, 520, 0.8, 4) + [640, 700, 760].map((x, i) => jar(x, 520, PAL[i + 1], 1)).join('') + plantV(900, 520, 0.6, '#ff7a45') + `${blk(1180, 440, 170, 80, '#c9ccd6', 18)}${rc(1200, 436, 60, 12, '#2b2b3a', 4)}${rc(1276, 436, 60, 12, '#2b2b3a', 4)}<circle class="zbl" cx="1340" cy="490" r="6" fill="#ff5d5d"/>` + fridgeHum(1780, 740) + [700, 1100].map((x, i) => lampHang(x, am ? '#ffd84a' : '#e8413a')).join('') + clockW(500, 520, 50, '#e8413a');
    const front = `${shadow(f, 800, 1060, 800, 40, 0.4)}<path d="M-60 900 H1660 L1760 980 H-160 Z" fill="${f.lg([[0, '#c9803a'], [1, '#a8622a']])}"/>${rc(-160, 976, 1920, 34, '#8a4b1e')}${[0, 1, 2, 3].map(k => `<path d="M${-40 + k * 30} ${914 + k * 16} H${1640 + k * 24}" stroke="#b06c2e" stroke-width="3"/>`).join('')}` + motes(22, 0, 80, 1920, 800, 415, '#fff6d8') + vignette(f);
    return { back: b.svg(back), front: f.svg(front), R: { table: [300, 620, 1100, 290] } };
  }
  function goldtownV(night) {
    const b = B(), f = B(), fl = 760;
    const wood = ['#b0703a', '#c98a4a', '#a0602e', '#d49a5a', '#b87a40'];
    const back = `
      ${night ? sky(b, fl, [[0, '#0a1030'], [1, '#2a2a6a']]) + starsV(80, 3, 1920, 400) + `<circle cx="1600" cy="140" r="50" fill="#f4f0d8"/>` : sky(b, fl, [[0, '#ff7a45'], [0.5, '#ffb35a'], [1, '#ffe0a0']]) + `<circle cx="1500" cy="300" r="110" fill="#fff0b0"/>` + glow(b, 1500, 300, 340, '#fff0b0', 0.5)}
      <path d="M0 520 L160 360 L280 430 L420 300 L600 470 L760 380 L900 520 Z" fill="${night ? '#1a1a44' : '#c2563a'}"/><path d="M1000 520 L1180 340 L1320 440 L1500 330 L1700 460 L1920 380 V520 Z" fill="${night ? '#14143a' : '#b04a34'}"/>
      ${cloud(300, 160, 0.8, night ? '#2a2a5a' : '#ffd0a0', 3)}${cloud(1200, 120, 0.6, night ? '#2a2a5a' : '#ffd0a0', 5)}
      ${[[0, 300, 'BANK'], [320, 280, 'SALOON'], [1320, 300, 'HOTEL'], [1640, 280, 'GOODS']].map(([x, w, t], i) => `<g>${planks(x, 300 + (i % 2) * 40, w, fl - 300 - (i % 2) * 40, wood[i], 11 + i, true)}${rc(x - 10, 280 + (i % 2) * 40, w + 20, 30, dk(wood[i], 0.25))}
        ${sign(x + w / 2, 350 + (i % 2) * 40, w * 0.7, 56, '#5a3a22', t, 26, '#ffd36b')}
        ${[0, 1].map(k => win(b, x + 40 + k * (w - 150), 420 + (i % 2) * 30, 70, 90, night ? [[0, '#ffd36b'], [1, '#ff9a3a']] : [[0, '#2a1a10'], [1, '#4a2a18']], '#e8d2a8')).join('')}
        ${rc(x, 580, w, 20, dk(wood[i], 0.3))}${Array.from({ length: 5 }, (_, k) => rc(x + 10 + k * (w - 20) / 4, 600, 10, 160, dk(wood[i], 0.35))).join('')}</g>`).join('')}
      <g>${planks(640, 240, 640, fl - 240, '#d49a5a', 41, true)}${rc(620, 210, 680, 40, '#8a5632')}<path d="M620 210 L960 120 L1300 210 Z" fill="#a0602e"/>
        ${sign(960, 300, 460, 90, '#2b1a10', 'SHOVELS', 54, '#ffd84a')}${bulbs(740, 248, 1180, 248, 16, '#ffe27a', 21)}
        ${win(b, 680, 400, 140, 160, night ? [[0, '#ffe39a'], [1, '#ffb040']] : [[0, '#ffe8b0'], [1, '#ffc870']], '#e8d2a8', `<path d="M700 540 L740 420 M760 540 L800 430" stroke="#8a8a96" stroke-width="10" stroke-linecap="round"/>`)}
        ${win(b, 1100, 400, 140, 160, night ? [[0, '#ffe39a'], [1, '#ffb040']] : [[0, '#ffe8b0'], [1, '#ffc870']], '#e8d2a8', `<path d="M1120 540 L1160 420 M1180 540 L1220 430" stroke="#8a8a96" stroke-width="10" stroke-linecap="round"/>`)}
        ${door(880, 470, 160, 290, '#7a4a28')}${glow(b, 960, 600, 260, '#ffd36b', night ? 0.55 : 0.3)}</g>
      ${rc(0, fl, 1920, 1080 - fl, b.lg(night ? [[0, '#3a2a3a'], [1, '#22182a']] : [[0, '#e8b070'], [1, '#c9884a']]))}${Array.from({ length: 50 }, (_, k) => `<ellipse cx="${hash(k + 9) * 1920}" cy="${fl + 20 + hash(k * 3) * 300}" rx="${10 + hash(k) * 30}" ry="4" fill="${night ? '#2a1f2a' : '#b8783a'}" opacity=".6"/>`).join('')}
      ${[[560, 1], [1360, 2]].map(([x, i]) => `<g transform="translate(${x},${fl + 10})">${rc(-40, -90, 80, 90, '#8a5632', 30)}${rc(-44, -70, 88, 8, '#3a2a1a')}${rc(-44, -30, 88, 8, '#3a2a1a')}${hi(-30, -84, 10, 60, 0.2, 5)}</g>`).join('')}
      <g transform="translate(240,${fl + 40})"><circle r="70" fill="none" stroke="#5a3a22" stroke-width="12"/>${Array.from({ length: 8 }, (_, k) => `<line x1="0" y1="0" x2="${(66 * Math.cos(k * Math.PI / 4)).toFixed(0)}" y2="${(66 * Math.sin(k * Math.PI / 4)).toFixed(0)}" stroke="#5a3a22" stroke-width="7"/>`).join('')}<circle r="14" fill="#5a3a22"/></g>
      ${[[1700, 0.9], [120, 0.7]].map(([x, s]) => `<g transform="translate(${x},${fl + 60}) scale(${s})"><rect x="-22" y="-220" width="44" height="220" rx="22" fill="#3c9a5e"/><path d="M-22 -120 H-60 Q-74 -120 -74 -140 V-170 M22 -90 H58 Q70 -90 70 -110 V-150" fill="none" stroke="#3c9a5e" stroke-width="30" stroke-linecap="round"/>${hi(-12, -210, 8, 170, 0.3, 4)}</g>`).join('')}
      <g class="zcar" data-sp="${night ? 0 : 60}" data-w="2400"><g transform="translate(0,${fl + 120})"><circle r="34" fill="none" stroke="#b8783a" stroke-width="6" stroke-dasharray="10 6"/><circle r="20" fill="none" stroke="#c98a4a" stroke-width="5"/></g></g>`;
    const front = `${motes(30, 0, 200, 1920, 700, 5, night ? '#9fb8e0' : '#fff0c4')}${vignette(f)}`;
    return { back: b.svg(back), front: f.svg(front), R: { sign: [730, 255, 460, 90], door: [880, 470, 160, 290], street: [0, fl, 1920, 320] } };
  }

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
    // Ep 3 loops
    document.querySelectorAll('.zrain').forEach(el => { const i = +el.dataset.i, h = +el.dataset.h, o = ((g * +el.dataset.sp + i * 97) % h); el.setAttribute('transform', `translate(${(-o * 0.18).toFixed(1)},${o.toFixed(1)})`); });
    document.querySelectorAll('.zconf').forEach(el => { const i = +el.dataset.i, h = +el.dataset.h, o = ((g * (90 + (i % 7) * 18) + i * 131) % h); el.setAttribute('transform', `translate(${(26 * Math.sin(g * 1.3 + i)).toFixed(1)},${o.toFixed(1)}) rotate(${((g * (60 + i % 5 * 30) + i * 40) % 360).toFixed(0)} ${el.getAttribute('x')} -40)`); });
    document.querySelectorAll('.zjig').forEach(el => { const i = +el.dataset.i; el.setAttribute('transform', `translate(0,${(3.5 * Math.sin(g * (2.4 + (i % 5) * 0.3) + i * 1.9)).toFixed(2)})`); });
    document.querySelectorAll('.zlaser').forEach(el => { const i = +el.dataset.i, a = +el.dataset.a; el.setAttribute('transform', `rotate(${(a * Math.sin(g * (0.7 + (i % 3) * 0.2) + i * 2.1)).toFixed(2)} ${el.dataset.x} ${el.dataset.y})`); });
    document.querySelectorAll('.zrev').forEach(el => { const i = +el.dataset.i, cx = +el.dataset.cx, c = Math.cos(g * +el.dataset.sp + i * Math.PI / 2); el.setAttribute('transform', `translate(${cx},0) scale(${c.toFixed(3)},1) translate(${-cx},0)`); el.setAttribute('opacity', (0.5 + 0.5 * Math.abs(c)).toFixed(2)); });
    document.querySelectorAll('.zcar').forEach(el => { const sp = +el.dataset.sp, w = +el.dataset.w, o = +(el.dataset.o || 0); el.setAttribute('transform', `translate(${(((g * sp + o) % w) - 240).toFixed(0)},0)`); });
    document.querySelectorAll('.zfw').forEach(el => { const k = +el.dataset.k, a = g * 10 * Math.PI / 180 + k * Math.PI / 6; el.setAttribute('transform', `translate(${(300 * Math.cos(a)).toFixed(1)},${(300 * Math.sin(a)).toFixed(1)})`); });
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
    engineroom: { from: [0.1, 1], key: '#ffb347', amb: '#2a4a6a', ambK: 0.34, rim: 0.95, shade: 0.6, cast: 0.5 },        // furnace glow from below
    dorm:       { from: [0.1, 0.4], key: '#9fe8ff', amb: '#4a3388', ambK: 0.3, rim: 0.85, shade: 0.5, cast: 0.6 },       // laptop glow below + rainy window
    living:     { from: [0.6, -0.4], key: '#9fb4ff', amb: '#2f6a72', ambK: 0.24, rim: 0.75, shade: 0.45, cast: 0.7 },
    racetrack:  { from: [0.4, -1], key: '#fffbe8', amb: '#bfe8ff', ambK: 0.1, rim: 0.6, shade: 0.3, cast: 1 },
    courtroom:  { from: [-0.7, -0.7], key: '#fff6d8', amb: '#9a623a', ambK: 0.24, rim: 0.8, shade: 0.45, cast: 0.85 },
    highstreet: { from: [0.5, -0.9], key: '#fffbe8', amb: '#cfe8ff', ambK: 0.1, rim: 0.55, shade: 0.3, cast: 0.9 },
    goldtown:   { from: [0.9, -0.3], key: '#ffd08a', amb: '#ff9a5a', ambK: 0.26, rim: 0.95, shade: 0.5, cast: 0.95 },
    goldtownNight: { from: [0, 0.2], key: '#ffd36b', amb: '#2a2a6a', ambK: 0.36, rim: 0.85, shade: 0.55, cast: 0.6 },
    keynote:    { from: [0, -1], key: '#bfe8ff', amb: '#2a1f60', ambK: 0.34, rim: 0.95, shade: 0.55, cast: 0.8 },
    lobby:      { from: [0, -0.8], key: '#ffffff', amb: '#cfd6e6', ambK: 0.1, rim: 0.55, shade: 0.3, cast: 0.6 },
    desert:     { from: [0.8, -0.6], key: '#fff0b0', amb: '#ffb35a', ambK: 0.22, rim: 0.9, shade: 0.45, cast: 1 },
    trading:    { from: [0, -0.8], key: '#9ff0c0', amb: '#22284a', ambK: 0.3, rim: 0.85, shade: 0.5, cast: 0.6 },
    restaurant: { from: [0.1, -0.9], key: '#ffd36b', amb: '#6e2c3a', ambK: 0.32, rim: 0.85, shade: 0.55, cast: 0.7 },
    lemonade:   { from: [0.8, -0.8], key: '#fff6c8', amb: '#cfefff', ambK: 0.1, rim: 0.6, shade: 0.3, cast: 1 },
    casino:     { from: [0, -1], key: '#ff9be0', amb: '#3a0f5a', ambK: 0.36, rim: 0.95, shade: 0.55, cast: 0.6 },
    vault:      { from: [-0.6, -0.8], key: '#ffe9a8', amb: '#bdb5a2', ambK: 0.18, rim: 0.7, shade: 0.4, cast: 0.8 },
    party:      { from: [0, -1], key: '#ff9be0', amb: '#5a2a8a', ambK: 0.34, rim: 0.9, shade: 0.5, cast: 0.7 },
    amusement:  { from: [0.8, -0.3], key: '#ffd08a', amb: '#7a2a6a', ambK: 0.3, rim: 0.9, shade: 0.5, cast: 0.8 },
    raincity:   { from: [0.6, -0.7], key: '#ff7a9a', amb: '#1f2a50', ambK: 0.38, rim: 0.95, shade: 0.6, cast: 0.5 },
    exchange:   { from: [-0.8, -0.6], key: '#d8e4ff', amb: '#3b4468', ambK: 0.32, rim: 0.85, shade: 0.55, cast: 0.6 },
    hallway:    { from: [0.7, -0.6], key: '#ffd36b', amb: '#6a1f2e', ambK: 0.34, rim: 0.9, shade: 0.55, cast: 0.6 },
    office2000: { from: [0, -1], key: '#fffbe8', amb: '#d8caa8', ambK: 0.16, rim: 0.5, shade: 0.3, cast: 0.8 },
    fibre:      { from: [0, -1], key: '#fff0c4', amb: '#6a3e22', ambK: 0.3, rim: 0.6, shade: 0.5, cast: 0.5 },
    darkfield:  { from: [0.8, -0.7], key: '#d8e0ff', amb: '#14243a', ambK: 0.42, rim: 0.9, shade: 0.65, cast: 0.4 },
    parade:     { from: [0.6, -0.6], key: '#ffd08a', amb: '#8a3a7a', ambK: 0.28, rim: 0.9, shade: 0.5, cast: 0.8 }
  };
  Object.assign(LIGHTS, {   // Ep 4 worlds
    arrivals: { from: [0, -1], key: '#fff0c4', amb: '#3a4a7a', ambK: 0.28, rim: 0.7, shade: 0.45, cast: 0.7 },
    reformbath: { from: [0, -1], key: '#e8fff8', amb: '#8aa89a', ambK: 0.22, rim: 0.55, shade: 0.45, cast: 0.8 },
    diner93: { from: [0.2, -1], key: '#ffcf7a', amb: '#8a2a3a', ambK: 0.3, rim: 0.85, shade: 0.5, cast: 0.7 },
    taiwan60: { from: [-0.8, -0.4], key: '#ffc08a', amb: '#ff9a6b', ambK: 0.24, rim: 0.9, shade: 0.45, cast: 0.9 },
    canal: { from: [0.8, -0.6], key: '#fff1b0', amb: '#ffb36b', ambK: 0.22, rim: 0.9, shade: 0.45, cast: 0.8 },
    tacoma: { from: [0, -1], key: '#d8e4f0', amb: '#6a7688', ambK: 0.3, rim: 0.45, shade: 0.4, cast: 0.5 },
    kentucky: { from: [0.6, -0.9], key: '#fffbe8', amb: '#bfe0ff', ambK: 0.1, rim: 0.6, shade: 0.3, cast: 1 },
    dorm70: { from: [0, -1], key: '#ffe39a', amb: '#8a7a4a', ambK: 0.26, rim: 0.75, shade: 0.5, cast: 0.8 },
    tobacco: { from: [0.9, -0.8], key: '#fff8c8', amb: '#c9a86a', ambK: 0.16, rim: 0.85, shade: 0.4, cast: 1 },
    corridor70: { from: [0, -1], key: '#fffbe8', amb: '#c9b48a', ambK: 0.16, rim: 0.5, shade: 0.35, cast: 0.8 },
    oregon: { from: [0.3, -0.4], key: '#ffc08a', amb: '#5a5aa8', ambK: 0.3, rim: 0.85, shade: 0.5, cast: 0.6 },
    kitchen70: { from: [-0.6, -0.8], key: '#fff3c4', amb: '#e8c070', ambK: 0.18, rim: 0.6, shade: 0.35, cast: 0.8 },
    gym: { from: [0, -1], key: '#fff6d8', amb: '#5a6a8a', ambK: 0.2, rim: 0.7, shade: 0.4, cast: 0.9 },
    dinerKitchen: { from: [-0.4, -1], key: '#fff3e0', amb: '#bcc7c0', ambK: 0.18, rim: 0.6, shade: 0.4, cast: 0.8 },
    eelab: { from: [0, -1], key: '#d8ffe0', amb: '#8aaa84', ambK: 0.2, rim: 0.65, shade: 0.4, cast: 0.8 },
    chipoffice: { from: [0, -1], key: '#fffbe8', amb: '#c9b28a', ambK: 0.16, rim: 0.55, shade: 0.35, cast: 0.8 },
    vcoffice: { from: [0.1, -0.7], key: '#ffcf8a', amb: '#6a4a2f', ambK: 0.3, rim: 0.85, shade: 0.5, cast: 0.8 },
    pcstore: { from: [0, -1], key: '#f4fffb', amb: '#c9d6e6', ambK: 0.14, rim: 0.55, shade: 0.3, cast: 0.8 },
    tokyoroom: { from: [0, -0.6], key: '#c9b8ff', amb: '#2a1a4a', ambK: 0.36, rim: 0.9, shade: 0.55, cast: 0.6 },
    nightoffice: { from: [0, 0.3], key: '#9fc8ff', amb: '#2b3460', ambK: 0.34, rim: 0.85, shade: 0.55, cast: 0.6 },
    lanparty: { from: [0, -0.6], key: '#c9b8ff', amb: '#3a2a5a', ambK: 0.32, rim: 0.85, shade: 0.5, cast: 0.6 },
    living01: { from: [-0.2, -0.3], key: '#9fe0ff', amb: '#3a5a7a', ambK: 0.28, rim: 0.85, shade: 0.5, cast: 0.6 },
    unilab: { from: [0.4, -0.8], key: '#ffffff', amb: '#c9d6e6', ambK: 0.12, rim: 0.55, shade: 0.3, cast: 0.8 },
    gameshop: { from: [0, -1], key: '#e8d8ff', amb: '#3a2a4a', ambK: 0.3, rim: 0.8, shade: 0.5, cast: 0.7 },
    crashfloor: { from: [0, -0.4], key: '#ff9a9a', amb: '#2a1a2a', ambK: 0.36, rim: 0.9, shade: 0.6, cast: 0.5 },
    lonelyroad: { from: [0, -0.3], key: '#ffc08a', amb: '#6a3a6a', ambK: 0.3, rim: 0.95, shade: 0.55, cast: 0.9 },
    toronto: { from: [-0.4, 0.2], key: '#b8ffd0', amb: '#4a3a5a', ambK: 0.3, rim: 0.85, shade: 0.5, cast: 0.6 },
    sfloft: { from: [0.7, -0.6], key: '#fffbe8', amb: '#e8dcc8', ambK: 0.12, rim: 0.65, shade: 0.3, cast: 0.9 },
    port: { from: [0, -0.6], key: '#c9ffd8', amb: '#1a2a4a', ambK: 0.36, rim: 0.85, shade: 0.55, cast: 0.6 },
    arena: { from: [0, -1], key: '#ffffff', amb: '#1a3a2a', ambK: 0.3, rim: 0.95, shade: 0.55, cast: 0.9 },
    castle: { from: [0.6, -0.8], key: '#fff6c8', amb: '#5a3a8a', ambK: 0.3, rim: 0.85, shade: 0.5, cast: 0.6 },
    tattoo: { from: [0.5, -0.6], key: '#ff9be0', amb: '#3a1a2a', ambK: 0.34, rim: 0.95, shade: 0.55, cast: 0.6 },
    lecture: { from: [0, -0.8], key: '#ffe9b0', amb: '#6a3a2a', ambK: 0.3, rim: 0.8, shade: 0.5, cast: 0.8 },
    stormcliff: { from: [-0.6, -0.8], key: '#d8e8ff', amb: '#1a2a3a', ambK: 0.4, rim: 0.95, shade: 0.65, cast: 0.4 },
    hqdawn: { from: [0, -0.6], key: '#ffd8b0', amb: '#8aa0c8', ambK: 0.2, rim: 0.8, shade: 0.4, cast: 0.8 },
    kyspring: { from: [0.6, -0.9], key: '#fffbe8', amb: '#d8f2ff', ambK: 0.1, rim: 0.6, shade: 0.3, cast: 1 }
  });
  Object.assign(LIGHTS, {   // Ep 5 worlds
    hotelpink: { from: [-0.4, -0.5], key: '#7fe8ff', amb: '#c21d74', ambK: 0.3, rim: 0.9, shade: 0.5, cast: 0.6 }, hotelblue: { from: [-0.4, -0.5], key: '#9fd8ff', amb: '#16245a', ambK: 0.38, rim: 0.95, shade: 0.6, cast: 0.5 },
    evidence: { from: [0, -1], key: '#e8fffb', amb: '#0a4a58', ambK: 0.26, rim: 0.7, shade: 0.45, cast: 0.9 }, courtshop: { from: [0.5, -0.5], key: '#ffcf8a', amb: '#8a3a8a', ambK: 0.24, rim: 0.9, shade: 0.45, cast: 0.6 },
    spiretown: { from: [-0.5, -0.7], key: '#ffcf8a', amb: '#4a2a7a', ambK: 0.32, rim: 0.9, shade: 0.55, cast: 0.5 }, pirateharbour: { from: [-0.8, -0.9], key: '#fff6c8', amb: '#8fe0ff', ambK: 0.12, rim: 0.7, shade: 0.35, cast: 0.9 },
    jobcentre: { from: [-0.2, -1], key: '#fff6d8', amb: '#ffc93c', ambK: 0.14, rim: 0.6, shade: 0.3, cast: 0.8 }, sevendoors: { from: [-0.5, 0], key: '#5f9bff', amb: '#14205a', ambK: 0.36, rim: 1, shade: 0.6, cast: 0.5 },
    motorwayhotel: { from: [-0.5, -0.8], key: '#ff8ad8', amb: '#1a1a48', ambK: 0.38, rim: 1, shade: 0.6, cast: 0.5 }, blueprint: { from: [0.1, -0.6], key: '#ffe39a', amb: '#3a22a0', ambK: 0.24, rim: 0.8, shade: 0.45, cast: 0.7 },
    datacity: { from: [-0.6, -0.2], key: '#7dffdc', amb: '#0f5a7a', ambK: 0.3, rim: 1, shade: 0.55, cast: 0.5 }, bighouse: { from: [-0.7, -0.6], key: '#ffe39a', amb: '#ff9f8a', ambK: 0.16, rim: 0.8, shade: 0.4, cast: 0.8 },
    corpdoor: { from: [-0.7, -0.5], key: '#ffcf6a', amb: '#0c2440', ambK: 0.36, rim: 0.9, shade: 0.6, cast: 0.6 }, archive5: { from: [-0.6, -0.8], key: '#fff0b8', amb: '#24562e', ambK: 0.26, rim: 0.8, shade: 0.5, cast: 0.8 },
    ridestreet: { from: [-0.5, -0.4], key: '#ff9ad0', amb: '#3a1a5a', ambK: 0.34, rim: 1, shade: 0.55, cast: 0.5 }, keymarket: { from: [-0.3, -0.7], key: '#ffb74d', amb: '#2a1a3a', ambK: 0.36, rim: 0.95, shade: 0.6, cast: 0.6 },
    kitchen5: { from: [-0.5, -0.8], key: '#ffe0b0', amb: '#d9574a', ambK: 0.2, rim: 0.8, shade: 0.45, cast: 0.8 }, kitchenAM: { from: [-0.8, -0.7], key: '#fff6c8', amb: '#8fe8d8', ambK: 0.12, rim: 0.8, shade: 0.35, cast: 0.9 },
    bath5: { from: [-0.6, -0.8], key: '#e8fffb', amb: '#249a9a', ambK: 0.2, rim: 0.7, shade: 0.4, cast: 0.7 }, bedroom5: { from: [-0.4, -0.7], key: '#bfc8ff', amb: '#25135e', ambK: 0.38, rim: 0.95, shade: 0.6, cast: 0.5 },
    towercut: { from: [-0.6, -0.6], key: '#ffe0a0', amb: '#ff8a5a', ambK: 0.16, rim: 0.8, shade: 0.4, cast: 0.7 }, ceiling5: { from: [-0.5, -0.8], key: '#ffe39a', amb: '#2a1a6a', ambK: 0.34, rim: 0.9, shade: 0.55, cast: 0.4 },
    hearing: { from: [-0.3, -1], key: '#ffe39a', amb: '#5a1c2c', ambK: 0.26, rim: 0.8, shade: 0.5, cast: 0.7 }, studio5: { from: [-0.6, -0.3], key: '#7fb8ff', amb: '#0c1840', ambK: 0.4, rim: 1, shade: 0.6, cast: 0.5 },
    scaffold: { from: [-0.4, -0.9], key: '#fff6c8', amb: '#1fb0c8', ambK: 0.14, rim: 0.8, shade: 0.4, cast: 0.8 }, site5: { from: [-0.6, -0.9], key: '#fffbe0', amb: '#8fd8ff', ambK: 0.1, rim: 0.6, shade: 0.3, cast: 1 },
    costroom: { from: [-0.2, -1], key: '#fff6d8', amb: '#0f8a6a', ambK: 0.2, rim: 0.7, shade: 0.45, cast: 0.8 }, hotelhall: { from: [-0.6, -0.5], key: '#8fb0ff', amb: '#3a1f70', ambK: 0.32, rim: 0.95, shade: 0.55, cast: 0.6 },
    jury12: { from: [-0.2, -1], key: '#f0f8ff', amb: '#1c4664', ambK: 0.22, rim: 0.7, shade: 0.45, cast: 0.8 }, ward5: { from: [-0.5, -0.9], key: '#fffbe0', amb: '#8fbab8', ambK: 0.16, rim: 0.7, shade: 0.35, cast: 0.8 },
    neoncity: { from: [-0.6, -0.3], key: '#ffcf6a', amb: '#a01f8a', ambK: 0.28, rim: 1, shade: 0.5, cast: 0.6 }, sidedoor: { from: [-0.7, -0.9], key: '#fffbe0', amb: '#c8e8ff', ambK: 0.08, rim: 0.6, shade: 0.3, cast: 1 },
    doorstreet: { from: [-0.6, -0.1], key: '#ffb74d', amb: '#1f2c6a', ambK: 0.36, rim: 1, shade: 0.6, cast: 0.6 }, faxstudy: { from: [-0.4, -0.5], key: '#ffe39a', amb: '#8a2a1a', ambK: 0.24, rim: 0.85, shade: 0.5, cast: 0.7 },
    fortress5: { from: [-0.4, -0.6], key: '#7dffe0', amb: '#1a4a5a', ambK: 0.3, rim: 1, shade: 0.55, cast: 0.5 }
  });
  /* ---------- Ep 6 worlds ("Did AI Just Break Encryption?"): bank hall, trader den, attic, night bus, chalk hall, computer hall, ... ---------- */
  const col6 = (x, y, w, h, c) => blk(x, y, w, h, c, 4, 0.1) + rc(x - 14, y - 30, w + 28, 34, lt(c, 0.12), 4) + rc(x - 14, y + h - 4, w + 28, 34, dk(c, 0.1), 4) + [0.2, 0.45, 0.7].map(k => rc(x + w * k, y + 10, 6, h - 20, dk(c, 0.12), 3)).join('');
  const chand6 = (b, x, y, c, i) => glow(b, x, y + 40, 220, c, 0.5) + pend(x, 0, 2, i, `<line x1="${x}" y1="0" x2="${x}" y2="${y}" stroke="#3a2a1a" stroke-width="5"/>${[-70, -35, 0, 35, 70].map((d, k) => `<path d="M${x} ${y} Q${x + d} ${y + 20} ${x + d * 1.2} ${y + 50}" fill="none" stroke="#c99a3a" stroke-width="6"/><circle class="zglow" data-i="${(i + k) % 13}" cx="${x + d * 1.2}" cy="${y + 58}" r="13" fill="#fff2c0"/>`).join('')}<circle cx="${x}" cy="${y}" r="16" fill="#e0b050"/>`);
  const chart6 = (x, y, w, h, c, seed) => { let p = `M${x} ${y + h * 0.7}`; for (let k = 1; k <= 12; k++) p += ` L${x + w * k / 12} ${(y + h * (0.15 + hash(seed + k) * 0.7)).toFixed(0)}`; return `<path d="${p}" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/>` + Array.from({ length: 12 }, (_, k) => { const up = hash(seed + k * 3) > 0.45, hh = 10 + hash(seed + k * 5) * h * 0.3; return rc(x + w * k / 12 + 4, y + h * 0.5 - hh / 2, w / 24, hh, up ? '#3ccf7e' : '#ff4d6d', 2, 'opacity=".5"'); }).join(''); };
  const can6 = (x, y, c) => `<g transform="translate(${x},${y})">${rc(-14, -52, 28, 52, c, 6)}${rc(-14, -52, 28, 8, '#d0d6e6', 3)}${hi(-9, -44, 5, 34, 0.4, 2)}</g>`;
  const coins6 = (x, y, n, c) => Array.from({ length: n }, (_, k) => `<ellipse cx="${x}" cy="${y - k * 9}" rx="30" ry="9" fill="${k % 2 ? c : dk(c, 0.12)}"/>`).join('') + `<ellipse cx="${x}" cy="${y - n * 9}" rx="30" ry="9" fill="${lt(c, 0.25)}"/>`;
  const paperStack6 = (x, y, n, seed) => Array.from({ length: n }, (_, k) => `<g transform="rotate(${((hash(seed + k) - 0.5) * 8).toFixed(1)} ${x + 60} ${y - k * 8})">${rc(x, y - k * 8 - 6, 120, 8, k % 3 ? '#fffaf0' : '#f0e8d4', 1)}</g>`).join('');
  const seat6 = (x, y, c) => blk(x, y, 150, 120, c, 18) + blk(x - 6, y + 100, 162, 40, dk(c, 0.1), 12) + rc(x + 20, y + 14, 110, 8, lt(c, 0.25), 4);
  const pole6 = (x, y1, y2) => rc(x - 6, y1, 12, y2 - y1, '#e8c23a', 6) + hi(x - 3, y1 + 10, 3, y2 - y1 - 20, 0.5, 2);
  const eq6 = (x, y, s, seed) => Array.from({ length: 6 }, (_, k) => `<text x="${x + (hash(seed + k) * 40).toFixed(0)}" y="${y + k * 52 * s}" font-family="Geist Mono" font-size="${34 * s}" fill="#f4f4e8" opacity="${(0.55 + hash(seed + k * 3) * 0.4).toFixed(2)}">${['p × q = n', '61 × 53 = 3233', 'n = 3233 → ?', 'gcd(e, φ) = 1', 'm^e mod n', 'φ = (p−1)(q−1)', 'x ≡ y (mod n)', '2^1000'][(seed + k) % 8]}</text>`).join('');
  const grid6 = (x, y, w, h, n, c, o) => Array.from({ length: n * n }, (_, k) => `<circle cx="${(x + (k % n) * w / (n - 1)).toFixed(0)}" cy="${(y + Math.floor(k / n) * h / (n - 1)).toFixed(0)}" r="5" fill="${c}" opacity="${o || 0.8}"/>`).join('');
  const room6 = (b, w1, w2, fl, f1, f2) => `<rect width="1920" height="${fl}" fill="${b.lg([[0, w1], [1, w2]])}"/><rect y="${fl}" width="1920" height="${1080 - fl}" fill="${b.lg([[0, f1], [1, f2]])}"/>${rc(0, fl - 12, 1920, 14, dk(w2, 0.3))}`;
  const fridge6 = (b, x, y, s, i) => `<g transform="translate(${x},${y}) scale(${s})">${[0, 1, 2, 3, 4].map(k => { const w = 300 - k * 46, yy = k * 120; return `${rc(-w / 2, yy, w, 18, '#f0c35a', 6)}${hi(-w / 2 + 10, yy + 3, w * 0.5, 5, 0.5)}${[-1, 1].map(sd => `<path d="M${sd * (w / 2 - 20)} ${yy + 18} V${yy + 120}" stroke="#d9a03a" stroke-width="10"/>`).join('')}${Array.from({ length: 5 }, (_, j) => `<path d="M${-w / 2 + 30 + j * (w - 60) / 4} ${yy + 18} Q${-w / 2 + 50 + j * (w - 60) / 4} ${yy + 70} ${-w / 2 + 30 + j * (w - 60) / 4} ${yy + 118}" fill="none" stroke="#c97a2a" stroke-width="4"/>`).join('')}`; }).join('')}${rc(-40, 600, 80, 70, '#e0b050', 10)}<circle class="zglow" data-i="${i}" cx="0" cy="690" r="26" fill="#bff6ff"/></g>`;
  const pegKeys6 = (x, y, w, h, seed) => rc(x, y, w, h, '#c98a4a', 6) + Array.from({ length: Math.floor(w / 40) * Math.floor(h / 40) }, (_, k) => { const cx = x + 20 + (k % Math.floor(w / 40)) * 40, cy = y + 20 + Math.floor(k / Math.floor(w / 40)) * 40; return `<circle cx="${cx}" cy="${cy}" r="4" fill="#8a5a2a"/>` + (hash(seed + k) > 0.55 ? pend(cx, cy, 6, k % 17, `<circle cx="${cx}" cy="${cy + 14}" r="9" fill="none" stroke="${['#ffd84a', '#c9ccd6', '#ff9f43'][k % 3]}" stroke-width="5"/><rect x="${cx - 3}" y="${cy + 22}" width="6" height="26" fill="${['#ffd84a', '#c9ccd6', '#ff9f43'][k % 3]}"/>`) : ''); }).join('');
  const headset6 = (x, y, c) => `<path d="M${x - 22} ${y} Q${x} ${y - 34} ${x + 22} ${y}" fill="none" stroke="#2b2b3a" stroke-width="6"/>${rc(x - 28, y - 6, 12, 20, c, 4)}${rc(x + 16, y - 6, 12, 20, c, 4)}`;
  const doorway6 = (b, x, y, w, h, c, i) => rc(x - 22, y - 30, w + 44, h + 30, '#e8e2d0', 8) + door(x, y, w, h, c) + rc(x - 40, y + h, w + 80, 18, '#b8b2a0', 4) + lampTall(b, x + w + 70, y + h + 14, '#ffd84a', i) + plantV(x - 60, y + h + 14, 0.8, '#ff7a45');

  Object.assign(SETSDEF, {
    /* a grand bank hall at night: marble columns, chandeliers, the round vault door at the back */
    bank6() {
      const b = B(), f = B(), fl = 720;
      const back = room6(b, '#16305a', '#0d1d3c', fl, '#2a3f6a', '#101a33') + tiles(fl, 6, 14, '#2f4a7a', '#24386a', 960) +
        stripes5(0, fl, 24, '#ffffff', 0.03) + `<circle cx="960" cy="420" r="250" fill="#8a96a8"/><circle cx="960" cy="420" r="218" fill="${b.rg([[0, '#d9e0ea'], [1, '#7e8aa0']])}"/>` +
        Array.from({ length: 16 }, (_, k) => `<circle cx="${(960 + Math.cos(k * Math.PI / 8) * 236).toFixed(0)}" cy="${(420 + Math.sin(k * Math.PI / 8) * 236).toFixed(0)}" r="10" fill="#5a6478"/>`).join('') +
        valve(960, 420, 92, '#c9a15a', 0.6) + hi(800, 250, 160, 10, 0.3) + rc(1170, 380, 60, 80, '#5a6478', 8) +
        [180, 470, 1370, 1660].map(x => col6(x, 140, 90, fl - 160, '#e8e2d0')).join('') +
        [330, 960, 1590].map((x, i) => chand6(b, x, 90, '#ffe39a', i * 3 + 1)).join('') +
        [70, 1760].map(x => monitorW(b, x, 380, 120, 150, '#2fb5ff')).join('') +
        [600, 760, 1160, 1320].map(x => `${rc(x - 8, 780, 16, 130, '#c9a15a', 6)}<circle cx="${x}" cy="776" r="16" fill="#e0b050"/>`).join('') +
        `<path d="M600 800 Q680 840 760 800 M1160 800 Q1240 840 1320 800" fill="none" stroke="#c21d4a" stroke-width="14"/>` + beam(b, '900,60 1020,60 1300,1000 620,1000', '#bfe0ff', 0.12) + crowd(80, 560, 900, 1, 131, 1.1, null, 0.25) + crowd(1360, 1840, 900, 1, 141, 1.1, null, 0.25) + [700, 1220].map((x, i) => plantV(x, 990, 1.3, '#c9a15a')).join('');
      const front = motes(30, 200, 100, 1500, 800, 61, '#ffe39a') + rc(0, 1000, 1920, 80, '#0a1226') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { vault: [710, 170, 500, 500] } };
    },
    /* a crypto trader's den at 3am: six monitors of charts, LED strip, cans and coin stacks, rain on the window */
    trader6() {
      const b = B(), f = B(), fl = 760;
      const back = room6(b, '#1a1036', '#2a1650', fl, '#2a1a40', '#140a24') + `<rect y="${fl - 40}" width="1920" height="10" fill="#ff2fd0" opacity=".7"/>` + glow(b, 960, fl - 40, 900, '#ff2fd0', 0.18) +
        win(b, 1480, 110, 340, 300, [[0, '#0b1030'], [1, '#26305e']], '#2a2040', skyline(410, 80, '#121a3a', '#ffd36b', 21, 0.6, 8) + rain(50, 9, 1480, 110, 340, 300, '#9fc8ff', 700)) +
        [[140, 140], [520, 120], [900, 140], [140, 400], [520, 380], [900, 400]].map(([x, y], i) => `${rc(x - 12, y - 12, 344, 224, '#0c0a18', 10)}${rc(x, y, 320, 200, ['#0f1f3a', '#12142e', '#0f2a2a'][i % 3])}${chart6(x + 16, y + 20, 288, 160, ['#3ccf7e', '#ffd84a', '#2fb5ff'][i % 3], i * 7)}<rect class="zscan" data-i="${i}" data-h="190" x="${x}" y="${y}" width="320" height="10" fill="#fff" opacity=".08"/><rect class="zbl" x="${x + 270}" y="${y + 12}" width="34" height="12" rx="4" fill="#ff4d6d"/>`).join('') +
        `${rc(60, 640, 1260, 30, '#3a2a5a', 6)}${rc(80, 670, 30, 300, '#2a1a40')}${rc(1270, 670, 30, 300, '#2a1a40')}` + [300, 340, 380, 1100].map((x, i) => can6(x, 640, ['#3ccf7e', '#ff4d6d', '#2fb5ff', '#ffd84a'][i])).join('') +
        coins6(560, 636, 7, '#ffc23a') + coins6(640, 636, 4, '#ffc23a') + coins6(720, 636, 9, '#d0d6e6') + mug(1000, 640, '#ff7eb6', true) + plantV(1600, 760, 1.1, '#5a3aa0', 'snake') + lampDesk(b, 1180, 640, '#ff2fd0') + Array.from({ length: 12 }, (_, k) => sticky(1260 + (k % 4) * 50, 140 + Math.floor(k / 4) * 60, ['#ffd84a', '#ff9ad0', '#8fe0ff'][k % 3], (k % 5 - 2) * 5)).join('') + stringLights(60, 1440, 40, 20, 13);
      const front = rc(0, 960, 1920, 120, '#0c0818') + motes(20, 100, 100, 1700, 800, 77, '#ff9af0') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { screens: [140, 140, 1080, 460] } };
    },
    /* an attic study at night: sloped roof, round moon window, piles of books, a laptop glow, tea and a cat */
    attic6() {
      const b = B(), f = B(), fl = 780;
      const back = room6(b, '#3a2a5a', '#5a3a6a', fl, '#7a4a3a', '#4a2a20') + planks(0, fl, 1920, 300, '#8a5a3c', 7) +
        `<path d="M0 0 L700 0 L0 520 Z M1920 0 L1220 0 L1920 520 Z" fill="#2a1a3a"/>` + Array.from({ length: 8 }, (_, k) => `<path d="M${k * 90} 0 L0 ${k * 66}" stroke="#4a3060" stroke-width="10"/><path d="M${1920 - k * 90} 0 L1920 ${k * 66}" stroke="#4a3060" stroke-width="10"/>`).join('') +
        `<circle cx="960" cy="250" r="170" fill="#e8e2d0"/><circle cx="960" cy="250" r="150" fill="${b.lg([[0, '#0b1240'], [1, '#2a2f7a']])}"/>` + starsV(30, 5, 300, 300, 810, 100) + `<circle cx="1010" cy="200" r="46" fill="#fff6c8"/><circle cx="992" cy="190" r="10" fill="#e8dcae"/>` + rc(806, 244, 308, 12, '#e8e2d0') + rc(954, 96, 12, 308, '#e8e2d0') +
        [[120, 640], [1560, 640]].map(([x, y], i) => `${rc(x - 20, y, 280, 20, '#6a3a2a', 4)}${booksV(x, y, 240, 11 + i * 9)}${booksV(x, y - 140, 240, 31 + i * 9)}${rc(x - 20, y - 140, 280, 16, '#6a3a2a', 4)}`).join('') +
        deskW(b, 620, 690, 680, '#a8683c', '') + glow(b, 1010, 600, 220, '#7fe8ff', 0.45) + rc(880, 520, 260, 160, '#2b2b3a', 12) + rc(894, 534, 232, 132, '#2fb5ff', 6) + [0, 1, 2].map(k => rc(910, 556 + k * 30, 180 - k * 40, 12, '#fff', 4, 'opacity=".6"')).join('') + rc(850, 676, 320, 18, '#c9ccd6', 6) + mug(1180, 690, '#3ccf7e', true) + paperStack6(680, 690, 6, 4) + lampDesk(b, 1240, 690, '#ffd84a') +
        cat(1500, 900, 0.9, '#f2a93b', 3) + `<ellipse cx="960" cy="980" rx="520" ry="60" fill="#c2415a" opacity=".6"/>` + motes(24, 300, 80, 1300, 600, 13, '#ffe39a') + stringLights(200, 1720, 20, 40, 3) + Array.from({ length: 6 }, (_, k) => paperStack6(420 + k * 70, 1000, 3 + k % 3, k + 9)).join('') + globe(1360, 640, 1);
      return { back: b.svg(back), front: f.svg(vignette(f)), R: { laptop: [860, 520, 300, 170] } };
    },
    /* the night bus: two rows of seats, yellow poles, windows full of passing city, every face lit by a phone */
    bus6() {
      const b = B(), f = B(), fl = 820;
      const city = skyline(560, 110, '#1a2050', '#ffd36b', 41, 0.8, 12) + Array.from({ length: 6 }, (_, k) => `<g class="zcar" data-sp="${260 + k * 30}" data-w="2400" data-o="${k * 400}"><rect x="0" y="520" width="60" height="18" rx="8" fill="${['#ffd84a', '#ff4d6d', '#7fe8ff'][k % 3]}" opacity=".7"/></g>`).join('');
      const back = room6(b, '#2b3f8a', '#1f2c66', fl, '#3a3a4a', '#22222e') + rc(0, 0, 1920, 120, '#e8ecf4') + Array.from({ length: 10 }, (_, k) => `${rc(40 + k * 190, 30, 150, 40, '#fff', 6)}<rect class="zglow" data-i="${k}" x="${40 + k * 190}" y="30" width="150" height="40" rx="6" fill="#fff6c8" opacity=".6"/>`).join('') +
        [0, 1, 2, 3].map(k => win(b, 40 + k * 470, 190, 420, 300, [[0, '#0b1030'], [1, '#2a2f6a']], '#c9ccd6', city)).join('') +
        [250, 720, 1190, 1660].map(x => pole6(x, 120, fl)).join('') + rc(0, 160, 1920, 10, '#e8c23a') +
        [60, 260, 460, 1280, 1480, 1680].map((x, i) => seat6(x, 620, ['#3b5bdb', '#2f4ab0'][i % 2])).join('') + Array.from({ length: 12 }, (_, k) => `<rect x="${80 + k * 160}" y="210" width="40" height="70" rx="6" fill="#fff" opacity=".07"/>`).join('');
      const front = rc(0, 980, 1920, 100, '#14141c') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { aisle: [700, 500, 520, 400] } };
    },
    /* a steep lecture hall: a huge green chalkboard of number tricks, tiers of wooden desks, hanging lamps */
    chalk6() {
      const b = B(), f = B(), fl = 640;
      const back = room6(b, '#c9783a', '#a85a2a', fl, '#7a4a2a', '#4a2a1a') + bricks(0, 0, 1920, 120, '#b8603a', 5) +
        `${rc(260, 140, 1400, 440, '#7a4a2a', 14)}${rc(284, 164, 1352, 392, b.lg([[0, '#2f6a4a'], [1, '#1f4a34']]))}` + eq6(330, 230, 1, 1) + eq6(820, 230, 1, 4) + eq6(1290, 230, 0.9, 6) + rc(300, 560, 1320, 20, '#6a3a22', 4) + [500, 900, 1300].map((x, i) => rc(x, 548, 50, 12, ['#fff', '#ffd84a', '#ff9ad0'][i], 4)).join('') +
        [380, 960, 1540].map((x, i) => cagedLamp(b, x, 0, 60, '#ffe39a', i + 2)).join('') + clockW(140, 260, 60, '#2f6a4a') +
        [0, 1, 2].map(r => `${rc(0, 700 + r * 120, 1920, 40, ['#a8683c', '#96592f', '#844c26'][r], 6)}${hi(30, 704 + r * 120, 1800, 6, 0.2)}${rc(0, 740 + r * 120, 1920, 80, dk('#844c26', 0.2 + r * 0.1))}`).join('') + Array.from({ length: 9 }, (_, k) => paperStack6(100 + k * 210, 700, 2 + k % 3, k)).join('') + crowd(60, 1860, 662, 1, 101, 0.95) + crowd(30, 1890, 770, 1, 111, 1.05);
      const front = motes(26, 200, 60, 1500, 600, 91, '#fff3c8') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { board: [284, 164, 1352, 392] } };
    },
    /* an endless hall of computers in cold blue: racks to the horizon, cable trays, blinking lights */
    hall6() {
      const b = B(), f = B(), fl = 560;
      const led = ['#3ccf7e', '#2fb5ff', '#ffd84a', '#ff4d6d'];
      const back = room6(b, '#0a1a3a', '#12305a', fl, '#16305a', '#0a1830') + tiles(fl, 8, 18, '#1a3866', '#14305a', 960) +
        Array.from({ length: 7 }, (_, r) => { const s = 1 - r * 0.13, w = 80 * s, h = 360 * s, y = fl - h; return [-1, 1].map(sd => Array.from({ length: 4 }, (_, k) => rack5(960 + sd * (160 + r * 30 + k * w * 1.1) * (1 + (6 - r) * 0.25) - (sd < 0 ? w : 0), y + r * 6, w, h, '#1e2a44', r + k, led)).join('')).join(''); }).reverse().join('') +
        Array.from({ length: 5 }, (_, k) => `${rc(0, 60 + k * 26, 1920, 10, '#2a3a5a')}`).join('') + beam(b, '860,0 1060,0 1500,1080 420,1080', '#7fe8ff', 0.1) + glow(b, 960, 520, 300, '#7fe8ff', 0.25);
      const front = motes(30, 0, 100, 1920, 800, 15, '#9fe8ff') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { floor: [600, 560, 720, 400] } };
    },
    /* an apartment block at dusk, cut open: a dozen lit rooms, people talking in every one */
    tower6() {
      const b = B(), f = B();
      const back = sky(b, 1080, [[0, '#ff7e6b'], [0.6, '#ffb36b'], [1, '#ffd98a']]) + cloud(200, 140, 1.4, '#ffd0b0', 5) + cloud(1600, 110, 1.2, '#ffd0b0', 7) + skyline(1080, 160, '#c2566a', '#ffe9a8', 33, 0.9, 16) +
        rc(360, 80, 1200, 1000, '#5a3a6a', 10) + Array.from({ length: 12 }, (_, k) => { const x = 390 + (k % 4) * 290, y = 110 + Math.floor(k / 4) * 300, w = 260, h = 270, c = ['#ffe39a', '#ffd0e0', '#c8e8ff', '#d8ffd0'][k % 4];
          return `${rc(x, y, w, h, c, 6)}${rc(x, y + h - 40, w, 40, dk(c, 0.2))}${frameArt(b, x + 30, y + 40, 70, 50, '#7a4f2a', k % 2 ? 'sunset' : '')}${plantV(x + w - 40, y + h - 40, 0.5, PAL[k % 10])}<circle class="zglow" data-i="${k}" cx="${x + w / 2}" cy="${y + 30}" r="40" fill="#fff6c8" opacity=".4"/>`; }).join('');
      const front = vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { rooms: [390, 110, 1130, 870] } };
    },
    /* a cold quantum lab: the gold chandelier of a quantum computer, frost, tanks, gauges and pipes */
    quantum6() {
      const b = B(), f = B(), fl = 820;
      const back = room6(b, '#d8f4ff', '#a8d8f0', fl, '#e8f6ff', '#bcd8ea') + tiles(fl, 5, 12, '#d0e8f6', '#c0dcee', 960) + Array.from({ length: 8 }, (_, k) => rc(k * 260, 0, 240, fl, '#fff', 0, 'opacity=".12"')).join('') +
        [200, 1720].map((x, i) => `${blk(x - 90, 380, 180, 440, '#c9d6e2', 24)}${gauge(x, 480, 46, '#2fb5ff', i + 1)}${gauge(x, 620, 36, '#3ccf7e', i + 4)}`).join('') +
        pipe('M290 560 H520 V140 H1400 V560 H1630', '#9fb8c8', 26) + valve(520, 300, 34, '#ff4d6d', 1.2) + valve(1400, 300, 34, '#ff4d6d', -1) +
        glow(b, 960, 520, 420, '#9ff0ff', 0.45) + fridge6(b, 960, 160, 0.9, 4) + rc(940, 0, 40, 160, '#c9a15a') + motes(40, 300, 100, 1300, 700, 3, '#ffffff') + Array.from({ length: 6 }, (_, k) => monitorW(b, 330 + k * 220 + (k > 2 ? 160 : 0), 620, 140, 100, ['#2fb5ff', '#3ccf7e', '#9b6bff'][k % 3])).join('') + Array.from({ length: 30 }, (_, k) => rc(20 + k * 64, 20, 50, 70, '#fff', 8, 'opacity=".25"')).join('') + [[420, 860], [1500, 860]].map(([x, y], i) => `${blk(x - 60, y - 160, 120, 160, '#9fb8c8', 14)}${gauge(x, y - 100, 30, '#ff4d6d', i + 7)}<circle class="zbl" cx="${x + 40}" cy="${y - 30}" r="8" fill="#3ccf7e"/>`).join('') + pipe('M0 900 H300 V780', '#9fb8c8', 18) + pipe('M1920 900 H1620 V780', '#9fb8c8', 18) + Array.from({ length: 22 }, (_, k) => `<path class="zsteam" data-i="${k % 9}" d="M${700 + (k % 11) * 50} ${880 + (k > 10 ? 20 : 0)} q-10 -20 0 -40" fill="none" stroke="#fff" stroke-width="5" opacity=".6"/>`).join('');
      const front = `<rect y="1000" width="1920" height="80" fill="#a8c8dc"/>` + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { chandelier: [700, 160, 520, 700] } };
    },
    /* a locksmith's forge: pegboards of keys, lathes, a glowing furnace, new locks rolling down a belt */
    forge6() {
      const b = B(), f = B(), fl = 700;
      const back = room6(b, '#3a2a4a', '#2a1a36', fl, '#4a3a3a', '#2a2020') + bricks(0, 0, 1920, fl, '#5a3a4a', 9) +
        pegKeys6(100, 120, 520, 360, 3) + pegKeys6(1300, 120, 520, 360, 8) + `<path d="M760 ${fl} V300 Q960 160 1160 300 V${fl} Z" fill="#2a1a1a"/><path d="M800 ${fl} V320 Q960 200 1120 320 V${fl} Z" fill="${b.rg([[0, '#fff2a0'], [0.5, '#ff9f2a'], [1, '#c2410c']])}"/>` + glow(b, 960, 520, 400, '#ff9f2a', 0.5) +
        Array.from({ length: 14 }, (_, k) => `<circle class="zmote" data-i="${k + 200}" cx="${880 + hash(k) * 160}" cy="${360 + hash(k * 3) * 300}" r="4" fill="#ffd84a"/>`).join('') +
        `${rc(0, 760, 1920, 60, '#3a3a4a', 8)}${Array.from({ length: 24 }, (_, k) => `<g class="zspin" data-sp="2"><circle cx="${40 + k * 80}" cy="790" r="22" fill="#5a5a6a"/></g>`).join('')}` + Array.from({ length: 6 }, (_, k) => `<g transform="translate(${160 + k * 300},700)"><path d="M-30 0 V-50 Q0 -90 30 -50 V0" fill="none" stroke="#c9ccd6" stroke-width="14"/>${rc(-50, 0, 100, 60, ['#ffd84a', '#2fb5ff', '#3ccf7e'][k % 3], 12)}<circle cx="0" cy="26" r="9" fill="#2b2b3a"/></g>`).join('');
      const front = rc(0, 980, 1920, 100, '#1a1416') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { belt: [0, 640, 1920, 180] } };
    },
    /* a research office late at night: whiteboard of grids, paper towers, three monitors, the city outside */
    papers6() {
      const b = B(), f = B(), fl = 760;
      const back = room6(b, '#eae2d0', '#d8ccb4', fl, '#9a7a5a', '#6a4a30') + win(b, 1380, 120, 440, 420, [[0, '#0b1240'], [1, '#2a2f7a']], '#f4f1ea', skyline(540, 100, '#151a3e', '#ffd36b', 17, 0.7, 9) + starsV(20, 3, 440, 200, 1380, 120)) +
        `${rc(120, 120, 1100, 460, '#fff', 10)}${rc(120, 580, 1100, 20, '#c9ccd6', 4)}` + grid6(180, 180, 360, 340, 7, '#2f5bd0', 0.7) + grid6(640, 180, 300, 300, 6, '#ff4d6d', 0.6) + `<path d="M180 520 L540 180 M640 480 Q800 300 940 200" stroke="#3ccf7e" stroke-width="6" fill="none"/>` +
        [1000, 1080].map((x, i) => `<text x="${x}" y="${260 + i * 90}" font-family="Geist Mono" font-size="40" fill="#2b2b3a">${['k = 4', 'n = 256'][i]}</text>`).join('') +
        deskW(b, 160, 760, 1600, '#7a5a3a', '') + [400, 720, 1040].map((x, i) => monitorW(b, x, 600, 260, 150, ['#2fb5ff', '#9b6bff', '#3ccf7e'][i])).join('') + [240, 1400, 1520].map((x, i) => paperStack6(x, 760, 6 + i * 3, i)).join('') + mug(1340, 760, '#ffd84a', true) + plantV(1760, 760, 1, '#3b5bdb') + Array.from({ length: 8 }, (_, k) => sticky(130 + k * 130, 600 - (k % 2) * 20, ['#ffd84a', '#ff9ad0', '#8fe0ff'][k % 3], (k % 3 - 1) * 6)).join('') + clockW(1280, 70, 40, '#ff5d5d') + lampDesk(b, 280, 760, '#ffd84a');
      const front = vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { board: [120, 120, 1100, 460] } };
    },
    /* a bright seminar room: one long table, chairs, a projector screen, afternoon light through tall windows */
    seminar6() {
      const b = B(), f = B(), fl = 700;
      const back = room6(b, '#f4e8d0', '#e8d8b8', fl, '#b8865a', '#8a5a3a') + [80, 1640].map(x => win(b, x, 120, 200, 420, [[0, '#7fd0ff'], [1, '#d8f4ff']], '#fff')).join('') + beam(b, '280,120 480,120 980,1000 520,1000', '#fff6c8', 0.2) +
        `${rc(560, 90, 800, 470, '#fff', 6)}${rc(560, 90, 800, 24, '#c9ccd6')}` + grid6(640, 180, 320, 300, 6, '#2f5bd0', 0.5) + `<rect x="1020" y="200" width="280" height="40" rx="8" fill="#ffd84a"/><rect x="1020" y="270" width="220" height="20" rx="6" fill="#c9ccd6"/><rect x="1020" y="310" width="250" height="20" rx="6" fill="#c9ccd6"/>` +
        shadow(b, 960, 900, 760, 40, 0.3) + `${rc(240, 780, 1440, 50, '#7a4a2a', 14)}${hi(260, 784, 900, 8, 0.25)}${rc(300, 830, 30, 160, '#5a3a22')}${rc(1590, 830, 30, 160, '#5a3a22')}` + [400, 640, 880, 1120, 1360].map(x => paperStack6(x, 780, 3, x)).join('') + plantV(1830, 990, 1.2, '#ff7a45') + clockW(1480, 60, 40, '#3b5bdb') + [[1500, 560], [120, 600]].map(([x, y], i) => `${rc(x, y - 140, 300, 16, '#7a4a2a', 4)}${booksV(x + 10, y - 140, 280, 23 + i * 9)}${rc(x, y, 300, 16, '#7a4a2a', 4)}${booksV(x + 10, y, 280, 33 + i * 9)}`).join('') + corkBoard(1440, 120, 180, 140, 5) + [420, 700, 980, 1260, 1520].map((x, i) => `${rc(x - 50, 740, 100, 40, '#2b2b3a', 6)}${rc(x - 44, 744, 88, 30, ['#2fb5ff', '#9b6bff', '#3ccf7e'][i % 3], 4)}${mug(x + 80, 780, PAL[i], i % 2 === 0)}`).join('') + [320, 640, 960, 1280, 1600].map((x, i) => chairBack(x, 840, ['#ff7e6b', '#3b5bdb', '#3ccf7e', '#ffb020', '#9b6bff'][i])).join('') + plantV(60, 760, 1, '#3b5bdb', 'snake');
      const front = motes(24, 300, 120, 700, 800, 5, '#fff6c8') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { screen: [560, 90, 800, 470] } };
    },
    /* an observatory dome: the slit open to a galaxy, a giant brass telescope, star charts */
    observ6() {
      const b = B(), f = B();
      const back = `<rect width="1920" height="1080" fill="${b.rg([[0, '#3a2a7a'], [1, '#0a0828']])}"/>` + `<path d="M0 1080 V420 Q960 -120 1920 420 V1080 Z" fill="#1a1440"/>` + Array.from({ length: 14 }, (_, k) => `<path d="M${k * 140} 1080 Q960 ${-80 + Math.abs(k - 7) * 30} ${1920 - k * 140} 1080" fill="none" stroke="#2a2260" stroke-width="6"/>`).join('') +
        `<path d="M760 0 H1160 L1120 640 H800 Z" fill="#05041a"/>` + starsV(80, 9, 400, 640, 760, 0) + galaxy(960, 260, 1.1, '#ff9af0', '#7fe8ff', 6) +
        `<g transform="translate(960,980) rotate(-38)">${rc(-50, -620, 100, 620, '#c99a3a', 40)}${rc(-70, -660, 140, 80, '#e0b050', 20)}${hi(-40, -600, 12, 560, 0.3, 6)}</g>${rc(860, 940, 200, 140, '#5a3a22', 10)}` + glow(b, 960, 260, 360, '#ff9af0', 0.25) + [[80, 700], [1520, 700]].map(([x, y], i) => `${rc(x, y - 260, 320, 20, '#5a3a22', 4)}${booksV(x + 10, y - 260, 300, 51 + i * 7)}${rc(x, y - 120, 320, 20, '#5a3a22', 4)}${booksV(x + 10, y - 120, 300, 61 + i * 7)}${monitorW(b, x + 40, y + 20, 240, 140, '#9b6bff')}`).join('') + orrery(420, 380, 1.3) + globe(1500, 360, 1.4) + mapPoster(240, 120, 240, 160) + mapPoster(1440, 120, 240, 160) + starsV(140, 17, 1920, 400, 0, 0) + motes(30, 200, 200, 1500, 700, 19, '#ffb3f0');
      const front = vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { sky: [760, 0, 400, 640] } };
    },
    /* a museum hall: spotlights on one empty plinth, velvet ropes, other exhibits in the dark */
    plinth6() {
      const b = B(), f = B(), fl = 760;
      const back = room6(b, '#5a1c3a', '#3a0e28', fl, '#2a1420', '#14080e') + tiles(fl, 6, 12, '#3a1a28', '#2e1420', 960) + [200, 560, 1360, 1720].map((x, i) => `${blk(x - 70, 540, 140, 220, '#e8e2d0', 6)}${[globe(x, 470, 1.2), orrery(x, 460, 0.9), trophy(x, 480, 1.6), jar(x, 530, '#3ccf7e', 1.6)][i]}`).join('') +
        beam(b, '900,0 1020,0 1180,860 740,860', '#fff6c8', 0.3) + `${blk(840, 560, 240, 300, '#f4f1ea', 8)}${rc(820, 540, 280, 30, '#fff', 6)}` + glow(b, 960, 560, 260, '#fff6c8', 0.35) +
        [700, 1220].map(x => `${rc(x - 8, 760, 16, 140, '#c9a15a', 6)}<circle cx="${x}" cy="756" r="16" fill="#e0b050"/>`).join('') + `<path d="M700 780 Q960 840 1220 780" fill="none" stroke="#c21d4a" stroke-width="14"/>` + [[150, 180], [520, 160], [1280, 160], [1640, 180]].map(([x, y], i) => frameArt(b, x, y, 200, 150, '#c99a3a', i % 2 ? 'sunset' : '')).join('') + crowd(80, 700, 860, 2, 83, 0.9, null, 0.55) + crowd(1220, 1840, 860, 2, 91, 0.9, null, 0.55) + [300, 960, 1620].map((x, i) => cagedLamp(b, x, 0, 40, '#fff6c8', i + 5)).join('') + Array.from({ length: 24 }, (_, k) => rc(k * 80, 0, 6, 760, '#4a1430', 0, 'opacity=".5"')).join('');
      const front = motes(30, 800, 0, 320, 860, 7, '#fff6c8') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { plinth: [840, 300, 240, 260] } };
    },
    /* a friendly bank branch on a sunny morning: counters, a queue rope, plants, a big window on the street */
    branch6() {
      const b = B(), f = B(), fl = 720;
      const back = room6(b, '#bfe8d8', '#9fd8c4', fl, '#f4efe4', '#d8d0bc') + tiles(fl, 6, 14, '#efe8d8', '#e2d8c4', 960) + win(b, 120, 120, 620, 420, [[0, '#7fd0ff'], [1, '#d8f4ff']], '#fff', tree(200, 420, 1, '#3fbf6a', 2) + tree(560, 420, 1.2, '#2f9e57', 5) + cloud(400, 160, 1, '#fff', 5)) +
        `${rc(860, 360, 1000, 360, '#e8e2d0', 10)}${rc(860, 360, 1000, 40, '#3ccf7e', 10)}` + [960, 1240, 1520].map((x, i) => `${rc(x - 90, 160, 180, 190, '#cfeef0', 6, 'opacity=".7"')}${monitorW(b, x - 60, 230, 120, 80, '#3ccf7e')}<text x="${x}" y="150" text-anchor="middle" font-family="DM Sans" font-weight="800" font-size="30" fill="#1f6a4a">${i + 1}</text>`).join('') +
        [300, 520].map(x => `${rc(x - 8, 760, 16, 130, '#c9a15a', 6)}<circle cx="${x}" cy="756" r="16" fill="#e0b050"/>`).join('') + `<path d="M300 780 Q410 820 520 780" fill="none" stroke="#2f5bd0" stroke-width="12"/>` + plantV(80, 1000, 1.4, '#ff7a45') + plantV(1820, 1000, 1.4, '#3b5bdb', 'snake') + clockW(1760, 120, 50, '#3ccf7e') + motes(20, 120, 120, 620, 420, 19, '#fff') + crowd(160, 720, 880, 1, 161, 1.1) + Array.from({ length: 6 }, (_, k) => `${rc(900 + k * 150, 600, 120, 70, '#fff', 6, 'opacity=".5"')}`).join('');
      const front = vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { counter: [860, 160, 1000, 560] } };
    },
    /* a dim scam call centre: rows of desks, headsets, red warning lamps, scripts taped to the walls */
    scam6() {
      const b = B(), f = B(), fl = 640;
      const back = room6(b, '#2a1018', '#1a0810', fl, '#2a1a1a', '#120a0a') + Array.from({ length: 10 }, (_, k) => `<g transform="rotate(${((hash(k) - 0.5) * 10).toFixed(1)} ${120 + k * 180} 200)">${rc(70 + k * 180, 140, 110, 140, '#f4f1ea', 2)}${[0, 1, 2, 3].map(r => rc(82 + k * 180, 160 + r * 26, 80 - r * 12, 8, '#c21d4a', 3, 'opacity=".6"')).join('')}</g>`).join('') +
        [300, 960, 1620].map((x, i) => `${glow(b, x, 60, 200, '#ff2a3a', 0.4)}<circle class="zbl" cx="${x}" cy="60" r="20" fill="#ff2a3a"/>`).join('') +
        [0, 1].map(r => Array.from({ length: 5 }, (_, k) => { const x = 120 + k * 360 + r * 60, y = 600 + r * 200, s = 1 + r * 0.2; return `${rc(x, y, 300 * s, 24, '#4a2a2a', 6)}${monitorW(b, x + 60, y - 150 * s, 160 * s, 110 * s, '#ff4d6d')}${headset6(x + 240 * s, y - 10, '#2b2b3a')}${can6(x + 30, y, '#ff4d6d')}`; }).join('')).join('') + crowd(100, 1800, 560, 1, 151, 1.0, ['#5a2a3a', '#3a1a2a', '#6a3a4a'], 0.2);
      const front = motes(20, 100, 100, 1700, 800, 33, '#ff9aa0') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { desks: [120, 400, 1680, 600] } };
    },
    /* a street of front doors at golden hour: workers changing every lock while people walk in and out */
    doors6() {
      const b = B(), f = B(), fl = 840;
      const back = sky(b, fl, [[0, '#ffb36b'], [1, '#ffe0a0']]) + cloud(300, 120, 1.2, '#fff0d8', 4) + cloud(1500, 90, 1, '#fff0d8', 6) +
        Array.from({ length: 5 }, (_, k) => { const x = k * 384, c = ['#ff7e6b', '#3ccf7e', '#2fb5ff', '#ffd84a', '#9b6bff'][k]; return `${bricks(x, 160, 384, fl - 160, ['#d97a5a', '#c96a4a'][k % 2], k * 5)}${win(b, x + 60, 220, 110, 130, [[0, '#fff6c8'], [1, '#ffd98a']], '#fff')}${win(b, x + 214, 220, 110, 130, [[0, '#fff6c8'], [1, '#ffd98a']], '#fff')}${doorway6(b, x + 132, fl - 300, 120, 300, c, k)}`; }).join('') +
        `<rect y="${fl}" width="1920" height="${1080 - fl}" fill="${b.lg([[0, '#b8b2a0'], [1, '#8a8474']])}"/>` + Array.from({ length: 20 }, (_, k) => rc(k * 100, fl + 60, 60, 6, '#fff', 3, 'opacity=".3"')).join('');
      const front = motes(20, 0, 100, 1920, 700, 41, '#fff6c8') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { doors: [0, 500, 1920, 340] } };
    },
    /* the creator's desk at night: two monitors, a ring light, a mic arm, posters and a phone face down */
    devdesk6() {
      const b = B(), f = B(), fl = 760;
      const back = room6(b, '#1f2a5a', '#2a2050', fl, '#2a2030', '#140e1c') + stringLights(80, 1840, 60, 30, 9) +
        [[160, 160, '#ff7eb6'], [420, 200, '#7fe8ff'], [1500, 170, '#ffd84a']].map(([x, y, c], i) => poster(x, y, 200, 260, c, (i - 1) * 4, `<circle cx="${x + 100}" cy="${y + 110}" r="60" fill="#fff" opacity=".4"/>`)).join('') +
        `<circle cx="1640" cy="480" r="130" fill="none" stroke="#fff6e0" stroke-width="26"/>` + glow(b, 1640, 480, 260, '#fff6e0', 0.35) + rc(1634, 610, 12, 160, '#2b2b3a') +
        deskW(b, 300, 760, 1320, '#3a3a5a', '') + monitorW(b, 560, 500, 380, 230, '#2fb5ff') + monitorW(b, 980, 500, 380, 230, '#9b6bff') +
        `<path d="M400 760 L460 600 L560 560" fill="none" stroke="#2b2b3a" stroke-width="12"/>${rc(540, 530, 50, 90, '#4a4a5a', 24)}` + mug(1440, 760, '#ffd84a', true) + plantV(1540, 760, 0.9, '#ff7eb6') + `${rc(760, 744, 120, 16, '#1d1b2b', 6)}` + win(b, 820, 110, 360, 280, [[0, '#0b1240'], [1, '#2a2f7a']], '#3a3a5a', skyline(390, 90, '#151a3e', '#ffd36b', 29, 0.6, 8) + rain(40, 5, 820, 110, 360, 280, '#9fc8ff', 700)) + `${rc(1180, 380, 300, 16, '#5a3a5a', 4)}${booksV(1190, 380, 280, 77)}` + Array.from({ length: 40 }, (_, k) => rc(700 + (k % 20) * 26, 724 + Math.floor(k / 20) * 18, 22, 14, k % 9 ? '#d0d6e6' : '#ff7eb6', 3)).join('') + [0, 1, 2, 3, 4, 5].map(k => sticky(560 + k * 70, 470 - (k % 2) * 40, ['#ffd84a', '#ff9ad0', '#8fe0ff'][k % 3], (k - 2) * 6)).join('') + `<path d="M300 900 Q600 960 900 880 T1500 920" fill="none" stroke="#1a1a2a" stroke-width="10"/>` + [380, 1300].map((x, i) => `<g class="zbob" data-i="${i + 4}">${blk(x - 26, 700, 52, 60, ['#ff5d5d', '#3ccf7e'][i], 12)}<circle cx="${x}" cy="690" r="26" fill="#F2C9A5"/></g>`).join('');
      const front = motes(18, 100, 100, 1700, 700, 7, '#bfe8ff') + vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { screens: [560, 500, 800, 230] } };
    },
    /* a sunny park under a huge clear sky: kites, clouds, people on the grass, nothing falling */
    park6() {
      const b = B(), f = B(), fl = 760;
      const back = sky(b, fl, [[0, '#4fb0ff'], [1, '#bfe8ff']]) + `<circle cx="1620" cy="180" r="90" fill="#fff6c8"/>` + glow(b, 1620, 180, 260, '#fff6c8', 0.5) + [[200, 160], [700, 110], [1200, 200], [1500, 360]].map(([x, y], i) => cloud(x, y, 1.1 + i * 0.1, '#fff', 4 + i)).join('') +
        [[420, 300, '#ff4d6d'], [1080, 260, '#ffd84a']].map(([x, y, c], i) => pend(x, y, 6, i + 3, `<path d="M${x} ${y} l40 50 l-40 50 l-40 -50 Z" fill="${c}"/><path d="M${x} ${y + 100} Q${x + 30} ${y + 300} ${x - 40} ${y + 500}" fill="none" stroke="#fff" stroke-width="3"/>`)).join('') +
        `<path d="M0 ${fl} Q480 ${fl - 90} 960 ${fl - 20} T1920 ${fl - 60} V1080 H0 Z" fill="#3fbf6a"/><path d="M0 ${fl + 80} Q600 ${fl} 1300 ${fl + 60} T1920 ${fl + 40} V1080 H0 Z" fill="#2f9e57"/>` + [180, 560, 1380, 1760].map((x, i) => tree(x, fl + 30, 1.1, ['#3fbf6a', '#2f9e57'][i % 2], i + 1)).join('') + crowd(120, 1800, 800, 1, 71, 0.8) + Array.from({ length: 90 }, (_, k) => `<circle cx="${(hash(k + 3) * 1920).toFixed(0)}" cy="${(800 + hash(k * 5) * 260).toFixed(0)}" r="${(5 + hash(k) * 6).toFixed(0)}" fill="${['#ff7eb6', '#ffd84a', '#fff', '#ff5d5d', '#9b6bff'][k % 5]}"/>`).join('') + [[420, 980, '#ff5d5d'], [1300, 1000, '#2fb5ff']].map(([x, y, c]) => `<path d="M${x - 160} ${y} L${x + 160} ${y} L${x + 200} ${y + 60} L${x - 200} ${y + 60} Z" fill="${c}"/>` + Array.from({ length: 6 }, (_, k) => rc(x - 160 + k * 56, y, 26, 60, '#fff', 0, 'opacity=".35"')).join('')).join('') + bunting(200, 1720, 520, 40, PAL) + Array.from({ length: 8 }, (_, k) => `<path class="zbob" data-i="${k}" d="M${300 + k * 170} ${200 + (k % 3) * 40} q12 -12 24 0 q12 -12 24 0" fill="none" stroke="#2b2b3a" stroke-width="4"/>`).join('');
      const front = vignette(f);
      return { back: b.svg(back), front: f.svg(front), R: { sky: [0, 0, 1920, 600] } };
    }
  });
  Object.assign(LIGHTS, {   // Ep 6 worlds
    bank6: { from: [0, -1], key: '#ffe39a', amb: '#0d1d3c', ambK: 0.34, rim: 0.9, shade: 0.55, cast: 0.6 }, trader6: { from: [0.3, 0.2], key: '#ff9af0', amb: '#1a1036', ambK: 0.36, rim: 1, shade: 0.55, cast: 0.5 },
    attic6: { from: [0.4, -0.2], key: '#ffe39a', amb: '#3a2a5a', ambK: 0.3, rim: 0.9, shade: 0.5, cast: 0.6 }, bus6: { from: [0, -1], key: '#fff6c8', amb: '#1f2c66', ambK: 0.3, rim: 0.8, shade: 0.5, cast: 0.6 },
    chalk6: { from: [0, -1], key: '#ffe39a', amb: '#7a4a2a', ambK: 0.24, rim: 0.8, shade: 0.45, cast: 0.7 }, hall6: { from: [0, -0.4], key: '#7fe8ff', amb: '#0a1a3a', ambK: 0.36, rim: 1, shade: 0.55, cast: 0.5 },
    tower6: { from: [-0.6, -0.4], key: '#ffd0a0', amb: '#c2566a', ambK: 0.2, rim: 0.9, shade: 0.45, cast: 0.6 }, quantum6: { from: [0, -0.6], key: '#bff6ff', amb: '#a8d8f0', ambK: 0.16, rim: 0.8, shade: 0.35, cast: 0.7 },
    forge6: { from: [0, -0.3], key: '#ffb04a', amb: '#2a1a36', ambK: 0.32, rim: 1, shade: 0.55, cast: 0.6 }, papers6: { from: [0.6, -0.5], key: '#fff6d8', amb: '#d8ccb4', ambK: 0.14, rim: 0.7, shade: 0.4, cast: 0.8 },
    seminar6: { from: [-0.7, -0.5], key: '#fff6c8', amb: '#e8d8b8', ambK: 0.12, rim: 0.7, shade: 0.35, cast: 0.9 }, observ6: { from: [0, -1], key: '#ff9af0', amb: '#1a1440', ambK: 0.4, rim: 1, shade: 0.6, cast: 0.4 },
    plinth6: { from: [0, -1], key: '#fff6c8', amb: '#3a0e28', ambK: 0.38, rim: 0.9, shade: 0.6, cast: 0.7 }, branch6: { from: [-0.7, -0.5], key: '#fffbe8', amb: '#9fd8c4', ambK: 0.12, rim: 0.6, shade: 0.3, cast: 0.9 },
    scam6: { from: [0, -1], key: '#ff6a7a', amb: '#1a0810', ambK: 0.4, rim: 1, shade: 0.6, cast: 0.5 }, doors6: { from: [-0.6, -0.5], key: '#ffe0a0', amb: '#ffb36b', ambK: 0.14, rim: 0.8, shade: 0.4, cast: 0.8 },
    devdesk6: { from: [0.6, -0.2], key: '#bfe8ff', amb: '#1f2a5a', ambK: 0.34, rim: 1, shade: 0.55, cast: 0.5 }, park6: { from: [0.6, -0.9], key: '#fffbe8', amb: '#bfe8ff', ambK: 0.1, rim: 0.6, shade: 0.3, cast: 1 }
  });
  /** A flat diagram stage: soft light from above, tinted toward the stage colour. */
  const stageLight = c => ({ from: [-0.3, -1], key: '#ffffff', amb: c, ambK: 0.16, rim: 0.55, shade: 0.3, cast: 0.6 });
  tl.to({ p: 0 }, { p: 1, duration: DUR, ease: 'none', onUpdate() { update(this.time()); } }, 0);

  const ST = {
    person,
    names: Object.keys(SETSDEF),
    lights: LIGHTS, stageLight,
    /** How many looping things a set has (QC: aim for 3+ kinds so no frame sits still). */
    loops(name) { const d = SETSDEF[name](), html = (d.back || '') + (d.front || ''), kinds = {};
      for (const m of html.matchAll(/class="(z(?:bl|cloud|mote|steam|hand|comet|bub|arm|fan|bird|wcl|spin|sweep|roll|sway|glow|flk|scan|pend|bob|gauge|dash|flap|peye|idle|rain|conf|jig|laser|rev|car|fw))"/g)) kinds[m[1]] = (kinds[m[1]] || 0) + 1;
      return kinds; },
    /** Drawn primitives in a set (QC: the v3 standard is 300+; repeated stars/motes don't count). */
    shapes(name) { const d = SETSDEF[name](), html = (d.back || '') + (d.front || '');
      return (html.match(/<(rect|circle|ellipse|path|polygon|line|text)\b/g) || []).length - (html.match(/class="(zmote|zbl)"[^>]*\/>/g) || []).length; },
    /** The chatbot robot (SVG markup string, feet at x, y): {x, y, s, c, keys, i}. */
    robot,
    /** Caricatures of real people (Ep 3): 'sam' | 'jensen' | 'dario' | 'satya' + any person() overrides (x, y, s, pose, mood, talk).
        Recognisable from hair, clothes and one prop; never photoreal. Returns selectors like people(). */
    celeb(s, who, o) { if (!CELEB[who]) throw new Error('SETS: unknown celeb ' + who); return this.people(s, [Object.assign({}, CELEB[who], o || {})])[0]; },
    celebs: CELEB,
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

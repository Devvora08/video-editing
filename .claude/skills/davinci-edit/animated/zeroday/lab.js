/* Dr. Zeroday's lab: the home set for every episode (flat-vector explainer style, his outlined look).
 *
 *   const L = LAB(K, { duration: DUR, g0: G0 });   // after FW, before DOOM (so he stands in front of it)
 *   L.screen            -> a div clipped to the cracked holo-screen: parent explanation scenes into it
 *   L.on(at) / L.off(at) -> holo-screen wakes up (static clears) / goes back to idle static
 *   L.glitch(at)        -> the whole lab glitches for a beat (slice jitter + colour bands)
 *   L.hide(at) / L.show(at) -> fade the lab out/in (for cuts to other illustrated sets)
 * Everything that moves is a pure function of global time (g0 + t), so chapter files join without a jump.
 * Layout (1920x1080): holo-screen x 150-890, y 150-640 (inside: 175-865, 175-615); shelves right x 1180-1760;
 * desk right x 1250-1850, top at y 690; floor from y 800. Zeroday's 'center' spot overlaps the screen's right edge;
 * his 'presenter' spot (x ~1240) leaves the whole screen visible.
 */
window.LAB = function (K, opt) {
  const gsap = window.gsap, tl = K.tl, DUR = opt.duration, G0 = opt.g0 || 0;
  const INK = '#121016', S = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const hash = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const books = (x0, y0, n, seed) => { let x = x0, out = ''; for (let i = 0; i < n; i++) { const w = 18 + Math.floor(hash(seed + i) * 16), h = 70 + Math.floor(hash(seed + i * 3) * 40);
    const c = ['#c9544b', '#e0a43a', '#4f7fa8', '#6b9a5b', '#8a6bb0', '#d8d2c2'][Math.floor(hash(seed + i * 7) * 6)];
    out += `<rect x="${x}" y="${y0 - h}" width="${w}" height="${h}" fill="${c}" ${S} stroke-width="3"/><line x1="${x + 4}" y1="${y0 - h + 14}" x2="${x + w - 4}" y2="${y0 - h + 14}" stroke="${INK}" stroke-width="2"/>`; x += w + 3; }
    return out; };
  const paper = (x, y, r) => `<path d="M${x - r},${y} l${r * .4},${-r * .7} l${r * .7},${r * .1} l${r * .5},${-r * .4} l${r * .3},${r * .9} l${-r * .5},${r * .6} l${-r * .9},${-r * .1} z" fill="#ece6d6" ${S} stroke-width="3"/>`;

  const svg = `
<svg id="labsvg" viewBox="0 0 1920 1080" width="1920" height="1080" style="position:absolute;inset:0">
  <defs>
    <linearGradient id="lbWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4757"/><stop offset="1" stop-color="#465568"/></linearGradient>
    <linearGradient id="lbScr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f4a48"/><stop offset="1" stop-color="#082628"/></linearGradient>
    <radialGradient id="lbCone" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#fff4c8" stop-opacity=".55"/><stop offset="1" stop-color="#fff4c8" stop-opacity="0"/></radialGradient>
    <radialGradient id="lbGoo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7dff9a"/><stop offset="1" stop-color="#2fb35a"/></radialGradient>
    <clipPath id="lbScrClip"><rect x="175" y="175" width="690" height="440" rx="6"/></clipPath>
  </defs>
  <g id="lbAll">
  <!-- room -->
  <rect x="0" y="0" width="1920" height="800" fill="url(#lbWall)"/>
  ${[240, 480, 720, 960, 1200, 1440, 1680].map(x => `<line x1="${x}" y1="60" x2="${x}" y2="800" stroke="#33404f" stroke-width="3"/>`).join('')}
  <rect x="0" y="560" width="1920" height="12" fill="#33404f"/>
  <rect x="0" y="800" width="1920" height="280" fill="#2a3340"/>
  <rect x="0" y="800" width="1920" height="10" fill="#222a35"/>
  ${[880, 980].map(y => `<line x1="0" y1="${y}" x2="1920" y2="${y}" stroke="#252e3a" stroke-width="3"/>`).join('')}
  <!-- ceiling pipes + hanging cables -->
  <rect x="0" y="0" width="1920" height="60" fill="#2b3542"/>
  <rect x="0" y="22" width="1920" height="18" fill="#6c7a8c" ${S} stroke-width="3"/>
  ${[300, 760, 1240, 1680].map(x => `<rect x="${x}" y="16" width="26" height="30" rx="4" fill="#8794a6" ${S} stroke-width="3"/>`).join('')}
  <path d="M1380 40 C1380 120 1460 110 1450 190" fill="none" stroke="${INK}" stroke-width="9"/><path d="M1380 40 C1380 120 1460 110 1450 190" fill="none" stroke="#c9544b" stroke-width="4"/>
  <path d="M1500 40 C1510 90 1560 100 1540 150" fill="none" stroke="${INK}" stroke-width="9"/><path d="M1500 40 C1510 90 1560 100 1540 150" fill="none" stroke="#e0a43a" stroke-width="4"/>
  <g id="lbSpark1" opacity="0" transform="translate(1450,196)"><path d="M-16,-4 L-4,-2 L-8,-16 L4,-4 L10,-13 L8,0 L17,5 L4,4 L6,15 L-2,4 L-10,10 L-6,0 Z" fill="#ffd36a" ${S} stroke-width="2.5"/></g>
  <!-- lamp -->
  <line x1="960" y1="40" x2="960" y2="78" stroke="${INK}" stroke-width="5"/>
  <path d="M912 78 H1008 L1028 112 H892 Z" fill="#6b9a5b" ${S}/>
  <path id="lbCone" d="M896 112 H1024 L1190 800 H730 Z" fill="url(#lbCone)" opacity=".5"/>
  <!-- clock with hands that can't decide -->
  <g transform="translate(1110,120)"><circle r="52" fill="#ece6d6" ${S} stroke-width="5"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => `<line x1="0" y1="-44" x2="0" y2="-38" stroke="${INK}" stroke-width="3" transform="rotate(${i * 30})"/>`).join('')}
    <line id="lbHrs" x1="0" y1="0" x2="0" y2="-24" stroke="${INK}" stroke-width="6"/><line id="lbMin" x1="0" y1="0" x2="0" y2="-38" stroke="#c9544b" stroke-width="4"/><circle r="5" fill="${INK}"/>
    <path d="M18 -48 L10 -20 L24 -8" fill="none" stroke="${INK}" stroke-width="2.5"/></g>
  <!-- holo-screen on a tripod -->
  <path d="M520 640 L520 760 M520 760 L400 900 M520 760 L640 900 M520 760 L520 880" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
  <path d="M520 640 L520 760 M520 760 L400 900 M520 760 L640 900 M520 760 L520 880" stroke="#5e6b7c" stroke-width="9" stroke-linecap="round"/>
  <rect x="150" y="150" width="740" height="490" rx="16" fill="#1b2330" ${S} stroke-width="5"/>
  <rect x="175" y="175" width="690" height="440" rx="6" fill="url(#lbScr)"/>
  <g clip-path="url(#lbScrClip)" opacity=".18">${Array.from({ length: 12 }, (_, i) => `<line x1="${175 + i * 60}" y1="175" x2="${175 + i * 60}" y2="615" stroke="#4fe3cf" stroke-width="2"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<line x1="175" y1="${175 + i * 60}" x2="865" y2="${175 + i * 60}" stroke="#4fe3cf" stroke-width="2"/>`).join('')}</g>
  <g id="lbStatic" clip-path="url(#lbScrClip)">${Array.from({ length: 22 }, (_, i) => `<rect class="st" x="175" y="${175 + i * 20}" width="690" height="20" fill="#7fe8da" opacity="0"/>`).join('')}
    <text id="lbNoSig" x="520" y="405" text-anchor="middle" font-family="Geist Mono" font-size="34" letter-spacing="6" fill="#7fe8da" opacity=".85">NO SIGNAL (AGAIN)</text></g>
  <path d="M865 190 L800 260 L815 300 L760 360 M800 260 L740 250" fill="none" stroke="#dff" stroke-width="3" opacity=".75"/>
  <rect x="150" y="130" width="110" height="36" fill="#e8dfb8" opacity=".92" transform="rotate(-12 205 148)" ${S} stroke-width="2.5"/>
  <circle cx="860" cy="625" r="7" fill="#ff5a5a" id="lbLed"/>
  <!-- shelves of junk -->
  <rect x="1180" y="226" width="580" height="16" fill="#6b5240" ${S}/><rect x="1180" y="420" width="580" height="16" fill="#6b5240" ${S}/>
  <rect x="1196" y="242" width="12" height="40" fill="#4e3b2e" ${S} stroke-width="3"/><rect x="1732" y="242" width="12" height="40" fill="#4e3b2e" ${S} stroke-width="3"/>
  ${books(1200, 226, 7, 3)}
  <g><rect x="1420" y="150" width="54" height="76" rx="12" fill="#c8fff0" opacity=".35" ${S}/><rect x="1424" y="186" width="46" height="36" rx="8" fill="#ff7eb6"/><rect x="1420" y="150" width="54" height="76" rx="12" fill="none" ${S}/><rect x="1428" y="138" width="38" height="14" fill="#8794a6" ${S} stroke-width="3"/></g>
  <g><rect x="1490" y="166" width="46" height="60" rx="10" fill="#c8fff0" opacity=".35" ${S}/><rect id="lbJar" x="1494" y="190" width="38" height="32" rx="7" fill="#7dff9a"/><rect x="1490" y="166" width="46" height="60" rx="10" fill="none" ${S}/></g>
  <g transform="translate(1610,170)"><rect x="-44" y="-40" width="88" height="80" rx="16" fill="#9aa3ae" ${S}/><circle cx="-18" cy="-6" r="10" fill="#ece6d6" ${S} stroke-width="3"/><path d="M10 -14 l16 16 M26 -14 l-16 16" stroke="${INK}" stroke-width="5"/><path d="M-20 22 h40" stroke="${INK}" stroke-width="4"/><path d="M30 -40 l8 -20 l6 8" fill="none" stroke="${INK}" stroke-width="3"/></g>
  ${books(1205, 420, 5, 11)}
  <g transform="translate(1440,370)"><rect x="-70" y="-50" width="140" height="100" fill="#c49a6c" ${S}/><path d="M-70 -50 L-50 -70 H90 L70 -50" fill="#d9b285" ${S}/><text x="0" y="8" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="20" fill="${INK}">TIME STUFF</text><text x="0" y="32" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="14" fill="#c9544b">FRAGILE-ISH</text></g>
  <g transform="translate(1640,380)"><path d="M-26 40 L-20 -10 H20 L26 40 Z" fill="#e0a43a" ${S}/><path d="M-20 -10 Q-34 -30 -22 -40 M20 -10 Q34 -30 22 -40" fill="none" stroke="${INK}" stroke-width="4"/><text x="0" y="22" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="16" fill="${INK}">2nd</text></g>
  <!-- sticky notes + scrambled calendar -->
  <g transform="translate(75,480) rotate(-5) scale(.95)"><rect x="-58" y="-50" width="116" height="100" fill="#ffe76a" ${S} stroke-width="3"/><text x="0" y="-14" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="17" fill="${INK}">DON'T TOUCH</text><text x="0" y="10" text-anchor="middle" font-family="DM Sans" font-weight="700" font-size="17" fill="${INK}">THE CUBE</text><text x="0" y="34" text-anchor="middle" font-family="DM Sans" font-size="13" fill="#c9544b">(again)</text></g>
  <g transform="translate(76,310) rotate(4)"><rect x="-44" y="-46" width="88" height="92" fill="#ece6d6" ${S} stroke-width="3"/><rect x="-44" y="-46" width="88" height="24" fill="#c9544b" ${S} stroke-width="3"/><text id="lbYear" x="0" y="20" text-anchor="middle" font-family="Geist Mono" font-weight="700" font-size="24" fill="${INK}">20██</text></g>
  <!-- desk, monitors, mould -->
  <rect x="1250" y="690" width="600" height="26" fill="#6b5240" ${S}/>
  <rect x="1280" y="716" width="20" height="190" fill="#4e3b2e" ${S}/><rect x="1800" y="716" width="20" height="190" fill="#4e3b2e" ${S}/>
  <rect x="1330" y="545" width="210" height="140" rx="8" fill="#1b2330" ${S}/><rect id="lbMon1" x="1342" y="557" width="186" height="116" fill="#123d55"/>
  ${Array.from({ length: 5 }, (_, i) => `<rect class="code1" x="1354" y="${570 + i * 20}" width="${60 + (i * 47) % 100}" height="8" rx="4" fill="#7fe8da" opacity=".8"/>`).join('')}
  <rect x="1425" y="685" width="20" height="8" fill="${INK}"/>
  <rect x="1570" y="520" width="200" height="160" rx="8" fill="#1b2330" ${S}/><rect id="lbMon2" x="1582" y="532" width="176" height="136" fill="#2a1b3a"/>
  <text id="lbErr" x="1670" y="612" text-anchor="middle" font-family="Geist Mono" font-weight="700" font-size="22" fill="#ff7eb6">ERR_TIME</text>
  <rect x="1660" y="680" width="20" height="12" fill="${INK}"/>
  <g transform="translate(1800,660)"><path d="M-22 -26 H22 V24 Q22 30 16 30 H-16 Q-22 30 -22 24 Z" fill="#ece6d6" ${S}/><path d="M22 -14 Q38 -14 38 2 Q38 16 22 16" fill="none" stroke="${INK}" stroke-width="5"/><ellipse cx="0" cy="-26" rx="22" ry="7" fill="#6b9a5b" ${S} stroke-width="3"/><circle id="lbBub" cx="-6" cy="-34" r="7" fill="#9be08a" ${S} stroke-width="2.5"/></g>
  <rect x="1280" y="660" width="40" height="30" fill="#ece6d6" ${S} stroke-width="3" transform="rotate(-8 1300 675)"/>
  <!-- floor mess -->
  <path d="M640 900 C760 860 900 980 1080 920 S 1240 860 1300 890" fill="none" stroke="${INK}" stroke-width="12"/><path d="M640 900 C760 860 900 980 1080 920 S 1240 860 1300 890" fill="none" stroke="#4f7fa8" stroke-width="6"/>
  <ellipse id="lbGooP" cx="760" cy="872" rx="92" ry="17" fill="url(#lbGoo)" ${S} stroke-width="3" opacity=".9"/>
  ${paper(300, 900, 24)}${paper(1500, 905, 22)}${paper(1860, 1010, 22)}${paper(70, 1020, 20)}
  <g transform="translate(120,930) rotate(80)"><rect x="-50" y="-12" width="100" height="24" rx="8" fill="#c9544b" ${S}/><path d="M-36 12 L-46 70 M36 12 L46 70 M0 12 V70" stroke="${INK}" stroke-width="8"/></g>
  <!-- smoke from the mess (rises from the shelf box) -->
  ${Array.from({ length: 5 }, (_, i) => `<circle class="lbSm" r="8" fill="#a9a7b0" stroke="#6d6a76" stroke-width="1.5" opacity="0"/>`).join('')}
  <rect id="lbDark" x="0" y="0" width="1920" height="1080" fill="#05070c" opacity="0"/>
  </g>
  <g id="lbGlitch" opacity="0">${Array.from({ length: 6 }, (_, i) => `<rect class="gb" x="0" y="${i * 180}" width="1920" height="${14 + (i * 7) % 26}" fill="${i % 2 ? '#2EE6C8' : '#FF4D9D'}" opacity=".35"/>`).join('')}</g>
</svg>`;
  const wrap = document.createElement('div'); wrap.id = 'lab'; wrap.style.cssText = 'position:absolute;inset:0;z-index:5';
  wrap.innerHTML = svg; K.$('#stage').appendChild(wrap);
  const screen = document.createElement('div'); screen.id = 'labScreen';
  screen.style.cssText = 'position:absolute;left:175px;top:175px;width:690px;height:440px;overflow:hidden;border-radius:6px;z-index:6';
  K.$('#stage').appendChild(screen);
  const $ = id => document.getElementById(id), $$ = s => Array.from(document.querySelectorAll(s));
  const E = { cone: $('lbCone'), hrs: $('lbHrs'), min: $('lbMin'), spark: $('lbSpark1'), led: $('lbLed'), jar: $('lbJar'), bub: $('lbBub'), goo: $('lbGooP'),
    mon1: $('lbMon1'), mon2: $('lbMon2'), err: $('lbErr'), year: $('lbYear'), st: $$('#lbStatic .st'), nosig: $('lbNoSig'), sm: $$('.lbSm'), glitch: $('lbGlitch'), gb: $$('#lbGlitch .gb'), all: $('lbAll'), dark: $('lbDark') };

  const events = { on: [], off: [], glitch: [] };
  const lastBefore = (list, t) => list.filter(a => a <= t).reduce((m, a) => Math.max(m, a), -1);
  const G = '0123456789█▓▒', Hh = '█▓▒░#?';
  function update(t) {
    const g = G0 + t;
    // lamp: mostly on, stutters every few seconds
    const k = Math.floor(g * 9), stut = hash(Math.floor(g / 3.7)) > 0.55 && (g % 3.7) < 0.5;
    E.cone.setAttribute('opacity', (stut ? (hash(k) > 0.5 ? 0.05 : 0.45) : 0.5).toFixed(2));
    // clock: hands spin, stall, reverse
    E.min.setAttribute('transform', `rotate(${(g * 47 + 90 * Math.sin(g * 0.7)) % 360})`); E.hrs.setAttribute('transform', `rotate(${(-g * 9) % 360})`);
    // ceiling cable sparks now and then
    const sp = (g % 5.3) < 0.16 && hash(Math.floor(g / 5.3)) > 0.3; E.spark.setAttribute('opacity', sp ? (hash(k) > 0.4 ? 1 : 0.3) : 0);
    E.led.setAttribute('opacity', (g % 1.2) < 0.6 ? 1 : 0.2);
    E.jar.setAttribute('opacity', (0.75 + 0.25 * Math.sin(g * 2.3)).toFixed(2));
    E.goo.setAttribute('opacity', (0.8 + 0.12 * Math.sin(g * 1.7)).toFixed(2));
    const bp = (g % 2.4) / 2.4; E.bub.setAttribute('r', (3 + 7 * bp).toFixed(1)); E.bub.setAttribute('opacity', bp < 0.9 ? 1 : 0);
    // monitors: code scroll + an error that glitches
    E.mon1.setAttribute('fill', hash(Math.floor(g * 6)) > 0.93 ? '#e8fffb' : '#123d55');
    E.err.setAttribute('opacity', (g % 1.6) < 1.1 ? 1 : 0); E.err.setAttribute('x', (1670 + (hash(Math.floor(g * 12)) > 0.8 ? 6 : 0)).toString());
    E.mon2.setAttribute('fill', hash(Math.floor(g * 5) + 7) > 0.9 ? '#ff4d9d' : '#2a1b3a');
    E.year.textContent = '2' + G[Math.floor(hash(Math.floor(g * 4)) * G.length)] + G[Math.floor(hash(Math.floor(g * 4) + 1) * G.length)] + Hh[Math.floor(hash(Math.floor(g * 4) + 2) * Hh.length)];
    // smoke from the "TIME STUFF" box
    E.sm.forEach((s, i) => { const per = 4, p = (((g + i * per / 5) % per) + per) % per / per;
      s.setAttribute('cx', (1460 + 14 * Math.sin(p * 5 + i)).toFixed(1)); s.setAttribute('cy', (310 - 160 * p).toFixed(1)); s.setAttribute('r', (5 + 16 * p).toFixed(1));
      s.setAttribute('opacity', (0.45 * Math.sin(Math.PI * p)).toFixed(3)); });
    // holo-screen: idle static unless switched on
    const lon = lastBefore(events.on, t), loff = lastBefore(events.off, t), live = lon > loff;
    const fade = live ? Math.max(0, 1 - (t - lon) / 0.4) : 1;
    E.st.forEach((r, i) => r.setAttribute('opacity', (fade * (hash(i * 31 + Math.floor(g * 14)) * 0.22)).toFixed(3)));
    E.nosig.setAttribute('opacity', (fade * ((g % 2) < 1.4 ? 0.85 : 0.35)).toFixed(2));
    // ambient micro-glitch every ~11 s, plus scheduled big ones
    const lg = lastBefore(events.glitch, t), big = lg >= 0 && t - lg < 0.5;
    const amb = (g % 11) < 0.12 && hash(Math.floor(g / 11)) > 0.35;
    if (big || amb) { const j = hash(Math.floor(g * 30)); E.glitch.setAttribute('opacity', big ? 1 : 0.6);
      E.gb.forEach((b, i) => b.setAttribute('y', (hash(i + Math.floor(g * 25)) * 1080).toFixed(0)));
      E.all.setAttribute('transform', `translate(${((j - 0.5) * (big ? 22 : 8)).toFixed(1)},0)`); }
    else { E.glitch.setAttribute('opacity', 0); E.all.setAttribute('transform', 'translate(0,0)'); }
  }
  tl.to({ p: 0 }, { p: 1, duration: DUR, ease: 'none', onUpdate() { update(this.time()); } }, 0); update(0);

  const L = {
    screen: screen,
    on(at) { events.on.push(at); return L; },
    off(at) { events.off.push(at); return L; },
    glitch(at) { events.glitch.push(at); return L; },
    /** Darken the lab (0..1), e.g. under a chapter title card. */
    dim(at, to, d) { tl.to('#lbDark', { opacity: to, duration: d || 0.5, ease: 'power2.inOut' }, at); return L; },
    hide(at, d) { tl.to(['#lab', '#labScreen'], { opacity: 0, duration: d || 0.5, ease: 'power2.inOut' }, at); return L; },
    show(at, d) { tl.to(['#lab', '#labScreen'], { opacity: 1, duration: d || 0.5, ease: 'power2.inOut' }, at); return L; }
  };
  return L;
};

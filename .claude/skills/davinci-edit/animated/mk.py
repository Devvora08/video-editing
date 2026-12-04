"""Wrap a chapter's page.html into a full HyperFrames project: shared look + lib, the video's images,
voice, subtitles, SFX and the navbar labels.

  python mk.py edited_videos/<video> <n>      -> <video>/_work/build/chN/index.html

Each build/chN/ holds page.html (<style> + markup + <script> using FW), sfx.json ([[t, file, vol], ...]),
and subs.json / voice.wav from plan.py. Per-video images live in build/img/ (avatar.png, screenshots, thumbnails).
"""
import json, os, shutil, subprocess, sys
KIT = os.path.dirname(os.path.abspath(__file__))
V = os.path.abspath(sys.argv[1]); B = os.path.join(V, '_work', 'build'); n = int(sys.argv[2]); d = os.path.join(B, f'ch{n}')
chs = json.load(open(os.path.join(B, 'chapters.json'))); ch = next(c for c in chs if c['n'] == n)
for sub in ('fonts', 'vendor', 'sfx'):
    shutil.copytree(os.path.join(KIT, 'shared', sub), os.path.join(d, sub), dirs_exist_ok=True)
if os.path.isdir(os.path.join(B, 'img')): shutil.copytree(os.path.join(B, 'img'), os.path.join(d, 'img'), dirs_exist_ok=True)
for f in ('lib.css', 'lib.js'): shutil.copy(os.path.join(KIT, 'shared', f), os.path.join(d, f))
THEME = os.path.exists(os.path.join(B, 'theme.css'))   # optional per-video look, layered over lib.css
if THEME: shutil.copy(os.path.join(B, 'theme.css'), os.path.join(d, 'theme.css'))
THEMEJS = os.path.exists(os.path.join(B, 'theme.js'))  # optional per-video helpers (scene builders), loaded after lib.js
if THEMEJS: shutil.copy(os.path.join(B, 'theme.js'), os.path.join(d, 'theme.js'))
LABJS = os.path.exists(os.path.join(B, 'lab.js'))       # optional home set (zeroday/lab.js)
if LABJS: shutil.copy(os.path.join(B, 'lab.js'), os.path.join(d, 'lab.js'))
SETSJS = os.path.exists(os.path.join(B, 'sets.js'))     # optional cut-away sets + people (zeroday/sets.js)
if SETSJS: shutil.copy(os.path.join(B, 'sets.js'), os.path.join(d, 'sets.js'))
FLOWJS = os.path.exists(os.path.join(B, 'flow.js'))     # optional shots + camera + transitions (zeroday/flow.js)
if FLOWJS: shutil.copy(os.path.join(B, 'flow.js'), os.path.join(d, 'flow.js'))
import re
BEATS = json.load(open(os.path.join(d, 'beats.json'))) if os.path.exists(os.path.join(d, 'beats.json')) else None   # [{s, e, stage}] per script beat
open(os.path.join(d, 'hyperframes.json'), 'w').write('{"paths":{"blocks":"compositions","components":"compositions/components","assets":"assets"},"media":{"autoProxy":true}}')
page = open(os.path.join(d, 'page.html'), encoding='utf-8').read()
style, rest = page.split('</style>', 1); style = style.split('<style>', 1)[1]
markup, script = rest.split('<script>', 1); script = script.rsplit('</script>', 1)[0]
subs = json.load(open(os.path.join(d, 'subs.json'), encoding='utf-8'))
sfx = json.load(open(os.path.join(d, 'sfx.json'))) if os.path.exists(os.path.join(d, 'sfx.json')) else []
# beat-relative sounds written in the page itself: const SFX = [[beat, offset_s, "file.mp3", vol], ...];  (beat -1 = absolute time)
msfx = re.search(r'const SFX = (\[[\s\S]*?\]);', script)
if msfx:
    for b, off, f, v in json.loads(msfx.group(1)):   # off: seconds after the beat starts, or "w7" / "w7+0.2" = the beat's 8th word
        if isinstance(off, str) and off.startswith('w:'):   # "w:token", "w:token#2" (3rd match), "w:token+0.2": a word by its text (beats.json txt)
            mw = re.fullmatch(r'w:([^#+]+?)(?:#(\d+))?([+-][\d.]+)?', off); norm = lambda x: re.sub(r'[^a-z0-9$]', '', x.lower())
            hits = [i for i, x in enumerate(BEATS[b]['txt']) if norm(x).startswith(norm(mw.group(1)))]
            if len(hits) <= int(mw.group(2) or 0): sys.exit(f'SFX: "{mw.group(1)}" not in beat {b}')
            t = BEATS[b]['words'][hits[int(mw.group(2) or 0)]] + float(mw.group(3) or 0)
        elif isinstance(off, str):
            mw = re.fullmatch(r'w(\d+)([+-][\d.]+)?', off); ws = BEATS[b]['words']
            t = ws[min(int(mw.group(1)), len(ws) - 1)] + float(mw.group(2) or 0)
        else: t = (BEATS[b]['s'] if b >= 0 else 0) + off
        sfx.append([round(max(0, t), 3), f, v])
# Sound budget (creator, 2026-12-04: "subtle, only at the right time, sprinkled"): no glitch sounds at all; one sound at most
# every SFX_GAP s; crowd reactions / stings at least SFX_BIG_GAP s apart; quiet volumes. Earliest sound in a window wins,
# so put the sound that matters first. Dropped sounds are printed: move them, don't raise the limits.
BIG = ('crowd-', 'sting-', 'bass-drop', 'drumroll', 'heartbeat', 'tension-', 'record-scratch', 'impact-bass')
GAP, BIG_GAP = float(os.environ.get('SFX_GAP', 4)), float(os.environ.get('SFX_BIG_GAP', 20))
kept, last, last_big, dropped = [], -99.0, -99.0, []
for t, f, v in sorted(sfx):
    big = f.startswith(BIG)
    if f.startswith('glitch') or t - last < GAP or (big and t - last_big < BIG_GAP): dropped.append(f'{t:.1f}s {f}'); continue
    kept.append([t, f, min(v, 0.45 if big else 0.35)]); last = t
    if big: last_big = t
if dropped: print(f'ch{n}: sound budget dropped {len(dropped)}: ' + ', '.join(dropped))
sfx = kept
nav =[c['nav'] for c in sorted(chs, key=lambda c: c['n']) if c['n'] >= 1]
dur = ch['dur']; cache = {}
DOOM = 'DOOM(' in script   # Dr. Doom rig: art, doom.js and a mouth envelope from this chapter's voice
doom_tags = ''
if DOOM:
    os.makedirs(os.path.join(d, 'doom'), exist_ok=True)
    for f in ('body.png', 'head.png', 'armC.png', 'armG.png', 'handG.png', 'cuff.png', 'legL.png', 'legR.png'): shutil.copy(os.path.join(KIT, 'shared', 'doom', f), os.path.join(d, 'doom', f))
    shutil.copy(os.path.join(KIT, 'shared', 'doom.js'), os.path.join(d, 'doom.js'))
    sys.path.insert(0, os.path.join(KIT, 'shared', 'doom')); from mouth import envelope; from visemes import visemes
    mf = os.path.join(d, 'moods.json'); moods = json.load(open(mf)) if os.path.exists(mf) else []   # beats.py: the script's v3 emotion tags, timed
    env = envelope(os.path.join(d, "voice.wav"))
    wf = os.path.join(d, 'words.json')   # mouth shapes from the words (visemes.py); falls back to loudness-only shapes without words
    vis = visemes(json.load(open(wf, encoding='utf-8')), len(env), 30, env) if os.path.exists(wf) else ''
    doom_tags = f'<script>window.DOOM_MOUTH = {json.dumps(env, separators=(",", ":"))}; window.DOOM_VIS = {json.dumps(vis)}; window.DOOM_MOODS = {json.dumps(moods)};</script>\n<script src="doom.js"></script>'
LONG_SFX = ('crowd-', 'sting-', 'tension-', 'drumroll', 'heartbeat', 'clock-', 'thunder', 'wave-', 'jet-', 'pingpong', 'toilet', 'coffee', 'bass-drop')
def sdur(f): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', os.path.join(d, 'sfx', f)]).decode())
aud = [f'<audio id="vo" src="voice.wav" data-start="0" data-duration="{dur:.3f}" data-track-index="10" data-volume="1"></audio>']
for i, (t, f, v) in enumerate(sorted(sfx)):   # every sound on its own track; long ones capped
    L = cache.setdefault(f, sdur(f))   # crowd reactions and stings need their tails; other sounds stay short
    L = min(L, 1.6 if 'riser' in f else 5.0 if f.startswith(LONG_SFX) else 2.2, dur - t)
    aud.append(f'<audio id="sfx-{i}" src="sfx/{f}" data-start="{t:.3f}" data-duration="{L:.3f}" data-track-index="{40 + i}" data-volume="{v:.3f}"></audio>')
html = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<link rel="stylesheet" href="lib.css" />
{'<link rel="stylesheet" href="theme.css" />' if THEME else ''}
<style>{style}</style>
</head><body>
<div id="stage" data-composition-id="ch{n}" data-start="0" data-duration="{dur:.3f}" data-fps="30" data-width="1920" data-height="1080">
{markup}
{chr(10).join(aud)}
<script src="vendor/gsap.min.js"></script>
<script>window.NAV = {json.dumps(nav, ensure_ascii=False)};</script>
<script src="lib.js"></script>
{doom_tags}
{'<script src="lab.js"></script>' if LABJS else ''}
{'<script src="sets.js"></script>' if SETSJS else ''}{'<script src="flow.js"></script>' if FLOWJS else ''}
{'<script src="theme.js"></script>' if THEMEJS else ''}
<script>
(function () {{
const SUBS = {json.dumps(subs, ensure_ascii=False)};
const BEATS = {json.dumps(BEATS)};
const G0 = {ch.get('g0', 0)};   // this chapter's start in the whole video (for drift/idle that must not jump at joins)
const WORDS = {json.dumps(json.load(open(os.path.join(d, 'words.json'), encoding='utf-8')), ensure_ascii=False)};
const AT = (ph, n, lead) => {{ const q = ph.toLowerCase().split(' '), cl = s => s.toLowerCase().replace(/[^a-z0-9']/g, ''); let k = 0;   // start of the n-th time a phrase is said, minus a lead
  for (let i = 0; i + q.length <= WORDS.length; i++) if (q.every((w, j) => cl(WORDS[i + j].t) === cl(w)) && ++k === (n || 1)) return Math.max(0, WORDS[i].s - (lead === undefined ? 0.15 : lead));
  throw new Error('phrase not said: ' + ph); }};
const DUR = {dur:.3f};
{script}
}})();
window.__timelines = window.__timelines || {{}};
</script>
</div></body></html>
'''
open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(html)
print(f'ch{n}: {dur:.2f}s, {len(sfx)} sfx, {len(subs)} subs' + (' + Dr. Doom rig' if DOOM else ''))

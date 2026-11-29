"""Beat timings per chapter, from plan.py's words and the script: build/chN/beats.json = [{s, e, stage, words}],
plus build/chN/moods.json = [[t, "[tag]"], ...]: every ElevenLabs v3 emotion tag in the script ([angry], [laughs]...) timed
to the word it sits before; mk.py hands them to the rig, which turns them into face / body / visor moods.

  python beats.py edited_videos/<video>      (after zeroday_voice.py, transcribe, align_script.py, plan.py)

Each script beat owns a run of words; s is its first word's start and e its last word's end, in chapter time
(title-card lead included), so pages animate on BEATS[i].s and mk.py places beat-relative SFX.
"""
import json, os, re, sys
TAG = re.compile(r'\[([^\]]*)\]')
def clean(line): return TAG.sub(' ', line).split()
V = os.path.abspath(sys.argv[1]); B = os.path.join(V, '_work', 'build')
script = json.load(open(os.path.join(B, 'script_final.json'), encoding='utf-8'))
for n, c in enumerate(script['chapters']):
    words = json.load(open(os.path.join(B, f'ch{n}', 'words.json'), encoding='utf-8'))
    need = sum(len(clean(b['line'])) for b in c['beats'])
    if len(words) != need: sys.exit(f'ch{n}: {len(words)} timed words but the script has {need}; check the alignment')
    out, moods, k = [], [], 0
    for b in c['beats']:
        m = len(clean(b['line'])); ws = words[k:k + m]; k += m
        out.append({'s': ws[0]['s'], 'e': ws[-1]['e'], 'stage': b['stage'], 'words': [w['s'] for w in ws], 'txt': [w['t'] for w in ws]})
        for t in TAG.finditer(b['line']):
            if t.group(1).strip().upper().startswith('CHECK'): continue
            wi = min(len(clean(b['line'][:t.start()])), m - 1)
            moods.append([round(max(0, ws[wi]['s'] - 0.12), 3), '[' + t.group(1).strip() + ']'])
    json.dump(out, open(os.path.join(B, f'ch{n}', 'beats.json'), 'w'))
    json.dump(moods, open(os.path.join(B, f'ch{n}', 'moods.json'), 'w'))
    print(f'ch{n}: {len(out)} beats, {out[0]["s"]:.2f}s to {out[-1]["e"]:.2f}s')

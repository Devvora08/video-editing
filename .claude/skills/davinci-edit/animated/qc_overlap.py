"""Overlap QC for built chapters: no label, card, chip, stamp or info card may sit on a subject or on Zeroday's face.

  python qc_overlap.py edited_videos/<video> 0 1 2 ...     (after mk.py; before render)

Finds puppeteer-core in the npx cache and HyperFrames' headless Chrome on D:, seeks each chapter page every 0.25 s and
prints the clashes as time ranges. Fix each by moving the label (Z.callout picks a free side automatically), giving it
a shorter lifetime, or Z.info(..., {side: 'right'}). Exit code 1 if anything overlaps.
"""
import glob, json, os, subprocess, sys
KIT = os.path.dirname(os.path.abspath(__file__))
pup = sorted(glob.glob(r'D:/devtools/npm-cache/_npx/*/node_modules/puppeteer-core'))
chrome = sorted(glob.glob(r'D:/devtools/hyperframes-cache/chrome/chrome-headless-shell/*/*/chrome-headless-shell.exe'))
if not pup or not chrome: sys.exit('qc_overlap: puppeteer-core or headless chrome not found (run a hyperframes snapshot once)')
V = os.path.abspath(sys.argv[1]); bad = 0
for n in sys.argv[2:]:
    page = os.path.join(V, '_work', 'build', f'ch{n}', 'index.html')
    r = subprocess.run(['node', os.path.join(KIT, 'qc_overlap.js'), pup[-1], chrome[-1], page, '0.25'], capture_output=True, text=True)
    lines = [json.loads(l) for l in r.stdout.splitlines() if l.strip().startswith('{')]
    if r.returncode == 0: print(f'ch{n}: no overlaps'); continue
    bad += 1
    if not lines: print(f'ch{n}: qc failed to run:', (r.stderr or r.stdout)[-800:])
    for l in lines:
        if 'from' in l: print(f"ch{n}: {l['from']:.2f}-{l['to']:.2f}s  {l['callout']}  covers  {l['subject']}  ({int(l['overlap'] * 100)}%)")
        else: print(f'ch{n}:', l)
sys.exit(1 if bad else 0)

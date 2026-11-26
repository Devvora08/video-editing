"""Words + timings -> Dr. Zeroday mouth shapes: one viseme letter per video frame.

  python visemes.py <words.json> <n_frames> [fps]        prints the string
  from visemes import visemes; visemes(words, n_frames, fps=30, env=None)

words.json is the chapter's [{t, s, e}] (script spelling, Parakeet timing). Each word is spelled out into
sounds with small English letter rules (no dictionary, no download), the sounds become mouth shapes, and the
shapes share out the word's time (vowels get twice a consonant's share). Then:
  - shapes start 2 frames early (the mouth moves before you hear the sound)
  - no shape is held for less than 2 frames (they flicker otherwise)
  - short gaps between words keep the mouth moving; longer ones close it (X)
  - a breath ('P', slightly open + a small lift in doom.js) before a line that follows a pause of 0.45 s+
  - if `env` (the loudness envelope from mouth.py) is given, open shapes close where the voice is silent

Letters: X rest, A M/B/P, B teeth together (most consonants, "ee"), C open (eh, ae, i), D wide (ah),
E rounded (oh, er, r), F puckered (oo, w), G F/V, H L, P breath. doom.js draws them.
"""
import json, re, sys

DIGRAPHS = [  # longest first; (letters, shapes)
    ('tion', 'BEB'), ('sion', 'BEB'), ('ough', 'E'), ('augh', 'D'), ('igh', 'DB'), ('eigh', 'CB'),
    ('th', 'B'), ('sh', 'E'), ('ch', 'E'), ('ph', 'G'), ('wh', 'F'), ('qu', 'BF'), ('ck', 'B'), ('ng', 'B'), ('gh', ''),
    ('ee', 'B'), ('ea', 'B'), ('ie', 'B'), ('ey', 'CB'), ('ay', 'CB'), ('ai', 'CB'), ('oo', 'F'), ('ou', 'DF'), ('ow', 'DF'),
    ('oi', 'EB'), ('oy', 'EB'), ('au', 'D'), ('aw', 'D'), ('ew', 'BF'), ('ue', 'F'), ('oa', 'E'), ('oe', 'E'),
    ('ar', 'DE'), ('er', 'E'), ('ir', 'E'), ('ur', 'E'), ('or', 'E'), ('al', 'DH'), ('ll', 'H'),
    ('mm', 'A'), ('bb', 'A'), ('pp', 'A'), ('ff', 'G'), ('ss', 'B'), ('tt', 'B'), ('dd', 'B'), ('nn', 'B'), ('rr', 'E'),
]
SINGLE = {'a': 'C', 'e': 'C', 'i': 'C', 'o': 'E', 'u': 'C', 'y': 'B',
          'm': 'A', 'b': 'A', 'p': 'A', 'f': 'G', 'v': 'G', 'w': 'F', 'r': 'E', 'l': 'H', 'j': 'E', 'h': ''}
VOWELS = set('CDEFH')
SPOKEN = {'0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine',
          '%': 'percent', '&': 'and', '$': 'dollar', '+': 'plus'}


EXCEPT = {'you': 'BF', 'your': 'BE', "you're": 'BE', 'four': 'GE', 'to': 'BF', 'do': 'BF', 'two': 'BF', 'who': 'F', 'the': 'BC',
          'a': 'C', 'i': 'DB', "i'm": 'DBA', 'of': 'CG', 'one': 'FCB', 'are': 'DE', 'was': 'FCB', 'what': 'FCB', 'people': 'ABAH',
          'ai': 'CBDB', 'gpt': 'BBABB', 'okay': 'EBCB', 'ok': 'EBCB', 'said': 'BCB', 'says': 'BCB', 'have': 'CG', 'love': 'HCG',
          'there': 'BCE', 'their': 'BCE', 'they': 'BCB', 'through': 'BEF', 'though': 'BE', 'would': 'FB', 'could': 'BFB', 'should': 'EFB'}


def word_shapes(word):
    w = word.lower()
    k = re.sub(r"[^a-z']", '', w).strip("'")
    if k in EXCEPT: return list(EXCEPT[k])
    w = ''.join(SPOKEN.get(c, c) + (' ' if c in SPOKEN else '') for c in w)
    w = re.sub(r"[^a-z ]", '', w).replace(' ', '')
    if not w: return ['B', 'C']
    if len(w) > 3 and w.endswith('e') and w[-2] not in 'aeiouyl': w = w[:-1]   # silent final e
    out, i = [], 0
    while i < len(w):
        for dg, sh in DIGRAPHS:
            if w.startswith(dg, i): out += list(sh); i += len(dg); break
        else:
            c = w[i]
            if c == 'a' and i + 1 < len(w) and w[i + 1] in 'lr' : out.append('D')
            elif c == 'o' and i + 1 == len(w): out.append('F')          # "go", "no", "to"-ish endings round off
            elif c == 'u' and i > 0 and w[i - 1] in 'jy': out.append('F')
            else:
                sh = SINGLE.get(c, 'B')
                if sh: out.append(sh)
            i += 1
    shapes = [s for k, s in enumerate(out) if k == 0 or s != out[k - 1]]
    return shapes or ['B']


def visemes(words, n, fps=30, env=None, lead=2):
    fr = ['X'] * n
    prev_end = -9.0
    for wi, w in enumerate(words):
        s, e = float(w['s']), float(w.get('e') or float(w['s']) + 0.3)
        if e <= s: e = s + 0.12
        gap = s - prev_end
        if wi == 0 or gap > 0.45:                                        # breath before a line
            for f in range(max(0, int((s - 0.3) * fps)), max(0, int((s - 0.08) * fps))):
                if 0 <= f < n and fr[f] == 'X': fr[f] = 'P'
        elif 0 < gap < 0.12:                                             # run-on: hold the last shape across the tiny gap
            a, b = int(prev_end * fps), int(s * fps)
            last = fr[a - 1] if 0 < a <= n else 'X'
            for f in range(max(0, a), min(n, b)): fr[f] = last
        shapes = word_shapes(str(w['t']))
        weights = [2 if x in VOWELS else 1 for x in shapes]; tot = sum(weights); t = s
        for x, wt in zip(shapes, weights):
            d = (e - s) * wt / tot
            for f in range(int(t * fps), int((t + d) * fps + 0.5)):
                if 0 <= f < n: fr[f] = x
            t += d
        # a word ending on a vowel closes gently: last frame of the word drops to B unless followed straight on
        prev_end = e
    if env:
        for f in range(min(n, len(env))):
            if fr[f] in VOWELS and env[f] < 0.03: fr[f] = 'B'
    fr = fr[lead:] + ['X'] * lead                                          # anticipation
    # no shape shorter than 2 frames: merge singles into the previous shape
    for f in range(1, n - 1):
        if fr[f] != fr[f - 1] and fr[f] != fr[f + 1] and fr[f] not in 'AP': fr[f] = fr[f - 1]
    return ''.join(fr)


if __name__ == '__main__':
    W = json.load(open(sys.argv[1], encoding='utf-8'))
    print(visemes(W, int(sys.argv[2]), int(sys.argv[3]) if len(sys.argv) > 3 else 30))

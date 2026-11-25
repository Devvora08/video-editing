"""Give the exact script words the timings Parakeet heard, so subtitles are spelled like the script.

  python align_script.py edited_videos/<video>
    reads  _work/transcripts/raw.json            (Parakeet words of voice-clean.wav)
           _work/transcripts/script_words.json   (lines per chapter, from zeroday_voice.py)
           _work/build/voice_segs.json           (chapter spans in voice-clean.wav)
    writes _work/transcripts/aligned.json        ([{text, start, end}], script spelling, Parakeet timing)

Each chapter is matched on its own span. Matching is on normalised tokens; where the two disagree
(numbers spelled out, "Zero-day" vs "Zeroday", "G P T four" vs "GPT-4") the script words share out the
time of the heard words in that stretch, by length.
"""
import difflib, json, os, re, sys
V = os.path.abspath(sys.argv[1]); W = os.path.join(V, '_work')
heard = json.load(open(os.path.join(W, 'transcripts', 'raw.json'), encoding='utf-8'))
heard = heard['words'] if isinstance(heard, dict) and 'words' in heard else heard
heard = [{'text': str(w['text']), 'start': float(w['start']), 'end': float(w['end'])} for w in heard if str(w.get('text', '')).strip()]
lines = json.load(open(os.path.join(W, 'transcripts', 'script_words.json'), encoding='utf-8'))
segs = json.load(open(os.path.join(W, 'build', 'voice_segs.json')))
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())

out, misses = [], 0
for (a, b), chlines in zip(segs, lines):
    S = [w for ln in chlines for w in ln.split()]
    H = [w for w in heard if a - 0.05 <= w['start'] <= b]
    sm = difflib.SequenceMatcher(a=[norm(w) for w in S], b=[norm(w['text']) for w in H], autojunk=False)
    res = [None] * len(S)
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == 'equal':
            for k in range(i2 - i1): res[i1 + k] = (H[j1 + k]['start'], H[j1 + k]['end'])
        elif op == 'replace':
            t0, t1 = H[j1]['start'], H[j2 - 1]['end']; L = sum(len(w) + 1 for w in S[i1:i2]); t = t0
            for k in range(i1, i2):
                d = (t1 - t0) * (len(S[k]) + 1) / L; res[k] = (t, t + d); t += d
            misses += i2 - i1
    for k in range(len(S)):                       # script words Parakeet didn't hear: squeeze in after the previous word
        if res[k] is None:
            prev = res[k - 1][1] if k and res[k - 1] else a
            nxt = next((res[j][0] for j in range(k + 1, len(S)) if res[j]), prev + 0.25)
            res[k] = (prev, max(prev + 0.05, min(nxt, prev + 0.3))); misses += 1
    # keep every word inside its chapter span (Parakeet can start a word a few ms before the cut point)
    out += [{'text': w, 'start': round(min(max(s, a), b - 0.1), 3), 'end': round(min(max(e, a + 0.05), b), 3)} for w, (s, e) in zip(S, res)]
json.dump(out, open(os.path.join(W, 'transcripts', 'aligned.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(f'{len(out)} script words aligned; {misses} placed by interpolation (spelling differences or unheard)')

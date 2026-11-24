"""Voice -> Dr. Doom mouth envelope: one openness value (0..1) per video frame.

  python mouth.py <voice.wav> [fps]          prints the JSON list
  from mouth import envelope; envelope(path, 30)

Loudness per frame in dB, mapped between the voice's own floor and peak, with a fast attack and a
short release so the jaw snaps open on syllables and falls shut in pauses. doom.js turns it into
four cartoon mouth shapes.
"""
import subprocess, sys, json
import numpy as np


def envelope(path, fps=30, sr=16000):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'])
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    hop = sr / fps; n = int(len(x) / hop) + 1; win = int(hop * 1.5)
    db = np.full(n, -90.0)
    for i in range(n):
        a = int(i * hop - (win - hop) / 2); seg = x[max(0, a):max(0, a) + win]
        if len(seg): db[i] = 20 * np.log10(np.sqrt(np.mean(seg * seg)) + 1e-9)
    voiced = db[db > -60]
    if not len(voiced): return [0.0] * n
    floor = np.percentile(voiced, 25) + 4; peak = np.percentile(voiced, 97)
    v = np.clip((db - floor) / max(peak - floor, 6), 0, 1) ** 0.8
    out, cur = [], 0.0
    for t in v:                      # attack instantly, release ~60 % per frame
        cur = t if t > cur else cur * 0.4 + t * 0.6
        out.append(round(float(cur), 2))
    return out


if __name__ == '__main__':
    print(json.dumps(envelope(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 30)))

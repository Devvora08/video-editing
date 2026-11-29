"""Script -> Dr. Zeroday's full voiceover (ElevenLabs v3 + the "transmission" treatment), at natural speed.

  python zeroday_voice.py edited_videos/<video>            (reads <video>/_work/build/script_final.json)
  python zeroday_voice.py edited_videos/<video> --dry-run  (prints characters / credits, generates nothing)

script_final.json = {"chapters": [{"title", "beats": [{"stage", "line", "visual"}]}]} (the tracker's shape).
Writes:
  _work/media/audio/tts/<hash>.mp3      one per chunk, cached: re-runs only pay for changed text
  _work/media/audio/voice-raw.wav       all chapters, 1.2 s apart, no effect
  _work/media/audio/voice-clean.wav     the same with the transmission treatment (what plan.py cuts)
  _work/build/voice_segs.json           [[start, end], ...] per chapter, in voice-clean.wav seconds
  _work/transcripts/script_words.json   display words per chapter, for align_script.py

Speed is never changed: no atempo, no speed settings. The length is whatever his natural read is.
The key comes from ELEVENLABS_API_KEY, or the Windows user environment when the shell didn't inherit it.
"""
import hashlib, json, os, re, subprocess, sys, urllib.request, urllib.error

VOICE_ID = 'fCmqN9EEOTqbAwGQjcWH'; MODEL = 'eleven_v3'; CHUNK = 1500
V = os.path.abspath(sys.argv[1]); DRY = '--dry-run' in sys.argv
W = os.path.join(V, '_work'); A = os.path.join(W, 'media', 'audio'); T = os.path.join(A, 'tts')
for p in (A, T, os.path.join(W, 'transcripts')): os.makedirs(p, exist_ok=True)
script = json.load(open(os.path.join(W, 'build', 'script_final.json'), encoding='utf-8'))

# pronunciation for the voice only (subtitles keep the script's spelling)
SAY = [(r'\bDr\. Zeroday\b', 'Doctor Zero-day'), (r'\bZeroday\b', 'Zero-day'), (r'\bGPT-4\b', 'G P T four'), (r'\bGPT-5\b', 'G P T five'),
       (r'\bMMLU\b', 'M M L U'), (r'\bSWE-bench\b', 'S W E bench'), (r'\bLMArena\b', 'L M Arena'), (r'\bAI\b', 'A I')]
# a few v3 delivery cues, keyed by the start of a line (bracketed tags are performed, not read). From Ep 3 the script
# itself carries emotion tags inline, e.g. "[angry] They knew." (the tracker writes them); they pass straight through.
TAGS = {"Last week's smartest model ever?": '[sarcastic]', 'Right. Introductions.': '[sighs]', 'Humans are suckers': '[sighs]',
        'I know. Radical.': '[sarcastic]', "Here's the grim part.": '[serious]', 'Now. The warning.': '[serious]'}

def say(line):
    s = line
    for a, b in SAY + [tuple(x) for x in script.get('say', [])]: s = re.sub(a, b, s)   # script_final.json 'say': per-episode fixes
    for k, tag in TAGS.items():
        if line.startswith(k): s = tag + ' ' + s
    return s

def key():
    k = os.environ.get('ELEVENLABS_API_KEY', '').strip()
    if not k and os.name == 'nt':
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as h: k = winreg.QueryValueEx(h, 'ELEVENLABS_API_KEY')[0].strip()
    if not k: sys.exit('ELEVENLABS_API_KEY is not set')
    return k

def tts(text, out):
    body = json.dumps({'text': text, 'model_id': MODEL}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}?output_format=mp3_44100_128', data=body,
                                 headers={'xi-api-key': key(), 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    try: data = urllib.request.urlopen(req, timeout=300).read()
    except urllib.error.HTTPError as e: sys.exit(f'ElevenLabs refused ({e.code}): {e.read()[:300]!r}')
    open(out, 'wb').write(data)

def dur(f): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())

# chunk each chapter at beat boundaries
plan, chars, fresh = [], 0, 0
for c in script['chapters']:
    chunks, cur = [], []
    for b in c['beats']:
        t = say(b['line'].strip())
        if cur and len('\n\n'.join(cur + [t])) > CHUNK: chunks.append('\n\n'.join(cur)); cur = []
        cur.append(t)
    if cur: chunks.append('\n\n'.join(cur))
    files = []
    for ch in chunks:
        h = hashlib.sha1((VOICE_ID + MODEL + ch).encode()).hexdigest()[:16]; f = os.path.join(T, h + '.mp3')
        chars += len(ch); fresh += 0 if os.path.exists(f) else len(ch); files.append((ch, f))
    plan.append(files)
print(f'{sum(len(p) for p in plan)} chunks, {chars:,} characters, {fresh:,} not cached yet (about {fresh:,} credits)')
if DRY: sys.exit(0)

for files in plan:
    for text, f in files:
        if not os.path.exists(f): print('  generating', os.path.basename(f), len(text), 'chars'); tts(text, f)

# chapters: chunks 0.35 s apart; chapters 1.2 s apart
GAP_CHUNK, GAP_CH = 0.35, 1.2
inputs, labels, segs, t = [], [], [], 0.0
def sil(d):
    inputs.extend(['-f', 'lavfi', '-t', f'{d:.3f}', '-i', 'anullsrc=r=44100:cl=mono']); labels.append(f'[{len(labels)}:a]')
for ci, files in enumerate(plan):
    if ci: sil(GAP_CH); t += GAP_CH
    a = t
    for k, (_, f) in enumerate(files):
        if k: sil(GAP_CHUNK); t += GAP_CHUNK
        inputs.extend(['-i', f]); labels.append(f'[{len(labels)}:a]'); t += dur(f)
    segs.append([round(max(0, a - 0.15), 3), round(t + 0.15, 3)])
raw = os.path.join(A, 'voice-raw.wav')
fc = ''.join(f'{l}aresample=44100,aformat=channel_layouts=mono[x{i}];' for i, l in enumerate(labels)) + ''.join(f'[x{i}]' for i in range(len(labels))) + f'concat=n={len(labels)}:v=0:a=1[o]'
subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', fc, '-map', '[o]', '-ar', '44100', raw], check=True)

# the transmission treatment (approved on the cold-open test): thin radio layer, light static, short echo
clean = os.path.join(A, 'voice-clean.wav')
fx = ('[0:a]asplit=2[d][w];[w]highpass=f=350,lowpass=f=3400,acrusher=bits=10:mix=0.25,volume=0.55[r];'
      'anoisesrc=color=pink:amplitude=0.004:sample_rate=44100,highpass=f=1500[n];'
      '[d][r]amix=inputs=2:weights=1 0.7:normalize=0[v];[v][n]amix=inputs=2:duration=first:normalize=0,'
      'aecho=0.8:0.6:28:0.12,loudnorm=I=-16:TP=-1.5[o]')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-filter_complex', fx, '-map', '[o]', '-ar', '48000', '-ac', '1', clean], check=True)
json.dump(segs, open(os.path.join(W, 'build', 'voice_segs.json'), 'w'))
TAGRX = re.compile(r'\[[^\]]*\]')   # v3 emotion tags are performed, not spoken: keep them out of subtitles and alignment
json.dump([[' '.join(TAGRX.sub(' ', b['line']).split()) for b in c['beats']] for c in script['chapters']], open(os.path.join(W, 'transcripts', 'script_words.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print('voice-clean.wav %.1f s (%d:%02d); chapter spans:' % (dur(clean), dur(clean) // 60, dur(clean) % 60), segs)

"""Generate the Zeroday SFX library with ElevenLabs Sound Effects (one time; files are reused every episode).

  python sfx_gen.py --list               # names, seconds, total
  python sfx_gen.py --only crowd-gasp    # generate one (cost probe)
  python sfx_gen.py                      # generate every missing file

Writes shared/sfx/<name>.mp3 (trimmed of leading/trailing silence, peak -1 dBFS; beds loop-faded) and
shared/sfx/LIBRARY.md (what each sound is + suggested page volume). Skips files that already exist, so it
never pays twice. Key from ELEVENLABS_API_KEY or the Windows user environment (same as zeroday_voice.py).
"""
import json, os, subprocess, sys, tempfile, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'shared', 'sfx'); RAW = os.environ.get('SFX_RAW', 'D:/devtools/tmp/sfx_raw')

# name: (seconds, suggested page volume, prompt).  amb-* = loopable beds for assemble.py's amb.json.
LIB = {
 # audience / crowd reactions (the "people in the room" the episodes were missing)
 'crowd-gasp':        (2.5, .6, 'A theatre audience of about two hundred people gasps loudly in shock at the same moment, then falls silent. Dry, close, no music.'),
 'crowd-gasp-small':  (1.5, .55, 'A small studio audience of about thirty people gives a short surprised gasp. No music.'),
 'crowd-ooh':         (2.0, .55, 'A studio audience goes "ooooh" together, impressed and teasing. No music.'),
 'crowd-aww':         (2.5, .55, 'A studio audience says a warm, sympathetic "awww" together, touched by something sweet. No music.'),
 'crowd-laugh':       (3.5, .6, 'A sitcom studio audience bursts into big genuine laughter, then it trails off. No music.'),
 'crowd-laugh-light': (2.0, .5, 'A studio audience gives a short light chuckle together. No music.'),
 'crowd-applause':    (4.0, .55, 'A large theatre audience applauds warmly, swelling then fading. No music.'),
 'crowd-cheer':       (4.0, .55, 'An excited arena crowd cheers and whoops in celebration, swelling then fading. No music.'),
 'crowd-boo':         (3.0, .5, 'An angry crowd of traders boos and jeers loudly, then it fades. No music.'),
 'crowd-groan':       (2.0, .5, 'A studio audience groans in disappointment together, "ughhh". No music.'),
 'crowd-wince':       (1.5, .5, 'A studio audience winces together, a sharp sympathetic "oof" as if watching someone get hurt. No music.'),
 'crowd-whoa':        (2.0, .55, 'A crowd of people says "whoa!" together in amazement. No music.'),
 'crowd-murmur':      (4.0, .4, 'An audience murmurs and whispers nervously after hearing something shocking. No music.'),
 # dramatic stings
 'sting-dun':         (2.0, .55, 'A single dramatic orchestral "dun" hit with low brass and timpani, ominous, cartoon documentary style, with a short tail.'),
 'sting-boom':        (3.0, .55, 'A deep cinematic boom impact with a long sub-bass tail, trailer style.'),
 'sting-triumph':     (3.0, .5, 'A short triumphant orchestral brass fanfare hit, victorious, ends cleanly.'),
 'sting-sly':         (1.5, .5, 'A short sly comedic pizzicato string sting, mischievous, ends cleanly.'),
 'sting-wonder':      (4.0, .45, 'A gentle shimmering magical pad with soft bells rising, sense of wonder and discovery.'),
 'sting-sad-piano':   (3.0, .45, 'A single soft melancholic piano note with a long reverb tail.'),
 'bass-drop':         (2.5, .6, 'A heavy sub-bass drop impact followed by sudden silence, tense, dramatic.'),
 'tension-drone':     (5.0, .4, 'A low tense suspense drone with a faint high string, building slightly, documentary style.'),
 'drumroll':          (3.0, .5, 'A snare drumroll building in intensity, ending on a cymbal crash.'),
 'heartbeat':         (3.0, .55, 'A slow heavy human heartbeat, deep and close, three or four beats.'),
 'record-scratch':    (1.0, .6, 'A vinyl record scratch, the classic comedic stop sound.'),
 'clock-tick-fast':   (3.0, .45, 'A ticking clock that gets faster and faster, tense.'),
 'gavel':             (1.0, .55, 'Two firm wooden courtroom gavel knocks on a sound block, with a natural courtroom echo tail.'),
 'stamp-thud':        (0.8, .55, 'A heavy rubber office stamp slammed down on paper on a wooden desk.'),
 # foley for the Jensen episode (and reusable)
 'cash-register':     (1.5, .5, 'An old mechanical cash register "ka-ching" with the drawer opening.'),
 'mop-squeak':        (1.5, .45, 'A wet mop squeaking and sloshing across a tiled bathroom floor.'),
 'bucket-clank':      (1.0, .45, 'A metal mop bucket clanking down on a tiled floor with water sloshing.'),
 'coin-drops':        (2.0, .45, 'Five gold coins dropped one by one into a glass jar.'),
 'page-turn':         (1.0, .45, 'A single book page being turned, crisp paper.'),
 'paper-tear':        (1.2, .5, 'A postcard being torn in half slowly.'),
 'diner-bell':        (1.2, .45, 'A small restaurant kitchen order bell, "ding ding".'),
 'coffee-pour':       (2.5, .4, 'Hot coffee poured from a glass carafe into a ceramic diner mug.'),
 'dish-clatter':      (2.0, .4, 'Plates and cutlery clattering in a busy restaurant kitchen.'),
 'pingpong-rally':    (3.0, .45, 'A fast table tennis rally, ball bouncing on the table and paddles, in a gym.'),
 'toilet-flush':      (3.0, .5, 'An old toilet flushing, comedic, clear.'),
 'camera-shutter':    (0.8, .45, 'A vintage film camera shutter click with a winder.'),
 'crickets':          (3.0, .45, 'Awkward silence crickets chirping, comedic.'),
 'confetti-cannon':   (1.5, .5, 'A party confetti cannon pop with paper raining down.'),
 'jet-wind-down':     (3.0, .45, 'A jet airliner engine winding down after landing, heard from inside the terminal.'),
 'thunder':           (3.0, .5, 'A close loud thunder crack rolling away.'),
 'wave-crash':        (3.0, .5, 'A huge ocean wave crashing over rocks at night.'),
 # loopable ambience beds (mixed by assemble.py from build/amb.json, quiet, under the voice)
 'amb-diner':         (12, .12, 'Ambience of a quiet American diner at night: distant cutlery, soft chatter, a coffee machine, fridge hum. Steady, no music.'),
 'amb-rain':          (12, .12, 'Steady rain on a window and roof at night, gentle, no thunder.'),
 'amb-airport':       (12, .12, 'Ambience of an airport arrivals hall at night: distant announcements without words, footsteps, rolling suitcases. Steady.'),
 'amb-arena':         (12, .12, 'Ambience of a huge arena before a keynote: big crowd murmur, echo, excitement. Steady, no music.'),
 'amb-city-night':    (12, .1, 'Ambience of a big city at night from an office window: distant traffic, a far train. Steady.'),
 'amb-office-90s':    (12, .1, 'Ambience of a 1990s tech office at night: computer fans, CRT whine, a keyboard far away, air conditioning. Steady.'),
 'amb-countryside':   (12, .12, 'Rural Kentucky countryside at dusk: crickets, light wind, a distant bird. Steady.'),
 'amb-gym':           (12, .1, 'Ambience of a school gym: echoing distant voices, sneaker squeaks far away. Steady, no music.'),
 'amb-trading-floor': (12, .12, 'Ambience of a busy trading floor: many phones ringing, shouting voices without clear words, tense. Steady.'),
}

def key():
    k = os.environ.get('ELEVENLABS_API_KEY', '').strip()
    if not k and os.name == 'nt':
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as h: k = winreg.QueryValueEx(h, 'ELEVENLABS_API_KEY')[0].strip()
    if not k: sys.exit('ELEVENLABS_API_KEY is not set')
    return k

def gen(name):
    sec, vol, prompt = LIB[name]
    body = {'text': prompt, 'duration_seconds': sec, 'prompt_influence': 0.6}
    if name.startswith('amb-'): body['loop'] = True
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',
        data=json.dumps(body).encode(), headers={'xi-api-key': key(), 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    try: r = urllib.request.urlopen(req, timeout=180)
    except urllib.error.HTTPError as e: sys.exit(f'{name}: ElevenLabs refused ({e.code}): {e.read()[:300]!r}')
    data = r.read(); cost = r.headers.get('character-cost') or r.headers.get('x-character-count') or '?'
    raw = os.path.join(tempfile.gettempdir(), f'sfx_{name}.mp3'); open(raw, 'wb').write(data)
    out = os.path.join(OUT, f'{name}.mp3')
    if name.startswith('amb-'):   # keep the loop intact, just level it
        af = 'loudnorm=I=-24:TP=-3:LRA=7'
    else:                          # trim silence at both ends, then peak to about -1 dBFS
        af = ('silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-60dB,areverse,'
              'loudnorm=I=-16:TP=-1:LRA=11')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', af, '-ar', '44100', '-b:a', '160k', out], check=True)
    keep = os.path.join(RAW, f'{name}.mp3'); os.makedirs(RAW, exist_ok=True); import shutil; shutil.move(raw, keep)   # re-process free later
    return cost

def write_index():
    rows = [f'| `{n}.mp3` | {s}s | {v} | {p} |' for n, (s, v, p) in LIB.items()]
    open(os.path.join(OUT, 'LIBRARY.md'), 'w', encoding='utf-8').write(
        '# SFX library\n\nGenerated by `animated/sfx_gen.py` (ElevenLabs Sound Effects). Vol = suggested page volume.\n'
        '`amb-*` are loopable beds for `build/amb.json` (assemble.py), never page SFX.\n\n'
        '| File | Length | Vol | What it is |\n|---|---|---|---|\n' + '\n'.join(rows) + '\n')

if __name__ == '__main__':
    a = sys.argv[1:]
    if '--list' in a:
        for n, (s, v, p) in LIB.items(): print(f'{n:20s} {s:5}s  vol {v}')
        print(len(LIB), 'sounds,', sum(s for s, _, _ in LIB.values()), 's total'); sys.exit()
    names = [a[a.index('--only') + 1]] if '--only' in a else list(LIB)
    for n in names:
        if os.path.exists(os.path.join(OUT, f'{n}.mp3')): print(n, 'exists, skipped'); continue
        print(n, 'cost', gen(n), flush=True)
    write_index()

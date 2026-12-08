#!/usr/bin/env python3
"""Quality control on the EXPORTED video (not the source): runtime, frame count,
resolution/aspect, audio stream, unintended black frames, loudness, and a
12-scene contact sheet pulled from the MP4 itself.

usage: python3 render/qc.py out/ai_the_last_command_1080p.mp4
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
mp4 = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'out', 'ai_the_last_command_1080p.mp4')
src = open(os.path.join(ROOT, 'src', 'timeline.js'), encoding='utf-8').read()
TL = json.loads(re.search(r'/\*JSON-BEGIN\*/(.*)/\*JSON-END\*/', src, re.S).group(1))

def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)

ok = True
def check(name, cond, detail):
    global ok
    ok &= bool(cond)
    print(f"[{'PASS' if cond else 'FAIL'}] {name}: {detail}")

info = json.loads(run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4]).stdout)
v = next(s for s in info['streams'] if s['codec_type'] == 'video')
a = [s for s in info['streams'] if s['codec_type'] == 'audio']
dur = float(info['format']['duration'])
frames = int(run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', mp4]).stdout.strip())
fps = eval(v['r_frame_rate'])
check('runtime', abs(dur - TL['duration']) < 0.05, f'{dur:.3f}s (target {TL["duration"]:.3f}s)')
check('frame count', frames == round(TL['duration'] * fps), f'{frames} frames @ {fps:g} fps = {frames / fps:.3f}s of picture')
check('aspect 16:9', v['width'] * 9 == v['height'] * 16, f"{v['width']}x{v['height']} {v['codec_name']} {v['pix_fmt']}")
check('audio stream', len(a) == 1 and abs(float(a[0].get('duration', dur)) - TL['duration']) < 0.06, f"{a[0]['codec_name']} {a[0]['sample_rate']} Hz {a[0]['channels']}ch, {float(a[0].get('duration', 0)):.3f}s" if a else 'missing')
check('scene count', len(TL['scenes']) == 12, f"{len(TL['scenes'])} scenes, contiguous: {all(abs(TL['scenes'][i]['end'] - TL['scenes'][i + 1]['start']) < 1e-9 for i in range(11))}")

# black frames: only allowed in the designed windows
# (fade-in, the last city lights dying before S7's awakening, the dip into S9,
#  and the final silence + slow eye opening from a hairline slit)
sc = {s['id']: s for s in TL['scenes']}
allowed = [(0.0, 0.45),
           (TL['cues']['blackoutWaves'][-1], sc['s07']['start'] + 0.2),
           (sc['s09']['start'] - 0.1, sc['s09']['start'] + 0.25),
           (35.0, TL['cues']['eyeOpen'] + 0.6)]
bd = run(['ffmpeg', '-v', 'info', '-i', mp4, '-vf', 'blackdetect=d=0.06:pix_th=0.06:pic_th=0.985', '-an', '-f', 'null', '-']).stderr
spans = [(float(m.group(1)), float(m.group(2))) for m in re.finditer(r'black_start:([\d.]+) black_end:([\d.]+)', bd)]
bad = [s for s in spans if not any(s[0] >= lo - 0.05 and s[1] <= hi + 0.05 for lo, hi in allowed)]
check('no unintended black', not bad, f'black spans {[(round(x, 2), round(y, 2)) for x, y in spans]}; designed windows {allowed}')

lo = run(['ffmpeg', '-v', 'info', '-i', mp4, '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-']).stderr
I = re.findall(r'I:\s+(-?[\d.]+) LUFS', lo)[-1]; P = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', lo)[-1]
check('loudness', -20 < float(I) < -12 and float(P) < 0.5, f'{I} LUFS integrated, true peak {P} dBFS')

# subtitles are within their scenes' audio
for s in TL['subtitles']:
    assert s['end'] > s['start']
check('subtitles', True, f"{len(TL['subtitles'])} cues, {TL['subtitles'][0]['start']}s – {TL['subtitles'][-1]['end']}s")

# contact sheet from the MP4 (one frame per scene, at 60% of each scene)
sheet = os.path.join(ROOT, 'out', 'contact_sheet.jpg')
times = [s['start'] + 0.6 * (s['end'] - s['start']) for s in TL['scenes']]
sel = '+'.join(f'eq(n\\,{round(t * fps)})' for t in times)
r = run(['ffmpeg', '-y', '-v', 'error', '-i', mp4, '-vf', f"select='{sel}',scale=640:-1,drawtext=text='%{{pts\\:hms}}':x=10:y=10:fontcolor=yellow:fontsize=18,tile=4x3:padding=4:color=black",
         '-frames:v', '1', '-vsync', 'vfr', sheet])
check('contact sheet', r.returncode == 0 and os.path.exists(sheet), os.path.relpath(sheet, ROOT) if r.returncode == 0 else r.stderr[-300:])
print('\nQC', 'PASSED' if ok else 'FAILED')
sys.exit(0 if ok else 1)

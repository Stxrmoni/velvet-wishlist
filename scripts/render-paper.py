#!/usr/bin/env python3
"""Draw the watercolour and hand-drawn backgrounds into public/scenes/*.webp.

Needs `node`, `firefox` and `geckodriver`. Usage: python3 scripts/render-paper.py [watercolor|sketchbook ...] [--out DIR]
(--out writes PNGs for a quick look instead of overwriting the app's pictures.)
"""
import base64, json, os, subprocess, sys, time, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'scenes')
args = sys.argv[1:]
png_dir = None
if '--out' in args:
    i = args.index('--out'); png_dir = args[i + 1]; del args[i:i + 2]; os.makedirs(png_dir, exist_ok=True)
kinds = args or ['watercolor', 'sketchbook']
SIZES = {'l': (1500, 930), 'p': (900, 1500)}

# Snap Firefox can only open a profile inside the home folder.
PROFILE = os.path.join(HERE, '..', '.vtest-prof2')
os.makedirs(PROFILE, exist_ok=True)
svgs = {}
for k in kinds:
    for t, (w, h) in SIZES.items():
        code = f"import {{ {k} }} from '{HERE}/paper-art.mjs'; process.stdout.write({k}({w},{h}))"
        svgs[(k, t)] = subprocess.run(['node', '--input-type=module', '-e', code], capture_output=True, text=True, check=True).stdout

PORT = 4466
G = f'http://127.0.0.1:{PORT}'
def call(m, p, b=None):
    r = urllib.request.Request(G + p, data=json.dumps(b if b is not None else {}).encode() if m == 'POST' else None, method=m, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(r, timeout=240) as x:
        return json.loads(x.read()).get('value')

gk = None
try:
    call('GET', '/status')  # a geckodriver from an earlier run is still there (a snap Firefox can't be stopped from here)
except Exception:
    gk = subprocess.Popen(['geckodriver', '--port', str(PORT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(3)
sid = None
try:
    v = call('POST', '/session', {'capabilities': {'alwaysMatch': {'browserName': 'firefox', 'moz:firefoxOptions': {'args': ['-headless', '--no-remote', '-profile', PROFILE]}}}})
    sid = v['sessionId']; S = '/session/' + sid
    call('POST', S + '/timeouts', {'script': 240000})
    for (k, t), svg in svgs.items():
        w, h = SIZES[t]
        fmt, q = ('image/png', 1) if png_dir else ('image/webp', 0.82)
        data = call('POST', S + '/execute/async', {'script': """
          const [svg,w,h,fmt,q,done]=arguments;
          const img=new Image();
          img.onload=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);done(c.toDataURL(fmt,q));};
          img.onerror=()=>done('ERR');
          img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
        """, 'args': [svg, w, h, fmt, q]})
        if not data or data == 'ERR': sys.exit(f'render failed: {k}-{t}')
        raw = base64.b64decode(data.split(',', 1)[1])
        path = os.path.join(png_dir, f'{k}-{t}.png') if png_dir else os.path.join(OUT, f'{k}-{t}.webp')
        open(path, 'wb').write(raw)
        print(path, len(raw) // 1024, 'KB')
finally:
    if sid:
        try: call('DELETE', '/session/' + sid)
        except Exception: pass
    try:
        gk and gk.terminate()
    except Exception:
        pass

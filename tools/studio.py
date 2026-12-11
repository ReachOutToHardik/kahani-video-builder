"""Reel Studio: a small web page on your own PC (http://127.0.0.1:8765) for the reel factory.
Generate scripts -> pick one -> drop in the ElevenLabs mp3 -> GitHub Actions makes the video.
It only talks to GitHub through git in this folder (your normal git sign-in); no keys are stored here.
Run:  python tools/studio.py     (or double-click "Reel Studio.bat")"""
import base64, json, os, re, secrets, subprocess, sys, threading, time, urllib.error, urllib.request, webbrowser
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, parse_qs

ROOT = Path(__file__).resolve().parent.parent
PORT = int(os.environ.get('STUDIO_PORT', '8765'))
def _token():
    """The page gets this; other sites can't call the API without it. Kept in .studio_token (not in git) so an
    open page keeps working when the studio restarts itself after an update."""
    if os.environ.get('STUDIO_TOKEN'):
        return os.environ['STUDIO_TOKEN']
    f = ROOT / '.studio_token'
    try:
        t = f.read_text().strip()
        if re.fullmatch(r'[0-9a-f]{32}', t):
            return t
    except OSError:
        pass
    t = secrets.token_hex(16)
    f.write_text(t)
    return t


TOKEN = _token()
LOCK = threading.Lock()
_last_pull = [0.0, '']
NAME_RE = re.compile(r'^[a-z0-9][a-z0-9-]{1,60}$')
KINDS = {'moral', 'horror', 'raja', 'teaching'}
MODELS = {'claude-opus-5-5', 'claude-sonnet-5-5'}


def git(*args, check=False):
    r = subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if check and r.returncode:
        raise RuntimeError(f"git {' '.join(args)}: {r.stderr.strip() or r.stdout.strip()}")
    return r


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def video_url(name):
    """GitHub's short-lived download link for a finished reel's MP4 (the repo is private). Uses the GitHub sign-in
    git already has on this PC (git credential fill); nothing is stored or shown."""
    st = read_json(ROOT / 'status' / f'{name}.json', {}) or {}
    tag = (st.get('video') or '').split('/releases/tag/')[-1] if st.get('state') == 'done' else ''
    repo = remote_url().replace('https://github.com/', '')
    if not tag or not repo:
        return None
    cred = subprocess.run(['git', 'credential', 'fill'], input='protocol=https\nhost=github.com\n\n', cwd=ROOT,
                          capture_output=True, text=True, timeout=60).stdout
    tok = dict(l.split('=', 1) for l in cred.splitlines() if '=' in l).get('password', '')
    if not tok:
        return None
    H = {'Authorization': f'Bearer {tok}', 'User-Agent': 'reel-studio', 'X-GitHub-Api-Version': '2022-11-28'}
    rel = json.load(urllib.request.urlopen(urllib.request.Request(
        f'https://api.github.com/repos/{repo}/releases/tags/{tag}', headers={**H, 'Accept': 'application/vnd.github+json'}), timeout=30))
    asset = next((a for a in rel.get('assets', []) if a['name'].endswith('.mp4')), None)
    if not asset:
        return None
    try:
        urllib.request.build_opener(_NoRedirect).open(urllib.request.Request(
            f"https://api.github.com/repos/{repo}/releases/assets/{asset['id']}", headers={**H, 'Accept': 'application/octet-stream'}), timeout=30)
    except urllib.error.HTTPError as e:
        if e.code in (301, 302, 303, 307):
            return e.headers.get('Location')
        raise
    return None


def remote_url():
    u = git('remote', 'get-url', 'origin').stdout.strip()
    m = re.match(r'(?:https://github\.com/|git@github\.com:)(.+?)(?:\.git)?$', u)
    return f'https://github.com/{m.group(1)}' if m else ''


def pull(force=False):
    with LOCK:
        if not force and time.time() - _last_pull[0] < 8:
            return _last_pull[1]
        _last_pull[0] = time.time()
        if not git('remote', 'get-url', 'origin').stdout.strip():
            _last_pull[1] = 'no GitHub remote yet'
            return _last_pull[1]
        r = git('pull', '-q', '--rebase', '--autostash', 'origin', 'main')
        _last_pull[1] = '' if r.returncode == 0 else (r.stderr.strip()[:300] or 'pull failed')
        return _last_pull[1]


def mark(name, state, note):
    (ROOT / 'status').mkdir(exist_ok=True)
    (ROOT / 'status' / f'{name}.json').write_text(json.dumps({'id': name, 'state': state, 'video': '', 'note': note, 'run': '',
                                                             'updated': int(time.time())}, ensure_ascii=False), encoding='utf-8')
    return f'status/{name}.json'


def commit_push(paths, msg):
    with LOCK:
        git('add', '--', *paths, check=True)
        c = git('commit', '-q', '-m', msg)
        if c.returncode and 'nothing to commit' not in (c.stdout + c.stderr):
            raise RuntimeError(c.stderr.strip() or c.stdout.strip())
        err = ''
        for i in range(5):
            p = git('pull', '-q', '--rebase', '--autostash', 'origin', 'main')
            s = git('push', '-q', 'origin', 'HEAD:main')
            if s.returncode == 0:
                return
            err = (s.stderr or p.stderr).strip()
            time.sleep(2 + i * 2)
        raise RuntimeError('push failed: ' + err[:400])


def read_json(p, default=None):
    try:
        return json.loads(Path(p).read_text(encoding='utf-8'))
    except Exception:
        return default


def state(force=False):
    err = pull(force)
    st = {p.stem: read_json(p, {}) for p in (ROOT / 'status').glob('*.json') if p.stem != 'marks'}
    for k, v in st.items():
        lg = ROOT / 'status' / f'{k}.log'
        if v.get('state') == 'failed' and lg.exists():
            v['log'] = lg.read_text(encoding='utf-8', errors='replace')[-2500:]
    reqs = []
    for d in sorted([p for p in (ROOT / 'requests').glob('*') if p.is_dir()], reverse=True)[:30]:
        req = read_json(d / 'request.json', {})
        scripts = (read_json(d / 'scripts.json', {}) or {}).get('scripts', [])
        reqs.append({'id': d.name, **req, 'scripts': scripts, 'status': st.get(d.name, {})})
    reels = []
    for d in sorted([p for p in (ROOT / 'inbox').glob('*') if p.is_dir()], key=lambda p: p.stat().st_mtime, reverse=True):
        if d.name.startswith('_'):
            continue
        brief = (d / 'brief.md').read_text(encoding='utf-8') if (d / 'brief.md').exists() else ''
        title = re.search(r'^title:\s*(.+)$', brief, re.M)
        has_take = any(d.glob('*.mp3')) or any(d.glob('*.wav')) or any(d.glob('*.m4a'))
        pv = ROOT / 'reels' / d.name / 'preview'
        frames = read_json(pv / 'frames.json', []) or []
        shots = (pv / 'shots.md').read_text(encoding='utf-8') if (pv / 'shots.md').exists() else ''
        ver = int((pv / 'frames.json').stat().st_mtime) if frames else 0
        kind = re.search(r'^kind:\s*(\S+)', brief, re.M)
        reels.append({'name': d.name, 'title': title.group(1).strip() if title else d.name, 'has_take': has_take, 'kind': kind.group(1) if kind else '',
                      'made': (ROOT / 'reels' / d.name).exists(), 'status': st.get(d.name, {}),
                      'frames': frames, 'shots': shots, 'ver': ver})
    return {'requests': reqs, 'reels': reels, 'marks': read_json(ROOT / 'status' / 'marks.json', {}) or {}, 'repo': remote_url(), 'pull_error': err}


def generate(body):
    kind = body.get('kind') if body.get('kind') in KINDS else 'moral'
    model = body.get('model') if body.get('model') in MODELS else 'claude-opus-5-5'
    count = max(1, min(5, int(body.get('count') or 3)))
    rid = time.strftime('r-%y%m%d-%H%M%S')
    d = ROOT / 'requests' / rid
    d.mkdir(parents=True, exist_ok=True)
    (d / 'request.json').write_text(json.dumps({'kind': kind, 'idea': (body.get('idea') or '').strip()[:4000],
                                                'count': count, 'model': model, 'created': int(time.time())},
                                               ensure_ascii=False, indent=1), encoding='utf-8')
    commit_push([f'requests/{rid}/request.json', mark(rid, 'writing', 'sent to GitHub')], f'script request {rid}')
    return {'id': rid}


def start(body):
    name = (body.get('name') or '').strip().lower()
    if not NAME_RE.match(name):
        raise ValueError('Reel name: lowercase letters, digits and dashes only.')
    d = ROOT / 'inbox' / name
    if d.exists() and (any(d.glob('*.mp3')) or (ROOT / 'reels' / name).exists()):
        raise ValueError(f'"{name}" already exists. Pick another name, or use "Ask for changes" on it.')
    ext = body.get('ext', 'mp3').lower()
    if ext not in ('mp3', 'wav', 'm4a'):
        raise ValueError('The voice must be an mp3, wav or m4a file.')
    audio = base64.b64decode(body.get('audio') or '')
    if len(audio) < 10_000:
        raise ValueError('Add the voice file from ElevenLabs first.')
    kind = body.get('kind') if body.get('kind') in KINDS else 'moral'
    model = body.get('model') if body.get('model') in MODELS else 'claude-opus-5-5'
    d.mkdir(parents=True, exist_ok=True)
    (d / f'take.{ext}').write_bytes(audio)
    (d / 'script.txt').write_text((body.get('script') or '').strip() + '\n', encoding='utf-8')
    notes = (body.get('notes') or '').strip()
    (d / 'brief.md').write_text(f"kind: {kind}\ntitle: {(body.get('title') or name).strip()}\nmodel: {model}\n"
                                f"request: {body.get('request') or ''}\n\n## Notes\n{notes or '-'}\n", encoding='utf-8')
    commit_push([f'inbox/{name}', mark(name, 'queued', 'voice uploaded: making the frames')], f'new reel {name}')
    return {'name': name}


def changes(body):
    name = (body.get('name') or '').strip()
    text = (body.get('text') or '').strip()
    if not NAME_RE.match(name) or not (ROOT / 'inbox' / name).exists():
        raise ValueError('Unknown reel.')
    if not text:
        raise ValueError('Write what to change.')
    (ROOT / 'inbox' / name / 'changes.md').write_text(f"<!-- {time.strftime('%Y-%m-%d %H:%M:%S')} -->\n{text}\n", encoding='utf-8')
    commit_push([f'inbox/{name}/changes.md', mark(name, 'queued', 'changes sent: making new frames')], f'changes for {name}')
    return {'ok': True}


def approve(body):
    name = (body.get('name') or '').strip()
    if not NAME_RE.match(name) or not (ROOT / 'reels' / name / 'preview').exists():
        raise ValueError('There is no preview to approve yet.')
    (ROOT / 'inbox' / name / 'approve.md').write_text(f"approved {time.strftime('%Y-%m-%d %H:%M:%S')}\n", encoding='utf-8')
    commit_push([f'inbox/{name}/approve.md', mark(name, 'queued', 'approved: the video is next')], f'approve {name}')
    return {'ok': True}


def set_mark(body):
    """status/marks.json: {name: {made, uploaded}}. Body {name, made, uploaded} sets both; {name, field, on} sets one."""
    name = (body.get('name') or '').strip()
    if not NAME_RE.match(name):
        raise ValueError('Unknown script.')
    pull(True)
    p = ROOT / 'status' / 'marks.json'
    marks = read_json(p, {}) or {}
    m = marks.get(name) or {}
    now = int(time.time())
    def put(k, on):
        m[k] = (m.get(k) or now) if on else None
    if 'made' in body or 'uploaded' in body:
        if 'made' in body: put('made', bool(body['made']))
        if 'uploaded' in body: put('uploaded', bool(body['uploaded']))
    elif body.get('field') in ('made', 'uploaded'):
        put(body['field'], bool(body.get('on')))
    else:
        raise ValueError('Unknown mark.')
    marks[name] = m
    p.parent.mkdir(exist_ok=True)
    p.write_text(json.dumps(marks, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    commit_push(['status/marks.json'], f"mark {name}: made {'yes' if m.get('made') else 'no'}, uploaded {'yes' if m.get('uploaded') else 'no'}")
    return {'ok': True, 'marks': marks}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, obj=None, ctype='application/json', raw=None):
        data = raw if raw is not None else json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', ctype + '; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def ok_token(self):
        return self.headers.get('X-Studio-Token') == TOKEN

    def do_GET(self):
        page = ROOT / 'portal' / 'public'          # the same page as the online portal
        if self.path in ('/', '/index.html'):
            html = (page / 'index.html').read_text(encoding='utf-8').replace('__TOKEN__', TOKEN)
            return self.send(200, ctype='text/html', raw=html.encode('utf-8'))
        if self.path == '/logo.png':
            return self.send(200, ctype='image/png', raw=(page / 'logo.png').read_bytes())
        q = parse_qs(urlparse(self.path).query)
        if self.path.startswith('/api/preview?'):
            name, file, k = (q.get(x, [''])[0] for x in ('name', 'file', 'k'))
            f = ROOT / 'reels' / name / 'preview' / file
            if k != TOKEN or not NAME_RE.match(name) or not re.match(r'^\d{2}_[\d.]+\.jpg$', file) or not f.exists():
                return self.send(404, {'error': 'not found'})
            return self.send(200, ctype='image/jpeg', raw=f.read_bytes())
        if self.path.startswith('/api/video?'):
            name, k = q.get('name', [''])[0], q.get('k', [''])[0]
            try:
                url = video_url(name) if k == TOKEN and NAME_RE.match(name) else None
            except Exception as e:
                return self.send(502, {'error': f'GitHub: {e}'})
            if not url:
                return self.send(404, {'error': 'No finished video for this reel yet.'})
            self.send_response(302); self.send_header('Location', url); self.send_header('Cache-Control', 'no-store'); self.end_headers()
            return
        if self.path.startswith('/api/state'):
            if not self.ok_token():
                return self.send(403, {'error': 'forbidden'})
            return self.send(200, state('force=1' in self.path))
        self.send(404, {'error': 'not found'})

    def do_POST(self):
        if not self.ok_token():
            return self.send(403, {'error': 'forbidden'})
        try:
            n = int(self.headers.get('Content-Length') or 0)
            if n > 60_000_000:
                raise ValueError('File too big.')
            body = json.loads(self.rfile.read(n) or b'{}')
            fn = {'/api/generate': generate, '/api/start': start, '/api/changes': changes, '/api/approve': approve, '/api/mark': set_mark}.get(self.path)
            if not fn:
                return self.send(404, {'error': 'not found'})
            res = fn(body)
            _last_pull[0] = 0
            self.send(200, res)
        except ValueError as e:
            self.send(400, {'error': str(e)})
        except Exception as e:
            self.send(500, {'error': str(e)})


RESTART = 3   # exit code that tells "Reel Studio.bat" to start the new version


def watch_for_updates(srv):
    """When a git pull brings a new version of this file, stop so the launcher restarts it (the page keeps working:
    the token is kept in .studio_token)."""
    me = Path(__file__)
    start = me.stat().st_mtime
    while True:
        time.sleep(5)
        try:
            if me.stat().st_mtime != start:
                print('Reel Studio was updated: restarting...', flush=True)
                srv._restart = True
                srv.shutdown()
                return
        except OSError:
            pass


if __name__ == '__main__':
    srv = ThreadingHTTPServer(('127.0.0.1', PORT), H)
    srv._restart = False
    url = f'http://127.0.0.1:{PORT}/'
    print(f'Reel Studio: {url}   (close this window to stop)')
    if '--no-browser' not in sys.argv:
        threading.Timer(.8, lambda: webbrowser.open(url)).start()
    threading.Thread(target=watch_for_updates, args=(srv,), daemon=True).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    srv.server_close()
    sys.exit(RESTART if srv._restart else 0)

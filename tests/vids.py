import io, re, glob, json, time, urllib.request, urllib.parse, os, sys
# Run from either repo; expects ce-toolbox and ee-toolbox side by side. Needs network access.
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))).replace(os.sep, '/') + '/'
cache_p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vidcache.json')
cache = json.load(io.open(cache_p, encoding='utf-8')) if os.path.exists(cache_p) else {}
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
STOP = set('the and for with from that this into over under using how what why'.split())

def words(s):
    return [w for w in re.findall(r'[a-z0-9]+', s.lower()) if len(w) > 2 and w not in STOP]

def fetch(handle, q):
    url = 'https://www.youtube.com/@' + urllib.parse.quote(handle) + '/search?query=' + urllib.parse.quote(q)
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'en-US,en'})
    s = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'replace')
    out = []
    for m in re.finditer(r'"videoRenderer":\{"videoId":"([\w-]{11})"', s):
        seg = s[m.end():m.end() + 6000]
        t = re.search(r'"title":\{"runs":\[\{"text":("(?:[^"\\]|\\.)*")\}', seg)
        if not t: continue
        try: title = json.loads(t.group(1))
        except Exception: continue
        out.append([m.group(1), title])
        if len(out) >= 8: break
    return out

def pick(res, q):
    qw = words(q.replace('’', ''))
    best, bs = None, 0
    for i, (vid, title) in enumerate(res):
        tw = set(words(title.replace('’', '').replace("'", '')))
        sc = sum(1 for w in qw if w in tw or w.rstrip('s') in tw or (w + 's') in tw)
        sc = sc / max(len(qw), 1) - i * 0.01
        if sc > bs: best, bs = [vid, title], sc
    return best if bs >= 0.5 else None

def collect(d):
    ch = dict(re.findall(r'\["([\w]+)", "[^"]*", "([^"]+)", ', io.open(root + d + '/js/channels.js', encoding='utf-8').read()))
    pairs = []
    for f in sorted(glob.glob(root + d + '/js/learn-*.js')):
        s = io.open(f, encoding='utf-8').read()
        for blk in re.findall(r'vids: \[(.*?)\]\s*\n', s):
            for k, q in re.findall(r"\['(\w+)', '([^']*)'\]", blk):
                if (k, q) not in pairs: pairs.append((k, q))
    return ch, pairs

from concurrent.futures import ThreadPoolExecutor
todo = {}
for d in ('ce-toolbox', 'ee-toolbox'):
    ch, pairs = collect(d)
    for k, q in pairs:
        if k + '|' + q not in cache: todo[k + '|' + q] = (ch[k], q.replace('’', ''))
print('to fetch', len(todo), flush=True)
def job(item):
    key, (h, q) = item
    for attempt in range(3):
        try: return key, fetch(h, q)
        except Exception as e:
            time.sleep(3 + 3 * attempt)
    return key, None
with ThreadPoolExecutor(6) as ex:
    for n, (key, res) in enumerate(ex.map(job, list(todo.items()))):
        if res is None: print('ERR', key, flush=True)
        else: cache[key] = res
        if n % 100 == 0:
            print('fetched', n, flush=True)
            json.dump(cache, io.open(cache_p, 'w', encoding='utf-8'))
json.dump(cache, io.open(cache_p, 'w', encoding='utf-8'))

for ns, d in (('CE', 'ce-toolbox'), ('EE', 'ee-toolbox')):
    ch = dict(re.findall(r'\["([\w]+)", "[^"]*", "([^"]+)", ', io.open(root + d + '/js/channels.js', encoding='utf-8').read()))
    pairs = []
    for f in sorted(glob.glob(root + d + '/js/learn-*.js')):
        s = io.open(f, encoding='utf-8').read()
        for blk in re.findall(r'vids: \[(.*?)\]\s*\n', s):
            for k, q in re.findall(r"\['(\w+)', '([^']*)'\]", blk):
                if (k, q) not in pairs: pairs.append((k, q))
    print(d, 'pairs', len(pairs), flush=True)
    table = {}
    for n, (k, q) in enumerate(pairs):
        key = k + '|' + q
        if key not in cache:
            try:
                cache[key] = fetch(ch[k], q.replace('’', ''))
            except Exception as e:
                print('ERR', key, e, flush=True); time.sleep(5); continue
            json.dump(cache, io.open(cache_p, 'w', encoding='utf-8'))
            time.sleep(0.6)
        p = pick(cache[key], q)
        if p: table[key] = p
        if n % 100 == 0: print(d, n, len(table), flush=True)
    js = ('// Video picked for each lesson link: the best title match from a search of that channel (collected 2026-12-06).\n'
          '// key is "channelKey|search words"; value is [YouTube video id, title]. Regenerate with tests/vids.py.\n'
          + ns + '.videos = ' + json.dumps(table, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', '\n').replace('</', '<\\/') + ';\n')
    io.open(root + d + '/js/videos.js', 'w', encoding='utf-8', newline='\n').write(js)
    print(d, 'matched', len(table), 'of', len(pairs), flush=True)

"""Build js/planner-data.js for the transfer planner from the official public sources.

Sources (all public, no login):
  Lone Star College 2026-2027 credit catalog (Kuali API behind lonestar.edu/catalog)
  BYU Transfer Equivalency Search (commtech.byu.edu/noauth/transferEquivalency)

Run:  python tests/planner_data.py      (needs network access)
"""
import html
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'Mozilla/5.0 (study planner data refresh)'}


def get(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode('utf-8', 'replace')


def text(s):
    s = html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))
    return re.sub(r'\s+', ' ', s).strip()


# ---- Lone Star College ----
page = get('https://www.lonestar.edu/catalog/')
cat_id = re.search(r"catalogId\s*=\s*'([0-9a-f]+)'", page).group(1)
K = 'https://lonestar.kuali.co/api/v1/catalog/'
catalog = json.loads(get(K + 'public/catalogs/' + cat_id))
courses = json.loads(get(K + 'courses/' + cat_id))
# Course details (credit hours and whether the course is academic ACGM or workforce WECM), cached between runs.
from concurrent.futures import ThreadPoolExecutor
CACHE = os.path.join(ROOT, 'tests', 'plancache.json')
cache = json.load(open(CACHE, encoding='utf-8')) if os.path.exists(CACHE) else {}
picked = {}
for c in courses:
    m = re.match(r'([A-Z]{4})(\d{4})$', c.get('__catalogCourseId', ''))
    if m and (m.group(1) + ' ' + m.group(2)) not in picked:
        picked[m.group(1) + ' ' + m.group(2)] = c


def detail(item):
    code, c = item
    if c['pid'] in cache:
        return
    try:
        r = json.loads(get(K + 'course/' + cat_id + '/' + c['pid']))
        cr = (r.get('credits') or {}).get('value')
        if isinstance(cr, dict):
            cr = cr.get('max') or cr.get('min')
        cache[c['pid']] = [cr, r.get('revisedStandardCourseType') or '']
    except Exception as e:  # keep going; the planner falls back to the course number
        print('detail failed', code, e)


with ThreadPoolExecutor(6) as ex:
    list(ex.map(detail, picked.items()))
json.dump(cache, open(CACHE, 'w', encoding='utf-8'))
lsc = []
for code in sorted(picked):
    c = picked[code]
    cr, typ = cache.get(c['pid'], [None, ''])
    try:
        cr = float(cr)
        cr = int(cr) if cr == int(cr) else cr
    except (TypeError, ValueError):
        cr = None
    lsc.append([code, text(c.get('title', '')), cr, 'w' if typ == 'wecm' else ''])

programs = json.loads(get(K + 'programs/' + cat_id))
core_pid = next(p['pid'] for p in programs if p.get('title', '').strip() == 'Core Curriculum')
core = json.loads(get(K + 'program/' + cat_id + '/' + core_pid))
plan = text(core['curriculumPlan'])
names = ['Communication', 'Mathematics', 'Life & Physical Sciences', 'Language, Philosophy, & Culture',
         'Creative Arts', 'American History', 'Government', 'Social/Behavioral Sciences', 'Component Area Option']
parts = re.split(r'(?=(?:' + '|'.join(re.escape(n) for n in names) + r') \[\d0\] \d Total Credits)', plan)
core_out = {}
for p in parts:
    m = re.match(r'(.+?) \[(\d0)\] (\d)', p)
    if not m:
        continue
    codes = list(dict.fromkeys(a + ' ' + b for a, b in re.findall(r'\b([A-Z]{4})(\d{4})\b', p)))
    core_out[m.group(2)] = [m.group(1), int(m.group(3)), codes]
assert set(core_out) == {'10', '20', '30', '40', '50', '60', '70', '80', '90'}, sorted(core_out)

# ---- BYU equivalencies for Lone Star College System (college code 04751) ----
B = 'https://commtech.byu.edu/noauth/transferEquivalency/ajax/'
schools = json.loads(get(B + 'getSchoolsForState.php?state=TX'))['colleges']
code_lsc = next(s['college_code'] for s in schools if s['college_name_long'].strip() == 'Lone Star College System')
q = urllib.parse.urlencode({'college_code': code_lsc, 'dept_name': '*', 'search_by': 'transfer', 'only_ge': 'false'})
byu_raw = json.loads(get(B + 'getTransferClassesForCollege.php?' + q))['classes']
AREAS = {
    '1ST-YEAR WRITING': 'First-Year Writing', 'QUANTITATIVE REASONING': 'Quantitative Reasoning',
    'LANGUAGES OF LEARNING': 'Languages of Learning', 'AMERICAN HERITAGE': 'American Heritage',
    'GLOBAL & CULTURAL AWARENESS': 'Global and Cultural Awareness', 'CIVILIZATION 1': 'Civilization 1',
    'CIVILIZATION 2': 'Civilization 2', 'ARTS': 'Arts', 'LETTERS': 'Letters',
    'BIOLOGICAL SCIENCE': 'Biological Science', 'PHYSICAL SCIENCE': 'Physical Science', 'SOCIAL SCIENCE': 'Social Science'}
byu = {}
for c in byu_raw:
    code = c['dept_name'].strip() + ' ' + c['catalog_number'].strip()
    eq = ''
    if c.get('byu_dept_name'):
        eq = (c['byu_dept_name'].strip() + ' ' + (c['byu_catalog_number'] or '').strip() + (c.get('byu_catalog_suffix') or '').strip()).strip()
    ge = []
    for g in c.get('byu_ge') or []:
        area = next((AREAS[(g.get('g%d_description' % i) or '').strip()] for i in range(1, 5)
                     if (g.get('g%d_description' % i) or '').strip() in AREAS), None)
        if area:
            ge.append([area, g.get('g1_group_number')])
    byu[code] = [text(c['course_description']), float(c['credit_hours'] or 0), eq,
                 1 if c.get('credit_accepted') == 'Y' else 0, ge]

out = {
    'asOf': date.today().isoformat(),
    'lscCatalog': catalog.get('title', '').strip(),
    'lsc': lsc,
    'core': core_out,
    'byu': byu,
}
js = ('// Generated by tests/planner_data.py from the Lone Star College catalog and the BYU Transfer Equivalency Search.\n'
      '// Do not edit by hand; rerun the script to refresh.\n'
      'window.PLAN_DATA = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
with open(os.path.join(ROOT, 'js', 'planner-data.js'), 'w', encoding='utf-8') as f:
    f.write(js)
print('LSC courses', len(lsc), '| core categories', len(core_out), '| BYU equivalencies', len(byu), '| bytes', len(js))
sys.exit(0)

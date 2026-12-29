#!/usr/bin/env python3
"""ConsultBaat की सेहत: live app खुल रहा है या नहीं, और app ने कौन-सी गड़बड़ी दर्ज की। चलाएँ: python3 scripts/health.py
गड़बड़ी की सूची में सिर्फ़ तकनीकी पता है (file, line, प्रकार), किसी का नाम या संदेश नहीं।"""
import json, re, sys, urllib.request, urllib.error, datetime
B = 'https://vikrambtuofficial-sudo.github.io/PATHORA/'
P = re.search(r'projectId:\s*"([^"]+)"', open(__file__.rsplit('/', 2)[0] + '/firebase-config.js' if '/scripts/' in __file__ else 'firebase-config.js').read()).group(1)
bad = 0
def get(u):
    return urllib.request.urlopen(u, timeout=20).read().decode('utf8', 'replace')
T = {}
for f, must in [('', 'ConsultBaat'), ('app.js', 'APPV'), ('sw.js', 'pathora-v'), ('tests-data.js', 'TESTS'), ('tests.js', 'parseTag'), ('ppt.js', 'pptSuggest'), ('ppt/index.json', '"id"'), ('news.json', '{'), ('privacy.html', 'Privacy'), ('consultbaat/', 'ConsultBaat')]:
    try:
        T[f] = get(B + f); ok = must in T[f]
    except Exception as e:
        ok = False; print('  ', e)
    bad += not ok; print('OK  ' if ok else 'BAD ', B + f)
v = [re.search(p, T.get(f, '')) for f, p in [('app.js', r'APPV=(\d+)'), ('sw.js', r'pathora-v(\d+)')]]
if not all(v) or v[0].group(1) != v[1].group(1):
    bad += 1; print('BAD  APPV (app.js) और sw.js का version अलग है')
try:
    D = json.loads(get(f'https://firestore.googleapis.com/v1/projects/{P}/databases/(default)/documents/errs?pageSize=100')).get('documents', [])
    R = [{k: next(iter(x.values())) for k, x in d['fields'].items()} for d in D]
    print(len(R), 'errors recorded')
    for r in sorted(R, key=lambda r: -int(r['n'])):
        print(f"  v{r['v']} {r['f']}:{r['l']}:{r['c']} {r['k']} {r['code']} screen={r['r'] or 'home'} x{r['n']} last={datetime.datetime.fromtimestamp(int(r['at'])/1000, datetime.timezone.utc):%Y-%m-%d %H:%M}Z")
except urllib.error.HTTPError as e:
    print('ERRS cannot be read:', e.code, '(403 = नए firestore.rules अभी publish नहीं हुए)')
sys.exit(1 if bad else 0)

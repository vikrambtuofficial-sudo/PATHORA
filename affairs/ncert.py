#!/usr/bin/env python3
# NCERT की किताब का अध्याय खोलकर जाँचना: python3 affairs/ncert.py keps2 5 [खोजने का शब्द]
#   code (keps2 आदि) ncert.js में हैं; सूची (contents) के लिए अध्याय की जगह "ps" लिखें।
# NCERT का server बीच का certificate नहीं भेजता, इसलिए वह Let's Encrypt की अपनी site से लिया जाता है। TLS की जाँच चालू रहती है।
import os, subprocess, sys, tempfile, re
import pymupdf
D = os.path.join(tempfile.gettempdir(), 'ncert'); os.makedirs(D, exist_ok=True)
def curl(u, o, *a):
    return subprocess.run(['curl', '-sfL', '--retry', '3', '--retry-all-errors', '-m', '90', '-A', 'Mozilla/5.0', *a, u, '-o', o]).returncode == 0
def bundle():
    b = os.path.join(D, 'ca.pem')
    if not os.path.exists(b):
        base = open(os.environ.get('CURL_CA_BUNDLE') or os.environ.get('SSL_CERT_FILE') or '/etc/ssl/certs/ca-certificates.crt').read()
        for n in ('int-ye1', 'int-ye2', 'int-ye3', 'root-ye-by-x2'):
            f = os.path.join(D, n + '.pem')
            if curl(f'https://letsencrypt.org/certs/gen-y/{n}.pem', f): base += '\n' + open(f).read()
        open(b, 'w').write(base)
    return b
def get(code, ch):
    n = code + (ch if ch == 'ps' else f'{int(ch):02d}'); f = os.path.join(D, n + '.pdf')
    if not os.path.exists(f) and not curl(f'https://ncert.nic.in/textbook/pdf/{n}.pdf', f + '.t', '--cacert', bundle()): return None
    if not os.path.exists(f): os.rename(f + '.t', f)
    return pymupdf.open(f)
if __name__ == '__main__':
    d = get(sys.argv[1], sys.argv[2])
    if not d: sys.exit('नहीं खुली')
    w = sys.argv[3].lower() if len(sys.argv) > 3 else None
    for i, p in enumerate(d):
        t = re.sub(r'\s+', ' ', p.get_text())
        if w: [print(f'p{i+1}:', t[max(0, m.start() - 120):m.end() + 160]) for m in re.finditer(re.escape(w), t.lower())]
        elif i < 2 or sys.argv[2] == 'ps': print(f'--- p{i+1}\n' + p.get_text())

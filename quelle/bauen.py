#!/usr/bin/env python3
"""Baut die fertige App in den Ordner darüber (index.html, sw.js, Manifest, Symbole).
Bei jeder neuen Fassung VERSION hochzählen. Aufruf: python3 bauen.py"""
import base64, os, shutil
VERSION = '1.1.0'
Q = os.path.dirname(os.path.abspath(__file__)); Z = os.path.join(Q, '..'); os.makedirs(Z, exist_ok=True)
lies = lambda n: open(os.path.join(Q, n), encoding='utf-8').read()
b64 = lambda n: base64.b64encode(open(os.path.join(Q, 'teile', n), 'rb').read()).decode()
html = lies('seite.html')
css = lies('stil.css').replace('@@Q', b64('questrial-latin-400-normal.woff2')).replace('@@F4', b64('figtree-latin-400-normal.woff2')).replace('@@F6', b64('figtree-latin-600-normal.woff2'))
daten = "const VERSION='%s',LOGO='data:image/png;base64,%s',CR='%s',CB='%s';\n" % (VERSION, b64('logo.png'), b64('Carlito-Regular.ttf'), b64('Carlito-Bold.ttf'))
teile = {'css': css, 'jspdf': lies('teile/jspdf.umd.min.js').replace('</script', '<\\/script'), 'app': daten + ''.join(lies(n) for n in ('daten.js', 'abgleich.js', 'pdf.js', 'oberflaeche.js'))}
for k, v in teile.items(): html = html.replace('{{%s}}' % k, v)
open(os.path.join(Z, 'index.html'), 'w', encoding='utf-8').write(html)
open(os.path.join(Z, 'sw.js'), 'w', encoding='utf-8').write(lies('sw.js').replace('{{version}}', VERSION))
shutil.copyfile(os.path.join(Q, 'manifest.webmanifest'), os.path.join(Z, 'manifest.webmanifest'))
for s in (180, 192, 512): shutil.copyfile(os.path.join(Q, 'teile', f'icon-{s}.png'), os.path.join(Z, f'icon-{s}.png'))
print('gebaut', VERSION, len(html) // 1024, 'KB')

"""Install pinned local-only face inference assets; never handles camera data."""
import hashlib
import json
from pathlib import Path
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / 'scripts/face-tracking-assets.json').read_text())
target = ROOT / 'dist/tracking-assets'
target.mkdir(parents=True, exist_ok=True)
for asset in manifest['files']:
    dest = target / asset['name']
    if dest.exists() and hashlib.sha256(dest.read_bytes()).hexdigest() == asset['sha256']:
        print('Verified ' + asset['name'])
        continue
    request = urllib.request.Request(asset['url'], headers={'User-Agent': 'Glyph-local-tracking-setup/1'})
    with urllib.request.urlopen(request, timeout=60) as response:
        data = response.read(asset['bytes'] + 1)
    if len(data) != asset['bytes'] or hashlib.sha256(data).hexdigest() != asset['sha256']:
        raise SystemExit('Asset size/hash mismatch: ' + asset['name'] + '. Existing file preserved.')
    temp = dest.with_suffix(dest.suffix + '.part')
    temp.write_bytes(data)
    temp.replace(dest)
    print('Installed ' + asset['name'])
(target / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
print('Local face tracking ready. No runtime CDN requests are needed.')

import json, os, sys
from PIL import Image, ImageOps
site = sys.argv[1]
jobs = json.load(open('image_jobs.json', encoding='utf8'))
missing = []
total = 0
for j in jobs:
    out = os.path.join(site, 'public', j['out'].lstrip('/'))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if not os.path.exists(j['raw']):
        missing.append(j['out']); continue
    if os.path.exists(out):
        total += os.path.getsize(out); continue
    try:
        im = Image.open(j['raw'])
        im = ImageOps.exif_transpose(im)
        if im.mode in ('P', 'LA', 'PA'): im = im.convert('RGBA')
        elif im.mode not in ('RGB', 'RGBA'): im = im.convert('RGB')
        maxw = 1400 if '/blog/' in j['out'] else 1000
        if im.width > maxw:
            im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
        im.save(out, 'WEBP', quality=80, method=5)
        total += os.path.getsize(out)
    except Exception as e:
        print('bad', j['url'], e); missing.append(j['out'])
json.dump(missing, open('missing.json', 'w'))
print('done', len(jobs), 'missing', len(missing), 'MB', round(total / 1e6, 1))

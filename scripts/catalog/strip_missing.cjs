const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
// missing.json is written by convert.py in the folder it runs from.
const miss = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'missing.json'), 'utf8'));
for (const f of ['catalog.json', 'posts.json']) {
  const file = path.join(dir, f);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const item of data) {
    for (const key of ['desc', 'short', 'html']) {
      if (!item[key]) continue;
      item[key] = item[key].replace(/<img src="([^"]+)"[^>]*>/g, (m, src) => (miss.includes(src) ? '' : m));
    }
    if (item.images) item.images = item.images.filter((im) => !miss.includes(im.src));
  }
  fs.writeFileSync(file, f === 'catalog.json' ? JSON.stringify(data) : JSON.stringify(data, null, 1));
  console.log(f, miss.filter((m) => fs.readFileSync(file, 'utf8').includes(m)).length, 'left');
}

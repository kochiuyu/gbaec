// node tools/verify_place_photos.mjs [--urls]
// No network required. --urls emits the list for an independent download check.
import assert from 'node:assert/strict';
import { buildings } from '../building-directory.js';
import { placeId } from '../building-planner.js';
import { photosFor } from '../building-photos.js';
import { simplify } from '../language.js';
import views from '../data/cuhk-place-photos.json' with { type: 'json' };
import rooms from '../data/cuhk-classrooms.json' with { type: 'json' };

const keys = new Set(buildings.map(p => placeId(p).slice(6)));
assert.equal(keys.size, 178);
for (const key of [...Object.keys(rooms), ...Object.keys(views)]) assert(keys.has(key), key);
for (const name of [p => p.name, p => p.zh, p => simplify(p.zh)]) {
  const names = buildings.map(name);
  assert(names.every(Boolean));
  assert.equal(new Set(names).size, buildings.length);
}
assert.equal(simplify('梁銶琚樓'), '梁銶琚楼');
const urls = new Set();
let count = 0;
for (const key of keys) {
  const [main, ...classes] = photosFor('place-' + key);
  for (const item of [main, ...classes]) {
    const url = new URL(item.url);
    assert.equal(url.protocol, 'https:');
    assert(item.credit && item.caption.length === 2 && item.caption.every(Boolean));
    if (url.hostname.endsWith('wikimedia.org')) {
      assert.match(item.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      assert.notEqual(item.license, undefined);
    } else assert(url.hostname.endsWith('.cuhk.edu.hk'), item.url);
    urls.add(item.url);
  }
  for (const room of classes) {
    assert.match(room.url, /^https:\/\/www\.avsu\.cuhk\.edu\.hk\/cache\/img\//);
    assert.match(room.source, /classroom_service/);
  }
  count += classes.length;
}
assert.equal(count, 256);
if (process.argv.includes('--urls')) console.log([...urls].join('\n'));
else console.log(keys.size, 'places,', count, 'teaching spaces,', urls.size, 'distinct photos');

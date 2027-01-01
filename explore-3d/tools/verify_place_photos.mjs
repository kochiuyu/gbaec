// node tools/verify_place_photos.mjs [--urls]
// No network required. --urls emits the list for an independent download check.
import { existsSync } from 'node:fs';
import { arrivalGuide } from '../building-entrances.js';
import assert from 'node:assert/strict';
import { buildings } from '../building-directory.js';
import { placeId } from '../building-planner.js';
import { aerialTiles, photosFor } from '../building-photos.js';
import { simplify } from '../language.js';
import views from '../data/cuhk-place-photos.json' with { type: 'json' };
import rooms from '../data/cuhk-classrooms.json' with { type: 'json' };

const keys = new Set(buildings.map(p => placeId(p).slice(6)));
assert.equal(keys.size, 179);
assert.equal(simplify('大學保健醫療中心'), '大学保健医疗中心');
for (const key of [...Object.keys(rooms), ...Object.keys(views)]) assert(keys.has(key), key);
for (const name of [p => p.name, p => p.zh, p => simplify(p.zh)]) {
  const names = buildings.map(name);
  assert(names.every(Boolean));
  assert.equal(new Set(names).size, buildings.length);
}
assert.equal(simplify('梁銶琚樓'), '梁銶琚楼');
const urls = new Set(), teaching = new Set(), tiles = new Set();
let local = 0, aerials = 0;
for (const key of keys) {
  const gallery = photosFor('place-' + key);
  assert(gallery.length, key);
  for (const item of gallery) {
    assert(item.credit && item.caption.length === 2 && item.caption.every(Boolean));
    if (item.aerial) {
      const coverage = aerialTiles(item.aerial);
      assert(coverage.length > 0 && coverage.length <= 9);
      for (const tile of coverage) tiles.add(tile.url);
      assert.match(item.credit, /Lands Department/);
      aerials++;
      continue;
    }
    if (item.url.startsWith('./data/')) {
      assert(existsSync(new URL('../' + item.url, import.meta.url)));
      if (key === '26' || key === '27') {
        assert.equal(item.url, `./data/international-house-${key === '26' ? 5 : 4}.jpg`);
        assert.equal(item.source, 'https://lces.osa.cuhk.edu.hk/cultural-hubs/international-house/');
      } else assert.match(item.source, /^https:\/\/www\.ccc\.cuhk\.edu\.hk\/.*#page=8$/);
      local++;
      continue;
    }
    const url = new URL(item.url);
    assert.equal(url.protocol, 'https:');
    if (url.hostname.endsWith('.wikimedia.org')) {
      assert.match(item.source, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      assert.notEqual(item.license, undefined);
    } else assert(url.hostname.endsWith('.cuhk.edu.hk'), item.url);
    if (item.classroom) {
      assert.equal(url.hostname, 'www.avsu.cuhk.edu.hk');
      assert.match(item.source, /classroom_service/);
      teaching.add(item.url);
    }
    urls.add(item.url);
  }
}
assert.equal(teaching.size, 256);
assert.equal(aerials, 9);
assert.equal(local, 3);
const lab = buildings.find(b => b.name === 'Sheila Poon Life Sciences Research Building');
assert.equal(simplify(lab.zh), '潘孙丝娜生命科学大楼');
assert.equal(placeId(lab), 'place-Centralized General Research Laboratory Complex (Block 2)');
assert.match(arrivalGuide(placeId(lab), 'zh-Hans'), /cpr\.cuhk\.edu\.hk\/sc\/press\//);
const [estates] = photosFor('place-142');
assert(estates.aerial && estates.panorama);
const street = new URL(estates.panorama.url);
assert.equal(street.origin + street.pathname, 'https://www.google.com/maps/embed');
const panoId = street.searchParams.get('pb').match(/!1s([^!]+)/)[1];
assert(estates.panorama.source.includes('!1s' + panoId + '!'));
assert.equal(simplify(estates.panorama.caption[1]), '环回东路物业管理处入口 · 拍摄日期不详');
const [hostel, archive] = photosFor('place-99');
assert(hostel.aerial && archive.caption[0].includes('2014'));
assert.equal(new URL(hostel.panorama.url).origin, 'https://www.google.com');
assert.equal(hostel.panorama.source, 'https://www.ws.cuhk.edu.hk/campus-introduction/');
const [excavation, site] = photosFor('place-76');
assert(excavation.url && excavation.caption[0].includes('2025') && site.aerial);
const lee = buildings.find(b => b.name === 'R.C. Lee Lecture Hall');
assert.equal(placeId(lee), 'place-Science Centre Lecture Hall');
assert.equal(simplify(lee.zh), '铭泽楼');
assert.equal(simplify(buildings.find(b => b.name === 'Dangerous Goods Stores').zh), '危险品贮存库');
assert.match(arrivalGuide('place-76', 'zh-Hans'), /www.ccc.cuhk.edu.hk\/sc\/content/);
assert.equal(simplify(buildings.find(b => b.name === 'Lions Pavilion').zh), '狮子亭');
assert.match(arrivalGuide('place-Lions Pavilion', 'zh-Hans'), /\/sc\/press\/.*floral-festival/);
assert.deepEqual(photosFor('place-Science Centre Lecture Hall').map(p => simplify(p.caption[1])),
  [1, 2, 3, 4, 5].map(n => `科学馆 L${n} 演讲厅（${n < 4 ? 1 : 2}楼）`));
for (const key of ['26', '27', 'Charles Kuen Kao Building', 'Ma Lin Building']) {
  const [ground, aerial] = photosFor('place-' + key);
  assert(ground.url && !ground.aerial && aerial.aerial);
}
for (const [place, name] of [
  ['Charles Kuen Kao Building', '高锟楼'], ['Ma Lin Building', '马临楼'],
  ['Feng Yu Building', '风雩楼'], ['Choi Kai Yau Residence', '蔡继有宿舍'],
  ['Mona Shaw Hall', '逸华楼'], ['International House 4', '国际生堂四座'],
  ['International House 5', '国际生堂五座'],
]) {
  const building = buildings.find(p => p.name === place);
  assert.equal(simplify(building.zh), name);
  const path = new URL(arrivalGuide(placeId(building), 'zh-Hans')).pathname;
  assert.match(path, place === 'Mona Shaw Hall' ? /^\/zh\/content\/introduction/ : /^\/(sc|zh-hans)\//);
}
assert.deepEqual(photosFor('place-Science Centre Lecture Hall').map(p => p.caption[0]),
  ['SC L1 (1/F)', 'SC L2 (1/F)', 'SC L3 (1/F)', 'SC L4 (2/F)', 'SC L5 (2/F)']);
assert.equal(photosFor('place-Li Koon Chun Hall')[0].caption[0], 'LKC LT1 (3/F)');
const supplemental = buildings.filter(p => p.detail);
assert.equal(supplemental.length, 10);
for (const p of supplemental) {
  assert(p.detail.length === 2 && p.detail.every(Boolean));
  assert.match(arrivalGuide(placeId(p)), /^https:\/\/[a-z.]+\.cuhk\.edu\.hk\//);
}
if (process.argv.includes('--urls')) console.log([...urls, ...tiles].join('\n'));
else console.log(keys.size, 'places,', teaching.size, 'teaching spaces,', urls.size + local,
  'distinct photos,', aerials, 'aerial views using', tiles.size, 'tiles');

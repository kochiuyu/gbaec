import assert from 'node:assert/strict';
import { bindDaylight, daylight } from '../daylight.js';

for (const [key, bearing, elevation] of [['morning', 114, 31], ['noon', 177, 62], ['afternoon', 249, 25]]) {
  const { direction: [x, y, z], u, v } = daylight[key];
  const az = (Math.atan2(x, -z) * 180 / Math.PI + 360) % 360;
  const alt = Math.asin(y) * 180 / Math.PI;
  console.log(key, 'azimuth', az.toFixed(1), 'elevation', alt.toFixed(1));
  assert(Math.abs(alt - elevation) < 4 && Math.abs(az - bearing) < 4);
  assert(Math.abs(Math.hypot(x, y, z) - 1) < 1e-9);
  assert(Math.abs(x + Math.cos(u * 2 * Math.PI) * Math.sin(v * Math.PI)) < 1e-9);
  assert(Math.abs(z - Math.sin(u * 2 * Math.PI) * Math.sin(v * Math.PI)) < 1e-9);
  assert(Math.abs(y - Math.cos(v * Math.PI)) < 1e-9);
}

// Exercise reload, unsupported saved options and storage-disabled browsers.
let saved, active;
const key = 'gbaec.cuhk.daylight';
globalThis.localStorage = {
  getItem(name) { assert.equal(name, key); return saved; },
  setItem(name, value) { assert.equal(name, key); saved = value; },
};
function mount() {
  const buttons = Object.keys(daylight).map(sun => ({
    dataset: { sun },
    addEventListener(event, handler) { assert.equal(event, 'click'); this.click = handler; },
    setAttribute(name, value) { assert.equal(name, 'aria-pressed'); this.selected = value === 'true'; },
  }));
  globalThis.document = { querySelectorAll: () => buttons };
  bindDaylight(light => { active = light; });
  return buttons;
}
function check(buttons, option) {
  assert.equal(active, daylight[option]);
  assert.deepEqual(buttons.filter(b => b.selected).map(b => b.dataset.sun), [option]);
}
const buttons = mount();
check(buttons, 'morning');
for (const button of buttons) {
  button.click();
  check(buttons, button.dataset.sun);
  check(mount(), button.dataset.sun);
}
saved = 'constructor';
check(mount(), 'morning');
Object.defineProperty(globalThis, 'localStorage', {
  get() { throw Error('storage disabled'); },
});
const privateButtons = mount();
check(privateButtons, 'morning');
privateButtons[1].click();
check(privateButtons, 'noon');
console.log('PASS preset selection, reload, invalid values and unavailable storage');

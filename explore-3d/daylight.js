// CUHK, 8 March 2027. NOAA fractional-year approximation to equation of
// time and declination. HKT is UTC+8 throughout the year. Scene +Z is south.
export function sunAt(minutes) {
  const lat = 22.42 * Math.PI / 180;
  const gamma = 2 * Math.PI / 365 * (67 - 1 + minutes / 1440 - .5);
  const { sin, cos } = Math;
  const equation = 229.18 * (.000075 + .001868 * cos(gamma) - .032077 * sin(gamma)
    - .014615 * cos(2 * gamma) - .040849 * sin(2 * gamma));
  const decl = .006918 - .399912 * cos(gamma) + .070257 * sin(gamma)
    - .006758 * cos(2 * gamma) + .000907 * sin(2 * gamma)
    - .002697 * cos(3 * gamma) + .00148 * sin(3 * gamma);
  const hour = (minutes + equation + 4 * 114.2045 - 480 - 720) * Math.PI / 720;
  const east = -cos(decl) * sin(hour);
  const up = sin(lat) * sin(decl) + cos(lat) * cos(decl) * cos(hour);
  const south = sin(lat) * cos(decl) * cos(hour) - cos(lat) * sin(decl);
  // Three.js SphereGeometry uses x = -cos(phi), z = sin(phi).
  const u = (1 + Math.atan2(south, -east) / (2 * Math.PI)) % 1;
  return { direction: [east, up, south], u, v: Math.acos(up) / Math.PI };
}

export const daylight = {
  morning: { ...sunAt(540), light: 0xffe1ba, intensity: 2.18, sky: '#4587c5', haze: '#d6e3e7', ambient: .68 },
  noon: { ...sunAt(750), light: 0xfff2db, intensity: 2.5, sky: '#2572bd', haze: '#c6dce9', ambient: .62 },
  afternoon: { ...sunAt(990), light: 0xffc58f, intensity: 2.05, sky: '#5381b0', haze: '#f4d6bc', ambient: .58 },
};

export function bindDaylight(change) {
  const buttons = document.querySelectorAll('[data-sun]');
  const storage = 'gbaec.cuhk.daylight';
  function select(value) {
    const key = Object.hasOwn(daylight, value) ? value : 'morning';
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.sun === key));
    change(daylight[key]);
  }
  let saved;
  try { saved = localStorage.getItem(storage); } catch { /* Private browsing */ }
  select(saved);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      select(button.dataset.sun);
      try { localStorage.setItem(storage, button.dataset.sun); } catch { /* Keep the session choice */ }
    });
  }
}

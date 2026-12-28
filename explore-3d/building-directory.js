import { attribute, language, local, onLanguageChange, chinese as parkingName, simplify, t, write } from './language.js';
import directory from './data/cuhk-buildings.json' with { type: 'json' };

// CUHK codes identify map sites, not unique buildings (both H4 records
// are intentional). Keep a separate entry and roof point for each one.
export const buildings = directory.places;

export function buildingName(place) {
  return local(place.name, place.zh);
}

export function otherName(place) {
  return language === 'en' ? place.zh : place.name;
}

export function areaName(place) {
  return local(...directory.areas[place.area]);
}

function terms(values) {
  return [...new Set(values.filter(Boolean).flatMap(v => [normalize(v), normalize(simplify(v))]))];
}

function normalize(value) {
  const text = value.toLowerCase().replace(/[\s\p{P}]+/gu, '');
  // CUHK notices use both 科学馆一号演讲厅 and 科学馆L2演讲厅.
  const room = /^(?:香港中文大学)?(?:科学馆|铭泽楼)(?:l|lt)?([一二三四五1-5])号?(?:演讲厅|演讲室|室)?$/.exec(simplify(text));
  if (!room) return text;
  return 'scl' + (Number(room[1]) || '一二三四五'.indexOf(room[1]) + 1);
}

export function bindBuildingSearch(drawer, select, parking) {
  const input = drawer.querySelector('#building-search');
  const browse = drawer.querySelector('#building-browse');
  const results = drawer.querySelector('#building-results');
  const count = drawer.querySelector('#building-count');
  function entry(place) {
    const area = directory.areas[place.area];
    const keys = [place.name, place.zh, place.code, place.routeKey, place.short, place.aliases, ...area];
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.code = place.code || '';
    const meta = document.createElement('small');
    write(meta, () => [areaName(place), place.approximate && t('Approximate location')].filter(Boolean).join(' · '));
    const secondary = document.createElement('span');
    const primary = document.createElement('b');
    write(primary, () => buildingName(place));
    write(secondary, () => otherName(place));
    attribute(secondary, 'lang', () => language === 'en' ? 'zh-Hant' : 'en');
    button.append(meta, primary, secondary);
    button.addEventListener('click', () => select(place, normalize(input.value)));
    return { button, place, terms: terms(keys) };
  }

  const parkingButton = drawer.querySelector('#browse-parking');
  function park(place) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.parking = place.parkingId;
    const meta = document.createElement('small');
    write(meta, () => t('Car park') + ' · ' + t(place.category));
    const primary = document.createElement('b');
    write(primary, place.name);
    button.append(meta, primary);
    button.addEventListener('click', () => select(place));
    return { button, place, terms: terms([place.name, place.category, parkingName(place.name), 'carpark', 'carparks', 'parking', '停車場', place.category === 'Public use' ? '公用' : '私人']) };
  }

  let entries, parks;
  function rebuild() {
    const collator = new Intl.Collator(language, {numeric:true});
    entries = buildings.map(entry).sort((a,b) => collator.compare(buildingName(a.place), buildingName(b.place)));
    parks = parking.map(park).sort((a,b) => collator.compare(t(a.place.name), t(b.place.name)));
    if (!results.hidden) show(true);
  }
  let parkingOnly = false;
  function show(open) {
    drawer.classList.toggle('is-browsing', open);
    drawer.scrollTop = 0;
    browse.setAttribute('aria-expanded', String(open));
    write(browse, open ? 'Back' : 'Buildings');
    results.hidden = count.hidden = !open;
    if (!open) {
      input.value = '';
      parkingOnly = false;
      attribute(input, 'placeholder', 'Find a building or car park');
      return;
    }
    const query = normalize(input.value);
    const words = /^scl[1-5]$/.test(query) ? [query] : input.value.trim().split(/\s+/).map(normalize);
    // Keep the building list and building codes independent of the parking directory.
    const choices = parkingOnly ? parks : /park|停車場|停车场/.test(query) ? [...entries, ...parks] : entries;
    const matches = choices.filter(({ terms }) =>
      words.every(word => terms.some(term => term.includes(word))));
    // Prefer an exact term, then an intact phrase (e.g. Staff Quarters E)
    // over matches with words scattered across the name and aliases.
    const rank = ({ terms }) => terms.includes(query) ? 2 : Number(terms.some(term => term.includes(query)));
    matches.sort((a, b) => rank(b) - rank(a));
    const n = matches.length;
    const unit = parkingOnly ? ' parking location' : ' place';
    count.textContent = n ? local(n + unit + (n === 1 ? '' : 's'), n + (parkingOnly ? ' 個停車場' : ' 個地點'))
      : t(parkingOnly ? 'No car parks found. Try a shorter name.' : 'No matches. Try a college, building name or map code.');
    results.replaceChildren(...matches.map(entry => entry.button));
    results.scrollTop = 0;
  }

  rebuild();
  onLanguageChange(rebuild);
  parkingButton.addEventListener('click', () => {
    parkingOnly = true;
    attribute(input, 'placeholder', 'Find a car park');
    input.value = '';
    show(true);
  });
  browse.addEventListener('click', () => show(results.hidden));
  input.addEventListener('input', () => show(true));
  input.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      show(false);
    }
    if (event.key === 'Enter' && !results.hidden) results.firstElementChild?.click();
  });
  return () => show(false);
}

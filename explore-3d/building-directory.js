import directory from './data/cuhk-buildings.json' with { type: 'json' };

// CUHK codes identify map sites, not unique buildings (both H4 records
// are intentional). Keep a separate entry and roof point for each one.
export const buildings = directory.places;

export function buildingName(place) {
  return place.name + (place.short ? ' (' + place.short + ')' : '');
}

function normalize(value) {
  return value.toLowerCase().replace(/[\s\p{P}]+/gu, '');
}

export function bindBuildingSearch(drawer, select) {
  const input = drawer.querySelector('#building-search');
  const browse = drawer.querySelector('#building-browse');
  const results = drawer.querySelector('#building-results');
  const count = drawer.querySelector('#building-count');
  const entries = buildings.map(place => {
    const area = directory.areas[place.area];
    const terms = [place.name, place.zh, place.code, place.short, place.aliases, ...area];
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.code = place.code || '';
    const meta = document.createElement('small');
    meta.textContent = [place.code, area[0], place.approximate && 'Approximate location'].filter(Boolean).join(' · ');
    const chinese = document.createElement('span');
    chinese.lang = 'zh-Hant';
    chinese.textContent = place.zh;
    button.append(meta, buildingName(place), chinese);
    button.addEventListener('click', () => select(place));
    return { button, name: place.name, terms: terms.filter(Boolean).map(normalize) };
  }).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));

  function show(open) {
    drawer.classList.toggle('is-browsing', open);
    drawer.scrollTop = 0;
    browse.setAttribute('aria-expanded', String(open));
    browse.textContent = open ? 'Back' : 'Browse all';
    results.hidden = count.hidden = !open;
    if (!open) {
      input.value = '';
      return;
    }
    const words = input.value.trim().split(/\s+/).map(normalize);
    const query = normalize(input.value);
    const matches = entries.filter(({ terms }) =>
      words.every(word => terms.some(term => term.includes(word))));
    // Exact codes and abbreviations come before partial matches.
    matches.sort((a, b) => Number(b.terms.includes(query)) - Number(a.terms.includes(query)));
    count.textContent = matches.length ? matches.length + (matches.length === 1 ? ' place' : ' places')
      : 'No matches. Try a college, building name or map code.';
    results.replaceChildren(...matches.map(entry => entry.button));
    results.scrollTop = 0;
  }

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

import { attribute, language, local, option, t, translated, write } from './language.js';
import { guideForArrival, entranceChoices, entranceGuide, entranceNote, tactileGuide } from './building-entrances.js';
import { campusMap, createPhotos } from './building-photos.js';
import { areaName, buildingName, buildings, otherName } from './building-directory.js';
import { nearbyStops, placeId } from './building-planner.js';

export function createPlaceCard(stops, close, walk, directions, focusBuilding) {
  const get = id => document.getElementById('place-' + id);
  const card = get('card'), door = get('door');
  const photos = createPhotos();
  let id, selected;
  function nearby() {
    const [x, z] = selected.survey;
    const neighbours = buildings.filter(b => b !== selected)
      .map(place => ({ place, distance: Math.hypot(x - place.survey[0], z - place.survey[1]) }))
      .sort((a, b) => a.distance - b.distance).slice(0, 3);
    get('nearby').querySelector('div').replaceChildren(...neighbours.map(({ place, distance }) => {
      const button = document.createElement('button');
      button.type = 'button';
      const metres = document.createElement('span');
      write(metres, () => Math.round(distance) + local(' m', ' 米'));
      button.append(translated(() => buildingName(place)), metres);
      button.addEventListener('click', () => focusBuilding(place));
      return button;
    }));
  }
  function arrival() {
    const place = selected;
    write(get('note'), entranceNote(id, door.value));
    const access = door.value, placeKey = id;
    const guide = () => guideForArrival(placeKey, access, language);
    const directory = ['place-Science Centre Lecture Hall', 'place-Dangerous Goods Stores', 'place-133'].includes(placeKey);
    const links = [
      ['CUHK map', () => campusMap(place)],
      ['CUHK facilities', guide() && guide],
      ['Building directory', directory && (() => language === 'zh-Hans'
        ? 'https://translate.itsc.cuhk.edu.hk/uniTS/www.cuhk.edu.hk/cdo/bldgdir.htm'
        : 'https://www.cuhk.edu.hk/cdo/bldgdir.htm')],
      ['Project E update', placeKey === 'place-76' && 'https://www.ccc.cuhk.edu.hk/attachment/publication/1792656039eD1fl.pdf#page=13'],
      ['Entrance guide', entranceGuide(id)?.url],
      ['Tactile paths', tactileGuide(id)?.url],
    ];
    get('resources').replaceChildren(...links.filter(([,url]) => url).map(([name,url]) => {
      const link = document.createElement('a');
      if (typeof url === 'function') attribute(link, 'href', url);
      else link.href = url;
      link.target = '_blank';
      link.rel = 'noopener';
      write(link, () => t(name) + ' ↗');
      return link;
    }));
    const rows = nearbyStops(id, door.value, stops).map(({ stop, metres }) => {
      const row = document.createElement('li');
      const distance = document.createElement('span');
      write(distance, () => metres + local(' m',' 米'));
      row.append(translated(stop.name), distance);
      return row;
    });
    get('stops').replaceChildren(...rows);
  }
  door.addEventListener('change', arrival);
  get('close').addEventListener('click', close);
  get('walk').addEventListener('click', walk);
  get('from').addEventListener('click', () => directions(id, 0, door.value));
  get('to').addEventListener('click', () => directions(id, 1, door.value));
  return {
    get entrance() { return id ? door.value : undefined; },
    hide() { photos.clear(); card.hidden = true; id = selected = null; },
    show(place, query) {
      selected = place;
      card.classList.toggle('is-parking', !!place.parkingId);
      get('detail').hidden = !place.detail;
      if (place.detail) write(get('detail'), () => local(...place.detail));
      document.getElementById('parking-back').hidden = !place.parkingId;
      get('area').hidden = !!place.parkingId;
      if (place.parkingId) {
        photos.clear();
        get('resources').replaceChildren();
        id = null;
        write(get('title'), place.name);
        write(get('subtitle'), () => t('Car park') + ' · ' + t(place.category) + t(' (CUHK listing)'));
        write(get('note'), 'Approximate location. Check local signs for access and permit requirements.');
        get('arrivals').hidden = true;
        card.hidden = false;
        card.scrollTop = 0;
        return;
      }
      id = placeId(place);
      photos.show(place, id, query);
      nearby();
      write(get('area'), () => [areaName(place), place.code && t('Map code') + ' ' + place.code,
        place.approximate && t('Approximate location')].filter(Boolean).join(' · '));
      write(get('title'), () => buildingName(place));
      write(get('subtitle'), () => [otherName(place), place.short].filter(Boolean).join(' · '));
      const choices = entranceChoices(id);
      door.replaceChildren(...choices.map(c => option(c.label || 'Main approach', c.key)));
      get('arrivals').hidden = choices.length < 2;
      arrival();
      card.hidden = false;
      card.scrollTop = 0;
    },
  };
}

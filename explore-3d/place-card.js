import { local, option, t, translated, write } from './language.js';
import { arrivalGuide, buildingPhoto, entranceChoices, entranceGuide, entranceNote, tactileGuide } from './building-entrances.js';
import { areaName, buildingName, otherName } from './building-directory.js';
import { nearbyStops, placeId } from './building-planner.js';

export function createPlaceCard(stops, close, walk, directions) {
  const get = id => document.getElementById('place-' + id);
  const card = get('card'), door = get('door');
  let id;
  function arrival() {
    write(get('note'), entranceNote(id, door.value));
    const links = [
      ['CUHK photo', buildingPhoto(door.value) || buildingPhoto(id)],
      ['CUHK facilities', arrivalGuide(door.value) || arrivalGuide(id)],
      ['Entrance guide', entranceGuide(id)?.url],
      ['Tactile paths', tactileGuide(id)?.url],
    ];
    get('resources').replaceChildren(...links.filter(([,url]) => url).map(([name,url]) => {
      const link = document.createElement('a');
      link.href = url;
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
    hide() { card.hidden = true; id = null; },
    show(place) {
      card.classList.toggle('is-parking', !!place.parkingId);
      document.getElementById('parking-back').hidden = !place.parkingId;
      get('area').hidden = !!place.parkingId;
      if (place.parkingId) {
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

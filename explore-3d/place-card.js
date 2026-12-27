import { entranceChoices, entranceNote } from './building-entrances.js';
import { buildingName } from './building-directory.js';
import { nearbyStops, placeId } from './building-planner.js';

export function createPlaceCard(stops, close, walk, directions) {
  const get = id => document.getElementById('place-' + id);
  const card = get('card'), door = get('door');
  let id;
  function arrival() {
    get('note').textContent = entranceNote(id, door.value);
    const rows = nearbyStops(id, door.value, stops).map(({ stop, metres }) => {
      const row = document.createElement('li');
      const distance = document.createElement('span');
      distance.textContent = metres + ' m';
      row.append(stop.name, distance);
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
      id = placeId(place);
      get('title').textContent = buildingName(place);
      get('subtitle').textContent = [place.code, place.zh, place.approximate && 'Approximate'].filter(Boolean).join(' · ');
      const choices = entranceChoices(id);
      door.replaceChildren(...choices.map(c => new Option(c.label || 'Main approach', c.key)));
      get('arrivals').hidden = choices.length < 2;
      arrival();
      card.hidden = false;
      card.scrollTop = 0;
    },
  };
}

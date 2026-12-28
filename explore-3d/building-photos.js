// Optional photos are loaded only for the selected place. Place photos stay
// independent of entrance choices, which may route via a different building.
import { attribute, language, local, option, write } from './language.js';
import { buildingPhoto } from './building-entrances.js';
import { buildingName } from './building-directory.js';
import views from './data/cuhk-place-photos.json' with { type: 'json' };
import rooms from './data/cuhk-classrooms.json' with { type: 'json' };

export function photosFor(id) {
  const key = id.slice('place-'.length);
  const view = views[key];
  const primary = {
    url: view?.url || buildingPhoto(id),
    caption: view?.caption || ['Campus photo', '校園照片'],
    credit: view?.credit || 'CUHK',
    source: view?.source,
    license: view?.license,
  };
  const list = [primary];
  for (const [name, file] of Object.entries(rooms[key]?.photos || {})) {
    list.push({
      url: 'https://www.avsu.cuhk.edu.hk/cache/img/' + file,
      caption: [name, name], credit: 'CUHK',
      source: 'https://www.avsu.cuhk.edu.hk/en/classroom_service/' + rooms[key].guide,
    });
  }
  return list;
}

// The online map searches by site code, so avoid deep-linking shared H4.
const mapRecords = {
  'Li Koon Chun Hall': 'facilityid=224', 'Morningside College Dining Hall': 'facilityid=230',
  'Si Yuan Amenities Centre': 'facilityid=37', 'University Fitness Room': 'facilityid=91',
  'University Swimming Pool': 'facilityid=96', 'Sir Philip Haddon-Cave Sports Field': 'facilityid=98',
  'New Asia Amphitheatre': 'landmarkid=12', 'New Asia Water Tower': 'landmarkid=14',
  'New Asia College Clock Tower': 'landmarkid=15', 'Pavilion of Harmony': 'landmarkid=16',
  'United College Water Tower': 'landmarkid=25',
};
export function campusMap(place) {
  const query = place.code && place.code !== 'H4' ? 'buildingcode=' + encodeURIComponent(place.code)
    : mapRecords[place.routeKey || place.name];
  const section = language === 'en' ? 'english' : 'chinese';
  return 'https://www.cuhk.edu.hk/' + section + '/campus/cuhk-campus-map.html' + (query ? '?' + query : '');
}

export function createPhotos() {
  const get = id => document.getElementById('photo-' + id);
  const button = get('open'), dialog = get('dialog'), wait = button.querySelector('.photo-wait');
  const room = document.getElementById('place-room');
  let place, photos, timer, image;
  function clear() {
    clearTimeout(timer);
    if (dialog.open) dialog.close();
    image?.remove();
    image = null;
    button.disabled = true;
  }
  function render() {
    clear();
    const photo = photos[room.selectedIndex];
    const caption = () => local(...photo.caption);
    const credit = () => photo.credit === 'CUHK' ? local('CUHK', '香港中文大學') : photo.credit;
    const rights = () => photo.license ? ' · CC BY-SA ' + photo.license
      : photo.license === '' ? local(' · Public domain', ' · 公有領域') : '';
    for (const link of [get('credit'), get('source')]) {
      link.href = photo.source || photo.url;
      write(link, () => credit() + rights() + ' ↗');
    }
    get('license').hidden = !photo.license;
    if (photo.license) get('license').href = 'https://creativecommons.org/licenses/by-sa/' + photo.license + '/';
    write(get('caption'), caption);
    write(get('description'), caption);
    write(get('title'), () => buildingName(place));
    write(wait, 'Loading photo…');
    // Skip transient selections when browsing a list with the keyboard.
    timer = setTimeout(() => {
      const img = image = new Image();
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        if (image !== img) return;
        attribute(img, 'alt', () => buildingName(place) + ' · ' + caption());
        button.prepend(img);
        button.disabled = false;
      };
      img.onerror = () => {
        if (image === img) write(wait, 'Photo unavailable');
      };
      img.src = photo.url;
    }, 120);
  }
  room.addEventListener('change', render);
  button.addEventListener('click', () => {
    get('frame').replaceChildren(image.cloneNode());
    dialog.showModal();
  });
  get('close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => get('frame').replaceChildren());
  // Native Escape should close only the photograph.
  dialog.addEventListener('keydown', event => event.stopPropagation());
  return {
    clear,
    show(building, id) {
      place = building;
      photos = photosFor(id);
      room.replaceChildren(option('Main photo', '0'));
      if (photos.length > 1) {
        const group = document.createElement('optgroup');
        attribute(group, 'label', () => local('Classrooms and lecture theatres', '課室及演講廳'));
        photos.slice(1).forEach((p, i) => group.append(option(p.caption[0], String(i + 1))));
        room.append(group);
      }
      document.getElementById('place-rooms').hidden = photos.length < 2;
      render();
    },
  };
}

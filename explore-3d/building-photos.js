// Optional photos are loaded only for the selected place. Place photos stay
// independent of entrance choices, which may route via a different building.
import { attribute, language, local, option, t, write } from './language.js';
import { buildingPhoto } from './building-entrances.js';
import { buildingName } from './building-directory.js';
import views from './data/cuhk-place-photos.json' with { type: 'json' };
import rooms from './data/cuhk-classrooms.json' with { type: 'json' };

export function photosFor(id) {
  const key = id.slice('place-'.length);
  // Multiple views are ordered explicitly. Aerial photos can be either the
  // first choice for a work site or a secondary view after a street photo.
  const entry = views[key];
  const list = [];
  for (const view of Array.isArray(entry) ? entry : [entry]) {
    if (view?.aerial) {
      list.push({ ...view, credit: 'Aerial Photograph from Lands Department',
        source: 'https://api.portal.hkmapservice.gov.hk/disclaimer' });
    } else {
      const url = view?.url || buildingPhoto(id);
      if (url) list.push({ caption: ['Campus photo', '校園照片'], credit: 'CUHK', ...view, url });
    }
  }

  // The theatre pin shares the Science Centre gallery. Show only its five
  // lecture theatres. Li Koon Chun Hall also opens directly on its own room.
  const theatres = key === 'Science Centre Lecture Hall';
  const gallery = rooms[theatres ? '15' : key];
  for (const [name, file] of Object.entries(gallery?.photos || {})) {
    if (theatres && !/^SC L[1-5] /.test(name)) continue;
    const theatre = /^SC L([1-5]) \(([12])\/F\)$/.exec(name);
    const zh = theatre ? `科學館 L${theatre[1]} 演講廳（${theatre[2]}樓）` : name;
    list.push({
      url: 'https://www.avsu.cuhk.edu.hk/cache/img/' + file,
      caption: [name, zh], credit: 'CUHK', classroom: true,
      source: 'https://www.avsu.cuhk.edu.hk/en/classroom_service/' + gallery.guide,
    });
  }
  return list;
}

// Centred crops of Lands Department XYZ imagery. The metadata stores the
// survey anchor in zoom-20 world pixels and the width of the view in pixels.
export function aerialTiles([cx, cy, width]) {
  const left = cx - width / 2, top = cy - width / 2;
  const tiles = [];
  for (let x = Math.floor(left / 256); x * 256 < left + width; x++) {
    for (let y = Math.floor(top / 256); y * 256 < top + width; y++) {
      tiles.push({ x: x * 256 - left, y: y * 256 - top,
        url: `https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/imagery/WGS84/20/${x}/${y}.png` });
    }
  }
  return tiles;
}

async function loadImage(url) {
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.src = url;
  await img.decode();
  return img;
}

async function loadAerial(view) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = view[2];
  canvas.setAttribute('role', 'img');
  const context = canvas.getContext('2d');
  await Promise.all(aerialTiles(view).map(async ({url, x, y}) => {
    context.drawImage(await loadImage(url), x, y);
  }));
  return canvas;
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
  const section = language === 'en' ? 'english' : 'chinese';
  if (['Charles Kuen Kao Building', 'Ma Lin Building'].includes(place.name)) {
    return 'https://www.cuhk.edu.hk/' + section + '/images/campus/campus-map.pdf';
  }
  const query = place.code && place.code !== 'H4' ? 'buildingcode=' + encodeURIComponent(place.code)
    : mapRecords[place.routeKey || place.name];
  return 'https://www.cuhk.edu.hk/' + section + '/campus/cuhk-campus-map.html' + (query ? '?' + query : '');
}

export function createPhotos() {
  const get = id => document.getElementById('photo-' + id);
  const button = get('open'), dialog = get('dialog'), wait = button.querySelector('.photo-wait');
  const room = document.getElementById('place-room'), panorama = get('panorama');
  let place, photos, timer, image, request = 0;
  function clear() {
    request++;
    clearTimeout(timer);
    if (dialog.open) dialog.close();
    image?.remove();
    panorama.hidden = true;
    image = null;
    button.disabled = true;
  }
  function describe(photo, link, label) {
    link.href = photo.source || photo.url;
    write(link, () => {
      const credit = photo.credit === 'CUHK' ? local('CUHK', '香港中文大學') : t(photo.credit);
      const rights = photo.license ? ' · CC BY-SA ' + photo.license
        : photo.license === '' ? local(' · Public domain', ' · 公有領域') : '';
      return credit + rights + ' ↗';
    });
    write(label, () => local(...photo.caption));
  }
  function enlarge(photo, content) {
    describe(photo, get('source'), get('description'));
    get('license').hidden = !photo.license;
    if (photo.license) get('license').href = 'https://creativecommons.org/licenses/by-sa/' + photo.license + '/';
    write(get('title'), () => buildingName(place));
    get('frame').replaceChildren(content);
    dialog.showModal();
  }
  function render() {
    clear();
    const photo = photos[room.selectedIndex];
    panorama.hidden = !photos[0].panorama;
    describe(photo, get('credit'), get('caption'));
    write(wait, 'Loading photo…');
    // Skip transient selections when browsing a list with the keyboard.
    const ticket = request;
    timer = setTimeout(async () => {
      try {
        const result = await (photo.aerial ? loadAerial(photo.aerial) : loadImage(photo.url));
        if (ticket !== request) return;
        image = result;
        attribute(image, photo.aerial ? 'aria-label' : 'alt', () => buildingName(place) + ' · ' + local(...photo.caption));
        // Frame the correct wing in the preview. The dialog shows the full photograph.
        if (photo.focus != null) image.style.objectPosition = photo.focus + '% center';
        button.prepend(image);
        button.disabled = false;
      } catch {
        if (ticket === request) write(wait, 'Photo unavailable');
      }
    }, 120);
  }
  room.addEventListener('change', render);
  button.addEventListener('click', () => {
    const enlarged = image.cloneNode();
    enlarged.style.removeProperty('object-position');
    if (image instanceof HTMLCanvasElement) enlarged.getContext('2d').drawImage(image, 0, 0);
    enlarge(photos[room.selectedIndex], enlarged);
  });
  // Load the college's interactive photo sphere only on explicit request.
  panorama.addEventListener('click', () => {
    const view = photos[0].panorama;
    const frame = document.createElement('iframe');
    frame.title = local(...view.caption);
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = view.url;
    enlarge(view, frame);
  });
  get('close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => get('frame').replaceChildren());
  // Native Escape should close only the photograph.
  dialog.addEventListener('keydown', event => event.stopPropagation());
  return {
    clear,
    show(building, id, query) {
      place = building;
      photos = photosFor(id);
      room.replaceChildren();
      let group;
      photos.forEach((photo, i) => {
        if (photo.classroom && i && !photos[0].classroom && !group) {
          group = document.createElement('optgroup');
          attribute(group, 'label', () => local('Classrooms and lecture theatres', '課室及演講廳'));
          room.append(group);
        }
        const label = photo.aerial ? 'Aerial view'
          : photo.classroom || i ? () => local(...photo.caption) : 'Main photo';
        const choice = option(label, String(i));
        (group || room).append(choice);
        // Searching for a specific room (e.g. SC L5) should open its photo.
        if (query && photo.classroom) {
          const code = photo.caption[0].split(' (')[0].replace(/\s/g, '').toLowerCase();
          if (query === code) choice.selected = true;
        }
      });
      document.getElementById('place-rooms').hidden = photos.length < 2;
      render();
    },
  };
}

// Keep the English source of each UI string. Only refresh attached nodes on
// a language change, leaving the WebGL scene, camera and user input intact.
import messages from './data/map-zh.json' with { type: 'json' };
import directory from './data/cuhk-buildings.json' with { type: 'json' };

// Share directory translations with references to buildings in e.g. shuttle stops.
const ui = new Map(directory.places.map(p => [p.name, p.zh]));
for (const [key, text] of Object.entries(messages.ui)) ui.set(key, text);

export let language = 'en';
// OpenCC t2s mappings restricted to characters in this map's strings.
// Keep this subset in sync when adding new Traditional Chinese characters.
const simplified = new Map(messages.simplified.map(pair => [...pair]));
export function simplify(text) {
  return text.replace(/[\u3400-\u9fff]/g, c => simplified.get(c) || c);
}
export function local(en, zh) {
  return language === 'en' ? en : language === 'zh-Hans' ? simplify(zh) : zh;
}
export const chinese = key => ui.get(key);
export function t(source) {
  if (!source || language === 'en') return source;
  const zh = ui.get(source);
  return zh ? local(source, zh) : source;
}

const sources = new WeakMap();
function value(source) {
  return typeof source === 'function' ? source() : t(source);
}
export function translated(source) {
  const node = document.createTextNode(value(source));
  sources.set(node, source);
  return node;
}
export function write(el, source) {
  el.replaceChildren(translated(source));
}
export function option(source, id) {
  const el = new Option('', id);
  write(el, source);
  return el;
}
export function attribute(el, key, source) {
  el.setAttribute(key, value(source));
  sources.set(el.getAttributeNode(key), source);
}

const callbacks = new Set();
export function onLanguageChange(fn) {
  callbacks.add(fn);
}
function refresh(root, initial) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  function update(node) {
    if (!node) return;
    const key = initial ? node.nodeValue.trim() : sources.get(node);
    if (initial && ui.has(key)) sources.set(node, key);
    if (sources.has(node)) node.nodeValue = value(key);
  }
  for (let el = walker.nextNode(); el; el = walker.nextNode()) {
    if (el.nodeType === Node.TEXT_NODE) update(el);
    else if (initial) {
      for (const attr of ['title', 'aria-label', 'placeholder', 'label', 'alt']) update(el.getAttributeNode(attr));
    } else {
      // Includes bound attributes such as the language-specific CUHK map link.
      for (const attr of el.attributes) if (sources.has(attr)) update(attr);
    }
  }
}

export function initLanguage() {
  const picker = document.getElementById('map-language');
  const key = 'cuhk-map-language';
  function apply(initial) {
    language = picker.value;
    document.documentElement.lang = language;
    document.title = t('CUHK Campus Map · The Chinese University of Hong Kong');
    document.getElementById('language-short').textContent = {en:'EN','zh-Hant':'繁','zh-Hans':'简'}[language];
    refresh(document.body, initial);
    if (!initial) for (const fn of callbacks) fn();
  }
  try {
    const saved = localStorage.getItem(key);
    if ([...picker.options].some(o => o.value === saved)) picker.value = saved;
  } catch { /* Storage may be unavailable in an embedded browser. */ }
  apply(true);
  picker.addEventListener('change', () => {
    try { localStorage.setItem(key, picker.value); } catch { /* In-memory preference. */ }
    apply(false);
  });
}

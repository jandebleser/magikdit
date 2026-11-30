import { analyzeProduct, ALL_GROUPS } from './analyze.js';
import { GROUPS, GROUP_HELP } from './fodmap-data.js';

const API = 'https://world.openfoodfacts.org';
const FIELDS = [
  'code', 'product_name', 'product_name_nl', 'product_name_fr', 'product_name_en', 'generic_name', 'brands',
  'quantity', 'product_quantity', 'product_quantity_unit', 'serving_size', 'serving_quantity', 'lang', 'ingredients_lc',
  'ingredients_text', 'ingredients_text_nl', 'ingredients_text_fr', 'ingredients_text_en', 'ingredients_text_de',
  'ingredients', 'nutriments', 'labels_tags', 'image_front_small_url',
].join(',');
const HISTORY_MAX = 40;
const CACHE_DAYS = 7;

// ---------- text ----------

const T = {
  nl: {
    scan: 'Scan een barcode', lookup: 'Zoek', recent: 'Recent gescand', noHistory: 'Nog niets gescand.',
    codePlaceholder: 'Of typ de barcode', settings: 'Instellingen', stop: 'Stoppen', torch: 'Lamp', done: 'Klaar',
    scanHint: 'Houd de barcode in het kader', scanStarting: 'Camera starten…',
    sensitiveTitle: 'Waar let je op?',
    sensitiveHelp: 'In de eliminatiefase staat alles aan. Zet een groep uit zodra je weet dat je die verdraagt.',
    language: 'Taal',
    disclaimer: 'De beoordeling is een schatting op basis van de ingrediëntenlijst en algemene richtwaarden. Het is geen medisch advies en geen officiële Monash-meting. Twijfel je, volg dan je diëtist.',
    attribution: 'Productgegevens: Open Food Facts (Open Database License).',
    loading: 'Product opzoeken…', scanNext: 'Scan volgende',
    ok: 'Mag', limited: 'Beperkt', caution: 'Let op', avoid: 'Liever niet', unknown: 'Onbekend',
    okNone: 'Geen bekende FODMAP-bronnen in de ingrediënten.',
    okPortion: 'Een normale portie past binnen de richtlijn.',
    upTo: 'tot ongeveer', maxAbout: 'maximaal ongeveer', perSitting: 'per keer',
    cautionSmall: 'Bevat {name}, maar in een klein aandeel. In de eliminatiefase liever vermijden.',
    avoidText: 'Alleen een heel kleine hoeveelheid (ongeveer {amount}) past binnen de richtlijn.',
    unknownNoList: 'Open Food Facts heeft geen ingrediëntenlijst van dit product. Lees het etiket.',
    nameHints: 'De naam doet denken aan: {names}.',
    notFound: 'Dit product staat niet in Open Food Facts.', notFoundHelp: 'Je kunt het daar zelf toevoegen met een foto van het etiket.',
    addProduct: 'Product toevoegen op Open Food Facts',
    offline: 'Geen verbinding. Controleer je internet en probeer opnieuw.',
    unavailable: 'Open Food Facts reageert nu niet. Probeer het zo nog eens.',
    retry: 'Opnieuw proberen',
    serving1: '≈ {n} portie van {size}', servingN: '≈ {n} porties van {size}',
    packShare: '{frac} van de verpakking', packLabel: 'Deel van de verpakking ({size})',
    why: 'Waar het om gaat', share: '{p}% van het product', shareAbout: '± {p}%', shareMax: 'hooguit {p}%', shareTiny: 'minder dan 1%',
    foundAs: 'Op het etiket: “{text}”', otherList: 'staat alleen in een andere taalversie van de lijst',
    potent: 'al in kleine hoeveelheid', dried: 'gedroogd of geconcentreerd',
    aloneLimit: 'alleen hierdoor: max. {amount}', minor: 'Ook aanwezig, in kleine hoeveelheid ({n})',
    ignoredTitle: 'Niet meegeteld (staat uit bij instellingen)',
    noteLactoseFree: 'Lactosevrij volgens het etiket: melkbestanddelen zijn niet meegeteld.',
    noteLactoseTable: 'Lactose komt uit de voedingswaardetabel: {v} g per 100 {unit}.',
    noteListsDiffer: 'De ingrediëntenlijsten in verschillende talen komen niet overeen. Alles wat in één ervan staat is meegeteld.',
    noteShortList: 'De ingrediëntenlijst is erg kort en mogelijk onvolledig.',
    noteEstimate: 'Aandelen zonder percentage op het etiket zijn geschat uit de volgorde van de ingrediënten.',
    ingredients: 'Ingrediënten', viewOnOff: 'Bekijk of verbeter dit product op Open Food Facts',
    barcode: 'Barcode {code}', cameraDenied: 'Geen toegang tot de camera. Geef toestemming in de browserinstellingen, of typ de barcode.',
    cameraMissing: 'Geen camera gevonden. Typ de barcode.', cameraInsecure: 'De camera werkt alleen via https.',
    invalidCode: 'Dat is geen geldige barcode.',
  },
  en: {
    scan: 'Scan a barcode', lookup: 'Look up', recent: 'Recently scanned', noHistory: 'Nothing scanned yet.',
    codePlaceholder: 'Or type the barcode', settings: 'Settings', stop: 'Stop', torch: 'Light', done: 'Done',
    scanHint: 'Hold the barcode inside the frame', scanStarting: 'Starting camera…',
    sensitiveTitle: 'What do you react to?',
    sensitiveHelp: 'During the elimination phase everything is on. Switch a group off once you know you tolerate it.',
    language: 'Language',
    disclaimer: 'The rating is an estimate based on the ingredient list and general guideline values. It is not medical advice and not an official Monash measurement. When in doubt, follow your dietitian.',
    attribution: 'Product data: Open Food Facts (Open Database License).',
    loading: 'Looking up product…', scanNext: 'Scan next',
    ok: 'Fine', limited: 'Limited', caution: 'Careful', avoid: 'Better not', unknown: 'Unknown',
    okNone: 'No known FODMAP sources in the ingredients.',
    okPortion: 'A normal portion fits within the guideline.',
    upTo: 'up to about', maxAbout: 'at most about', perSitting: 'per sitting',
    cautionSmall: 'Contains {name}, but only a small share. Better avoided during the elimination phase.',
    avoidText: 'Only a very small amount (about {amount}) fits within the guideline.',
    unknownNoList: 'Open Food Facts has no ingredient list for this product. Read the label.',
    nameHints: 'The name suggests: {names}.',
    notFound: 'This product is not in Open Food Facts.', notFoundHelp: 'You can add it there yourself with a photo of the label.',
    addProduct: 'Add the product on Open Food Facts',
    offline: 'No connection. Check your internet and try again.',
    unavailable: 'Open Food Facts is not responding right now. Try again in a moment.',
    retry: 'Try again',
    serving1: '≈ {n} serving of {size}', servingN: '≈ {n} servings of {size}',
    packShare: '{frac} of the pack', packLabel: 'Share of the pack ({size})',
    why: 'What matters here', share: '{p}% of the product', shareAbout: '± {p}%', shareMax: 'at most {p}%', shareTiny: 'less than 1%',
    foundAs: 'On the label: “{text}”', otherList: 'only listed in another language version',
    potent: 'even in small amounts', dried: 'dried or concentrated',
    aloneLimit: 'this alone: max. {amount}', minor: 'Also present, in small amounts ({n})',
    ignoredTitle: 'Not counted (switched off in settings)',
    noteLactoseFree: 'Lactose-free according to the label: dairy ingredients were not counted.',
    noteLactoseTable: 'Lactose is taken from the nutrition table: {v} g per 100 {unit}.',
    noteListsDiffer: 'The ingredient lists in different languages do not match. Everything found in any of them was counted.',
    noteShortList: 'The ingredient list is very short and may be incomplete.',
    noteEstimate: 'Shares without a percentage on the label are estimated from the order of the ingredients.',
    ingredients: 'Ingredients', viewOnOff: 'View or improve this product on Open Food Facts',
    barcode: 'Barcode {code}', cameraDenied: 'No access to the camera. Allow it in the browser settings, or type the barcode.',
    cameraMissing: 'No camera found. Type the barcode.', cameraInsecure: 'The camera only works over https.',
    invalidCode: 'That is not a valid barcode.',
  },
};

// ---------- state ----------

function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* private mode or full: the app works without it */ }
}
function drop(key) {
  try {
    localStorage.removeItem(key);
  } catch { /* ignore */ }
}

const settings = { lang: (navigator.language || 'nl').toLowerCase().startsWith('nl') ? 'nl' : 'en', groups: [...ALL_GROUPS], ...load('fodmap.settings', {}) };
if (!T[settings.lang]) settings.lang = 'nl';
settings.groups = settings.groups.filter((g) => ALL_GROUPS.includes(g));
let history = load('fodmap.history', []);
let current = null; // { code, product } shown in the result view

const t = (key, vars = {}) => (T[settings.lang][key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const $ = (id) => document.getElementById(id);

function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
  return el;
}
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#i-${name}`);
  svg.append(use);
  return svg;
}

// ---------- formatting ----------

const nf = (n, digits = 0) => new Intl.NumberFormat(settings.lang, { maximumFractionDigits: digits }).format(n);
const amount = (n, unit) => `${nf(n)} ${unit}`;

function halves(n) {
  const v = Math.floor(n * 2) / 2;
  const whole = Math.floor(v);
  return (whole ? String(whole) : '') + (v % 1 ? '½' : '');
}
function packFraction(f) {
  const steps = [[3 / 4, '¾'], [2 / 3, '⅔'], [1 / 2, '½'], [1 / 3, '⅓'], [1 / 4, '¼'], [1 / 5, '⅕'], [1 / 8, '⅛'], [1 / 10, '⅒']];
  const step = steps.find(([v]) => f >= v);
  return step ? step[1] : null;
}
function shareText(hit) {
  if (hit.share < 1) return t('shareTiny');
  const p = nf(hit.share, hit.share < 10 ? 1 : 0);
  if (hit.known) return t('share', { p });
  return hit.item.strict ? t('shareMax', { p }) : t('shareAbout', { p });
}
function productName(p) {
  return p[`product_name_${settings.lang}`] || p.product_name || p.product_name_nl || p.product_name_fr || p.product_name_en || p.generic_name || '';
}
function brandOf(p) {
  return String(p.brands || '').split(',')[0].trim();
}

// ---------- Open Food Facts ----------

function validBarcode(code) {
  if (!/^\d{8}$|^\d{12,14}$/.test(code)) return false;
  const digits = [...code].map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((acc, d, i) => acc + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

async function fetchJson(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (res.status === 404) return { status: 0 };
    return await res.json(); // an overloaded server answers with an HTML page: that throws here
  } finally {
    clearTimeout(timer);
  }
}

// Returns the product, or null when Open Food Facts does not know the barcode.
async function fetchProduct(code) {
  const cached = load(`fodmap.p.${code}`, null);
  if (cached && Date.now() - cached.t < CACHE_DAYS * 864e5) return cached.product;
  const url = `${API}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`;
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const data = await fetchJson(url);
      if (!data || data.status === 0 || !data.product) return null;
      save(`fodmap.p.${code}`, { t: Date.now(), product: data.product });
      return data.product;
    } catch (err) {
      lastError = err;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 1200));
    }
  }
  if (cached) return cached.product; // stale beats nothing
  throw lastError;
}

// ---------- views ----------

const views = { home: $('view-home'), scan: $('view-scan'), result: $('view-result') };
function show(name) {
  for (const [key, el] of Object.entries(views)) el.hidden = key !== name;
  window.scrollTo(0, 0);
}

function applyStaticText() {
  document.documentElement.lang = settings.lang;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  $('code-input').placeholder = t('codePlaceholder');
  $('code-input').setAttribute('aria-label', t('codePlaceholder'));
  $('btn-settings').setAttribute('aria-label', t('settings'));
  $('lang-select').value = settings.lang;
  renderToggles();
}

function verdictLabel(r) {
  if (r.verdict === 'limited' && r.unlimited) return t('caution');
  return t(r.verdict);
}

function renderHistory() {
  const list = $('history');
  list.replaceChildren(
    ...history.map((e) =>
      h('li', {},
        h('button', { type: 'button', onclick: () => go(e.code) },
          h('span', { class: 'name' }, h('b', {}, e.name || e.code), h('span', {}, e.brand || t('barcode', { code: e.code }))),
          h('span', { class: `pill v-${e.verdict}` }, e.verdict === 'limited' && e.portion ? `${t('limited')} · ${amount(e.portion, e.unit || 'g')}` : t(e.verdict)),
        ),
      ),
    ),
  );
  list.hidden = history.length === 0;
  $('history-empty').hidden = history.length > 0;
}

function remember(code, product, r) {
  history = history.filter((e) => e.code !== code);
  history.unshift({ code, name: productName(product), brand: brandOf(product), verdict: r.verdict, portion: r.unlimited ? null : r.portion, unit: r.unit });
  for (const old of history.splice(HISTORY_MAX)) drop(`fodmap.p.${old.code}`);
  save('fodmap.history', history);
}

function scanAgainButton() {
  return h('button', { class: 'btn primary big sticky-scan', type: 'button', onclick: () => go('scan') }, icon('scan'), h('span', {}, t('scanNext')));
}

function renderMessage(code, title, text, extra) {
  views.result.replaceChildren(
    h('div', { class: 'verdict v-unknown' }, h('div', { class: 'head' }, icon('unknown'), h('b', {}, title)), h('p', {}, text), extra),
    h('p', { class: 'empty' }, t('barcode', { code })),
    scanAgainButton(),
  );
  show('result');
}

function verdictCard(r) {
  const card = h('div', { class: `verdict v-${r.verdict}` });
  card.append(h('div', { class: 'head' }, icon(r.verdict), h('b', {}, verdictLabel(r))));
  const top = r.hits[0];
  const topName = top ? top.item[settings.lang] : '';

  if (r.verdict === 'unknown') {
    card.append(h('p', {}, t('unknownNoList')));
    if (r.nameHints.length) card.append(h('p', {}, t('nameHints', { names: r.nameHints.map((i) => i[settings.lang]).join(', ') })));
    return card;
  }
  if (r.portion == null) {
    card.append(h('p', {}, t('okNone')));
    return card;
  }
  if (r.verdict === 'avoid') {
    card.append(h('p', {}, t('avoidText', { amount: amount(r.portion, r.unit) })));
    return card;
  }
  if (r.verdict === 'limited' && r.unlimited) {
    card.append(h('p', {}, t('cautionSmall', { name: topName.toLowerCase() })));
    return card;
  }
  if (r.verdict === 'ok') card.append(h('p', {}, t('okPortion')));
  if (!r.unlimited) {
    card.append(
      h('div', { class: 'amount' },
        h('span', { class: 'lead' }, r.verdict === 'ok' ? t('upTo') : t('maxAbout')),
        h('span', { class: 'num' }, nf(r.portion)),
        h('span', { class: 'unit' }, r.unit),
        h('span', { class: 'per' }, t('perSitting')),
      ),
    );
    const parts = [];
    if (r.servings && r.servings >= 0.5 && r.servings < 20) {
      const n = halves(r.servings);
      parts.push(t(r.servings >= 1.5 ? 'servingN' : 'serving1', { n, size: amount(r.serving, r.unit) }));
    }
    const frac = r.packFraction && r.packFraction < 0.95 ? packFraction(r.packFraction) : null;
    if (frac) parts.push(t('packShare', { frac }));
    if (parts.length) card.append(h('p', { class: 'equiv' }, parts.join(' · ')));
    if (r.packFraction && r.packFraction < 0.95) {
      card.append(
        h('div', { class: 'packbar', role: 'img', 'aria-label': t('packLabel', { size: amount(r.pack, r.unit) }) },
          h('i', { style: `width:${Math.max(3, Math.round(r.packFraction * 100))}%` })),
        h('p', { class: 'packbar-label' }, t('packLabel', { size: amount(r.pack, r.unit) })),
      );
    }
  }
  return card;
}

function hitRow(hit, withLimit) {
  const chips = hit.item.groups.map((g) => h('span', { class: 'chip' }, GROUPS[g][settings.lang]));
  if (hit.item.strict) chips.push(h('span', { class: 'chip potent' }, t('potent')));
  if (hit.dried && hit.item.dry) chips.push(h('span', { class: 'chip' }, t('dried')));
  const details = [];
  if (hit.text) details.push(t('foundAs', { text: hit.text }));
  if (hit.otherSource) details.push(t('otherList'));
  if (withLimit && hit.alone < 1000) details.push(t('aloneLimit', { amount: amount(Math.max(1, Math.floor(hit.alone)), withLimit) }));
  return h('div', { class: 'hit' },
    h('div', { class: 'row' }, h('b', {}, hit.item[settings.lang]), h('span', { class: 'share' }, shareText(hit))),
    h('div', { class: 'chips' }, chips),
    details.length ? h('span', { class: 'found' }, details.join(' · ')) : null,
  );
}

function renderResult(code, product) {
  const r = analyzeProduct(product, { groups: settings.groups });
  current = { code, product };
  remember(code, product, r);

  const name = productName(product) || t('barcode', { code });
  const sub = [brandOf(product), product.quantity].filter(Boolean).join(' · ');
  const img = typeof product.image_front_small_url === 'string' && product.image_front_small_url.startsWith('https://') ? product.image_front_small_url : null;
  const nodes = [
    h('div', { class: 'product' },
      img ? h('img', { src: img, alt: '', referrerpolicy: 'no-referrer', onerror: (e) => e.target.remove() }) : null,
      h('div', { class: 'meta' }, h('h2', {}, name), sub ? h('p', {}, sub) : null)),
    verdictCard(r),
  ];

  if (r.hits.length) {
    // Lead with what drives the verdict; fold away traces that barely count.
    const main = r.hits.filter((hit, i) => i === 0 || hit.item.strict || hit.load >= 0.1 * r.hits[0].load);
    const minor = r.hits.filter((hit) => !main.includes(hit));
    const showLimit = r.hits.length > 1 ? r.unit : null;
    nodes.push(
      h('div', { class: 'card' },
        h('h3', { class: 'section-title' }, t('why')),
        main.map((hit) => hitRow(hit, showLimit)),
        minor.length ? h('details', { class: 'minor' }, h('summary', {}, t('minor', { n: minor.length })), minor.map((hit) => hitRow(hit, null))) : null),
    );
  }
  if (r.ignored.length) {
    nodes.push(h('div', { class: 'card' }, h('h3', { class: 'section-title' }, t('ignoredTitle')), r.ignored.map((hit) => hitRow(hit, null))));
  }

  const notes = [];
  if (r.notes.includes('lactoseFree')) notes.push(t('noteLactoseFree'));
  if (r.notes.includes('lactoseTable')) notes.push(t('noteLactoseTable', { v: nf(r.lactose100, 1), unit: r.unit }));
  if (r.notes.includes('listsDiffer')) notes.push(t('noteListsDiffer'));
  if (r.notes.includes('shortList')) notes.push(t('noteShortList'));
  if (r.hits.some((x) => !x.known)) notes.push(t('noteEstimate'));
  if (notes.length) nodes.push(h('ul', { class: 'notes' }, notes.map((n) => h('li', {}, n))));

  const text = product[`ingredients_text_${settings.lang}`] || product.ingredients_text || product.ingredients_text_nl || product.ingredients_text_fr || product.ingredients_text_en;
  if (text) nodes.push(h('details', { class: 'card' }, h('summary', {}, t('ingredients')), h('p', {}, String(text).replace(/_/g, ''))));

  nodes.push(
    h('div', { class: 'links' },
      h('a', { href: `${API}/product/${encodeURIComponent(code)}`, target: '_blank', rel: 'noopener' }, t('viewOnOff')),
      h('span', {}, t('barcode', { code })),
      h('span', {}, t('disclaimer'))),
    scanAgainButton(),
  );
  views.result.replaceChildren(...nodes);
  show('result');
}

let lookupSeq = 0;
async function lookup(code) {
  const seq = ++lookupSeq;
  current = null;
  views.result.replaceChildren(h('div', { class: 'loading', role: 'status' }, h('span', { class: 'spinner' }), t('loading')));
  show('result');
  try {
    const product = await fetchProduct(code);
    if (seq !== lookupSeq) return; // a newer scan replaced this one
    if (!product) {
      renderMessage(code, t('unknown'), `${t('notFound')} ${t('notFoundHelp')}`,
        h('p', {}, h('a', { href: `${API}/cgi/product.pl?type=add&code=${encodeURIComponent(code)}`, target: '_blank', rel: 'noopener' }, t('addProduct'))));
      return;
    }
    renderResult(code, product);
  } catch {
    if (seq !== lookupSeq) return;
    renderMessage(code, t('unknown'), navigator.onLine === false ? t('offline') : t('unavailable'),
      h('button', { class: 'btn', type: 'button', onclick: () => lookup(code) }, t('retry')));
  }
}

// ---------- scanner ----------

const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
let detectorPromise = null;
let stream = null;
let scanning = false;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error(`could not load ${src}`));
    document.head.append(s);
  });
}

// The part of the camera frame that lies inside the on-screen frame (plus a
// margin), and the size to analyse it at. Reading only that keeps each read fast.
const SCAN_MAX_WIDTH = 960;

function frameRegion(video) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const cw = video.clientWidth;
  const ch = video.clientHeight;
  if (!vw || !vh || !cw || !ch) return null;
  const scale = Math.max(cw / vw, ch / vh); // the preview uses object-fit: cover
  const sw = Math.round(Math.min(cw / scale, vw) * 0.9);
  const sh = Math.round(Math.min(ch / scale, vh, sw * 0.75));
  const outW = Math.min(sw, SCAN_MAX_WIDTH);
  return { sx: Math.round((vw - sw) / 2), sy: Math.round((vh - sh) / 2), sw, sh, outW, outH: Math.round((outW * sh) / sw) };
}

const grabCanvas = document.createElement('canvas');
const grabCtx = grabCanvas.getContext('2d', { willReadFrequently: true });

// The region as pixels, for the bundled reader.
function grabPixels(video) {
  const r = frameRegion(video);
  if (!r) return null;
  if (grabCanvas.width !== r.outW || grabCanvas.height !== r.outH) {
    grabCanvas.width = r.outW;
    grabCanvas.height = r.outH;
  }
  grabCtx.drawImage(video, r.sx, r.sy, r.sw, r.sh, 0, 0, r.outW, r.outH);
  return grabCtx.getImageData(0, 0, r.outW, r.outH);
}

// The region as an ImageBitmap, for the browser's own reader. The browser
// crops it without bringing the whole camera frame into the page's memory.
function grabBitmap(video) {
  const r = frameRegion(video);
  if (!r) return null;
  const resize = r.sw > r.outW * 1.25 ? { resizeWidth: r.outW, resizeHeight: r.outH } : undefined;
  return createImageBitmap(video, r.sx, r.sy, r.sw, r.sh, resize);
}

// Starts the background thread; it reports which reader it ended up with.
function startWorker(zxingOnly) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(zxingOnly ? 'scan-worker.js#zxing' : 'scan-worker.js');
    const waiting = new Map();
    let seq = 0;
    const fail = (message) => {
      clearTimeout(timer);
      for (const reply of waiting.values()) reply.reject(new Error(message));
      waiting.clear();
      worker.terminate();
      reject(new Error(message));
    };
    const timer = setTimeout(() => fail('scan worker did not start'), 8000);
    worker.onerror = () => fail('scan worker failed');
    worker.onmessage = ({ data }) => {
      if (data.failed) return fail('scan worker failed');
      if (data.ready) {
        clearTimeout(timer);
        return resolve({
          engine: data.engine,
          send(frame, transfer) {
            return new Promise((res, rej) => {
              const id = ++seq;
              waiting.set(id, { resolve: res, reject: rej });
              worker.postMessage({ id, ...frame }, transfer);
            });
          },
        });
      }
      const reply = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) reply?.reject(new Error(data.error));
      else reply?.resolve(data.codes);
    };
  });
}

// The bundled ZXing reader on a background thread.
function zxingWorkerMode(worker) {
  return {
    name: 'zxing-worker',
    interval: 120,
    detect(video) {
      const pixels = grabPixels(video);
      if (!pixels) return Promise.resolve([]);
      return worker.send({ width: pixels.width, height: pixels.height, buffer: pixels.data.buffer }, [pixels.data.buffer]);
    },
  };
}

// Last resort when background threads are unavailable: same reader on the page itself.
async function zxingPageMode() {
  await loadScript('vendor/barcode-detector-ponyfill.js');
  const api = window.BarcodeDetectionAPI;
  api.prepareZXingModule({
    overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? new URL(`vendor/${path}`, document.baseURI).href : prefix + path) },
  });
  const detector = new api.BarcodeDetector({ formats: FORMATS });
  return {
    name: 'zxing-page',
    interval: 120,
    detect: (video) => { const pixels = grabPixels(video); return pixels ? detector.detect(pixels) : Promise.resolve([]); },
  };
}

// The browser's own reader (Chrome on Android), fed with cropped bitmaps.
function nativeMode(name, read) {
  return {
    name,
    interval: 160,
    read,
    async detect(video) {
      const bitmap = await grabBitmap(video);
      return bitmap ? withTimeout(read(bitmap), 2000) : [];
    },
  };
}

// A read that never answers counts as a failed read.
function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('no answer')), ms))]);
}

async function pageNativeDetector() {
  if (!('BarcodeDetector' in window)) return null;
  try {
    const supported = await window.BarcodeDetector.getSupportedFormats();
    if (!supported.includes('ean_13')) return null;
    return new window.BarcodeDetector({ formats: FORMATS.filter((f) => supported.includes(f)) });
  } catch {
    return null;
  }
}

// A drawn EAN-13 barcode. A way of reading is only used if it reads this one.
const TEST_CODE = '4006381333931';

function testBarcode() {
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  const flip = (bits) => [...bits].map((b) => (b === '0' ? '1' : '0')).join('');
  const digits = [...TEST_CODE].map(Number);
  let bits = '101';
  for (let i = 1; i <= 6; i++) bits += PARITY[digits[0]][i - 1] === 'L' ? L[digits[i]] : [...flip(L[digits[i]])].reverse().join('');
  bits += '01010';
  for (let i = 7; i <= 12; i++) bits += flip(L[digits[i]]);
  bits += '101';
  const unit = 4;
  const margin = 48;
  const canvas = document.createElement('canvas');
  canvas.width = bits.length * unit + 2 * margin;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000';
  [...bits].forEach((bit, i) => { if (bit === '1') ctx.fillRect(margin + i * unit, 30, unit, 160); });
  return canvas;
}

async function readsTestBarcode(mode) {
  try {
    const bitmap = await createImageBitmap(testBarcode());
    const codes = await withTimeout(mode.read(bitmap), 3000);
    return codes.some((c) => c.rawValue === TEST_CODE);
  } catch {
    return false;
  }
}

// Picks how to read barcodes. The browser's own reader comes first, on the
// background thread if it works there, else on the page; then the bundled
// ZXing reader (iPhone, Firefox, desktop). If a way of reading starts failing
// while in use, the next one takes over.
async function createDetector() {
  const worker = await startWorker().catch(() => null);
  const candidates = [];
  if (worker?.engine === 'native') candidates.push(nativeMode('native-worker', (bitmap) => worker.send({ bitmap }, [bitmap])));
  const own = await pageNativeDetector();
  if (own) candidates.push(nativeMode('native-page', async (bitmap) => { try { return await own.detect(bitmap); } finally { bitmap.close(); } }));
  const usable = [];
  for (const mode of candidates) if (await readsTestBarcode(mode)) usable.push(mode);

  const zxing = async () => {
    try {
      return zxingWorkerMode(worker?.engine === 'zxing' ? worker : await startWorker(true));
    } catch {
      return zxingPageMode();
    }
  };
  let current = usable.shift() || (await zxing());
  let failures = 0;
  return {
    get name() { return current.name; },
    get interval() { return current.interval; },
    async detect(video) {
      try {
        const codes = await current.detect(video);
        failures = 0;
        return codes;
      } catch {
        if (++failures >= 3 && current.read) { // only the browser's own reader has something to fall back to
          current = usable.shift() || (await zxing());
          failures = 0;
        }
        return [];
      }
    },
  };
}

// Open the app as "/?debug" to see what the scanner is doing on this phone.
const DEBUG = new URLSearchParams(location.search).has('debug');
let diagnostics = null;

function startDiagnostics(video, track, detector) {
  const el = $('scan-debug');
  el.hidden = false;
  el.textContent = 'measuring…';
  const SECONDS = 2;
  let alive = true;
  let frames = 0;
  let frameGap = 0;
  let lastFrame = 0;
  let pageGap = 0;
  let lastPaint = performance.now();
  let reads = [];
  const onFrame = (now) => {
    if (!alive) return;
    if (lastFrame) frameGap = Math.max(frameGap, now - lastFrame);
    lastFrame = now;
    frames++;
    video.requestVideoFrameCallback(onFrame);
  };
  video.requestVideoFrameCallback?.(onFrame);
  const onPaint = (now) => {
    if (!alive) return;
    pageGap = Math.max(pageGap, now - lastPaint);
    lastPaint = now;
    requestAnimationFrame(onPaint);
  };
  requestAnimationFrame(onPaint);
  const timer = setInterval(() => {
    const s = track.getSettings();
    const mean = reads.length ? Math.round(reads.reduce((a, b) => a + b, 0) / reads.length) : 0;
    el.textContent = [
      `reader: ${detector.name}`,
      `camera: ${s.width}×${s.height} @ ${Math.round(s.frameRate || 0)}`,
      `preview: ${Math.round(frames / SECONDS)} frames/s, longest gap ${Math.round(frameGap)} ms`,
      `page: longest gap ${Math.round(pageGap)} ms`,
      `reads: ${Math.round(reads.length / SECONDS)}/s, ${mean} ms each (max ${Math.round(Math.max(0, ...reads))})`,
    ].join('\n');
    frames = 0;
    frameGap = 0;
    pageGap = 0;
    reads = [];
  }, SECONDS * 1000);
  return {
    read: (ms) => reads.push(ms),
    stop() {
      alive = false;
      clearInterval(timer);
      el.hidden = true;
    },
  };
}

function stopScan() {
  scanning = false;
  diagnostics?.stop();
  diagnostics = null;
  if (stream) for (const track of stream.getTracks()) track.stop();
  stream = null;
  $('video').srcObject = null;
  $('btn-torch').hidden = true;
}

function homeMessage(text) {
  const el = $('home-message');
  el.textContent = text || '';
  el.hidden = !text;
}

async function startScan() {
  homeMessage('');
  if (!navigator.mediaDevices?.getUserMedia) {
    homeMessage(t(window.isSecureContext ? 'cameraMissing' : 'cameraInsecure'));
    return go('');
  }
  show('scan');
  $('scan-hint').textContent = t('scanStarting');
  scanning = true;
  try {
    detectorPromise ??= createDetector();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
    });
    if (!scanning) return stopScan(); // left the view while the permission prompt was open
    const video = $('video');
    video.srcObject = stream;
    await video.play().catch(() => {});
    const track = stream.getVideoTracks()[0];
    if (track.getCapabilities?.().torch) {
      let on = false;
      $('btn-torch').hidden = false;
      $('btn-torch').onclick = () => track.applyConstraints({ advanced: [{ torch: (on = !on) }] }).catch(() => {});
    }
    if (track.getCapabilities?.().focusMode?.includes('continuous')) {
      track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
    }
    const detector = await detectorPromise;
    $('scan-hint').textContent = t('scanHint');
    if (DEBUG && scanning) diagnostics = startDiagnostics(video, track, detector);
    while (scanning) {
      const started = performance.now();
      if (video.readyState >= 2) {
        const found = await detector.detect(video).catch(() => []);
        diagnostics?.read(performance.now() - started);
        const hit = found.find((c) => (c.format === 'upc_e' ? /^\d{6,8}$/.test(c.rawValue) : validBarcode(c.rawValue)));
        if (hit && scanning) {
          navigator.vibrate?.(60);
          return go(hit.rawValue);
        }
      }
      // Six to eight reads a second, and always a breather between two reads.
      await new Promise((r) => setTimeout(r, Math.max(40, detector.interval - (performance.now() - started))));
    }
  } catch (err) {
    detectorPromise = null;
    stopScan();
    homeMessage(t(err?.name === 'NotAllowedError' || err?.name === 'SecurityError' ? 'cameraDenied' : 'cameraMissing'));
    go('');
  }
}

// ---------- routing: "#scan", "#<barcode>" or nothing ----------

function go(target) {
  if (location.hash.slice(1) === target) route();
  else location.hash = target;
}

function route() {
  const target = decodeURIComponent(location.hash.slice(1));
  if (target !== 'scan') stopScan();
  if (target === 'scan') startScan();
  else if (/^\d{6,14}$/.test(target)) lookup(target);
  else {
    renderHistory();
    show('home');
  }
}

// ---------- settings ----------

function renderToggles() {
  $('group-toggles').replaceChildren(
    ...ALL_GROUPS.map((g) => {
      const input = h('input', { type: 'checkbox', id: `group-${g}`, checked: settings.groups.includes(g) });
      input.addEventListener('change', () => {
        settings.groups = ALL_GROUPS.filter((x) => $(`group-${x}`).checked);
        save('fodmap.settings', settings);
      });
      return h('label', { for: `group-${g}` }, h('span', {}, GROUPS[g][settings.lang], h('small', {}, GROUP_HELP[g][settings.lang])), input);
    }),
  );
}

$('btn-settings').addEventListener('click', () => $('settings').showModal());
$('settings').addEventListener('close', () => {
  if (current && !views.result.hidden) renderResult(current.code, current.product);
});
$('lang-select').addEventListener('change', (e) => {
  settings.lang = e.target.value;
  save('fodmap.settings', settings);
  applyStaticText();
  renderHistory();
});
$('btn-scan').addEventListener('click', () => go('scan'));
$('btn-stop').addEventListener('click', () => go(''));
$('home-link').addEventListener('click', (e) => {
  e.preventDefault();
  go('');
});
$('manual').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('code-input').value.replace(/\D/g, '');
  if (!validBarcode(code)) return homeMessage(t('invalidCode'));
  homeMessage('');
  $('code-input').value = '';
  go(code);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && scanning) go('');
});
window.addEventListener('hashchange', route);

applyStaticText();
route();

if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Pure analysis: Open Food Facts product -> FODMAP verdict and portion estimate.
// No DOM, no network, so it runs unchanged in the browser and under `node --test`.

import { ITEMS, SAFE, DRIED, POLYOL_FROM_TABLE } from './fodmap-data.js';

export const ALL_GROUPS = ['fructan', 'gos', 'lactose', 'fructose', 'sorbitol', 'mannitol'];
const TEXT_LANGS = ['nl', 'fr', 'en', 'de'];
const LACTOSE_LIMIT_G = 1;

export function normalize(s) {
  return String(s ?? '')
    .toLowerCase()
    .replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
}

// ---------- ingredient text -> tree ----------

const TRACE = /\b(kan|kunnen|may|peut|peuvent|kann|konnen)\b.*\b(bevat|bevatten|contain|contenir|enthalten)\b|sporen van|traces? (of|de|d|eventuelles?|possibles?)\b|spuren von|geproduceerd in|gemaakt in een|fabrique dans|made in a|hergestellt in/;
// "Cocoa: 30% minimum" and similar statements that follow the list on the label.
const STATEMENT = /\b(minimum|minimaal|minstens|ten minste|mindestens|at least|au moins)\b|cacaobestanddelen|cocoa solids|kakao ?anteil/;
const FROM_CONCENTRATE = /\b(uit|van|from|aus|a base de|a partir de)\b[ a-z]*(concentra|concentre|konzentrat)/;

function isDried(names) {
  return names.some((n) => DRIED.test(n) && !FROM_CONCENTRATE.test(n));
}
const OPEN = '([{';
const CLOSE = ')]}';

function splitTopLevel(str) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (OPEN.includes(ch)) depth++;
    else if (CLOSE.includes(ch)) depth = Math.max(0, depth - 1);
    // A comma between two digits is a decimal comma ("7,4%"), not a separator.
    const decimal = ch === ',' && /\d/.test(str[i - 1] ?? '') && /\d/.test(str[i + 1] ?? '');
    if (depth === 0 && (ch === ';' || (ch === ',' && !decimal))) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}

function readPercent(s) {
  const m = /(\d+(?:[.,]\d+)?)\s*%/.exec(s);
  if (!m) return null;
  const v = parseFloat(m[1].replace(',', '.'));
  return v > 0 && v <= 100 ? v : null;
}

function parseEntry(seg) {
  let name = '';
  let inner = '';
  let depth = 0;
  for (const ch of seg) {
    if (OPEN.includes(ch)) {
      if (depth > 0) inner += ch;
      depth++;
    } else if (CLOSE.includes(ch)) {
      depth = Math.max(0, depth - 1);
      if (depth > 0) inner += ch;
      else inner += ',';
    } else if (depth > 0) inner += ch;
    else name += ch;
  }
  // "emulsifier: lecithins" -> keep what follows the label.
  const colon = name.lastIndexOf(':');
  if (colon >= 0 && name.slice(colon + 1).trim()) name = name.slice(colon + 1);
  let percent = readPercent(name);
  name = name.replace(/\d+(?:[.,]\d+)?\s*%/g, ' ').replace(/[_*]/g, ' ').replace(/\s+/g, ' ').trim();

  let children = [];
  for (const part of splitTopLevel(inner)) {
    const bare = part.replace(/\d+(?:[.,]\d+)?\s*%/g, '').replace(/[^\p{L}]/gu, '');
    if (!bare) {
      percent ??= readPercent(part); // "(2,3%)"
      continue;
    }
    const child = parseEntry(part);
    if (child) children.push(child);
  }
  if (!name && !children.length) return null;
  if (!name && children.length === 1) return { ...children[0], percent: children[0].percent ?? percent };
  return { text: name, names: [normalize(name)], percent, children };
}

export function parseIngredientText(text) {
  if (!text || !text.trim()) return [];
  const sentences = String(text).split(/\.(?=\s|$)|[\r\n]+/).filter((s) => s && s.trim());
  const out = [];
  for (const sentence of sentences) {
    const norm = normalize(sentence);
    if (TRACE.test(norm) || (out.length && STATEMENT.test(norm))) continue;
    for (const seg of splitTopLevel(sentence)) {
      if (TRACE.test(normalize(seg))) break; // the rest of the list is the trace warning
      const entry = parseEntry(seg);
      if (entry) out.push(entry);
    }
  }
  return out;
}

function fromOffTree(nodes) {
  return (nodes || []).map((n) => {
    const names = [];
    if (n.id) names.push(normalize(String(n.id).replace(/^[a-z]{2,3}:/, '')));
    if (n.text) names.push(normalize(n.text));
    const percent = Number(n.percent);
    const offEst = Number(n.percent_estimate);
    return {
      text: String(n.text || n.id || '').replace(/[_*]/g, '').trim(),
      names: [...new Set(names.filter(Boolean))],
      percent: percent > 0 && percent <= 100 ? percent : null,
      offEst: Number.isFinite(offEst) && offEst >= 0 ? offEst : null,
      children: fromOffTree(n.ingredients),
    };
  });
}

// ---------- share of the product per entry ----------
// Labels list ingredients in descending order by weight and give a percentage
// for only a few. `est` is a best guess, `max` the highest share the order allows.

function assignShares(list, parentEst, parentMax, absolute = true) {
  let lowest = Infinity;
  const known = list.map((e) => {
    if (e.percent == null) return null;
    // Inside a compound ingredient a percentage may refer to the compound.
    const v = !absolute && e.percent > parentMax + 0.01 ? (e.percent * parentEst) / 100 : Math.min(e.percent, parentMax);
    // The list is in descending order, so a percentage higher than an earlier
    // one is not a share of the product ("cocoa: 30% minimum").
    if (v > lowest + 0.01) return null;
    lowest = v;
    return v;
  });
  const sumKnown = known.reduce((a, b) => a + (b ?? 0), 0);
  const unknownCount = known.filter((k) => k == null).length;
  let weightSum = 0;
  for (let k = 1; k <= unknownCount; k++) weightSum += 0.5 ** k;

  let k = 0;
  let prevKnown = null;
  list.forEach((e, i) => {
    const nextKnown = known.slice(i + 1).find((v) => v != null) ?? 0;
    if (known[i] != null) {
      e.est = e.max = known[i];
      e.known = true;
      prevKnown = known[i];
    } else {
      k++;
      const max = Math.max(nextKnown, Math.min(prevKnown ?? parentMax, Math.max(0, parentMax - sumKnown) / k));
      const guess = e.offEst ?? (Math.max(0, parentEst - sumKnown) * 0.5 ** k) / weightSum;
      e.max = max;
      e.est = Math.min(max, Math.max(nextKnown, guess));
      e.known = false;
    }
    if (e.children.length) assignShares(e.children, e.est, e.max, false);
  });
}

// ---------- matching ----------

function isSafe(names) {
  return SAFE.some((s) => names.some((n) => s.re.test(n) && !(s.not && s.not.test(n))));
}

function matchItems(names) {
  return ITEMS.filter((it) => names.some((n) => it.re.test(n) && !(it.not && it.not.test(n))));
}

function sharesGroup(a, b) {
  return a.groups.some((g) => b.groups.includes(g));
}

function collectHits(list, out) {
  for (const e of list) {
    if (isSafe(e.names)) continue;
    const childHits = [];
    collectHits(e.children, childHits);
    out.push(...childHits);
    const dried = isDried(e.names);
    for (const item of matchItems(e.names)) {
      // "milk chocolate (sugar, milk powder)" is explained by its children.
      if (childHits.some((c) => sharesGroup(c.item, item))) continue;
      out.push({ item, est: e.est, max: e.max, known: e.known, text: e.text, dried });
    }
  }
}

function mergeHits(hits) {
  const byId = new Map();
  for (const h of hits) {
    const key = h.item.id + (h.dried && h.item.dry ? ':dry' : '');
    const prev = byId.get(key);
    if (!prev) byId.set(key, { ...h });
    else {
      prev.est = Math.min(100, prev.est + h.est);
      prev.max = Math.min(100, prev.max + h.max);
      prev.known = prev.known && h.known;
    }
  }
  return [...byId.values()];
}

function countEntries(list) {
  return list.reduce((n, e) => n + 1 + countEntries(e.children), 0);
}

function analyseList(list) {
  assignShares(list, 100, 100);
  const hits = [];
  collectHits(list, hits);
  return mergeHits(hits);
}

// ---------- public entry point ----------

function roundPortion(g) {
  if (g < 10) return Math.max(1, Math.floor(g));
  if (g < 100) return Math.floor(g / 5) * 5;
  if (g < 500) return Math.floor(g / 10) * 10;
  return Math.floor(g / 50) * 50;
}

function isLiquid(p) {
  const s = `${p.quantity || ''} ${p.serving_size || ''} ${p.product_quantity_unit || ''}`.toLowerCase();
  return /(\d|\b)\s*(ml|cl|dl|l|liter|litre)\b/.test(s) && !/\d\s*(g|kg)\b/.test(String(p.quantity || '').toLowerCase());
}

function num(v) {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v;
  return Number.isFinite(n) ? n : null;
}

export function analyzeProduct(product, settings = {}) {
  const p = product || {};
  const enabled = new Set(settings.groups || ALL_GROUPS);
  const notes = [];

  // 1. Every ingredient list we have: OFF's parsed tree plus each language's text.
  const sources = [];
  const tree = fromOffTree(p.ingredients);
  if (tree.length) sources.push({ kind: 'tree', lang: p.ingredients_lc || p.lang || '', list: tree });
  const seenText = new Set();
  const texts = [...TEXT_LANGS.map((l) => [l, p[`ingredients_text_${l}`]]), [p.lang || '', p.ingredients_text]];
  for (const [lang, text] of texts) {
    const key = normalize(text);
    if (!key || seenText.has(key)) continue;
    seenText.add(key);
    const list = parseIngredientText(text);
    if (list.length) sources.push({ kind: 'text', lang, list, text });
  }
  for (const s of sources) {
    s.count = countEntries(s.list);
    s.hits = analyseList(s.list);
  }

  // 2. The most complete list is leading; OFF's tree wins a near tie because its
  //    entries are language independent and carry percentage estimates.
  const most = Math.max(0, ...sources.map((s) => s.count));
  const primary = sources.find((s) => s.kind === 'tree' && s.count >= 0.8 * most) || sources.find((s) => s.count === most) || null;

  let hits = primary ? primary.hits.map((h) => ({ ...h })) : [];
  for (const s of sources) {
    if (s === primary) continue;
    for (const h of s.hits) {
      if (!hits.some((x) => x.item.id === h.item.id)) hits.push({ ...h, otherSource: s.lang || s.kind });
    }
  }

  // 3. Lactose: trust the label / nutrition table over the ingredient estimate.
  const nutr = p.nutriments || {};
  const lactose100 = num(nutr.lactose_100g);
  const nameBlob = normalize([p.product_name, p.product_name_nl, p.product_name_fr, p.product_name_en, p.generic_name].join(' '));
  const lactoseFree =
    (p.labels_tags || []).some((t) => /no-lactose|lactose-free|sans-lactose|lactosevrij/.test(t)) ||
    /lactose ?vrij|lactose ?free|sans lactose|laktosefrei|zero lactose|0 lactose/.test(nameBlob) ||
    sources.some((s) => JSON.stringify(s.list.map((e) => e.names)).includes('lactase')) ||
    (lactose100 != null && lactose100 <= 0.1);
  if (lactoseFree) {
    const before = hits.length;
    hits = hits.filter((h) => !h.item.groups.every((g) => g === 'lactose'));
    if (hits.length < before) notes.push('lactoseFree');
  }

  // 4. Polyols declared in the nutrition table but not recognised as an ingredient.
  const polyols100 = num(nutr.polyols_100g);
  const hasPolyolHit = hits.some((h) => h.item.groups.includes('sorbitol') || h.item.groups.includes('mannitol'));
  if (polyols100 != null && polyols100 >= 0.5 && !hasPolyolHit) {
    hits.push({ item: POLYOL_FROM_TABLE, est: polyols100, max: polyols100, known: true, text: '', dried: false });
  }

  // 5. Load per gram of product, per FODMAP group. Loads within a group add up.
  const load = Object.fromEntries(ALL_GROUPS.map((g) => [g, 0]));
  for (const h of hits) {
    h.limit = h.dried && h.item.dry ? h.item.dry : h.item.limit;
    // Percent of the product. Without a percentage on the label: the worst case
    // for potent ingredients, otherwise the estimate nudged towards the worst case.
    h.share = h.known ? h.est : h.item.strict ? h.max : h.est + 0.25 * (h.max - h.est);
    h.groups = h.item.groups.filter((g) => enabled.has(g));
    h.ignored = h.groups.length === 0;
    h.load = h.share / 100 / h.limit;
    h.alone = h.load > 0 ? 1 / h.load : Infinity; // grams of product this hit alone allows
    for (const g of h.groups) load[g] += h.load;
  }
  let lactoseFromTable = false;
  if (!lactoseFree && lactose100 != null && lactose100 > 0.1 && enabled.has('lactose')) {
    load.lactose = lactose100 / 100 / LACTOSE_LIMIT_G;
    lactoseFromTable = true;
    notes.push('lactoseTable');
  }

  const active = hits.filter((h) => !h.ignored).sort((a, b) => b.load - a.load);
  const ignored = hits.filter((h) => h.ignored);
  const worst = Math.max(...Object.values(load));
  const limitingGroup = ALL_GROUPS.find((g) => load[g] === worst && worst > 0) || null;

  const unit = isLiquid(p) ? 'ml' : 'g';
  const serving = num(p.serving_quantity);
  const pack = num(p.product_quantity);
  const hasList = !!primary;
  const hasStrict = active.some((h) => h.item.strict);

  let verdict;
  let portionRaw = null;
  if (!hasList) verdict = 'unknown';
  else if (worst <= 0) verdict = 'ok';
  else {
    portionRaw = 1 / worst;
    const generous = serving ? Math.max(1.5 * serving, 60) : 150;
    if (portionRaw < 10 || (serving && portionRaw < 0.25 * serving)) verdict = 'avoid';
    else if (!hasStrict && portionRaw >= generous) verdict = 'ok';
    else verdict = 'limited';
  }

  const portion = portionRaw == null ? null : roundPortion(portionRaw);
  // "No practical limit": more than the whole pack, or more than anyone eats at once.
  const unlimited = portionRaw != null && (portionRaw >= 1000 || (pack && portionRaw >= pack && portionRaw >= 250));

  // Hints from the product name when there is no ingredient list at all.
  const nameHints = hasList ? [] : matchItems([nameBlob].filter(Boolean)).filter((it) => it.groups.some((g) => enabled.has(g)));

  if (primary && sources.some((s) => s !== primary && s.hits.some((h) => !primary.hits.some((x) => x.item.id === h.item.id)))) notes.push('listsDiffer');
  if (primary && primary.count <= 2 && most <= 2) notes.push('shortList');

  return {
    verdict,
    portion,
    portionRaw,
    unlimited: !!unlimited,
    unit,
    serving: serving && serving > 0 ? serving : null,
    servings: serving && portionRaw ? portionRaw / serving : null,
    pack: pack && pack > 0 ? pack : null,
    packFraction: pack && portionRaw ? portionRaw / pack : null,
    hits: active,
    ignored,
    limitingGroup,
    lactoseFromTable,
    lactose100,
    nameHints,
    notes,
    hasList,
    source: primary ? { kind: primary.kind, lang: primary.lang, count: primary.count } : null,
  };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyzeProduct, parseIngredientText } from '../analyze.js';

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')).product;
const ids = (text, extra = {}) => analyzeProduct({ ingredients_text_nl: text, ...extra }).hits.map((h) => h.item.id).sort();

test('parser: decimals, brackets, labels and trace warnings', () => {
  const list = parseIngredientText('Suiker, HAZELNOTEN 13%, magere cacao 7,4%, emulgatoren: lecithinen [SOJA], amandel (2,3%). Kan sporen van noten bevatten.');
  assert.deepEqual(list.map((e) => e.text), ['Suiker', 'HAZELNOTEN', 'magere cacao', 'lecithinen', 'amandel']);
  assert.deepEqual(list.map((e) => e.percent), [null, 13, 7.4, null, 2.3]);
  assert.equal(list[3].children[0].text, 'SOJA');
});

test('look-alikes are not flagged', () => {
  const harmless = [
    'aardappelzetmeel', 'kokosmelk', 'cacaoboter', 'emulgator: sojalecithine', 'glucosestroop (tarwe)', 'tarwezetmeel',
    'melkzuur', 'sinaasappelsap', 'mosterd', 'moutarde', 'zonnebloemolie', 'olie uit zonnebloem', 'pindakaas',
    'maltodextrine', 'sorbitaantristearaat', 'lactosevrije melk', 'ananas', 'boekweitmeel', 'glucose-fructosestroop',
    'kaas (melk, zout, stremsel)', 'boter', 'johannesbroodpitmeel', 'sperziebonen', 'cacaobonen', 'rijstmeel', 'kerstomaten',
    'pommes de terre', 'sojasaus (water, sojabonen, tarwe, zout)', 'bietsuiker', 'appelazijn', 'knoflookolie',
  ];
  for (const text of harmless) assert.deepEqual(ids(`water, ${text}, zout`), [], text);
  assert.deepEqual(analyzeProduct({ ingredients_text_en: 'water, pineapple, mushroom-free cocoa butter, pearl sugar' }).hits.filter((h) => h.item.id !== 'mushroom').length, 0);
});

test('FODMAP sources are recognised in four languages', () => {
  assert.deepEqual(ids('tarwebloem, uienpoeder, knoflook, honing'), ['garlic', 'honey', 'onion', 'wheat']);
  assert.deepEqual(ids('water, inuline, zoetstof: E 420'), ['inulin', 'sorbitol']);
  assert.deepEqual(ids('magere melkpoeder, weipoeder'), ['milk', 'whey']);
  const fr = analyzeProduct({ ingredients_text_fr: "farine de blé, oignons, ail, lait écrémé en poudre, sirop de fructose-glucose" });
  assert.deepEqual(fr.hits.map((h) => h.item.id).sort(), ['fructosesyrup', 'garlic', 'milk', 'onion', 'wheat']);
  const de = analyzeProduct({ ingredients_text_de: 'Weizenmehl, Zwiebeln, Knoblauch, Süßungsmittel: Sorbit, Honig' });
  assert.deepEqual(de.hits.map((h) => h.item.id).sort(), ['garlic', 'honey', 'onion', 'sorbitol', 'wheat']);
  const en = analyzeProduct({ ingredients_text_en: 'wheat flour, onion powder, chicory root fibre, apple juice concentrate' });
  assert.deepEqual(en.hits.map((h) => h.item.id).sort(), ['apple', 'inulin', 'onion', 'wheat']);
});

test('powders and concentrates get the stricter limit, juice from concentrate does not', () => {
  const powder = analyzeProduct({ ingredients_text_nl: 'water, uienpoeder 2%' }).hits[0];
  const fresh = analyzeProduct({ ingredients_text_nl: 'water, ui 2%' }).hits[0];
  assert.ok(powder.limit < fresh.limit);
  assert.equal(analyzeProduct({ ingredients_text_nl: 'appelsap uit sapconcentraat' }).hits[0].limit, 20);
});

test('a compound ingredient is explained by its parts', () => {
  const r = analyzeProduct({ ingredients_text_nl: 'melkchocolade 30% (suiker, cacaoboter, volle melkpoeder, cacaomassa), rijstmeel' });
  assert.deepEqual(r.hits.map((h) => h.item.id), ['milk']);
  assert.ok(r.hits[0].share <= 30);
});

test('a later "30% minimum" statement is not read as an ingredient share', () => {
  const r = analyzeProduct(fixture('milk-chocolate'));
  const lactose = r.hits.find((h) => h.item.id === 'lactose');
  assert.ok(lactose.share < 24, `lactose share ${lactose.share}`);
});

test('loads in the same FODMAP group add up', () => {
  const one = analyzeProduct({ ingredients_text_nl: 'water 60%, tarwebloem 20%, rijst 20%' }).portionRaw;
  const two = analyzeProduct({ ingredients_text_nl: 'water 60%, tarwebloem 20%, roggemeel 20%' }).portionRaw;
  assert.equal(Math.round(one), 100);
  assert.ok(two < one / 2);
});

test('switching a group off removes its hits from the verdict', () => {
  const p = { ingredients_text_nl: 'melk 80%, suiker, cacao' };
  assert.equal(analyzeProduct(p).verdict, 'limited');
  const r = analyzeProduct(p, { groups: ['fructan', 'gos', 'fructose', 'sorbitol', 'mannitol'] });
  assert.equal(r.verdict, 'ok');
  assert.equal(r.ignored.length, 1);
});

test('lactose: label and nutrition table win over the ingredient estimate', () => {
  assert.equal(analyzeProduct(fixture('lactose-free-milk')).verdict, 'ok');
  assert.equal(analyzeProduct({ ingredients_text_nl: 'melk, lactase' }).verdict, 'ok');
  const r = analyzeProduct({ ingredients_text_nl: 'melk, suiker', nutriments: { lactose_100g: 2 } });
  assert.equal(Math.round(r.portionRaw), 50);
});

test('no ingredient list means unknown, never fine', () => {
  const r = analyzeProduct({ product_name: 'Honing' });
  assert.equal(r.verdict, 'unknown');
  assert.deepEqual(r.nameHints.map((i) => i.id), ['honey']);
  assert.equal(analyzeProduct({}).verdict, 'unknown');
});

test('real products', () => {
  const verdict = (name) => analyzeProduct(fixture(name)).verdict;
  assert.equal(verdict('cola'), 'ok');
  assert.equal(verdict('alpro-almond'), 'ok');
  assert.equal(verdict('sugarfree-gum'), 'avoid');
  assert.equal(verdict('apple-juice'), 'avoid');
  assert.equal(verdict('tomato-soup'), 'avoid');
  assert.equal(verdict('milk-chocolate'), 'avoid');
  assert.equal(verdict('tuc'), 'limited');
  assert.equal(verdict('raisin-muesli'), 'limited');

  const tuc = analyzeProduct(fixture('tuc'));
  assert.equal(tuc.hits[0].item.id, 'wheat');
  assert.ok(tuc.portion >= 15 && tuc.portion <= 40, `tuc portion ${tuc.portion}`);

  // Nutella's main ingredient list on OFF is truncated to "sugar, palm oil";
  // the Dutch and French lists are complete and must be used instead.
  const nutella = analyzeProduct(fixture('nutella'));
  assert.ok(nutella.hits.some((h) => h.item.id === 'hazelnut'));
  assert.ok(nutella.hits.some((h) => h.item.id === 'milk'));

  // Onion is potent: a product that lists it is never rated plain "fine".
  const stock = analyzeProduct(fixture('stock-powder'));
  assert.equal(stock.verdict, 'limited');
  assert.ok(!stock.hits.some((h) => ['barley', 'soy', 'milk'].includes(h.item.id)), 'trace warning leaked into hits');
});

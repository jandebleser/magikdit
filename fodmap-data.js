// FODMAP ingredient table.
//
// IMPORTANT: this is NOT Monash University data and not a certified source.
// The limits are approximations of the amount of the *pure ingredient* that is
// generally regarded as a low-FODMAP serving in one sitting, compiled from
// commonly published guidance and from the FODMAP cut-offs in the scientific
// literature (roughly: lactose < 1 g, oligosaccharides < 0.2-0.3 g, sorbitol or
// mannitol < 0.2 g, excess fructose < 0.15 g per serving). Review them with the
// dietitian and adjust freely: every number below is meant to be edited.
//
// Each item:
//   id      stable key
//   nl/en   display name
//   groups  FODMAP groups it contributes to
//   limit   grams of the ingredient that fit in one low-FODMAP serving
//   dry     (optional) limit when the entry is dried / powdered / concentrated
//   strict  (optional) potent even in small amounts: never rated "fine", and the
//           worst-case share is used when the label gives no percentage
//   re      matches the normalised ingredient name (lowercase, no accents,
//           punctuation replaced by spaces) in Dutch, French, English or German
//   not     (optional) the entry is ignored when this matches

export const GROUPS = {
  fructan: { nl: 'Fructanen', en: 'Fructans' },
  gos: { nl: 'GOS', en: 'GOS' },
  lactose: { nl: 'Lactose', en: 'Lactose' },
  fructose: { nl: 'Fructose', en: 'Fructose' },
  sorbitol: { nl: 'Sorbitol', en: 'Sorbitol' },
  mannitol: { nl: 'Mannitol', en: 'Mannitol' },
};

export const GROUP_HELP = {
  fructan: { nl: 'tarwe, ui, knoflook, inuline', en: 'wheat, onion, garlic, inulin' },
  gos: { nl: 'peulvruchten, cashew, pistache', en: 'legumes, cashew, pistachio' },
  lactose: { nl: 'melk, yoghurt, wei', en: 'milk, yoghurt, whey' },
  fructose: { nl: 'honing, appel, mango', en: 'honey, apple, mango' },
  sorbitol: { nl: 'appel, peer, steenfruit, zoetstoffen', en: 'apple, pear, stone fruit, sweeteners' },
  mannitol: { nl: 'champignons, bloemkool, zoetstoffen', en: 'mushrooms, cauliflower, sweeteners' },
};

// Entries that look like a FODMAP source but are not one. A match stops the
// analysis of that entry and of everything between its brackets.
export const SAFE = [
  // EU "glucose-fructose syrup" has at most 50% fructose, so no excess fructose.
  { re: /(gluc|gluk)ose ?(fru[ck]tose ?)?(stroop|siroop|syrup|sirup)|sirop de glucose/, not: /fru[ck]tose ?(gluc|gluk)ose|high fructose/ },
  // Syrups made from wheat or rice are glucose syrups.
  { re: /(tarwe|rijst) ?(stroop|siroop)|(wheat|rice) syrup|sirop de (ble|riz)|(weizen|reis)sirup/ },
  { re: /dextrose|maltodextrin|\bdextrine?\b/ },
  { re: /zetmeel|starch|amidon|fecule|starke\b/ },
  { re: /gluten|tarwe ?eiwit|wheat protein|proteines? de ble|weizen(eiweiss|protein)/, not: /bloem|meel|flour|farine|mehl|vrij|free|sans|frei/ },
  { re: /lecithin|lecitin|lezithin|\be ?322/ },
  // FODMAPs do not dissolve in oil ("garlic in oil" is a different thing).
  { re: /olien?\b|\boils?\b|\bhuiles?\b|\bol\b|(soja|raps|sonnenblumen|palm|oliven|kokos|weizenkeim|knoblauch|erdnuss|sesam|lein)ol\b/, not: /\b(in|met|with|avec|mit|a l)\b/ },
  { re: /(melk|boter)vet\b|milk ?fat|butter ?(fat|oil)|matiere grasse|milchfett|butterreinfett|butterfett|ghee/ },
  { re: /sojasaus|soya? sauce|sauce (de |au )?soja|sojasauce|sojasosse|tamari|shoyu|\btofu\b|tempeh/ },
  { re: /(soja|soya?|erwten|pea|pois|erbsen)[ a-z]*(isolaat|isolate|isolat)/ },
  { re: /erwten ?eiwit|pea protein|proteines? de pois|erbsen(protein|eiweiss)/ },
  { re: /melk ?eiwit|milk proteins?|proteines? (de|du) lait|milcheiweiss|milchprotein|casein/ },
  { re: /melkzuur|lactic|lactique|milchsaure|lactaat|lactate?\b|laktat\b|\be ?270\b|lactobac|bifidus|ferment/ },
  { re: /\bboter\b|roomboter|\bbutter\b|\bbeurre\b|boterconcentraat/, not: /amandel|almond|amande|mandel|cashew|cajou|pistach|hazel|noisette|haselnuss/ },
  // Ripened cheese has almost no lactose left.
  { re: /kaas\b|\bcheese\b|\bfromage\b|kase\b|cheddar|gouda|emmental|parmesan|parmigiano|grana padano|gruyere|\bedam|mozzarella|\bfeta\b|\bbrie\b|camembert/, not: /room|verse|cream|frais|blanc|frisch|cottage|smeer|spread|fondu|schmelz|processed|poeder|powder|poudre|pulver|ricotta|mascarpone|kwark|quark/ },
  { re: /azijn|vinegar|vinaigre|essig/ },
];

export const DRIED = /poeder|powder|poudre|pulver|gedroogd|dried|\bdry\b|\bsech|deshydrat|getrocknet|concentra|konzentrat|vlokken|flakes|flocons|granul/;

const NON_DAIRY = 'kokos|coco|amandel|almond|amande|mandel|soja|soy|haver|oat|avoine|hafer|rijst|rice|\\briz\\b|reis|vrij|free|sans|frei';

export const ITEMS = [
  // ---- Fructans: grains ----
  { id: 'wheat', nl: 'Tarwe', en: 'Wheat', groups: ['fructan'], limit: 20,
    re: /tarwe|\bwheat|\bbles?\b|froment|weizen|\bbloem\b|^meel$|^flour$|^farine$|^mehl$|griesmeel|semolina|semoule|\bgriess|couscous|bulgur|boulgour|durum|paneermeel|broodkruim|breadcrumb|chapelure|paniermehl|kamut|khorasan|einkorn|\bemmer\b|freekeh/,
    not: /boekweit|buckwheat|buchweizen|ble noir|sarrasin|tarwegras|wheat ?grass|weizengras/ },
  { id: 'spelt', nl: 'Spelt', en: 'Spelt', groups: ['fructan'], limit: 30, re: /spelt|epeautre|dinkel/ },
  { id: 'rye', nl: 'Rogge', en: 'Rye', groups: ['fructan'], limit: 8, re: /rogge|\brye\b|\bseigle/ },
  { id: 'barley', nl: 'Gerst / mout', en: 'Barley / malt', groups: ['fructan'], limit: 15,
    re: /\bgerst|gerste|barley|\borge\b|\bmout|\bmalt(ed)?\b|\bmalz/, not: /moutarde|mout de raisin|druiven/ },
  { id: 'oats', nl: 'Haver', en: 'Oats', groups: ['fructan', 'gos'], limit: 50,
    re: /\bhaver|\boats?\b|\boat ?(flakes|flour|bran|meal|fibre|fiber)|oatmeal|avoine|\bhafer/ },

  // ---- Fructans: added fibres, onion family, vegetables ----
  { id: 'inulin', nl: 'Inuline / cichoreivezel', en: 'Inulin / chicory fibre', groups: ['fructan'], limit: 0.5, strict: true,
    re: /inulin|chicor|cichorei|zichorie|oligofructose|fructo ?oligo|\bfos\b|fructaan|fructan|witlofwortel|aardpeer|topinamb|jerusalem artichoke|yacon/ },
  { id: 'gosfibre', nl: 'Galacto-oligosachariden', en: 'Galacto-oligosaccharides', groups: ['gos'], limit: 0.5, strict: true,
    re: /galacto ?oligo|\bgos\b/ },
  { id: 'onion', nl: 'Ui', en: 'Onion', groups: ['fructan'], limit: 10, dry: 1, strict: true,
    re: /\bui\b|\buien\b|\buitjes?\b|\bui(en)?(poeder|extract|puree|stukjes|vlokken|granulaat|sap|concentraat|aroma)|(zilver|lente|bos) ?ui|\bonions?\b|\boignons?\b|zwiebel|sjalot|shallot|echalot|schalotte/ },
  { id: 'garlic', nl: 'Knoflook', en: 'Garlic', groups: ['fructan'], limit: 1, dry: 0.3, strict: true,
    re: /knoflook|\bgarlic|\bail\b|\baulx\b|knoblauch|\blook(poeder)?\b/ },
  { id: 'leek', nl: 'Prei', en: 'Leek', groups: ['fructan'], limit: 15, dry: 2, re: /\bprei\b|\bleeks?\b|poireau|\blauch\b|porree/ },
  { id: 'artichoke', nl: 'Artisjok', en: 'Artichoke', groups: ['fructan'], limit: 10,
    re: /artisjok|artichoke|artichaut|artischocke/, not: /jerusalem/ },
  { id: 'asparagus', nl: 'Asperge', en: 'Asparagus', groups: ['fructan', 'fructose'], limit: 12, re: /asperge|asparagus|spargel/ },
  { id: 'beetroot', nl: 'Rode biet', en: 'Beetroot', groups: ['fructan', 'gos'], limit: 30,
    re: /rode ?biet|\bbieten\b|\bbiet\b|beetroot|betterave|rote be+te/,
    not: /suiker|sugar|sucre|sucriere|zucker|bietenrood|beetroot red|rouge de betterave|\be ?162/ },
  { id: 'raisin', nl: 'Rozijnen / krenten', en: 'Raisins / currants', groups: ['fructan'], limit: 13,
    re: /rozijn|\bkrenten?\b|sultana|rosine|korinthe|raisins? secs?|^raisins?$|^currants?$/ },
  { id: 'dates', nl: 'Dadels', en: 'Dates', groups: ['fructan'], limit: 20, re: /\bdadel|\bdates?\b|\bdattes?\b|\bdatteln?\b/ },
  { id: 'molasses', nl: 'Melasse', en: 'Molasses', groups: ['fructan', 'fructose'], limit: 5, re: /melasse|molasses|treacle/ },

  // ---- GOS: legumes and nuts ----
  { id: 'soy', nl: 'Soja', en: 'Soy', groups: ['gos', 'fructan'], limit: 5, re: /soja|\bsoya?\b|soybean/ },
  { id: 'chickpea', nl: 'Kikkererwten', en: 'Chickpeas', groups: ['gos'], limit: 40,
    re: /kikkererwt|chick ?pea|pois chiche|kichererbse|hummus|houmous|garbanzo/ },
  { id: 'lentil', nl: 'Linzen', en: 'Lentils', groups: ['gos', 'fructan'], limit: 30, re: /\blinzen?\b|\blinsen?\b|lentil|lentille/ },
  { id: 'peas', nl: 'Erwten', en: 'Peas', groups: ['gos'], limit: 30,
    re: /\berwt|doperwt|spliterwt|\bpeas?\b|\bpois\b|\berbse/,
    not: /kikker|chick|chiche|kicher|eiwit|protein|vezel|fibre|fiber|faser/ },
  { id: 'beans', nl: 'Bonen', en: 'Beans', groups: ['gos'], limit: 30,
    re: /\bbonen\b|\bboon\b|(witte|bruine|zwarte|kidney|nier|tuin|borlotti|lima|cannellini|mung|pinto|adzuki) ?bo(on|nen)|\bbeans?\b|haricots? (blancs?|rouges?|noirs?|secs?)|\bfeves?\b|\bbohnen?\b|flageolet/,
    not: /soja|soy|cacao|cocoa|kakao|koffie|coffee|cafe|kaffee|vanill|sperzie|verts?\b|green|prinsessen|snij|johannesbrood|locust|carob|caroube|tonka/ },
  { id: 'lupin', nl: 'Lupine', en: 'Lupin', groups: ['gos'], limit: 10, re: /lupin/ },
  { id: 'cashew', nl: 'Cashewnoten', en: 'Cashews', groups: ['gos', 'fructan'], limit: 10, re: /cashew|\bcajou/ },
  { id: 'pistachio', nl: 'Pistachenoten', en: 'Pistachios', groups: ['gos', 'fructan'], limit: 10, re: /pistach|pistazie/ },
  { id: 'almond', nl: 'Amandelen', en: 'Almonds', groups: ['gos'], limit: 12, re: /amandel|\balmonds?\b|\bamandes?\b|\bmandeln?\b/ },
  { id: 'hazelnut', nl: 'Hazelnoten', en: 'Hazelnuts', groups: ['gos'], limit: 15, re: /hazelno|hazelnut|noisette|haselnuss/ },

  // ---- Lactose: limit = 1 g lactose / typical lactose content ----
  { id: 'lactose', nl: 'Lactose', en: 'Lactose', groups: ['lactose'], limit: 1,
    re: /\blactose\b|\blaktose\b|melksuiker|milk sugar|milchzucker/, not: /vrij|free|sans|frei/ },
  { id: 'wheyprotein', nl: 'Wei-eiwit', en: 'Whey protein', groups: ['lactose'], limit: 10,
    re: /wei ?eiwit|whey protein|proteines? de (lactoserum|petit lait)|molken(protein|eiweiss)/, not: /isolaat|isolate|isolat/ },
  { id: 'whey', nl: 'Wei(poeder)', en: 'Whey (powder)', groups: ['lactose'], limit: 1.5,
    re: /\bwei\b|\bwei ?(poeder|permeaat)|whey|lactoserum|petit lait|molke/, not: /eiwit|protein|eiweiss/ },
  { id: 'condensed', nl: 'Gecondenseerde melk', en: 'Condensed milk', groups: ['lactose'], limit: 8,
    re: /gecondenseerde? melk|condensed milk|evaporated milk|lait concentre|kondensmilch/ },
  { id: 'buttermilk', nl: 'Karnemelk', en: 'Buttermilk', groups: ['lactose'], limit: 25, dry: 2,
    re: /karnemelk|buttermilk|babeurre|buttermilch/ },
  { id: 'milkchoc', nl: 'Melk- of witte chocolade', en: 'Milk or white chocolate', groups: ['lactose'], limit: 15,
    re: /melkchocola|milk chocolate|chocolat au lait|milchschokolade|witte chocola|white chocolate|chocolat blanc|weisse schokolade/ },
  { id: 'milk', nl: 'Melk', en: 'Milk', groups: ['lactose'], limit: 21, dry: 2,
    re: /melk|\bmilk|\blait\b|milch/,
    not: new RegExp(NON_DAIRY + '|karne|butter|babeurre|chocola|schokolade|cacao|condens|concentre|petit lait|melksuiker|milchzucker|milk sugar|eiwit|protein|eiweiss|vet\\b|fat\\b|fett') },
  { id: 'cream', nl: 'Room', en: 'Cream', groups: ['lactose'], limit: 33, dry: 6,
    re: /\broom\b|slagroom|\bcreams?\b|\bcreme\b|sahne|\brahm|schlagobers/,
    not: new RegExp(NON_DAIRY + '|kaas|cheese|ijs|\\bice\\b|tartar|cassis|marron|cacao') },
  { id: 'yoghurt', nl: 'Yoghurt', en: 'Yoghurt', groups: ['lactose'], limit: 25, dry: 2,
    re: /yoghurt|yogurt|yaourt|yogourt|joghurt|jogurt|kefir/, not: new RegExp(NON_DAIRY) },
  { id: 'freshcheese', nl: 'Verse kaas / smeerkaas', en: 'Fresh or processed cheese', groups: ['lactose'], limit: 35,
    re: /roomkaas|verse kaas|cream cheese|fromage (frais|blanc|fondu)|frischkase|kwark|quark|ricotta|mascarpone|cottage|smeerkaas|schmelzkase|processed cheese|kaaspoeder|cheese powder/ },

  // ---- Excess fructose ----
  { id: 'honey', nl: 'Honing', en: 'Honey', groups: ['fructose'], limit: 7, re: /\bhoning|\bhoney\b|\bmiel\b|\bhonig/ },
  { id: 'agave', nl: 'Agavesiroop', en: 'Agave syrup', groups: ['fructose'], limit: 5, re: /agave/ },
  { id: 'fructosesyrup', nl: 'Fructose(-glucose)stroop', en: 'Fructose(-glucose) syrup', groups: ['fructose'], limit: 10,
    re: /fru[ck]tose ?(gluc|gluk)ose|high fructose|hfcs|isoglucose|fructose ?(stroop|siroop|syrup)|sirop de fructose|fruktosesirup/ },
  { id: 'fructose', nl: 'Fructose', en: 'Fructose', groups: ['fructose'], limit: 3,
    re: /\bfructose\b|\bfruktose\b|fruitsuiker|vruchtensuiker|fruchtzucker|fruit sugar/,
    not: /glucose|glukose|stroop|siroop|syrup|sirop|sirup|oligo/ },
  { id: 'fruitconc', nl: 'Vruchtensapconcentraat (soort onbekend)', en: 'Fruit juice concentrate (type unknown)', groups: ['fructose'], limit: 10,
    re: /(vruchten|fruit)sap ?concentraat|vruchtenconcentraat|geconcentreerd vruchtensap|fruit juice concentrate|jus de fruits? concentre|fruchtsaftkonzentrat/ },
  { id: 'mango', nl: 'Mango', en: 'Mango', groups: ['fructose'], limit: 40, dry: 8, re: /mango/ },
  { id: 'fig', nl: 'Vijgen', en: 'Figs', groups: ['fructose', 'fructan'], limit: 15, re: /\bvijg|\bfigs?\b|\bfigues?\b|\bfeigen?\b/ },
  { id: 'watermelon', nl: 'Watermeloen', en: 'Watermelon', groups: ['fructose', 'mannitol', 'fructan'], limit: 15,
    re: /watermeloen|watermelon|pasteque|wassermelone/ },

  // ---- Fructose + sorbitol fruit ----
  { id: 'apple', nl: 'Appel', en: 'Apple', groups: ['fructose', 'sorbitol'], limit: 20, dry: 4,
    re: /\bappel|\bapples?\b|\bpommes?\b|\bapfel/, not: /pommes? de terre|apfelsine/ },
  { id: 'pear', nl: 'Peer', en: 'Pear', groups: ['fructose', 'sorbitol'], limit: 10, dry: 2,
    re: /\bpeer\b|\bperen|\bpears?\b|\bpoires?\b|\bbirnen?\b/ },
  { id: 'cherry', nl: 'Kersen', en: 'Cherries', groups: ['fructose', 'sorbitol'], limit: 20,
    re: /\bkers|\bkriek|cherr(y|ies)|cerise|kirsch/, not: /tomat/ },

  // ---- Sorbitol / mannitol: fruit and vegetables ----
  { id: 'peach', nl: 'Perzik / nectarine', en: 'Peach / nectarine', groups: ['sorbitol', 'fructan'], limit: 20,
    re: /perzik|peach|\bpeches?\b|pfirsich|nectarine/ },
  { id: 'apricot', nl: 'Abrikoos', en: 'Apricot', groups: ['sorbitol', 'fructan'], limit: 20, dry: 5,
    re: /abrikoo|abrikoz|apricot|abricot|aprikose/ },
  { id: 'plum', nl: 'Pruimen', en: 'Plums / prunes', groups: ['sorbitol', 'fructan'], limit: 15, dry: 5,
    re: /\bpruim|\bplums?\b|\bprunes?\b|pruneau|pflaume|zwetschge/ },
  { id: 'blackberry', nl: 'Bramen', en: 'Blackberries', groups: ['sorbitol'], limit: 10,
    re: /\bbraam|\bbramen|blackberr|\bmures?\b|brombeere/ },
  { id: 'sweetcorn', nl: 'Suikermais', en: 'Sweetcorn', groups: ['sorbitol', 'gos'], limit: 40,
    re: /suikermais|sweet ?corn|mais doux|zuckermais/ },
  { id: 'mushroom', nl: 'Champignons', en: 'Mushrooms', groups: ['mannitol'], limit: 10, dry: 1,
    re: /champignon|paddenstoel|mushroom|\bpilze?\b|shiitake|cantharel|porcini|eekhoorntjesbrood|steinpilz|\bcepes?\b/,
    not: /oesterzwam|oyster|pleurote/ },
  { id: 'cauliflower', nl: 'Bloemkool', en: 'Cauliflower', groups: ['mannitol'], limit: 20,
    re: /bloemkool|cauliflower|chou fleur|blumenkohl/ },
  { id: 'celery', nl: 'Selderij', en: 'Celery', groups: ['mannitol'], limit: 10, dry: 1.5,
    re: /selderij|\bselder\b|\bcelery|celeri|sellerie|knolselder|bleekselder/ },

  // ---- Polyol sweeteners ----
  { id: 'sorbitol', nl: 'Sorbitol (E420)', en: 'Sorbitol (E420)', groups: ['sorbitol'], limit: 0.3, strict: true,
    re: /sorbitol|\bsorbit\b|glucitol|\be ?420/ },
  { id: 'mannitol', nl: 'Mannitol (E421)', en: 'Mannitol (E421)', groups: ['mannitol'], limit: 0.3, strict: true,
    re: /mannitol|\bmannit\b|\be ?421/ },
  { id: 'maltitol', nl: 'Maltitol (E965)', en: 'Maltitol (E965)', groups: ['sorbitol', 'mannitol'], limit: 0.5, strict: true,
    re: /maltitol|\bmaltit\b|\be ?965/ },
  { id: 'xylitol', nl: 'Xylitol (E967)', en: 'Xylitol (E967)', groups: ['sorbitol', 'mannitol'], limit: 0.5, strict: true,
    re: /xylitol|\bxylit\b|\be ?967|berkensuiker|birch sugar/ },
  { id: 'isomalt', nl: 'Isomalt (E953)', en: 'Isomalt (E953)', groups: ['sorbitol', 'mannitol'], limit: 0.5, strict: true,
    re: /isomalt|\be ?953/ },
  { id: 'lactitol', nl: 'Lactitol (E966)', en: 'Lactitol (E966)', groups: ['sorbitol', 'mannitol'], limit: 0.5, strict: true,
    re: /lactitol|\blaktit\b|\be ?966/ },
  { id: 'erythritol', nl: 'Erythritol (E968)', en: 'Erythritol (E968)', groups: ['sorbitol', 'mannitol'], limit: 5,
    re: /erythrit|\be ?968/ },
];

// Shown when the nutrition table lists polyols but no polyol ingredient was recognised.
export const POLYOL_FROM_TABLE = {
  id: 'polyols', nl: 'Polyolen (voedingswaardetabel)', en: 'Polyols (nutrition table)',
  groups: ['sorbitol', 'mannitol'], limit: 0.4, strict: true,
};

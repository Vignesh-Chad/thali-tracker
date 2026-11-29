/**
 * ─────────────────────────────────────────────────────────────
 *  FOOD CATEGORIES FOR ESTIMATES: tune these numbers freely.
 * ─────────────────────────────────────────────────────────────
 * Used when a food isn't in your library and has no saved correction.
 *
 * Each category:
 *   label     shown to you in the assumption note
 *   keywords  words that put a description into this category (whole words,
 *             a plural "s" is allowed; multi-word keywords are fine)
 *   priority  when several categories match, the highest priority wins:
 *               3 = the dish's FORM (biryani, paratha, samosa, kheer, lassi…)
 *               2 = the main INGREDIENT (paneer, chicken, dal, rajma, curd…)
 *               1 = generic words (curry, masala, sabzi…)
 *             so "paneer paratha" → stuffed paratha, "paneer butter masala" → paneer gravy.
 *             Ties go to the longer keyword.
 *   portion   the base portion the kcal range is for
 *   kcal      [low, high] for ONE base portion, home-style with typical oil
 *   split     share of kcal from protein / carbs / fat (should add up to 1)
 *
 * Ranges are based on the spread of comparable dishes in the built-in library
 * (IFCT 2017 recipe calculations) plus typical restaurant versions at the top end.
 */

const katori = { unit: 'katori', label: '1 katori', grams: 150 };
const plate = { unit: 'plate', label: '1 plate', grams: 250 };
const piece = (grams) => ({ unit: 'piece', label: '1 piece', grams });
const glass = { unit: 'glass', label: '1 glass', grams: 250 };
const cup = { unit: 'cup', label: '1 cup', grams: 150 };

export const CATEGORIES = {
  // ── Priority 3: the dish's form ──
  'rice-mixed': {
    label: 'Mixed rice dish (biryani / pulao / fried rice)',
    priority: 3,
    keywords: ['biryani', 'biriyani', 'pulao', 'pulav', 'fried rice', 'bisi bele bath', 'bisibelebath', 'pongal', 'khichdi', 'khichri', 'tehri', 'vangi bath', 'puliyogare', 'chitranna', 'lemon rice', 'jeera rice', 'curd rice', 'tomato rice', 'ghee rice'],
    portion: plate,
    kcal: [350, 560],
    split: { protein: 0.1, carbs: 0.62, fat: 0.28 },
  },
  'bread-plain': {
    label: 'Plain flatbread (roti / naan / bhakri)',
    priority: 3,
    keywords: ['roti', 'chapati', 'chapathi', 'phulka', 'naan', 'kulcha', 'bhakri', 'rotla', 'thepla', 'akki roti', 'jolada rotti', 'rotti', 'tandoori roti', 'missi roti'],
    portion: piece(45),
    kcal: [70, 160],
    split: { protein: 0.12, carbs: 0.75, fat: 0.13 },
  },
  'bread-rich': {
    label: 'Paratha / fried or stuffed bread',
    priority: 3,
    keywords: ['paratha', 'parantha', 'puri', 'poori', 'bhatura', 'bhature', 'luchi', 'puran poli', 'holige', 'obbattu'],
    portion: piece(100),
    kcal: [150, 320],
    split: { protein: 0.09, carbs: 0.55, fat: 0.36 },
  },
  tiffin: {
    label: 'South Indian tiffin (idli / dosa / uttapam)',
    priority: 3,
    keywords: ['idli', 'idly', 'dosa', 'dosai', 'uttapam', 'uthappam', 'appam', 'pesarattu', 'neer dosa', 'set dosa', 'rava dosa', 'paddu', 'paniyaram', 'idiyappam', 'akki rotti'],
    portion: piece(90),
    kcal: [80, 260],
    split: { protein: 0.1, carbs: 0.68, fat: 0.22 },
  },
  'breakfast-grain': {
    label: 'Breakfast grain dish (upma / poha / daliya)',
    priority: 3,
    keywords: ['upma', 'uppittu', 'poha', 'pohe', 'avalakki', 'daliya', 'dalia', 'oats', 'sabudana', 'semiya', 'vermicelli', 'shavige'],
    portion: plate,
    kcal: [200, 380],
    split: { protein: 0.09, carbs: 0.63, fat: 0.28 },
  },
  'fried-snack': {
    label: 'Fried snack (samosa / pakoda / vada)',
    priority: 3,
    keywords: ['samosa', 'pakoda', 'pakora', 'pakode', 'bhajji', 'bajji', 'bhaji pav', 'bonda', 'vada', 'wada', 'kachori', 'cutlet', 'tikki', 'chakli', 'murukku', 'mixture', 'namkeen', 'chips', 'bhujia', 'mathri', 'nippattu'],
    portion: piece(60),
    kcal: [110, 260],
    split: { protein: 0.07, carbs: 0.45, fat: 0.48 },
  },
  chaat: {
    label: 'Chaat / street food plate',
    priority: 3,
    keywords: ['chaat', 'pani puri', 'golgappa', 'gol gappa', 'bhel', 'sev puri', 'dahi puri', 'pav bhaji', 'vada pav', 'misal', 'ragda', 'dabeli', 'masala puri', 'aloo tikki chaat'],
    portion: plate,
    kcal: [250, 480],
    split: { protein: 0.1, carbs: 0.55, fat: 0.35 },
  },
  'sweet-piece': {
    label: 'Mithai piece (laddoo / barfi / jalebi)',
    priority: 3,
    keywords: ['laddoo', 'ladoo', 'laddu', 'ladu', 'barfi', 'burfi', 'jalebi', 'jilebi', 'gulab jamun', 'jamun', 'rasgulla', 'rasagulla', 'mysore pak', 'peda', 'kaju katli', 'soan papdi', 'chikki', 'modak', 'sandesh', 'rasmalai', 'imarti', 'mithai', 'sweet'],
    portion: piece(40),
    kcal: [110, 230],
    split: { protein: 0.05, carbs: 0.6, fat: 0.35 },
  },
  'sweet-pudding': {
    label: 'Kheer / payasam / halwa',
    priority: 3,
    keywords: ['kheer', 'payasam', 'payasa', 'halwa', 'sheera', 'kesari', 'kesari bath', 'rabdi', 'shrikhand', 'custard', 'phirni', 'basundi', 'gajar halwa'],
    portion: katori,
    kcal: [200, 400],
    split: { protein: 0.08, carbs: 0.6, fat: 0.32 },
  },
  'drink-sweet': {
    label: 'Sweet drink (lassi / milkshake / juice)',
    priority: 3,
    keywords: ['lassi', 'milkshake', 'shake', 'juice', 'falooda', 'badam milk', 'rose milk', 'sharbat', 'cold coffee', 'soda', 'cola', 'smoothie', 'thandai', 'jigarthanda'],
    portion: glass,
    kcal: [110, 290],
    split: { protein: 0.1, carbs: 0.72, fat: 0.18 },
  },
  'drink-milk-tea': {
    label: 'Chai / coffee / milk',
    priority: 3,
    keywords: ['chai', 'tea', 'coffee', 'kaapi', 'kapi', 'milk', 'doodh', 'haldi doodh', 'horlicks', 'boost', 'bournvita', 'ragi malt'],
    portion: cup,
    kcal: [40, 130],
    split: { protein: 0.15, carbs: 0.55, fat: 0.3 },
  },
  'soup-thin': {
    label: 'Thin soup / rasam',
    priority: 3,
    keywords: ['rasam', 'saaru', 'soup', 'shorba', 'charu', 'chaaru'],
    portion: katori,
    kcal: [35, 100],
    split: { protein: 0.12, carbs: 0.55, fat: 0.33 },
  },
  salad: {
    label: 'Salad / kosambari',
    priority: 3,
    keywords: ['salad', 'kosambari', 'kachumber', 'cucumber', 'sprouts', 'sprout'],
    portion: katori,
    kcal: [30, 120],
    split: { protein: 0.2, carbs: 0.6, fat: 0.2 },
  },

  // ── Priority 2: the main ingredient ──
  'paneer-gravy': {
    label: 'Paneer dish (gravy / bhurji)',
    priority: 2,
    keywords: ['paneer', 'tofu'],
    portion: katori,
    kcal: [220, 360],
    split: { protein: 0.18, carbs: 0.12, fat: 0.7 },
  },
  'meat-curry': {
    label: 'Chicken / mutton curry',
    priority: 2,
    keywords: ['chicken', 'mutton', 'lamb', 'goat', 'keema', 'kheema', 'gosht', 'beef', 'pork', 'kebab', 'kabab', 'tikka', 'tandoori chicken'],
    portion: katori,
    kcal: [200, 340],
    split: { protein: 0.36, carbs: 0.08, fat: 0.56 },
  },
  'fish-seafood': {
    label: 'Fish / prawn curry or fry',
    priority: 2,
    keywords: ['fish', 'meen', 'machli', 'macchi', 'prawn', 'prawns', 'shrimp', 'jhinga', 'crab', 'squid', 'bangda', 'surmai', 'pomfret'],
    portion: katori,
    kcal: [160, 290],
    split: { protein: 0.45, carbs: 0.07, fat: 0.48 },
  },
  egg: {
    label: 'Egg dish (2 eggs)',
    priority: 2,
    keywords: ['egg', 'eggs', 'anda', 'omelette', 'omelet', 'omlet', 'mutta', 'motte'],
    portion: { unit: 'plate', label: '2-egg serving', grams: 120 },
    kcal: [150, 250],
    split: { protein: 0.3, carbs: 0.05, fat: 0.65 },
  },
  'legume-gravy': {
    label: 'Rajma / chole / whole-legume curry',
    priority: 2,
    keywords: ['rajma', 'chole', 'chhole', 'chana masala', 'chickpea', 'kidney bean', 'lobia', 'chawli', 'kala chana', 'black chana', 'usal', 'matki', 'kadala curry', 'kalu', 'hurali', 'avarekalu', 'moong curry'],
    portion: katori,
    kcal: [160, 250],
    split: { protein: 0.18, carbs: 0.5, fat: 0.32 },
  },
  dal: {
    label: 'Dal-based dish (dal / sambar / kadhi)',
    priority: 2,
    keywords: ['dal', 'daal', 'dhal', 'sambar', 'sambhar', 'kadhi', 'kadi', 'huli', 'pappu', 'tovve', 'amti', 'varan', 'dalma', 'majjige huli', 'kootu'],
    portion: katori,
    kcal: [100, 190],
    split: { protein: 0.2, carbs: 0.5, fat: 0.3 },
  },
  'curd-dish': {
    label: 'Curd / raita',
    priority: 2,
    keywords: ['curd', 'dahi', 'raita', 'yogurt', 'yoghurt', 'pachadi', 'mosaru', 'thayir'],
    portion: katori,
    kcal: [60, 140],
    split: { protein: 0.22, carbs: 0.28, fat: 0.5 },
  },
  fruit: {
    label: 'Fruit',
    priority: 2,
    keywords: ['fruit', 'fruits', 'apple', 'banana', 'mango', 'papaya', 'orange', 'guava', 'grapes', 'watermelon', 'chikoo', 'sapota', 'pineapple', 'pomegranate', 'pear', 'jackfruit'],
    portion: katori,
    kcal: [50, 120],
    split: { protein: 0.05, carbs: 0.92, fat: 0.03 },
  },
  nuts: {
    label: 'Nuts / dry fruit (handful)',
    priority: 2,
    keywords: ['nuts', 'almond', 'almonds', 'badam', 'cashew', 'kaju', 'peanut', 'peanuts', 'groundnut', 'walnut', 'pista', 'makhana', 'dry fruit', 'dry fruits', 'trail mix'],
    portion: { unit: 'handful', label: '1 handful', grams: 30 },
    kcal: [110, 200],
    split: { protein: 0.14, carbs: 0.16, fat: 0.7 },
  },

  // ── Priority 1: generic words ──
  'veg-gravy': {
    label: 'Vegetable curry / gravy',
    priority: 1,
    keywords: ['curry', 'gravy', 'masala', 'kurma', 'korma', 'kofta', 'makhani', 'sagu', 'gojju', 'avial', 'stew', 'kuzhambu', 'kolambu', 'saagu'],
    portion: katori,
    kcal: [110, 240],
    split: { protein: 0.08, carbs: 0.4, fat: 0.52 },
  },
  'veg-dry': {
    label: 'Dry sabzi / palya / poriyal',
    priority: 1,
    keywords: ['sabzi', 'sabji', 'subzi', 'bhaji', 'palya', 'poriyal', 'thoran', 'upkari', 'fry', 'aloo', 'gobi', 'bhindi', 'baingan', 'brinjal', 'cabbage', 'beans', 'carrot', 'capsicum', 'karela', 'lauki', 'tinda', 'methi', 'palak', 'saag', 'vegetable', 'veg'],
    portion: katori,
    kcal: [70, 170],
    split: { protein: 0.1, carbs: 0.42, fat: 0.48 },
  },
};

/** Used when nothing matches. Deliberately wide. */
export const FALLBACK_CATEGORY = {
  key: 'generic',
  label: 'Generic home-cooked dish',
  priority: 0,
  keywords: [],
  portion: katori,
  kcal: [130, 300],
  split: { protein: 0.12, carbs: 0.5, fat: 0.38 },
};

export function getCategory(key) {
  if (key === FALLBACK_CATEGORY.key) return FALLBACK_CATEGORY;
  const c = CATEGORIES[key];
  return c ? { key, ...c } : null;
}

export const categoryOptions = () => [
  ...Object.entries(CATEGORIES).map(([key, c]) => ({ key, label: c.label })),
  { key: FALLBACK_CATEGORY.key, label: FALLBACK_CATEGORY.label },
];

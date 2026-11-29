/**
 * Built-in Indian food library.
 *
 * SOURCE
 * ──────
 * Raw-ingredient values come from the Indian Food Composition Tables 2017
 * (IFCT 2017, T. Longvah et al., National Institute of Nutrition, Hyderabad).
 * IFCT lists raw ingredients, not cooked dishes, so cooked dishes here are
 * RECIPE CALCULATIONS: IFCT values for each ingredient × a typical home
 * recipe. The recipe assumptions (raw grams, oil/ghee) are in each `note`.
 * Restaurant versions usually have more oil. Treat all values as approximate
 * (±15%) and edit them in the Library screen to match how you cook.
 *
 * Reference raw values used (per 100 g, IFCT 2017, rounded):
 *   Whole-wheat atta  P 10.6  C 64.7  F 1.5     Raw rice (milled)  P 7.9  C 78.2  F 0.5
 *   Toor dal          P 22    C 57    F 1.5     Moong dal          P 24   C 55.5  F 1.4
 *   Masoor dal        P 24.4  C 55    F 0.8     Chana dal          P 21   C 57    F 5.3
 *   Rajma             P 20    C 48    F 1.2     Kabuli chana       P 18.8 C 47    F 5.1
 *   Paneer            P 18.3  C 1.2   F 20.8    Hen egg            P 13.3 C 0.8   F 10
 *   Curd (cow)        P 3.1   C 3     F 4       Toned milk         P 3    C 4.7   F 3
 *   Semolina (rava)   P 10.4  C 74.8  F 0.8     Rice flakes (poha) P 7.4  C 76    F 1.2
 *   Oil / ghee        F 100 (1 tsp ≈ 5 g ≈ 45 kcal)
 *
 * SHAPE (see docs/DESIGN.md §3.2)
 *   portions: ways to measure it. Each has a gram weight. `defaultPortion` is preselected.
 *   per:      nutrition for `per.grams` grams (= the default portion). Any other
 *             amount is scaled linearly by weight.
 */

/** Small / medium / large pieces. */
const pieces = (s, m, l, unit = 'piece') => [
  { key: 'small', label: 'Small', unit, grams: s },
  { key: 'medium', label: 'Medium', unit, grams: m },
  { key: 'large', label: 'Large', unit, grams: l },
];
const one = (key, label, unit, grams) => ({ key, label, unit, grams });
/** One standard katori (≈150 ml) for dals, sabzis and curries. Half katoris come from the quantity. */
const katori = (g = 150) => [one('katori', 'Katori', 'katori', g)];

/**
 * @param {string} id
 * @param {string} name
 * @param {string} category  one of CATEGORIES keys
 * @param {Array} portions
 * @param {[number, number, number, number]} n  [kcal, protein g, carbs g, fat g] for the DEFAULT portion
 * @param {object} [extra]   aliases, note, defaultPortion
 */
function food(id, name, category, portions, n, extra = {}) {
  const defaultPortion = extra.defaultPortion ?? (portions.some((p) => p.key === 'medium') ? 'medium' : portions[0].key);
  const def = portions.find((p) => p.key === defaultPortion);
  const [kcal, protein, carbs, fat] = n;
  return {
    id,
    name,
    category,
    aliases: extra.aliases ?? [],
    portions,
    defaultPortion,
    per: { grams: def.grams, kcal, protein, carbs, fat },
    note: extra.note ?? '',
    source: 'IFCT 2017 (NIN) + recipe calc',
    builtIn: true,
  };
}

export const CATEGORIES = {
  bread: 'Rotis & breads',
  rice: 'Rice',
  dal: 'Dals & legumes',
  paneer: 'Paneer dishes',
  sabzi: 'Sabzi / bhaji',
  nonveg: 'Egg, chicken & fish',
  southindian: 'South Indian',
  breakfast: 'Breakfast',
  dairy: 'Curd, milk & raita',
  drink: 'Chai & drinks',
  fruit: 'Fruit',
  snack: 'Snacks',
  sweet: 'Sweets',
  extra: 'Extras',
};

export const BUILT_IN_FOODS = [
  // ── Rotis & breads ──
  food('roti', 'Roti / Chapati', 'bread', pieces(30, 40, 55), [96, 3.2, 19.4, 0.5], {
    aliases: ['chapati', 'chapatti', 'rotli', 'fulka'],
    note: 'No ghee on top. Medium ≈ 30 g whole-wheat atta (40 g cooked).',
  }),
  food('roti-ghee', 'Roti with ghee', 'bread', pieces(32, 42, 58), [118, 3.2, 19.4, 3.0], {
    aliases: ['chapati ghee', 'tuppa chapati'],
    note: 'Medium roti + ½ tsp ghee (2.5 g).',
  }),
  food('phulka', 'Phulka', 'bread', pieces(18, 25, 32), [64, 2.1, 12.9, 0.3], {
    aliases: ['fulka', 'puffed roti'],
    note: 'Thin, no oil. Medium ≈ 20 g atta.',
  }),
  food('paratha-plain', 'Paratha (plain)', 'bread', pieces(50, 65, 85), [185, 3.7, 22.6, 8.5], {
    aliases: ['lachha paratha', 'tawa paratha'],
    note: 'Medium ≈ 35 g atta + 8 g oil/ghee (layers + tawa).',
  }),
  food('paratha-aloo', 'Aloo paratha', 'bread', pieces(90, 120, 160), [255, 5.1, 33.9, 10.6], {
    aliases: ['potato paratha', 'stuffed paratha'],
    note: 'Medium ≈ 40 g atta + 60 g potato filling + 10 g oil/ghee.',
  }),
  food('paratha-paneer', 'Paneer paratha', 'bread', pieces(80, 110, 145), [305, 11.5, 26.4, 16.9], {
    aliases: ['stuffed paratha'],
    note: 'Medium ≈ 40 g atta + 40 g paneer + 8 g oil/ghee.',
  }),
  food('paratha-gobi', 'Gobi / mooli paratha', 'bread', pieces(90, 120, 160), [230, 5.4, 29.5, 10.3], {
    aliases: ['stuffed paratha', 'cauliflower paratha', 'mooli paratha'],
    note: 'Medium ≈ 40 g atta + 60 g veg filling + 10 g oil/ghee.',
  }),
  food('puri', 'Puri', 'bread', pieces(15, 20, 28), [75, 1.3, 7.8, 4.2], {
    aliases: ['poori'],
    note: 'Medium ≈ 12 g atta, deep-fried (≈4 g oil absorbed).',
  }),
  food('naan', 'Naan (plain)', 'bread', [one('piece', '1 naan', 'piece', 90)], [260, 8, 45, 5], {
    aliases: ['nan', 'tandoori naan'],
    note: 'Restaurant-size maida naan, about 90 g.',
  }),
  food('naan-butter', 'Butter naan', 'bread', [one('piece', '1 naan', 'piece', 95)], [305, 8, 45, 10], {
    note: 'Plain naan + 5 g butter.',
  }),
  food('thepla', 'Thepla (methi)', 'bread', pieces(25, 35, 45), [120, 3, 15, 5.5], {
    note: 'Medium ≈ 22 g atta/besan + 4 g oil.',
  }),

  // ── Rice ──
  food(
    'rice',
    'Rice (cooked, plain)',
    'rice',
    [one('katori', 'Katori', 'katori', 130), one('cup', 'Cup (240 ml)', 'cup', 200), one('plate', 'Plate (heaped)', 'plate', 300)],
    [178, 4.0, 39.1, 0.3],
    { aliases: ['chawal', 'anna', 'white rice', 'steamed rice'], note: '1 katori ≈ 130 g cooked ≈ 50 g raw rice.' },
  ),
  food(
    'rice-jeera',
    'Jeera rice',
    'rice',
    [one('katori', 'Katori', 'katori', 135), one('plate', 'Plate', 'plate', 300)],
    [220, 4, 39, 5.3],
    { aliases: ['pulao', 'cumin rice'], note: '1 katori plain rice + 1 tsp ghee.' },
  ),
  food('rice-curd', 'Curd rice', 'rice', katori(150), [175, 5, 30, 4], {
    aliases: ['mosaru anna', 'thayir sadam', 'dahi chawal'],
    note: '≈ 35 g raw rice + 60 g curd + light tadka.',
  }),
  food('rice-lemon', 'Lemon rice / chitranna', 'rice', katori(150), [235, 4.5, 38, 7.3], {
    aliases: ['chitranna', 'puliyogare', 'tamarind rice'],
    note: '≈ 50 g raw rice + 6 g oil + few peanuts.',
  }),
  food('khichdi', 'Khichdi (moong dal)', 'rice', katori(150), [165, 4.9, 26.2, 4.3], {
    aliases: ['kichadi', 'khichri', 'pongal'],
    note: 'Per katori ≈ 25 g rice + 12 g moong dal + 4 g ghee.',
  }),
  food(
    'biryani-veg',
    'Veg biryani',
    'rice',
    [one('plate', 'Plate', 'plate', 250), one('katori', 'Katori', 'katori', 150)],
    [410, 7.9, 66.6, 12.4],
    { aliases: ['veg pulao', 'vegetable biryani'], note: 'Plate ≈ 75 g raw rice + veg + 12 g oil/ghee.' },
  ),
  food(
    'biryani-chicken',
    'Chicken biryani',
    'rice',
    [one('plate', 'Plate', 'plate', 300), one('katori', 'Katori', 'katori', 150)],
    [550, 30.9, 60, 20.4],
    { aliases: ['biriyani'], note: 'Plate ≈ 75 g raw rice + 100 g chicken + 14 g oil/ghee.' },
  ),

  // ── Dals & legumes ──
  food('dal-toor', 'Toor dal', 'dal', katori(150), [140, 6.6, 17.1, 4.5], {
    aliases: ['arhar dal', 'tuvar dal', 'togari bele', 'pappu', 'dal tadka', 'dal fry'],
    note: 'Per katori ≈ 30 g raw dal + 4 g oil/ghee tadka.',
  }),
  food('dal-moong', 'Moong dal', 'dal', katori(150), [135, 7.2, 16.7, 4.4], {
    aliases: ['mung dal', 'yellow dal', 'hesaru bele'],
    note: 'Per katori ≈ 30 g raw split moong + 4 g oil/ghee.',
  }),
  food('dal-masoor', 'Masoor dal', 'dal', katori(150), [133, 7.3, 16.5, 4.2], {
    aliases: ['red lentil', 'lal dal'],
    note: 'Per katori ≈ 30 g raw masoor + 4 g oil/ghee.',
  }),
  food('dal-chana', 'Chana dal', 'dal', katori(150), [144, 6.3, 17.1, 5.6], {
    aliases: ['bengal gram dal', 'kadale bele'],
    note: 'Per katori ≈ 30 g raw chana dal + 4 g oil/ghee.',
  }),
  food('dal-makhani', 'Dal makhani', 'dal', katori(150), [205, 8.5, 19, 10.5], {
    aliases: ['maa ki dal', 'kaali dal'],
    note: 'Per katori ≈ 35 g urad/rajma + 10 g butter/cream.',
  }),
  food('rajma', 'Rajma', 'dal', katori(150), [180, 8, 22.2, 6.5], {
    aliases: ['kidney beans', 'rajma masala', 'rajma chawal'],
    note: 'Per katori ≈ 40 g raw rajma + onion-tomato gravy + 6 g oil.',
  }),
  food('chole', 'Chole', 'dal', katori(150), [190, 7.5, 21.8, 8], {
    aliases: ['chana masala', 'chickpea curry', 'chhole', 'kabuli chana'],
    note: 'Per katori ≈ 40 g raw kabuli chana + gravy + 6 g oil.',
  }),
  food('kadhi', 'Kadhi', 'dal', katori(150), [135, 5.6, 10.6, 7.8], {
    aliases: ['kadi', 'majjige huli', 'mor kuzhambu'],
    note: 'Per katori ≈ 15 g besan + 75 g curd + 4 g oil.',
  }),
  food('sprouts', 'Sprouts (moong)', 'dal', [one('katori', 'Katori', 'katori', 100)], [90, 7, 14, 0.5], {
    aliases: ['moong sprouts', 'sprout salad', 'usal', 'kosambari'],
    note: 'Katori ≈ 100 g sprouted moong with onion, tomato and lemon. No oil.',
  }),
  food('sambar', 'Sambar', 'southindian', katori(150), [100, 4.3, 13.5, 3.2], {
    aliases: ['saaru', 'huli', 'sambhar'],
    note: 'Per katori ≈ 15 g toor dal + vegetables + 3 g oil.',
  }),
  food('rasam', 'Rasam', 'southindian', katori(150), [45, 1.2, 6, 2], {
    aliases: ['saaru', 'chaaru'],
    note: 'Thin tamarind-tomato broth with a little dal and 2 g oil.',
  }),

  // ── Paneer ──
  food('paneer-raw', 'Paneer (plain)', 'paneer', [one('g50', '50 g', 'g', 50), one('cube', '1 cube (≈15 g)', 'piece', 15)], [133, 9.2, 0.6, 10.4], {
    aliases: ['cottage cheese'],
    note: 'IFCT paneer: 265 kcal per 100 g (whole milk).',
  }),
  food('paneer-palak', 'Palak paneer', 'paneer', katori(150), [225, 11.2, 5.6, 17.4], {
    aliases: ['saag paneer'],
    note: 'Per katori ≈ 50 g paneer + 100 g spinach + 7 g oil.',
  }),
  food('paneer-butter-masala', 'Paneer butter masala', 'paneer', katori(150), [305, 12.5, 8.7, 24.5], {
    aliases: ['paneer makhani', 'shahi paneer', 'kadai paneer'],
    note: 'Per katori ≈ 60 g paneer + 12 g butter/cream/oil + tomato-cashew gravy.',
  }),
  food('paneer-matar', 'Matar paneer', 'paneer', katori(150), [243, 12.1, 9.6, 17.4], {
    aliases: ['mutter paneer', 'peas paneer'],
    note: 'Per katori ≈ 50 g paneer + 40 g peas + 7 g oil.',
  }),
  food('paneer-bhurji', 'Paneer bhurji', 'paneer', [one('katori', 'Katori', 'katori', 110)], [266, 14, 4, 21.6], {
    aliases: ['paneer scramble'],
    note: 'Per katori ≈ 75 g paneer + 6 g oil + onion-tomato.',
  }),

  // ── Sabzi / bhaji ──
  food('sabzi-aloo', 'Aloo sabzi (dry)', 'sabzi', katori(150), [150, 2, 20, 7], {
    aliases: ['potato sabzi', 'aloo bhaji', 'batata bhaji', 'jeera aloo', 'aloo palya'],
    note: 'Per katori ≈ 120 g potato + 7 g oil.',
  }),
  food('sabzi-aloo-gobi', 'Aloo gobi', 'sabzi', katori(150), [133, 3.5, 14, 7], {
    aliases: ['gobi sabzi', 'cauliflower sabzi'],
    note: 'Per katori ≈ potato + cauliflower + 7 g oil.',
  }),
  food('sabzi-bhindi', 'Bhindi sabzi', 'sabzi', katori(150), [105, 2.4, 6, 8], {
    aliases: ['okra', 'bhendi', 'ladies finger'],
    note: 'Per katori ≈ 120 g okra + 8 g oil.',
  }),
  food('sabzi-mixed', 'Mixed veg sabzi', 'sabzi', katori(150), [125, 3, 12, 7], {
    aliases: ['mix veg', 'veg curry', 'vegetable kurma', 'sagu'],
    note: 'Per katori ≈ mixed vegetables + 7 g oil.',
  }),
  food('sabzi-dry-veg', 'Cabbage / beans / carrot (dry)', 'sabzi', katori(150), [95, 2.5, 8, 6], {
    aliases: ['palya', 'poriyal', 'thoran', 'cabbage sabzi', 'beans sabzi'],
    note: 'Per katori ≈ 130 g vegetable + 6 g oil + a little coconut.',
  }),
  food('sabzi-baingan', 'Baingan bharta', 'sabzi', katori(150), [122, 2.5, 10, 8], {
    aliases: ['brinjal', 'eggplant', 'baingan sabzi', 'vangi'],
    note: 'Per katori ≈ roasted brinjal + onion-tomato + 8 g oil.',
  }),
  food('sabzi-greens', 'Palak / greens sabzi', 'sabzi', katori(150), [92, 3.5, 6, 6], {
    aliases: ['saag', 'methi sabzi', 'soppu palya', 'spinach'],
    note: 'Per katori ≈ greens + 6 g oil.',
  }),
  food('sabzi-light', 'Lauki / tori / tinda (light)', 'sabzi', katori(150), [65, 1.5, 6, 4], {
    aliases: ['bottle gourd', 'ridge gourd', 'doodhi', 'sorekai'],
    note: 'Per katori ≈ watery gourd + 4 g oil.',
  }),

  // ── Egg, chicken, fish ──
  food('egg-boiled', 'Boiled egg', 'nonveg', pieces(40, 50, 60), [72, 6.5, 0.4, 5], {
    aliases: ['egg', 'anda', 'hard boiled egg'],
    note: 'Medium/large hen egg ≈ 50 g edible.',
  }),
  food('egg-bhurji', 'Egg bhurji (2 eggs)', 'nonveg', [one('serving', '2-egg serving', 'plate', 120)], [205, 13.6, 3.5, 15], {
    aliases: ['anda bhurji', 'scrambled eggs'],
    note: '2 eggs + 5 g oil + onion-tomato.',
  }),
  food('egg-omelette', 'Omelette (2 eggs)', 'nonveg', [one('serving', '2-egg omelette', 'piece', 110)], [195, 13, 1.5, 15], {
    aliases: ['omlet', 'masala omelette'],
    note: '2 eggs + 5 g oil + onion, chilli.',
  }),
  food('chicken-curry', 'Chicken curry', 'nonveg', katori(150), [235, 22, 5, 14], {
    aliases: ['chicken masala', 'chicken gravy', 'kozhi curry'],
    note: 'Per katori ≈ 90 g boneless chicken + gravy + 8 g oil.',
  }),
  food('fish-curry', 'Fish curry', 'nonveg', katori(150), [185, 20, 4, 10], {
    aliases: ['meen curry', 'machli'],
    note: 'Per katori ≈ 90 g fish + gravy + 6 g oil.',
  }),

  // ── South Indian ──
  food('idli', 'Idli', 'southindian', pieces(30, 40, 55), [57, 1.9, 12, 0.2], {
    aliases: ['idly'],
    note: 'Medium ≈ 40 g steamed rice-urad batter.',
  }),
  food('dosa-plain', 'Dosa (plain)', 'southindian', pieces(60, 80, 110), [138, 3.5, 22, 4], {
    aliases: ['dosai', 'sada dosa'],
    note: 'Medium home dosa + 1 tsp oil.',
  }),
  food('dosa-masala', 'Masala dosa', 'southindian', pieces(120, 160, 220), [245, 5, 36, 9], {
    aliases: ['masala dosai'],
    note: 'Medium dosa + 80 g aloo masala + oil. Restaurant ones often 350+ kcal.',
  }),
  food('uttapam', 'Uttapam', 'southindian', pieces(80, 110, 140), [195, 5, 30, 6], {
    aliases: ['uthappam', 'oothappam'],
    note: 'Medium thick dosa with onion-tomato + 1 tsp oil.',
  }),
  food('vada-medu', 'Medu vada', 'southindian', pieces(35, 45, 60), [135, 4, 12, 8], {
    aliases: ['vada', 'uddina vada', 'wada'],
    note: 'Deep-fried urad dal, medium ≈ 45 g.',
  }),
  food('upma', 'Upma', 'breakfast', [one('katori', 'Katori', 'katori', 170), one('plate', 'Plate', 'plate', 250)], [210, 4.5, 32, 7.3], {
    aliases: ['uppittu', 'rava upma'],
    note: 'Per katori ≈ 40 g rava + 7 g oil + vegetables.',
  }),
  food('poha', 'Poha', 'breakfast', [one('plate', 'Plate', 'plate', 150), one('katori', 'Katori', 'katori', 100)], [257, 5, 39, 9], {
    aliases: ['avalakki', 'aval', 'pohe', 'chivda'],
    note: 'Plate ≈ 50 g dry poha + 6 g oil + 5 g peanuts.',
  }),
  food('dhokla', 'Dhokla', 'breakfast', [one('piece', 'Piece', 'piece', 30)], [48, 2, 7, 1.3], {
    aliases: ['khaman'],
    note: 'Steamed besan, with tempering.',
  }),
  food('oats-milk', 'Oats with milk', 'breakfast', [one('bowl', 'Bowl', 'bowl', 200)], [235, 9.9, 32, 7.5], {
    aliases: ['oatmeal', 'porridge'],
    note: '40 g oats + 150 ml toned milk, no sugar.',
  }),

  // ── Dairy ──
  food('curd', 'Curd / dahi', 'dairy', katori(150), [90, 4.7, 4.5, 6], {
    aliases: ['dahi', 'mosaru', 'thayir', 'yogurt', 'yoghurt'],
    note: 'Home-set from whole/toned milk.',
  }),
  food('raita', 'Raita', 'dairy', katori(150), [70, 3.5, 5, 4], {
    aliases: ['cucumber raita', 'boondi raita', 'pachadi'],
    note: '≈ 100 g curd + vegetables. Boondi raita ≈ +60 kcal.',
  }),
  food('milk', 'Milk (toned)', 'dairy', [one('glass', 'Glass (250 ml)', 'glass', 250), one('cup', 'Cup (150 ml)', 'cup', 150)], [145, 7.5, 11.8, 7.5], {
    aliases: ['doodh', 'haalu', 'paal'],
    note: 'Toned milk, 3% fat. Use about 1.4× for full-cream milk.',
  }),

  // ── Drinks ──
  food('chai-milk-sugar', 'Chai (milk + sugar)', 'drink', [one('cup', 'Cup (150 ml)', 'cup', 150)], [85, 2.3, 13.6, 2.3], {
    aliases: ['tea', 'masala chai', 'chaha'],
    note: 'Half milk, half water + 2 tsp sugar.',
  }),
  food('chai-milk', 'Chai (milk, no sugar)', 'drink', [one('cup', 'Cup (150 ml)', 'cup', 150)], [45, 2.3, 3.6, 2.3], {
    aliases: ['tea no sugar', 'sugar free chai'],
  }),
  food('chai-black-sugar', 'Black tea (sugar)', 'drink', [one('cup', 'Cup (150 ml)', 'cup', 150)], [40, 0, 10, 0], {
    aliases: ['lemon tea', 'kali chai'],
    note: '2 tsp sugar, no milk.',
  }),
  food('chai-black', 'Black tea (no sugar)', 'drink', [one('cup', 'Cup (150 ml)', 'cup', 150)], [2, 0, 0.5, 0], {
    aliases: ['green tea'],
  }),
  food('coffee-filter', 'Filter coffee', 'drink', [one('tumbler', 'Tumbler (150 ml)', 'cup', 150)], [89, 3.2, 12.3, 3], {
    aliases: ['kaapi', 'coffee'],
    note: '100 ml milk + 1½ tsp sugar.',
  }),
  food('lassi-sweet', 'Lassi (sweet)', 'drink', [one('glass', 'Glass (250 ml)', 'glass', 250)], [200, 6.2, 26, 8], {
    aliases: ['lassi'],
    note: '200 g curd + 4 tsp sugar.',
  }),
  food('buttermilk', 'Buttermilk / chaas', 'drink', [one('glass', 'Glass (250 ml)', 'glass', 250)], [35, 2, 3, 1.5], {
    aliases: ['chaas', 'majjige', 'mor', 'chhach'],
    note: '≈ 60 g curd diluted with water, salted.',
  }),

  // ── Fruit ──
  food('banana', 'Banana', 'fruit', pieces(70, 100, 130), [105, 1.2, 25, 0.3], {
    aliases: ['kela', 'bale hannu'],
    note: 'Edible weight. Medium ≈ 100 g peeled.',
  }),
  food('apple', 'Apple', 'fruit', pieces(110, 150, 200), [80, 0.4, 19, 0.2]),
  food('papaya', 'Papaya', 'fruit', [one('katori', 'Katori (cubes)', 'katori', 150)], [60, 0.9, 14, 0.2]),

  // ── Snacks ──
  food('samosa', 'Samosa', 'snack', pieces(50, 70, 100), [250, 4, 26, 14], {
    aliases: ['samsa'],
    note: 'Aloo samosa, deep-fried.',
  }),
  food('pakoda', 'Pakoda / bhajji', 'snack', [one('piece', 'Piece', 'piece', 15), one('plate', 'Plate (5 pcs)', 'plate', 75)], [47, 1, 4, 3], {
    aliases: ['pakora', 'bhaji', 'bajji', 'onion pakoda'],
    note: 'Onion/besan fritter, deep-fried.',
  }),
  food('peanuts', 'Peanuts (roasted)', 'snack', [one('handful', 'Handful (30 g)', 'handful', 30)], [165, 7.5, 4.5, 12.5], {
    aliases: ['groundnut', 'shenga', 'moongphali', 'kadlekai'],
  }),
  food('chana-roasted', 'Roasted chana', 'snack', [one('handful', 'Handful (30 g)', 'handful', 30)], [105, 6, 17, 1.5], {
    aliases: ['bhuna chana', 'putani', 'hurigadale'],
  }),

  // ── Sweets ──
  food('laddoo-besan', 'Besan laddoo', 'sweet', pieces(25, 40, 55), [185, 3.5, 20, 10], {
    aliases: ['ladoo', 'laddu'],
    note: 'Besan + ghee + sugar.',
  }),
  food('laddoo-boondi', 'Boondi laddoo', 'sweet', pieces(25, 40, 55), [176, 2, 24, 8], {
    aliases: ['motichoor laddoo', 'laddu'],
  }),
  food('jalebi', 'Jalebi', 'sweet', pieces(20, 30, 45), [120, 0.8, 20, 4], {
    aliases: ['jilebi'],
    note: 'Deep-fried, soaked in syrup. About 400 kcal per 100 g.',
  }),
  food('gulab-jamun', 'Gulab jamun', 'sweet', pieces(30, 40, 55), [160, 1.6, 25, 6], {
    aliases: ['jamun'],
    note: 'With syrup.',
  }),

  // ── Extras ──
  food('ghee', 'Ghee', 'extra', [one('tsp', 'tsp (5 g)', 'tsp', 5), one('tbsp', 'tbsp (15 g)', 'tbsp', 15)], [45, 0, 0, 5], {
    aliases: ['tuppa', 'neyyi', 'butter'],
    defaultPortion: 'tsp',
  }),
  food('oil', 'Cooking oil', 'extra', [one('tsp', 'tsp (5 g)', 'tsp', 5), one('tbsp', 'tbsp (15 g)', 'tbsp', 15)], [45, 0, 0, 5], {
    defaultPortion: 'tsp',
  }),
  food('sugar', 'Sugar / jaggery', 'extra', [one('tsp', 'tsp (5 g)', 'tsp', 5)], [20, 0, 5, 0], {
    aliases: ['jaggery', 'gud', 'bella', 'shakkar'],
  }),
  food('pickle', 'Pickle (achaar)', 'extra', [one('tsp', 'tsp (10 g)', 'tsp', 10)], [25, 0.2, 1, 2.3], {
    aliases: ['achar', 'uppinakayi', 'oorugai'],
  }),
  food('papad', 'Papad (roasted)', 'extra', [one('piece', 'Piece', 'piece', 12)], [40, 2.6, 7, 0.3], {
    aliases: ['papadum', 'happala', 'appalam'],
    note: 'Fried papad ≈ 2× the kcal.',
  }),
];

/** Shown in the Library screen footer. */
export const LIBRARY_SOURCE_NOTE =
  'Built-in values are calculated from ingredient data in the Indian Food Composition Tables 2017 (NIN, Hyderabad) ' +
  'using typical home recipes (oil and ghee amounts are in each food’s note). Cooked dishes vary a lot from kitchen ' +
  'to kitchen, so treat them as approximate and edit any food to match how you cook.';

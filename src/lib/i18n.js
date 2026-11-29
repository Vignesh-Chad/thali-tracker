/**
 * Every UI label goes through t(), so Hindi or Kannada can be added later
 * as a new dictionary without changing any components.
 */
const en = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
  today: 'Today',
  history: 'History',
  library: 'Library',
  settings: 'Settings',
};

const dictionaries = { en };
let lang = 'en';

export function setLanguage(l) {
  if (dictionaries[l]) lang = l;
}

export function t(key) {
  return dictionaries[lang][key] ?? en[key] ?? key;
}

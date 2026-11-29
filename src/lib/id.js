/**
 * Small unique ids. crypto.randomUUID() only works on https or localhost,
 * and this app is opened over plain http on home Wi-Fi, so we don't rely on it.
 */
export function newId(prefix = 'e') {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${rand}`;
}

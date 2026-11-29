/**
 * Client-side persistence for Favorites & Vehicle Comparator (localStorage)
 * Fires 'apex:prefs-changed' on window whenever favorites or compare list updates.
 */

const FAV_KEY = 'apex_favorites_v1';
const CMP_KEY = 'apex_compare_v1';
const MAX_COMPARE = 3;

function readList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
  window.dispatchEvent(new CustomEvent('apex:prefs-changed'));
}

export function getFavorites() {
  return readList(FAV_KEY);
}

export function isFavorite(id) {
  return getFavorites().includes(id);
}

export function toggleFavorite(id) {
  const list = getFavorites();
  const idx = list.indexOf(id);
  if (idx >= 0) list.splice(idx, 1);
  else list.unshift(id);
  writeList(FAV_KEY, list);
  return idx < 0;
}

export function getCompareList() {
  return readList(CMP_KEY);
}

export function isCompared(id) {
  return getCompareList().includes(id);
}

export function toggleCompare(id) {
  const list = getCompareList();
  const idx = list.indexOf(id);
  if (idx >= 0) {
    list.splice(idx, 1);
    writeList(CMP_KEY, list);
    return { added: false, list };
  }
  if (list.length >= MAX_COMPARE) {
    return { added: false, full: true, list };
  }
  list.push(id);
  writeList(CMP_KEY, list);
  return { added: true, list };
}

export function setCompareList(ids) {
  writeList(CMP_KEY, ids.slice(0, MAX_COMPARE));
}

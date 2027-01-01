// Forget only this project's data. A handover also invalidates teacher sessions
// in other tabs, including tabs restored from the browser back/forward cache.
const generation = 'zk-handover';
const keys = ['zk-teacher', 'zk-classes', 'zk-draft', 'zk-file-world', 'zk-post'];
export const classKeys = ['zk-class', 'zk-answers', 'zk-world', 'zk-site', 'zk-publication'];
export function clearLesson() {
  for (const k of [...classKeys, 'zk-draft', 'zk-post']) localStorage.removeItem(k);
  for (const k of ['zk-draft', 'zk-post', 'zk-file-world']) sessionStorage.removeItem(k);
}
function clearTab() {
  for (const k of keys) sessionStorage.removeItem(k);
  sessionStorage.setItem(generation, localStorage.getItem(generation) || '');
}
export async function handover() {
  clearLesson();
  const owned = new Set([...keys, 'zk-messung']);
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i);
    if (owned.has(k) || /^zk-(?:custom-|runde:|da:|seen-)/.test(k)) localStorage.removeItem(k);
  }
  localStorage.setItem(generation, String(Date.now()));
  clearTab();
  if (typeof indexedDB === 'undefined') return true;
  return new Promise(resolve => {
    const req = indexedDB.deleteDatabase('zk-sites-v1');
    req.onsuccess = () => resolve(true);
    req.onerror = req.onblocked = () => resolve(false);
  });
}
if (typeof window !== 'undefined') {
  const changed = () => (sessionStorage.getItem(generation) || '') !== (localStorage.getItem(generation) || '');
  if (changed()) clearTab();
  const check = () => {
    if (!changed()) return;
    clearTab();
    location.replace(new URL('./', location.href).href);
  };
  window.addEventListener('storage', e => { if (e.key === generation) check(); });
  window.addEventListener('pageshow', e => { if (e.persisted) check(); });
}

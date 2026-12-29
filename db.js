// All storage lives here, so it can be swapped later.
const open = new Promise((res, rej) => {
  const r = indexedDB.open('cosmo', 2);
  r.onupgradeneeded = () => {
    const have = r.result.objectStoreNames;
    if (!have.contains('activities')) r.result.createObjectStore('activities', { keyPath: 'id' });
    if (!have.contains('kv')) r.result.createObjectStore('kv');
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
async function run(store, mode, action) {
  const db = await open;
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const req = action(t.objectStore(store));
    t.oncomplete = () => res(req && req.result);
    t.onerror = t.onabort = () => rej(t.error);
  });
}
const listActivities = () => run('activities', 'readonly', s => s.getAll());
const saveActivity = a => run('activities', 'readwrite', s => s.put(a));
const deleteActivity = id => run('activities', 'readwrite', s => s.delete(id));
const loadState = () => run('kv', 'readonly', s => s.get('state'));
const saveState = v => run('kv', 'readwrite', s => s.put(v, 'state'));
// Replaces everything in one transaction, so a failed restore changes nothing.
async function restore(activities, state) {
  const db = await open;
  return new Promise((res, rej) => {
    const t = db.transaction(['activities', 'kv'], 'readwrite');
    const a = t.objectStore('activities');
    a.clear();
    activities.forEach(x => a.put(x));
    t.objectStore('kv').put(state, 'state');
    t.oncomplete = res;
    t.onerror = t.onabort = () => rej(t.error);
  });
}

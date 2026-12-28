// All storage lives here, so it can be swapped later.
const open = new Promise((res, rej) => {
  const r = indexedDB.open('cosmo', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('activities', { keyPath: 'id' });
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
async function run(mode, action) {
  const db = await open;
  return new Promise((res, rej) => {
    const t = db.transaction('activities', mode);
    const req = action(t.objectStore('activities'));
    t.oncomplete = () => res(req.result);
    t.onerror = t.onabort = () => rej(t.error);
  });
}
const listActivities = () => run('readonly', s => s.getAll());
const saveActivity = a => run('readwrite', s => s.put(a));
const deleteActivity = id => run('readwrite', s => s.delete(id));

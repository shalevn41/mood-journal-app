/* Local storage for the journal on top of IndexedDB. It offers the same small interface the page used inside Claude
   (collection.doc(id).set / .delete, collection.orderBy(field).onSnapshot), so a cloud backend can replace it later
   without touching the page. Other open tabs of the app are told about changes through a BroadcastChannel.
   Each journal has its own database (journal 1: 'mood-journal-1', journal 2: 'mood-journal-2'), so adding a journal never upgrades
   or touches the database of an existing one. */
(function () {
  'use strict';

  var DEFAULT_DB = 'mood-journal-1';
  var DB_VERSION = 1;

  function req(r) {
    return new Promise(function (resolve, reject) {
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
    });
  }

  function openDb(dbName) {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('no-indexeddb')); return; }
      var r = indexedDB.open(dbName, DB_VERSION);
      r.onupgradeneeded = function () {
        var db = r.result;
        ['entries'].forEach(function (name) { if (!db.objectStoreNames.contains(name)) db.createObjectStore(name); });
      };
      r.onsuccess = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
      r.onblocked = function () { reject(new Error('blocked')); };
    });
  }

  function makeDoc(id, data) {
    return { id: id, data: function () { return data; } };
  }

  function collection(db, dbName, name) {
    var listeners = new Set();
    var channel = null;
    try { channel = new BroadcastChannel(dbName + ':' + name); } catch (x) { channel = null; }

    function readAll() {
      var tx = db.transaction(name, 'readonly');
      var store = tx.objectStore(name);
      return Promise.all([req(store.getAllKeys()), req(store.getAll())]).then(function (res) {
        return res[0].map(function (k, i) { return makeDoc(String(k), res[1][i]); });
      });
    }

    function write(fn) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(name, 'readwrite');
        fn(tx.objectStore(name));
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error); };
      });
    }

    function emitAll() { listeners.forEach(function (l) { l.refresh(); }); }

    function changed() {
      emitAll();
      if (channel) { try { channel.postMessage('changed'); } catch (x) { /* ignore */ } }
    }
    if (channel) channel.onmessage = emitAll;

    return {
      doc: function (id) {
        return {
          set: function (data) {
            return write(function (s) { s.put(JSON.parse(JSON.stringify(data)), id); }).then(changed);
          },
          delete: function () {
            return write(function (s) { s.delete(id); }).then(changed);
          }
        };
      },
      orderBy: function (field) {
        return {
          onSnapshot: function (next, onError) {
            var known = null;
            var listener = {
              refresh: function () {
                readAll().then(function (docs) {
                  if (!listeners.has(listener)) return;
                  docs.sort(function (a, b) { return (a.data()[field] || 0) - (b.data()[field] || 0); });
                  var now = new Map(docs.map(function (d) { return [d.id, d]; }));
                  var changes = [];
                  docs.forEach(function (d) {
                    changes.push({ type: known && known.has(d.id) ? 'modified' : 'added', doc: d });
                  });
                  if (known) known.forEach(function (d, id) { if (!now.has(id)) changes.push({ type: 'removed', doc: d }); });
                  known = now;
                  next({ docs: docs, docChanges: function () { return changes; }, metadata: { fromCache: false } });
                }, function (err) {
                  if (onError) onError(err);
                });
              }
            };
            listeners.add(listener);
            listener.refresh();
            return function () { listeners.delete(listener); };
          }
        };
      }
    };
  }

  /* Asks the browser not to clear the journal when the device is low on space. Only in the installed app,
     where browsers grant it silently; in a normal tab some browsers would show a permission prompt. */
  function keepData() {
    try {
      var installed = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
      if (installed && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    } catch (x) { /* ignore */ }
  }

  window.MoodStore = {
    /* Resolves to the collection, or to null when this browser has no usable IndexedDB (then the page keeps its localStorage backup only). */
    open: function (name, dbName) {
      dbName = dbName || DEFAULT_DB;
      return openDb(dbName).then(function (db) { keepData(); return collection(db, dbName, name); }, function () { return null; });
    }
  };
})();

// Saving and loading. Everything stays in this browser (localStorage) for now.
// The online store will replace this file later.
const Store = (() => {
  const KEY = 'split-with-friends:v1';

  function load() {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw).trips || [];
    } catch (e) {
      // Keep a copy of unreadable data so the next save does not wipe it.
      localStorage.setItem(KEY + ':backup', raw);
      return [];
    }
  }

  function write(trips) {
    localStorage.setItem(KEY, JSON.stringify({ trips }));
  }

  return {
    newId: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    all: load,
    get: (id) => load().find((t) => t.id === id),
    save(trip) {
      const trips = load();
      const i = trips.findIndex((t) => t.id === trip.id);
      if (i === -1) trips.unshift(trip);
      else trips[i] = trip;
      write(trips);
    },
  };
})();

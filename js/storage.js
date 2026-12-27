// Saving and loading, using the online database (Supabase).
// The address and "publishable" key below are meant to be public: the database
// rules (docs/database-setup.sql) decide what each phone can see and change.
// Never put a database password or a "secret" / "service_role" key here.
const Store = (() => {
  const URL_BASE = 'https://qksyudyjbrhbnftvpzqg.supabase.co';
  const KEY = 'sb_publishable_45-slGi5I51pOAKrXRPt5Q_NKU_Xlnh';
  const SESSION = 'split-with-friends:session';

  class Problem extends Error {
    constructor(message, kind, code) {
      super(message);
      this.kind = kind;
      this.code = code;
    }
  }

  function randomBytes(n) {
    return crypto.getRandomValues(new Uint8Array(n));
  }

  function uuid() {
    const b = randomBytes(16);
    b[6] = (b[6] & 15) | 64;
    b[8] = (b[8] & 63) | 128;
    const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  // The long random code in a trip link.
  function newCode() {
    return btoa(String.fromCharCode(...randomBytes(24))).replace(/\+/g, '-').replace(/\//g, '_');
  }

  async function send(path, options) {
    try {
      return await fetch(URL_BASE + path, { ...options, signal: AbortSignal.timeout(15000) });
    } catch (e) {
      throw new Problem('No internet, or the database cannot be reached.', 'offline');
    }
  }

  /* The hidden sign-in: one per phone and browser, no login screen. */

  const readSession = () => {
    try { return JSON.parse(localStorage.getItem(SESSION)); } catch (e) { return null; }
  };

  async function auth(path, body) {
    const response = await send('/auth/v1/' + path, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Problem('Could not connect to the database. Try again in a minute.', 'offline', response.status);
    const session = {
      access: data.access_token,
      refresh: data.refresh_token,
      expires: Date.now() + data.expires_in * 1000,
      user: data.user.id,
    };
    localStorage.setItem(SESSION, JSON.stringify(session));
    return session;
  }

  async function freshSession() {
    const saved = readSession();
    if (saved && saved.expires - 60000 > Date.now()) return saved;
    if (!saved) return auth('signup', { data: {} });
    try {
      return await auth('token?grant_type=refresh_token', { refresh_token: saved.refresh });
    } catch (e) {
      // Only start again if the database says this sign-in is gone for good.
      // Anything else (no internet, too busy) keeps it, so this phone keeps its rights.
      if (![400, 401, 403].includes(e.code)) throw e;
      const latest = readSession();
      if (latest && latest.refresh !== saved.refresh) return latest;
      return auth('signup', { data: {} });
    }
  }

  let pending = null;
  function session() {
    if (!pending) {
      // The lock stops two open tabs from signing in at the same moment.
      const run = navigator.locks ? navigator.locks.request(SESSION, freshSession) : freshSession();
      pending = run.finally(() => { pending = null; });
    }
    return pending;
  }

  /* Talking to the tables */

  async function api(method, path, body, returnRows) {
    const { access } = await session();
    const response = await send('/rest/v1/' + path, {
      method,
      headers: {
        apikey: KEY,
        Authorization: 'Bearer ' + access,
        'Content-Type': 'application/json',
        Prefer: returnRows ? 'return=representation' : 'return=minimal',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    if (!response.ok) {
      if (response.status >= 500) throw new Problem('The database cannot be reached. Try again in a minute.', 'offline');
      let code;
      try { code = JSON.parse(text).code; } catch (e) { /* not JSON */ }
      throw new Problem('That could not be saved.', 'refused', code);
    }
    return text ? JSON.parse(text) : null;
  }

  // Changes that the rules block simply touch no rows, so check that something changed.
  async function change(method, path, body) {
    const rows = await api(method, path, body, true);
    if (!rows.length) throw new Problem('You are not allowed to do that, or it was already removed.', 'refused');
  }

  // Database actions answer true or false.
  async function action(name, args, failMessage) {
    const answer = await api('POST', 'rpc/' + name, args, true);
    if (answer !== true) throw new Problem(failMessage, 'refused');
  }

  const eq = (column, value) => `${column}=eq.${encodeURIComponent(value)}`;

  async function read(code) {
    const me = (await session()).user;
    const rows = await api('GET', `trips?${eq('code', code)}&select=*,friends(*),expenses(*),payments(*)`);
    if (!rows.length) return null;
    const row = rows[0];
    const byTime = (column) => (a, b) => a[column].localeCompare(b[column]) || a.id.localeCompare(b.id);
    // The creator first, then everyone else by name.
    const rank = (f) => (f.picked_by === row.creator ? 0 : 1);
    const friends = row.friends.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
    const mine = friends.find((f) => f.picked_by === me);
    return {
      id: row.code,
      name: row.name,
      me: mine ? mine.id : null,
      isCreator: row.creator === me,
      friends: friends.map((f) => ({ id: f.id, name: f.name, picked: !!f.picked_by })),
      expenses: row.expenses.sort(byTime('added_at')).map((e) => ({
        id: e.id, date: e.added_at, turn: e.turn, title: e.title, amount: e.amount,
        paidBy: e.paid_by, split: e.split_between, mine: e.added_by === me,
      })),
      payments: row.payments.sort(byTime('marked_at')).map((p) => ({
        id: p.id, from: p.from_friend, to: p.to_friend, amount: p.amount,
      })),
    };
  }

  return {
    // The trips this phone has opened.
    async list() {
      const rows = await api('GET', 'trips?select=code,name,created_at,friends(id),expenses(amount)&order=created_at.desc');
      return rows.map((t) => ({
        id: t.code, name: t.name, friends: t.friends.length, expenses: t.expenses.length,
        total: t.expenses.reduce((sum, e) => sum + e.amount, 0),
      }));
    },

    // Opening a link for the first time adds this phone to the trip's visitors.
    async open(code) {
      const trip = await read(code);
      if (trip) return trip;
      await api('POST', 'rpc/open_trip', { code_in: code }, true);
      return read(code);
    },

    async createTrip(name, names) {
      const code = newCode();
      const friends = names.map((n) => ({ id: uuid(), trip_code: code, name: n }));
      await api('POST', 'trips', { code, name });
      try {
        await api('POST', 'friends', friends);
        await action('pick_name', { friend_in: friends[0].id }, 'Could not set your name.');
      } catch (e) {
        await api('DELETE', `trips?${eq('code', code)}`).catch(() => {});
        throw e;
      }
      return code;
    },

    deleteTrip: (code) => change('DELETE', `trips?${eq('code', code)}`),

    async addFriend(code, name) {
      const id = uuid();
      await api('POST', 'friends', { id, trip_code: code, name });
      return id;
    },
    removeFriend: (id) => change('DELETE', `friends?${eq('id', id)}`),
    pickName: (id) => action('pick_name', { friend_in: id }, 'Someone else has just picked that name.'),
    freeName: (id) => action('free_name', { friend_in: id }, 'Only the trip creator can free a name.'),

    addExpense: (code, e) => api('POST', 'expenses', {
      id: uuid(), trip_code: code, title: e.title, amount: e.amount,
      paid_by: e.paidBy, split_between: e.split, turn: e.turn,
    }),
    editExpense: (id, e) => change('PATCH', `expenses?${eq('id', id)}`, {
      title: e.title, amount: e.amount, paid_by: e.paidBy, split_between: e.split,
    }),
    deleteExpense: (id) => change('DELETE', `expenses?${eq('id', id)}`),

    markPaid: (code, p) => api('POST', 'payments', {
      id: uuid(), trip_code: code, from_friend: p.from, to_friend: p.to, amount: p.amount,
    }),
    undoPaid: (id) => change('DELETE', `payments?${eq('id', id)}`),
  };
})();

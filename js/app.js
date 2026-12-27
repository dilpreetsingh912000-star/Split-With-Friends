// The screens. The address after "#" decides which one is shown.
(() => {
  const app = document.getElementById('app');
  const MAX_AMOUNT = 10000000;
  const REFRESH_MS = 4000;

  const skippedWho = new Set(); // trips where the person chose not to pick a name yet
  let screen = 0;       // goes up on every new screen, so a slow answer cannot overwrite a newer one
  let busy = false;     // true while something is being saved
  let live = null;      // the screen that refreshes itself: { code, seen, draw }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rupees = (n) => '₹' + Math.abs(n).toLocaleString('en-IN');
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const $ = (id) => document.getElementById(id);

  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICONS = {
    back: 'M19 12H5M11 18l-6-6 6-6',
    next: 'M9 6l6 6-6 6',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    plus: 'M12 5v14M5 12h14',
    check: 'M5 12l5 5L19 7',
    close: 'M6 6l12 12M18 6L6 18',
    trips: 'M9 6V4h6v2M4 8h16v12H4z',
    share: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8',
    offline: 'M3 3l18 18M2 9a15 15 0 0 1 5-3M11 5a15 15 0 0 1 11 4M6 13a9 9 0 0 1 4-2.500M15 11a9 9 0 0 1 3 2M10 17a3 3 0 0 1 4 0M12 20h.010',
    receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    food: 'M5 8h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9h2a2.500 2.500 0 0 1 0 5h-2M5 21h12',
    stay: 'M3 20V9l7-5 7 5v11M17 12h4v8M2 20h20M8 20v-5h4v5',
    travel: 'M5 16V8l2-4h10l2 4v8zM5 11h14M7 16v3M17 16v3',
    fuel: 'M5 21V4h9v17M3 21h13M5 10h9M14 8l4 3v7a1.500 1.500 0 0 0 3 0V9l-3-3',
  };

  function expenseIcon(title) {
    const t = title.toLowerCase();
    if (/hotel|villa|stay|room|hostel|resort|airbnb/.test(t)) return ICONS.stay;
    if (/fuel|petrol|diesel|toll/.test(t)) return ICONS.fuel;
    if (/cab|taxi|auto|train|flight|bus|scooter|bike|car|uber|ola/.test(t)) return ICONS.travel;
    if (/dinner|lunch|breakfast|brunch|food|cafe|coffee|chai|snack|drink|meal|shack/.test(t)) return ICONS.food;
    return ICONS.receipt;
  }

  const nameOf = (trip, id) => trip.friends.find((f) => f.id === id).name;
  const label = (trip, id) => esc(nameOf(trip, id)) + (id === trip.me ? ' (You)' : '');
  const initial = (name) => esc(Array.from(name)[0].toUpperCase());

  function avatar(trip, id, extra = '') {
    const i = trip.friends.findIndex((f) => f.id === id);
    return `<span class="avatar c${i % 6} ${extra}" aria-hidden="true">${initial(nameOf(trip, id))}</span>`;
  }

  function header(over, title, back) {
    return `<header class="top">
      ${back ? `<a class="round" href="${back}" aria-label="Back">${icon(ICONS.back)}</a>` : ''}
      <div class="grow"><p class="small muted">${esc(over)}</p>${title ? `<h1>${esc(title)}</h1>` : ''}</div>
    </header>`;
  }

  function show(html, dock = '') {
    app.className = dock ? 'has-dock' : '';
    app.innerHTML = html + (dock ? `<div class="dock">${dock}</div>` : '');
  }

  const go = (hash) => location.replace(hash);

  // Why a name cannot be used, or '' if it is fine.
  function nameProblem(name, taken) {
    if (!name) return 'Type a name first.';
    if (taken.some((n) => n.toLowerCase() === name.toLowerCase())) return `${name} is already in the group. Try adding an initial.`;
    return '';
  }

  // Runs one save at a time and tells the person if it did not work.
  async function act(work) {
    if (busy) return;
    busy = true;
    app.classList.add('saving');
    try {
      await work();
    } catch (e) {
      alert(e.code === '23505' ? 'That name is already in the group.'
        : e.code === '23503' ? 'This friend is part of an expense or payment.'
        : e.message);
    } finally {
      busy = false;
      app.classList.remove('saving');
    }
  }

  /* My trips */
  function homeScreen(trips) {
    const add = `<a class="btn with-icon" href="#/new"><span class="badge">${icon(ICONS.plus)}</span>New trip${icon(ICONS.next)}</a>`;
    if (!trips.length) {
      show(`${header('Split with friends', 'My trips')}
        <div class="message"><div class="icon">${icon(ICONS.trips)}</div>
          <h2>No trips yet</h2><p>Create a trip, or open a link a friend sent you.</p>${add}</div>`);
      return;
    }
    const rows = trips.map((t) => `<a class="row" href="#/trip/${esc(t.id)}">
        <span class="avatar">${icon(ICONS.trips)}</span>
        <span class="grow"><span class="title">${esc(t.name)}</span>
          <span class="small muted">${plural(t.friends, 'friend')} · ${plural(t.expenses, 'expense')}</span></span>
        <span class="money">${rupees(t.total)}</span></a>`).join('');
    show(`${header('Split with friends', 'My trips')}<div class="stack">${rows}</div>`, add);
  }

  /* Create a trip */
  function newScreen() {
    const friends = [];
    show(`${header('Split with friends', 'Create a trip', '#/')}
      <form id="trip-form" novalidate>
        <label class="field" for="trip-name">Trip name</label>
        <input class="input" id="trip-name" maxlength="40" placeholder="Goa Weekend" autocomplete="off">
        <p class="small muted" style="margin-top:6px">Currency is set to Indian Rupees (₹)</p>
        <label class="field" for="my-name">Your name</label>
        <input class="input" id="my-name" maxlength="24" placeholder="Enter your name" autocomplete="off">
        <div class="section-head"><h2>Add friends</h2><span class="small muted" id="count"></span></div>
        <div class="inline">
          <input class="input" id="friend-name" maxlength="24" placeholder="Enter friend's name" aria-label="Friend's name" autocomplete="off">
          <button type="button" class="btn plum" id="add-friend">Add</button>
        </div>
        <p class="error" id="error" role="alert"></p>
        <div class="stack" id="list" style="margin-top:12px"></div>
      </form>`,
      `<button class="btn" form="trip-form">Create trip ${icon(ICONS.arrow)}</button>`);

    const fail = (msg) => { $('error').textContent = msg; if (msg) $('error').scrollIntoView({ block: 'center' }); };
    const me = () => $('my-name').value.trim();

    function drawList() {
      $('count').textContent = `${friends.length + 1} in group`;
      $('list').innerHTML = friends.map((n, i) => `<div class="row">
        <span class="avatar c${(i + 1) % 6}" aria-hidden="true">${initial(n)}</span>
        <span class="grow"><span class="title">${esc(n)}</span></span>
        <button type="button" class="round" data-remove="${i}" aria-label="Remove ${esc(n)}">${icon(ICONS.close)}</button></div>`).join('');
    }

    // Adds the typed friend. Returns false if the name has a problem.
    function addFriend() {
      const name = $('friend-name').value.trim();
      const problem = nameProblem(name, [me(), ...friends]);
      fail(problem);
      if (problem) return false;
      friends.push(name);
      $('friend-name').value = '';
      drawList();
      return true;
    }

    $('add-friend').onclick = () => { addFriend(); $('friend-name').focus(); };
    $('friend-name').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addFriend(); } };
    $('list').onclick = (e) => {
      const button = e.target.closest('[data-remove]');
      if (button) { friends.splice(Number(button.dataset.remove), 1); drawList(); }
    };
    $('trip-form').onsubmit = (e) => {
      e.preventDefault();
      const name = $('trip-name').value.trim();
      if (!name) return fail('Give your trip a name.');
      if (!me()) return fail('Add your name.');
      // A name typed but not yet added still counts.
      if ($('friend-name').value.trim() && !addFriend()) return;
      if (!friends.length) return fail('Add at least one friend.');
      if (friends.some((n) => n.toLowerCase() === me().toLowerCase())) return fail(`${me()} is in the list twice.`);
      act(async () => {
        const code = await Store.createTrip(name, [me(), ...friends]);
        go('#/trip/' + code);
      });
    };
    drawList();
  }

  /* That's me */
  function whoScreen(trip) {
    const rows = trip.friends.map((f) => `<div class="row">${avatar(trip, f.id)}
        <span class="grow"><span class="title">${esc(f.name)}</span></span>
        ${f.picked ? '<span class="pill">Taken</span>' : `<button class="btn plum" data-pick="${f.id}">That's me</button>`}</div>`).join('');

    show(`${header(trip.name, 'Who are you?', '#/')}
      <p class="muted" style="margin-bottom:16px">Pick your name so the app can show what you owe.</p>
      <div class="stack">${rows}</div>
      <form class="inline" id="join-form" style="margin-top:16px">
        <input class="input" id="new-friend" maxlength="24" placeholder="Not listed? Type your name" aria-label="Your name" autocomplete="off">
        <button class="btn plum">Join</button></form>
      <p class="error" id="error" role="alert"></p>
      <button class="btn outline" id="skip" style="margin-top:8px">Skip for now</button>`);

    const done = () => go('#/trip/' + trip.id);
    app.querySelectorAll('[data-pick]').forEach((b) => {
      b.onclick = () => act(async () => {
        await Store.pickName(b.dataset.pick);
        if (location.hash.endsWith('/who')) done(); else render();
      });
    });
    $('join-form').onsubmit = (e) => {
      e.preventDefault();
      const name = $('new-friend').value.trim();
      const problem = nameProblem(name, trip.friends.map((f) => f.name));
      if (problem) { $('error').textContent = problem; return; }
      act(async () => {
        await Store.pickName(await Store.addFriend(trip.id, name));
        if (location.hash.endsWith('/who')) done(); else render();
      });
    };
    $('skip').onclick = () => {
      skippedWho.add(trip.id);
      if (location.hash.endsWith('/who')) done(); else render();
    };
  }

  /* Trip home */
  function tripScreen(trip) {
    if (!trip.me && !skippedWho.has(trip.id)) return whoScreen(trip);
    const { balance, paid, total } = Calc.summary(trip);
    const base = '#/trip/' + trip.id;
    const empty = !trip.expenses.length;
    const addButton = `<a class="btn with-icon" href="${base}/add"><span class="badge">${icon(ICONS.plus)}</span>Add expense${icon(ICONS.next)}</a>`;

    const top = `<header class="top">
        ${trip.me ? avatar(trip, trip.me) : ''}
        <div class="grow"><p class="small muted">Split with friends</p><h1>${esc(trip.name)}</h1></div>
        <button class="round" id="share" aria-label="Share trip link">${icon(ICONS.share)}</button>
        <a class="round" href="#/" aria-label="My trips">${icon(ICONS.trips)}</a>
      </header>
      <p class="small muted note" id="share-note" role="status">Anyone with this trip's link can see it and add to it.</p>`;

    const mine = trip.me ? balance[trip.me] : 0;
    const net = empty || !trip.me ? '' : `<section class="hero dark"><p class="small">Your net</p>
          <p class="money mid ${mine > 0 ? 'plus' : mine < 0 ? 'minus' : ''}">${mine > 0 ? '+' : mine < 0 ? '−' : ''}${rupees(mine)}</p>
          <p class="small">${mine > 0 ? 'You are owed' : mine < 0 ? 'You owe' : 'All settled'}</p></section>`;
    const hero = `<div class="heroes">
        <section class="hero"><p class="small">Total spent</p><p class="money big">${rupees(total)}</p>
          <p class="small">${plural(trip.friends.length, 'friend')} · ${empty ? 'Ready to split' : plural(trip.expenses.length, 'expense')}</p>
          ${empty ? `<div class="faces">${trip.friends.map((f) => avatar(trip, f.id, 'small-av')).join('')}</div>` : ''}
        </section>${net}
      </div>
      ${trip.me ? '' : `<a class="btn outline" href="${base}/who" style="margin-top:12px">Pick your name</a>`}`;

    const addFriendRow = `<form class="inline" id="friend-form" style="margin-top:12px">
        <input class="input" id="new-friend" maxlength="24" placeholder="Add another friend" aria-label="Add another friend" autocomplete="off">
        <button class="btn plum">Add</button></form>
      <p class="error" id="error" role="alert"></p>`;

    // Only the creator can free a name, remove an unused friend or delete the trip.
    const used = new Set([
      ...trip.expenses.flatMap((x) => [x.paidBy, ...x.split]),
      ...trip.payments.flatMap((p) => [p.from, p.to]),
    ]);
    const manage = !trip.isCreator ? '' : `<div class="section-head"><h2>Manage trip</h2></div>
      <div class="stack">${trip.friends.filter((f) => f.id !== trip.me && (f.picked || !used.has(f.id))).map((f) => `<div class="row">
        <span class="grow"><span class="title">${esc(f.name)}</span></span>
        ${f.picked ? `<button class="link" data-free="${f.id}">Free name</button>` : ''}
        ${used.has(f.id) ? '' : `<button class="link" data-remove="${f.id}">Remove</button>`}</div>`).join('')}
        <button class="btn outline danger" id="delete-trip">Delete trip</button></div>`;

    if (empty) {
      show(`${top}${hero}
        <div class="message"><div class="icon">${icon(ICONS.receipt)}</div>
          <h2>No expenses yet</h2><p>Add your first cab, meal, or hotel booking to start splitting with friends.</p>${addButton}</div>
        <div class="section-head"><h2>Friends</h2></div>${addFriendRow}${manage}`);
    } else {
      const balances = trip.friends.map((f) => {
        const v = balance[f.id];
        const pill = v > 0 ? `<span class="pill good">Owed ${rupees(v)}</span>` : v < 0 ? `<span class="pill bad">Owes ${rupees(v)}</span>` : '<span class="pill">Settled</span>';
        return `<div class="row">${avatar(trip, f.id)}<span class="grow"><span class="title">${label(trip, f.id)}</span>
          <span class="small muted">Paid ${rupees(paid[f.id])}</span></span>${pill}</div>`;
      }).join('');

      const expenses = [...trip.expenses].reverse().map((x) => {
        const canEdit = x.mine || trip.isCreator;
        const tag = canEdit ? 'a' : 'div';
        return `<${tag} class="row" ${canEdit ? `href="${base}/edit/${x.id}"` : ''}>
          <span class="avatar">${icon(expenseIcon(x.title))}</span>
          <span class="grow"><span class="title">${esc(x.title)}</span>
            <span class="small muted">Paid by ${esc(nameOf(trip, x.paidBy))} · Split ${x.split.length === 1 ? '1 way' : x.split.length + ' ways'}</span></span>
          <span class="money">${rupees(x.amount)}</span></${tag}>`;
      }).join('');

      const day = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const first = day(trip.expenses[0].date);
      const last = day(trip.expenses[trip.expenses.length - 1].date);

      show(`${top}${hero}
        <div class="section-head"><h2>Balances</h2><a class="link" href="${base}/settle">Settle up</a></div>
        <div class="stack">${balances}</div>${addFriendRow}
        <div class="section-head"><h2>Expenses</h2><span class="small muted">${first === last ? first : first + ' – ' + last}</span></div>
        <div class="stack">${expenses}</div>${manage}`, addButton);
    }

    $('share').onclick = () => share(trip);
    $('friend-form').onsubmit = (e) => {
      e.preventDefault();
      const name = $('new-friend').value.trim();
      const problem = nameProblem(name, trip.friends.map((f) => f.name));
      if (problem) { $('error').textContent = problem; return; }
      act(async () => {
        await Store.addFriend(trip.id, name);
        $('new-friend').value = '';
        render();
      });
    };
    app.querySelectorAll('[data-free]').forEach((b) => {
      b.onclick = () => {
        if (!confirm(`Free the name "${nameOf(trip, b.dataset.free)}" so it can be picked again? Its UPI ID is removed too.`)) return;
        act(async () => { await Store.freeName(b.dataset.free); render(); });
      };
    });
    app.querySelectorAll('[data-remove]').forEach((b) => {
      b.onclick = () => {
        if (!confirm(`Remove ${nameOf(trip, b.dataset.remove)} from this trip?`)) return;
        act(async () => { await Store.removeFriend(b.dataset.remove); render(); });
      };
    });
    if ($('delete-trip')) {
      $('delete-trip').onclick = () => {
        if (!confirm(`Are you sure? "${trip.name}" and all its expenses will be deleted for everyone.`)) return;
        act(async () => { await Store.deleteTrip(trip.id); go('#/'); });
      };
    }
  }

  async function share(trip) {
    const link = location.href.split('#')[0] + '#/trip/' + trip.id;
    // Phones get their share menu (WhatsApp and so on); computers copy the link.
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: trip.name, url: link }); } catch (e) { /* closed by the person */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(link);
      $('share-note').textContent = 'Link copied. Anyone who has it can see and add to this trip.';
    } catch (e) {
      prompt('Copy this trip link:', link);
    }
  }

  /* Add or edit an expense */
  function expenseScreen(trip, expense) {
    const base = '#/trip/' + trip.id;
    const paidBy = expense ? expense.paidBy : trip.me;
    const split = expense ? expense.split : trip.friends.map((f) => f.id);
    const turn = expense ? expense.turn : trip.expenses.length;

    show(`${header(trip.name, expense ? 'Edit expense' : 'Add expense', base)}
      <form id="expense-form" novalidate>
        <label class="field" for="title">What for</label>
        <input class="input" id="title" maxlength="60" placeholder="Sunset dinner" autocomplete="off" value="${expense ? esc(expense.title) : ''}">
        <label class="field" for="amount">Amount in rupees</label>
        <div class="amount"><span>₹</span><input class="input" id="amount" inputmode="numeric" autocomplete="off" placeholder="0" value="${expense ? expense.amount : ''}"></div>
        <p class="error" id="error" role="alert"></p>
        <div class="section-head"><h2>Who paid</h2></div>
        <div class="chips">${trip.friends.map((f) => `<label class="chip">
          <input type="radio" name="payer" value="${f.id}" ${f.id === paidBy ? 'checked' : ''}>
          <span class="body">${avatar(trip, f.id, 'small-av')}${esc(f.name)}</span></label>`).join('')}</div>
        <div class="section-head"><h2>Split between</h2><span class="pill" id="each"></span></div>
        <div class="stack">${trip.friends.map((f) => `<label class="row check">${avatar(trip, f.id)}
          <span class="grow"><span class="title">${label(trip, f.id)}</span></span>
          <input type="checkbox" name="split" value="${f.id}" ${split.includes(f.id) ? 'checked' : ''}>
          <span class="box">${icon(ICONS.check)}</span></label>`).join('')}</div>
        ${expense ? '<button type="button" class="btn outline danger" id="delete" style="margin-top:24px">Delete expense</button>' : ''}
      </form>`,
      `<button class="btn" form="expense-form">${icon(ICONS.check)} Save expense</button>`);

    const form = $('expense-form');
    const chosen = () => [...form.querySelectorAll('input[name=split]:checked')].map((i) => i.value);
    const amount = () => {
      const text = $('amount').value.replace(/[,\s]/g, '');
      return /^\d+$/.test(text) ? Number(text) : NaN;
    };

    function drawEach() {
      const ids = chosen();
      const n = amount();
      let text = 'No one chosen';
      if (ids.length && n > 0) {
        const values = Object.values(Calc.shares(n, ids, turn));
        const low = Math.min(...values);
        const high = Math.max(...values);
        text = low === high ? `${rupees(low)} each` : `${rupees(low)}–${rupees(high)} each`;
      } else if (ids.length) {
        text = ids.length === 1 ? '1 person' : `${ids.length} people`;
      }
      $('each').textContent = text;
    }

    form.oninput = () => {
      $('error').textContent = '';
      drawEach();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      const fail = (msg) => {
        $('error').textContent = msg;
        $('error').scrollIntoView({ block: 'center' });
      };
      const title = $('title').value.trim();
      const n = amount();
      const payer = form.querySelector('input[name=payer]:checked');
      if (!title) return fail('Say what it was for.');
      if (!(n > 0)) return fail('Enter the amount in whole rupees, like 450.');
      if (n > MAX_AMOUNT) return fail(`The most you can enter is ${rupees(MAX_AMOUNT)}.`);
      if (!payer) return fail('Choose who paid.');
      if (!chosen().length) return fail('Choose at least one person to split between.');
      const entry = { turn, title, amount: n, paidBy: payer.value, split: chosen() };
      act(async () => {
        if (expense) await Store.editExpense(expense.id, entry);
        else await Store.addExpense(trip.id, entry);
        go(base);
      });
    };
    if (expense) {
      $('delete').onclick = () => {
        if (!confirm(`Delete "${expense.title}"?`)) return;
        act(async () => { await Store.deleteExpense(expense.id); go(base); });
      };
    }
    drawEach();
  }

  /* Settle up */
  function settleScreen(trip) {
    const list = Calc.settle(Calc.summary(trip).balance);
    const toClear = list.reduce((sum, p) => sum + p.amount, 0);
    const summaryCard = `<section class="hero"><p class="small">${list.length ? `${plural(list.length, 'transfer')} ${list.length === 1 ? 'settles' : 'settle'} all` : 'Nothing to pay'}</p>
      <p class="money mid">${list.length ? rupees(toClear) + ' to clear' : 'All settled'}</p></section>`;
    // Only the person receiving the money, or the trip creator, can mark it.
    const canMark = (to) => trip.isCreator || to === trip.me;

    const cards = list.map((p, i) => `<div class="pay">
        <div class="line">${avatar(trip, p.from)}${icon(ICONS.arrow)}${avatar(trip, p.to)}
          <span class="grow"><h2>${esc(nameOf(trip, p.from))} pays ${esc(nameOf(trip, p.to))}</h2>
            <span class="small muted">${p.to === trip.me ? 'You receive' : p.from === trip.me ? 'You pay' : 'Group transfer'}</span></span>
          <span class="money ${p.to === trip.me ? 'good' : ''}">${rupees(p.amount)}</span></div>
        ${canMark(p.to) ? `<button class="btn soft" data-pay="${i}">Mark as paid</button>`
          : `<p class="small muted">${esc(nameOf(trip, p.to))} or the trip creator marks this as paid.</p>`}</div>`).join('');

    const done = [...trip.payments].reverse().map((p) => `<div class="row">
        <span class="grow"><span class="title">${esc(nameOf(trip, p.from))} paid ${esc(nameOf(trip, p.to))}</span>
          <span class="small muted">${rupees(p.amount)}</span></span>
        ${canMark(p.to) ? `<button class="link" data-undo="${p.id}">Undo</button>` : ''}</div>`).join('');

    show(`${header(trip.name, 'Settle up', '#/trip/' + trip.id)}${summaryCard}
      ${list.length ? `<div class="section-head"><h2>Who pays whom</h2></div><div class="stack">${cards}</div>` : ''}
      ${done ? `<div class="section-head"><h2>Paid</h2></div><div class="stack">${done}</div>` : ''}`);

    app.querySelectorAll('[data-pay]').forEach((b) => {
      b.onclick = () => act(async () => { await Store.markPaid(trip.id, list[Number(b.dataset.pay)]); render(); });
    });
    app.querySelectorAll('[data-undo]').forEach((b) => {
      b.onclick = () => act(async () => { await Store.undoPaid(b.dataset.undo); render(); });
    });
  }

  /* Problems */
  function notFoundScreen() {
    show(`${header('Split with friends', '', '#/')}
      <div class="message"><div class="icon bad">${icon(ICONS.close)}</div>
        <h1>Trip not found</h1><p>Check the link with whoever shared it. The trip may have been deleted.</p>
        <a class="btn" href="#/">Back to my trips</a></div>`);
  }

  function offlineScreen(error) {
    show(`${header('Split with friends', '')}
      <div class="message"><div class="icon bad">${icon(ICONS.offline)}</div>
        <h1>No internet, try again</h1><p>${esc(error.message)} Check your mobile data or Wi-Fi.</p>
        <button class="btn" id="retry">Try again</button></div>`);
    $('retry').onclick = () => render();
  }

  // Draws a trip screen and remembers it, so friends' changes can be picked up.
  function watch(trip, draw) {
    live = { code: trip.id, seen: JSON.stringify(trip), draw };
    draw(trip);
  }

  async function render() {
    const mine = ++screen;
    const [page, code, action, expenseId] = location.hash.replace(/^#\/?/, '').split('/');
    live = null;
    if (page === 'new') return newScreen();
    if (page && page !== 'trip') return notFoundScreen();
    if (!app.firstChild) show(`${header('Split with friends', '')}<p class="muted">Loading…</p>`);

    try {
      if (!page) {
        const trips = await Store.list();
        if (mine === screen) homeScreen(trips);
        return;
      }
      const trip = await Store.open(code || '');
      if (mine !== screen) return;
      if (!trip) return notFoundScreen();
      const base = '#/trip/' + trip.id;
      if (!action) return watch(trip, tripScreen);
      if (action === 'who') return trip.me ? go(base) : watch(trip, whoScreen);
      if (action === 'settle') return watch(trip, settleScreen);
      if (action === 'add') return expenseScreen(trip);
      if (action === 'edit') {
        const expense = trip.expenses.find((x) => x.id === expenseId);
        return expense && (expense.mine || trip.isCreator) ? expenseScreen(trip, expense) : go(base);
      }
      return notFoundScreen();
    } catch (e) {
      if (mine !== screen) return;
      if (e.kind !== 'offline') console.error(e);
      offlineScreen(e);
    }
  }

  // True while the person is in the middle of typing, so the screen is left alone.
  const typing = () => [...app.querySelectorAll('input')].some((i) => i === document.activeElement || (i.type === 'text' && i.value));

  async function refresh() {
    if (!live || busy || document.hidden || typing()) return;
    const current = live;
    try {
      const trip = await Store.open(current.code);
      if (current !== live || busy || typing()) return;
      if (!trip) { live = null; return notFoundScreen(); }
      const seen = JSON.stringify(trip);
      if (seen === current.seen) return;
      current.seen = seen;
      const y = window.scrollY;
      current.draw(trip);
      window.scrollTo(0, y);
    } catch (e) {
      // No internet for a moment: keep showing what we have.
    }
  }

  window.addEventListener('hashchange', () => { window.scrollTo(0, 0); render(); });
  document.addEventListener('visibilitychange', refresh);
  setInterval(refresh, REFRESH_MS);
  render();
})();

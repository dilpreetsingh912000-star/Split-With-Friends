// The money maths. All amounts are whole rupees.
const Calc = (() => {
  // Split an amount equally. Leftover rupees go one each to some people;
  // "turn" changes who gets them from one expense to the next.
  function shares(amount, ids, turn = 0) {
    const base = Math.floor(amount / ids.length);
    const extra = amount % ids.length;
    const out = {};
    ids.forEach((id, i) => {
      const place = (i - (turn % ids.length) + ids.length) % ids.length;
      out[id] = base + (place < extra ? 1 : 0);
    });
    return out;
  }

  // balance > 0 means the person gets money back, < 0 means they owe.
  function summary(trip) {
    const balance = {};
    const paid = {};
    let total = 0;
    trip.friends.forEach((f) => { balance[f.id] = 0; paid[f.id] = 0; });
    trip.expenses.forEach((e) => {
      total += e.amount;
      paid[e.paidBy] += e.amount;
      balance[e.paidBy] += e.amount;
      const each = shares(e.amount, e.split, e.turn);
      e.split.forEach((id) => { balance[id] -= each[id]; });
    });
    trip.payments.forEach((p) => {
      balance[p.from] += p.amount;
      balance[p.to] -= p.amount;
    });
    return { balance, paid, total };
  }

  // Match whoever owes the most with whoever is owed the most, until all are zero.
  function settle(balance) {
    const owe = [];
    const get = [];
    Object.entries(balance).forEach(([id, v]) => {
      if (v < 0) owe.push({ id, v: -v });
      if (v > 0) get.push({ id, v });
    });
    const list = [];
    while (owe.length && get.length) {
      owe.sort((a, b) => b.v - a.v);
      get.sort((a, b) => b.v - a.v);
      const amount = Math.min(owe[0].v, get[0].v);
      list.push({ from: owe[0].id, to: get[0].id, amount });
      owe[0].v -= amount;
      get[0].v -= amount;
      if (!owe[0].v) owe.shift();
      if (!get[0].v) get.shift();
    }
    return list;
  }

  return { shares, summary, settle };
})();

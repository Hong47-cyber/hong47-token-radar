// Token Launch Radar dashboard. Reads window.RADAR (dashboard/data.js), no network.
// Pure helpers first (no DOM at top level): the farm-plan generator mirrors lib/model.ts
// exactly, so the detail view shows the same steps board.json carries.

var DATA = window.RADAR;

/* ---------- formatting ---------- */
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function fmtUsd(n) {
  if (n == null || !isFinite(n)) return '—';
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2).replace(/\.?0+$/, '') + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
  return '$' + Math.round(n);
}
function fmtFull(n) { return '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function fmtPct(v) {
  if (v == null || !isFinite(v)) return '—';
  return (v > 0 ? '+' : '') + v.toFixed(1) + '%';
}
function fmtAge(d) {
  if (d == null) return '—';
  if (d < 365) return d + 'd';
  return (d / 365).toFixed(1) + 'y';
}
function fmtMult(m) { return '×' + m.toFixed(2); }

/* ---------- farm plan (mirrors lib/model.ts exactly) ---------- */
function gasEstimateUsd(chain) {
  var c = (chain || '').toLowerCase();
  if (c === 'ethereum') return 5;
  if (c === 'solana' || c === 'sui' || c === 'aptos' || c === 'near') return 0.05;
  if (c === 'bitcoin' || c === 'bittensor') return 2;
  if (c === 'binance' || c === 'bsc' || c === 'bnb') return 0.3;
  if (c.indexOf('base') >= 0 || c.indexOf('arbitrum') >= 0 || c.indexOf('optimism') >= 0 || c.indexOf('linea') >= 0 || c.indexOf('scroll') >= 0 || c.indexOf('zksync') >= 0 || c.indexOf('blast') >= 0 || c.indexOf('mode') >= 0) return 0.2;
  if (c.indexOf('polygon') >= 0) return 0.1;
  return 1;
}
function capitalFor(tvl) {
  if (tvl >= 5000000000) return 250;
  if (tvl >= 1000000000) return 150;
  if (tvl >= 100000000) return 100;
  return 50;
}
function holdDaysFor(age) {
  if (age == null) return 45;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}
function chainOf(r) { return (r.chains && r.chains.length > 0) ? r.chains[0] : 'its main chain'; }
function actionFor(r, capital, chain) {
  var c = (r.category || '').toLowerCase(); var name = r.name;
  if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) return 'Supply $' + capital + ' of USDC to ' + name + ' on ' + chain + ' and keep the position open.';
  if (c.indexOf('dex') >= 0 || c.indexOf('leveraged farm') >= 0) return 'Provide $' + capital + ' of liquidity to ' + name + '\'s main pool on ' + chain + ' and keep the position open.';
  if (c.indexOf('yield aggregator') >= 0 || c.indexOf('yield') >= 0) return 'Deposit $' + capital + ' of USDC into a ' + name + ' vault on ' + chain + ' and keep the shares.';
  if (c.indexOf('bridge') >= 0 || c.indexOf('cross chain') >= 0) return 'Bridge $' + capital + ' of USDC to ' + chain + ' through ' + name + ' and use the bridged funds in its app.';
  if (c.indexOf('restak') >= 0 || c.indexOf('liquid staking') >= 0 || c.indexOf('staking') >= 0) return 'Stake $' + capital + ' of the chain\'s staking asset through ' + name + ' and keep the receipt token.';
  if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0 || c.indexOf('options') >= 0) return 'Deposit $' + capital + ' of USDC as margin on ' + name + ' and open one small hedged position.';
  if (c.indexOf('prediction') >= 0) return 'Fund $' + capital + ' and place one market position on ' + name + '.';
  if (c.indexOf('curator') >= 0 || c.indexOf('allocator') >= 0 || c.indexOf('onchain capital') >= 0) return 'Deposit $' + capital + ' into a ' + name + ' vault on ' + chain + ' and keep the shares.';
  if (c.indexOf('stable') >= 0) return 'Mint or deposit $' + capital + ' of the stable asset through ' + name + ' on ' + chain + '.';
  if (c.indexOf('rwa') >= 0) return 'Mint $' + capital + ' of the protocol\'s yield-bearing asset on ' + chain + ' and hold it.';
  if (c.indexOf('insurance') >= 0) return 'Buy $' + capital + ' of cover from ' + name + ' on ' + chain + ' and keep the policy active.';
  if (c.indexOf('basis trad') >= 0) return 'Deposit $' + capital + ' of USDC into ' + name + '\'s basis vault on ' + chain + ' and keep the position open.';
  if (c.indexOf('privacy') >= 0) return 'Deposit $' + capital + ' through ' + name + '\'s shielded pool on ' + chain + ' and keep the receipt.';
  if (c.indexOf('risk') >= 0) return 'Deposit $' + capital + ' of USDC into a ' + name + ' curated vault on ' + chain + ' and keep the shares.';
  return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and keep the position open.';
}
function weeklyActionFor(r, chain) {
  var c = (r.category || '').toLowerCase(); var name = r.name;
  if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0) return 'Borrow a small amount against the deposit on ' + name + ' and repay it the same week.';
  if (c.indexOf('dex') >= 0 || c.indexOf('leveraged farm') >= 0) return 'Swap a small amount through ' + name + '\'s main pool on ' + chain + ' to keep the address active.';
  if (c.indexOf('bridge') >= 0 || c.indexOf('cross chain') >= 0) return 'Bridge a small amount back or to a second chain through ' + name + '.';
  if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0 || c.indexOf('options') >= 0) return 'Close and reopen a small position on ' + name + ' to keep the margin account active.';
  if (c.indexOf('prediction') >= 0) return 'Settle one small market position on ' + name + ' each week.';
  if (c.indexOf('restak') >= 0 || c.indexOf('staking') >= 0) return 'Claim and restake any staking rewards on ' + name + ' once a week.';
  return 'Make one small qualifying action on ' + name + ' each week, such as a deposit, a swap or a vote.';
}
function farmStepsFor(r) {
  var chain = chainOf(r); var capital = capitalFor(r.tvl_usd); var hold = holdDaysFor(r.age_days);
  var gas = gasEstimateUsd(chain);
  var gasText = gas >= 1 ? 'about $' + gas + ' of gas' : 'under $' + Math.max(gas, 0.05) + ' of gas';
  return [
    { text: 'Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.', cost: gasText + ' for the first transaction', time: '5 minutes' },
    { text: actionFor(r, capital, chain), cost: '$' + capital + ' of capital and ' + gasText, time: '15 minutes to set up' },
    { text: weeklyActionFor(r, chain), cost: gasText + ' a week', time: '10 minutes a week' },
    { text: 'Hold the position for at least ' + hold + ' days so the activity is counted in more than one snapshot.', cost: 'the $' + capital + ' stays in the position', time: hold + ' days' },
    { text: 'Before you withdraw, open the protocol\'s own rewards or points page and claim only from the link it publishes.', cost: 'no fee to check, and never pay to claim', time: '10 minutes' },
    { text: 'Write the wallet, the dates and every transaction hash in a farm log so you can repeat the position or unwind it.', cost: 'nothing but the log', time: '5 minutes' }
  ];
}
function stepText(s) {
  var t = s.text + ' Cost: ' + s.cost + '. Time: ' + s.time + '.';
  if (t.length > 600) t = t.slice(0, 596) + '...';
  if (t.length < 20) t = t + ' Hold the position and check the protocol\'s own page.';
  return t;
}

/* ---------- rendering (browser only) ---------- */
if (typeof document !== 'undefined') {
  // data.js stores rows/live as positional arrays (keeps the dashboard source small
  // enough for the dossier's 64 KB text cap). Expand them to objects once here.
  // Row: [rank, slug, name, category, chains, tvl, change_7d, listed_at, age_days,
  //   implied, cat_multiple, growth_mult, maturity_mult, cat_samples, on_watchlist]
  // Live: [slug, name, category, chains, tvl, mcap, change_7d]
  function expandRow(a) { return { rank: a[0], slug: a[1], name: a[2], category: a[3], chains: a[4], tvl_usd: a[5], change_7d: a[6], listed_at: a[7], age_days: a[8], implied_value_usd: a[9], category_multiple: a[10], growth_multiplier: a[11], maturity_multiplier: a[12], category_samples: a[13], on_watchlist: a[14] }; }
  function expandLive(a) { return { slug: a[0], name: a[1], category: a[2], chains: a[3], tvl_usd: a[4], mcap_usd: a[5], change_7d: a[6] }; }
  DATA.rows = DATA.rows.map(expandRow);
  DATA.live = DATA.live.map(expandLive);
  var rows = DATA.rows;
  var state = { q: '', cat: '', chain: '', watchOnly: false, sort: 'value' };
  var $ = function (id) { return document.getElementById(id); };

  function isWatch(r) { return !!r.on_watchlist; }
  function filtered() {
    var q = state.q.trim().toLowerCase();
    var list = rows.filter(function (r) {
      if (state.watchOnly && !isWatch(r)) return false;
      if (state.cat && r.category !== state.cat) return false;
      if (state.chain && (!r.chains || r.chains.indexOf(state.chain) < 0)) return false;
      if (q && (r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0)) return false;
      return true;
    });
    var key = state.sort;
    list.sort(function (a, b) {
      if (key === 'tvl') return b.tvl_usd - a.tvl_usd;
      if (key === 'growth') return (b.change_7d == null ? -1e9 : b.change_7d) - (a.change_7d == null ? -1e9 : a.change_7d);
      if (key === 'age') return (b.age_days == null ? -1 : b.age_days) - (a.age_days == null ? -1 : a.age_days);
      return a.rank - b.rank;
    });
    return list;
  }
  function renderBoard() {
    var list = filtered();
    var html = list.map(function (r) {
      var g = r.change_7d == null ? '<span>—</span>' : '<span class="' + (r.change_7d >= 0 ? 'up' : 'down') + '">' + fmtPct(r.change_7d) + '</span>';
      var ratio = r.tvl_usd > 0 ? r.implied_value_usd / r.tvl_usd : 0;
      return '<tr data-slug="' + esc(r.slug) + '"><td class="r">' + r.rank + '</td>' +
        '<td><span class="name">' + esc(r.name) + '</span> <span class="slug">' + esc(r.slug) + '</span>' + (isWatch(r) ? '<span class="watch">WATCHLIST</span>' : '') + '</td>' +
        '<td><span class="pill">' + esc(r.category || '—') + '</span></td>' +
        '<td>' + esc((r.chains || []).slice(0, 2).join(', ')) + ((r.chains || []).length > 2 ? ' +' + (r.chains.length - 2) : '') + '</td>' +
        '<td class="num">' + fmtUsd(r.tvl_usd) + '</td><td class="num">' + g + '</td>' +
        '<td class="num">' + fmtAge(r.age_days) + '</td>' +
        '<td class="num val">' + fmtUsd(r.implied_value_usd) + '</td>' +
        '<td class="num">' + fmtMult(ratio) + '</td><td class="num">&rsaquo;</td></tr>';
    }).join('');
    $('rows').innerHTML = html || '<tr><td colspan="10">No protocols match this filter.</td></tr>';
    $('count').textContent = 'Showing ' + list.length + ' of ' + rows.length;
    Array.prototype.forEach.call(document.querySelectorAll('#rows tr[data-slug]'), function (tr) {
      tr.addEventListener('click', function () { showDetail(tr.getAttribute('data-slug')); });
    });
  }
  function showDetail(slug) {
    var r = null;
    for (var i = 0; i < rows.length; i++) if (rows[i].slug === slug) { r = rows[i]; break; }
    if (!r) return;
    var steps = farmStepsFor(r);
    var multNote = r.category_samples > 0
      ? 'median FDV/TVL of ' + r.category_samples + ' token protocols in ' + (r.category || 'this category')
      : 'global median FDV/TVL (no token protocols in this category)';
    var base = r.tvl_usd * r.category_multiple;
    var html = '<div class="detail"><h2>#' + r.rank + ' ' + esc(r.name) + '</h2>' +
      '<p class="facts">' + esc(r.slug) + ' &middot; ' + esc(r.category || 'Uncategorized') + ' &middot; ' +
      esc((r.chains || []).join(', ')) + ' &middot; listed ' + esc(r.listed_at || 'unknown') + ' (' + fmtAge(r.age_days) + ') &middot; ' +
      (isWatch(r) ? 'on the watchlist' : 'early find below the watchlist floor') + '</p>' +
      '<div class="bigval">' + fmtFull(r.implied_value_usd) + '<small>implied launch value (model radar-2)</small></div>' +
      '<table class="breakdown"><tbody>' +
      '<tr><td>TVL (snapshot)</td><td>' + fmtFull(r.tvl_usd) + '</td></tr>' +
      '<tr><td>Category multiple (' + esc(r.category || '—') + ')</td><td>' + fmtMult(r.category_multiple) + ' — ' + esc(multNote) + '</td></tr>' +
      '<tr><td>Base value (TVL &times; multiple)</td><td>' + fmtFull(base) + '</td></tr>' +
      '<tr><td>Growth multiplier (7d ' + fmtPct(r.change_7d) + ')</td><td>&times;' + r.growth_multiplier.toFixed(4) + '</td></tr>' +
      '<tr><td>Maturity multiplier (' + fmtAge(r.age_days) + ' with no token)</td><td>&times;' + r.maturity_multiplier.toFixed(4) + '</td></tr>' +
      '<tr><td><strong>Implied value</strong></td><td><strong>' + fmtFull(r.implied_value_usd) + '</strong></td></tr>' +
      '</tbody></table>' +
      '<h3>Farm plan — six steps</h3><ol class="steps">' +
      steps.map(function (s) {
        return '<li><p>' + esc(s.text) + '</p><div class="chips"><span class="chip">Cost: ' + esc(s.cost) + '</span><span class="chip">Time: ' + esc(s.time) + '</span></div></li>';
      }).join('') + '</ol></div>';
    $('detail').innerHTML = html;
    showView('detail');
    try { history.replaceState(null, '', '#detail=' + encodeURIComponent(slug)); } catch (e) {}
    window.scrollTo(0, 0);
  }
  function renderLive() {
    var html = DATA.live.map(function (p) {
      var ratio = (p.mcap_usd != null && p.tvl_usd > 0) ? p.mcap_usd / p.tvl_usd : null;
      var g = p.change_7d == null ? '—' : '<span class="' + (p.change_7d >= 0 ? 'up' : 'down') + '">' + fmtPct(p.change_7d) + '</span>';
      return '<tr><td><span class="name">' + esc(p.name) + '</span> <span class="slug">' + esc(p.slug) + '</span></td>' +
        '<td><span class="pill">' + esc(p.category || '—') + '</span></td>' +
        '<td>' + esc((p.chains || []).slice(0, 2).join(', ')) + '</td>' +
        '<td class="num">' + fmtUsd(p.tvl_usd) + '</td>' +
        '<td class="num val">' + fmtUsd(p.mcap_usd) + '</td>' +
        '<td class="num">' + (ratio == null ? '—' : fmtMult(ratio)) + '</td>' +
        '<td class="num">' + g + '</td></tr>';
    }).join('');
    $('liverows').innerHTML = html;
  }
  function renderMethod() {
    var cats = Object.keys(DATA.category_multiples).sort(function (a, b) {
      return DATA.category_multiples[b][0] - DATA.category_multiples[a][0];
    });
    var html = cats.map(function (c) {
      var v = DATA.category_multiples[c];
      return '<tr><td>' + esc(c) + '</td><td class="num">' + fmtMult(v[0]) + '</td><td class="num">' + v[1] + '</td></tr>';
    }).join('') +
    '<tr><td><strong>Global median (fallback)</strong></td><td class="num"><strong>' + fmtMult(DATA.global_multiple) + '</strong></td><td class="num">129</td></tr>';
    $('multrows').innerHTML = html;
  }
  function renderStats() {
    var total = 0;
    rows.forEach(function (r) { total += r.implied_value_usd; });
    var top = rows[0];
    $('stats').innerHTML =
      '<div class="stat"><b>' + DATA.watchlist_size + '</b><span>Watchlist protocols</span></div>' +
      '<div class="stat"><b>' + rows.length + '</b><span>Protocols ranked</span></div>' +
      '<div class="stat"><b>' + fmtUsd(total) + '</b><span>Total implied value</span></div>' +
      '<div class="stat"><b>' + fmtUsd(top ? top.implied_value_usd : 0) + '</b><span>Top implied value' + (top ? ' — ' + esc(top.name) : '') + '</span></div>';
  }
  function showView(v) {
    ['board', 'detail', 'live', 'method'].forEach(function (name) {
      $('view-' + name).hidden = (name !== v);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
      t.classList.toggle('active', t.getAttribute('data-view') === v || (v === 'detail' && t.getAttribute('data-view') === 'board'));
    });
  }
  function fillSelects() {
    var cats = {}, chains = {};
    rows.forEach(function (r) {
      if (r.category) cats[r.category] = true;
      (r.chains || []).forEach(function (c) { chains[c] = true; });
    });
    Object.keys(cats).sort().forEach(function (c) {
      var o = document.createElement('option'); o.value = c; o.textContent = c; $('cat').appendChild(o);
    });
    Object.keys(chains).sort().forEach(function (c) {
      var o = document.createElement('option'); o.value = c; o.textContent = c; $('chain').appendChild(o);
    });
  }
  // Wire up controls.
  $('q').addEventListener('input', function (e) { state.q = e.target.value; renderBoard(); });
  $('cat').addEventListener('change', function (e) { state.cat = e.target.value; renderBoard(); });
  $('chain').addEventListener('change', function (e) { state.chain = e.target.value; renderBoard(); });
  $('watchonly').addEventListener('change', function (e) { state.watchOnly = e.target.checked; renderBoard(); });
  $('sort').addEventListener('change', function (e) { state.sort = e.target.value; renderBoard(); });
  $('back').addEventListener('click', function () { showView('board'); try { history.replaceState(null, '', '#board'); } catch (e) {} });
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
    t.addEventListener('click', function () {
      showView(t.getAttribute('data-view'));
      try { history.replaceState(null, '', '#view=' + t.getAttribute('data-view')); } catch (e) {}
    });
  });

  // First render + deep links: #detail=<slug>, #filter=<category>, #view=<live|method|board>.
  fillSelects(); renderStats(); renderLive(); renderMethod(); renderBoard();
  var hash = (location.hash || '').replace(/^#/, '');
  var m = hash.match(/^detail=(.+)$/);
  if (m) { showDetail(decodeURIComponent(m[1])); }
  else {
    var f = hash.match(/^filter=(.+)$/);
    if (f) { state.cat = decodeURIComponent(f[1]); $('cat').value = state.cat; renderBoard(); }
    var v = hash.match(/^view=(live|method|board)$/);
    if (v) showView(v[1]);
  }
}

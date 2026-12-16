/* Shared building for the Construction, Electrical and Plumbing estimators.
 * The hub keeps one building (floors, rooms, doors, windows, stairs) in localStorage; an estimator opened from the hub
 * with "?hub" in its address takes it over before it reads its own saved state. All three sites must be served from
 * the same address (the hub's launcher does that), or the browser keeps their storage apart.
 *
 * Room: { id, name, type, fl, x, y, L, W, doors, windows, out } — metres, x to the right, y down from the top-left.
 * type: living dining kitchen dirtykitchen laundry bedroom tb hall store office garage carport porch balcony garden room */
(function (root) {
  'use strict';
  var KEY = 'bw.building';
  var TYPES = [['living', 'Living area'], ['dining', 'Dining area'], ['kitchen', 'Kitchen'], ['dirtykitchen', 'Dirty kitchen'], ['laundry', 'Laundry'],
    ['bedroom', 'Bedroom'], ['tb', 'Toilet & bath'], ['hall', 'Hallway'], ['store', 'Storage'], ['office', 'Office'], ['room', 'Other room'],
    ['garage', 'Garage'], ['carport', 'Carport (outdoor)'], ['porch', 'Porch (outdoor)'], ['balcony', 'Balcony (outdoor)'], ['garden', 'Garden (outdoor)']];
  var OUT = { carport: 1, porch: 1, balcony: 1, garden: 1 };

  function load() { try { var b = JSON.parse(localStorage.getItem(KEY)); return b && b.rooms ? b : null; } catch (e) { return null; } }
  function save(b) { b.saved = new Date().toISOString(); try { localStorage.setItem(KEY, JSON.stringify(b)); return true; } catch (e) { return false; } }
  var maxFl = function (b) { return b.rooms.reduce(function (m, r) { return Math.max(m, r.fl); }, 1); };

  // ---- Electrical: room uses are the lux table's (Table 6-13) plus its outdoor kinds; up to six floors
  var ELEC = { living: 'Living room', dining: 'Dining', kitchen: 'Kitchen', dirtykitchen: 'Kitchen', bedroom: 'Bedroom', tb: 'Toilet & bath', office: 'Office / library',
    laundry: 'Hallway / stairs / garage', hall: 'Hallway / stairs / garage', store: 'Hallway / stairs / garage', garage: 'Hallway / stairs / garage', room: 'Bedroom',
    porch: 'Porch / balcony (outdoor)', balcony: 'Porch / balcony (outdoor)', carport: 'Carport (outdoor)', garden: 'Garden / walk (outdoor)' };
  function toElectrical(b, S) {
    S.rooms = b.rooms.filter(function (r) { return r.fl <= 6; }).map(function (r) {
      return { n: r.name, fl: r.fl, L: r.L, W: r.W, x: r.x, y: r.y, t: ELEC[r.type] || 'Bedroom', d: r.doors, wn: r.windows };
    });
    delete S.panel; delete S.panels; S.vf = 1;                        // let the estimator place the panels again
    if (b.wallH) S.ceil = b.wallH;
    if (b.name) S.prj = b.name;
    return S;
  }

  // ---- Plumbing: every indoor room (for walls, doors and windows on the plan) plus fixtures for the wet rooms
  var FIXT = { tb: [['wc', 1], ['lav', 1], ['shower', 1], ['floor', 1]], kitchen: [['sink', 1]], dirtykitchen: [['sink', 1], ['floor', 1]],
    laundry: [['laundry', 1], ['floor', 1], ['hose', 1]], garage: [['hose', 1]] };
  function toPlumbing(b, S) {
    var rooms = b.rooms.filter(function (r) { return !r.out; });
    S.rooms = rooms.map(function (r) { return { id: r.id, n: r.name, fl: r.fl, L: r.L, W: r.W, x: r.x, y: r.y, d: r.doors, wn: r.windows }; });
    S.fixtures = [];
    rooms.forEach(function (r) {
      var fx = (FIXT[r.type] || []).slice();
      if (r.type !== 'laundry' && /laundry/i.test(r.name)) fx.push(['laundry', 1]);   // "Dirty kitchen / laundry"
      fx.forEach(function (f) { S.fixtures.push({ fl: r.fl, k: f[0], qty: f[1], pub: 0, r: r.id }); });
    });
    S.stacks = []; S.outline = null; S.meter = null; S.sept = null; S.outfall = null; S.vf = 1;  // re-placed from the new rooms
    if (b.wallH) S.storey = Math.round((b.wallH + 0.15) * 100) / 100;                           // floor to floor = wall + slab
    if (b.name) S.prj = b.name;
    return S;
  }

  // ---- Construction (3D Room tab): rooms with CHB walls, outdoor spaces as porch / carport / garden; up to six floors
  var CON = { porch: 'porch', balcony: 'porch', carport: 'carport', garden: 'garden' };
  function toConstruction(b) {
    try { // wall height into the tab's saved inputs, and open on the 3D Room tab
      var inp = JSON.parse(localStorage.getItem('ce.inputs') || '{}');
      if (b.wallH) inp['rm-h'] = String(b.wallH);
      // floors of different heights (Pascal levels): listed ground floor first; all alike, the one wall height does
      if (Array.isArray(b.levelH)) inp['rm-hf'] = b.levelH.some(function (h) { return h !== b.levelH[0]; }) ? b.levelH.join(', ') : '';
      localStorage.setItem('ce.tab', 'room');
      // doors and windows read from the drawing go in as placed openings (none: spread by the counts)
      var ops = (b.openings || []).filter(function (o) { return o.fl <= 6 && o.w > 0; }).map(function (o, n) {
        var q = { id: 'h' + n, fl: o.fl, k: o.k === 'door' ? 'door' : 'win', ax: o.ax === 'z' ? 'z' : 'x', c: +o.c, a: +o.a, w: +o.w };
        if (+o.h > 0) q.h = +o.h; if (q.k === 'win' && o.s != null && o.s !== '') q.s = +o.s;   // as drawn; else the estimator's sizes
        return q;
      });
      // the roof as modelled (Pascal): type, pitch, overhang — or none; plans without one leave the estimator's roof as it is
      if (b.roof === false) inp['rm-roof'] = '0';
      else if (b.roof) { inp['rm-roof'] = '1'; inp['rm-rstyle'] = b.roof.style; inp['rm-pitch'] = String(b.roof.pitch); inp['rm-o'] = String(b.roof.o); }
      localStorage.setItem('ce.inputs', JSON.stringify(inp));
      if (ops.length) localStorage.setItem('ce.ops', JSON.stringify(ops)); else localStorage.removeItem('ce.ops');
      // columns from the drawing (none: the estimator puts them at the wall corners)
      var cols = (b.columns || []).filter(function (c) { return c.fl === 1 && c.b > 0.1 && c.h > 0.1; }).map(function (c) { return { x: +c.x, y: +c.y, b: +c.b, h: +c.h }; });
      if (cols.length) localStorage.setItem('ce.cols', JSON.stringify(cols)); else localStorage.removeItem('ce.cols');
      // walls exactly as drawn (OpenCalque); none: the estimator builds them from the rooms
      var walls = (b.walls || []).filter(function (w) { return w.fl <= 6; }).map(function (w) { return { fl: w.fl, x1: +w.x1, y1: +w.y1, x2: +w.x2, y2: +w.y2, t: +w.t > 0 ? +w.t : null }; });
      if (walls.length) localStorage.setItem('ce.walls', JSON.stringify(walls)); else localStorage.removeItem('ce.walls');
    } catch (e) {}
    // stairs (a stair of the plan, on the floor it climbs from) go in as Stairs rooms, for the stairs and slab estimate;
    // one drawn on the top floor is the top of the stair below, so it is left out
    var ST = { l: 'stairs-l', u: 'stairs-landing', landing: 'stairs-landing' };
    return b.rooms.filter(function (r) { return r.fl <= 6; }).map(function (r) {
      return { n: r.name, t: CON[r.type] || 'room', fl: r.fl, L: r.L, W: r.W, x: r.x, y: r.y, d: r.out ? 0 : r.doors, w: r.out ? 0 : r.windows };
    }).concat((b.stairs || []).filter(function (s) { return s.fl < Math.min(6, maxFl(b)) && s.L > 0.5 && s.W > 0.5; }).map(function (s) {
      return { n: 'Stairs', t: ST[s.shape] || 'stairs', fl: s.fl, L: s.L, W: s.W, x: s.x, y: s.y, d: 0, w: 0 };
    }));
  }

  /* Called by an estimator before it reads its own state: with "?hub" in the address, the shared building replaces
   * that estimator's rooms (its other settings stay). Returns true when it did. */
  function pull(key, map) {
    follow();
    if (!/[?&]hub\b/.test(location.search)) return false;
    var b = load(); if (!b) return false;
    var cur = null; try { cur = JSON.parse(localStorage.getItem(key)); } catch (e) {}
    try { localStorage.setItem(key, JSON.stringify(map(b, cur || {}))); } catch (e) { return false; }
    history.replaceState(null, '', location.pathname + location.hash);
    try { sessionStorage.setItem('bw.live', '1'); } catch (e) {}
    return true;
  }
  /* An estimator opened from the hub follows it: when the hub's building changes (another tab, e.g. the hub following a
   * Pascal model), the page takes the new building over by reloading with "?hub", keeping its scroll position */
  function follow() {
    if (typeof window === 'undefined' || follow.on) return; follow.on = true;
    var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} };
    var y = +ss('bw.scroll'); if (y) { ss('bw.scroll', null); addEventListener('load', function () { setTimeout(function () { scrollTo(0, y); }, 50); }); }
    addEventListener('storage', function (e) {
      if (e.key !== KEY || !ss('bw.live')) return;
      ss('bw.scroll', String(scrollY)); location.replace(location.pathname + '?hub' + location.hash);
    });
    addEventListener('DOMContentLoaded', function () {
      if (!ss('bw.live')) return;
      var bar = document.createElement('div');
      bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:999;background:#1f2937;color:#fff;font:13px system-ui,sans-serif;padding:8px 12px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.3)';
      bar.innerHTML = '🔗 Following the building hub <button type="button" style="margin-left:8px;background:none;border:1px solid #9ca3af;color:#fff;border-radius:999px;padding:2px 10px;cursor:pointer">Stop</button>';
      bar.querySelector('button').onclick = function () { ss('bw.live', null); bar.remove(); };
      document.body.appendChild(bar);
    });
  }

  /* An estimator opened from the hub reports its total for the hub's project summary: { direct, grand, note }, stamped with
   * the building it was worked out for (its `saved` time), so the hub can tell a total that no longer matches the building */
  // one key per estimator (bw.total.construction …): estimators in other tabs write at the same time, so none rewrites another's
  var TOT = 'bw.total.', EST = ['construction', 'electrical', 'plumbing'];
  function totals() {
    var all = {};
    EST.forEach(function (k) { try { var t = JSON.parse(localStorage.getItem(TOT + k)); if (t) all[k] = t; } catch (e) {} });
    return all;
  }
  function report(name, t) {
    try { if (!sessionStorage.getItem('bw.live')) return; } catch (e) { return; }   // its own rooms, not the hub's building
    var b = load(); if (!b) return;
    var was = totals()[name], now = { direct: Math.round(t.direct * 100) / 100, grand: Math.round(t.grand * 100) / 100, note: t.note || '', mk: t.mk || null, building: b.saved || '', at: new Date().toISOString() };
    if (was && was.grand === now.grand && was.direct === now.direct && was.building === now.building && was.note === now.note && JSON.stringify(was.mk) === JSON.stringify(now.mk)) return; // unchanged: no write, no event
    try { localStorage.setItem(TOT + name, JSON.stringify(now)); } catch (e) {}
  }

  var api = { KEY: KEY, TYPES: TYPES, OUT: OUT, TOT: TOT, totals: totals, report: report, load: load, save: save, maxFl: maxFl, pull: pull, toElectrical: toElectrical, toPlumbing: toPlumbing, toConstruction: toConstruction };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Building = api;
})(this);

/* Electrical Estimator — pure estimating functions.
 * Methods and tables from "Electrical Layout and Estimate" (2nd ed.)
 * by Max B. Fajardo Jr. & Leo R. Fajardo: Tables 3-2, 4-1, 4-1a, 4-2, 4-3, 4-4,
 * 5-3, 6-3, 6-4, 6-8, 6-13 and Illustrations 4-1 to 4-6, 6-5 to 6-8. */
(function (root) {
  'use strict';

  // Table 4-2 — allowable ampacity, copper, not more than 3 conductors in raceway
  var SIZES = [2.0, 3.5, 5.5, 8.0, 14, 22, 30, 38, 50, 60, 80, 100, 125, 150, 200, 250, 325, 400, 500];
  var AMP = {
    TW:  [15, 20, 30, 40, 55, 70, 90, 100, 120, 135, 160, 185, 210, 240, 280, 315, 370, 405, 445],   // 60 °C
    THW: [15, 20, 30, 45, 65, 85, 110, 125, 145, 160, 195, 220, 255, 280, 330, 375, 435, 485, 540]   // 75 °C
  };
  var AWG = { 2: 'No. 14', 3.5: 'No. 12', 5.5: 'No. 10', 8: 'No. 8' };

  // Table 4-1 — standard ampere ratings for fuses and circuit breakers
  var STD = [15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150, 175, 200, 225, 250,
    300, 350, 400, 450, 500, 600, 700, 800, 1000, 2000, 3000];

  // Table 4-1a — max. number of conductors in conduit; trade sizes in mm
  var TRADE = [15, 20, 25, 32, 40, 50, 65, 80, 90, 100, 115, 125, 150];
  var BIG = { // TW / THW share these rows (14 mm² and up)
    14: [1, 2, 4, 7, 10, 16, 23, 36, 48, 62, 78, 97, 141], 22: [1, 1, 3, 5, 7, 12, 17, 27, 36, 47, 58, 73, 106],
    30: [1, 1, 2, 4, 5, 9, 13, 20, 27, 34, 43, 54, 78], 38: [0, 1, 1, 3, 4, 6, 9, 14, 19, 25, 31, 39, 57],
    50: [0, 1, 1, 2, 3, 5, 8, 12, 16, 21, 27, 33, 49], 60: [0, 1, 1, 1, 3, 5, 7, 10, 14, 18, 23, 29, 41],
    80: [0, 1, 1, 1, 2, 4, 6, 9, 12, 15, 19, 24, 35], 100: [0, 0, 1, 1, 1, 3, 5, 7, 10, 13, 16, 20, 29],
    125: [0, 0, 1, 1, 1, 2, 4, 6, 8, 10, 13, 16, 23], 150: [0, 0, 1, 1, 1, 2, 3, 5, 7, 9, 11, 14, 20],
    200: [0, 0, 0, 1, 1, 1, 2, 4, 5, 7, 9, 11, 16], 250: [0, 0, 0, 1, 1, 1, 1, 3, 4, 6, 7, 9, 14],
    325: [0, 0, 0, 0, 1, 1, 1, 3, 4, 5, 6, 7, 11], 400: [0, 0, 0, 0, 1, 1, 1, 2, 3, 4, 5, 6, 9]
  };
  var FILL = {
    TW: { 2: [9, 15, 25, 44, 60, 99, 142], 3.5: [7, 12, 19, 35, 47, 78, 111, 171],
      5.5: [5, 9, 15, 26, 36, 60, 85, 131, 176], 8: [2, 4, 7, 12, 17, 28, 40, 62, 84, 108] },
    THW: { 2: [6, 10, 16, 29, 40, 65, 93, 143, 192], 3.5: [4, 8, 13, 24, 32, 53, 76, 117, 157],
      5.5: [4, 6, 11, 19, 26, 43, 61, 95, 127, 167], 8: [1, 3, 5, 10, 13, 22, 32, 49, 66, 85, 106, 133] }
  };

  // Table 4-3 — general lighting load by occupancy, watts per sq.m
  var OCC = {
    'Dwelling units': 24, 'Office building': 40, 'Banks': 40, 'Schools': 24, 'Stores': 24,
    'Barber shop & beauty parlor': 24, 'Hospitals': 16, 'Hotels, motels, apartments': 16,
    'Industrial commercial loft': 16, 'Restaurant': 16, 'Clubs': 16, 'Court rooms': 16, 'Lodge room': 12,
    'Churches': 8, 'Armories & auditorium': 8, 'Assembly halls': 8, 'Garage – commercial storage': 4,
    'Halls, corridors, closets': 4, 'Warehouse (storage)': 2
  };

  // Table 5-3 — fluorescent lamp data (initial lumens)
  var LAMPS = {
    'F15 T8 CW (15 W)': { w: 15, lm: 870 }, 'F20 T12 CW (20 W)': { w: 20, lm: 1300 },
    'F40 T12 CW (40 W)': { w: 40, lm: 3150 }, 'F40 T12 WW (40 W)': { w: 40, lm: 3200 },
    'F40 T12 CWX (40 W)': { w: 40, lm: 2200 }, 'F40 T12 D (40 W)': { w: 40, lm: 2600 },
    'F48 T12 CW/HO (60 W)': { w: 60, lm: 4300 }, 'F96 T12 CW/HO (105 W)': { w: 105, lm: 9200 },
    'F96 T12 CW/VHO (215 W)': { w: 215, lm: 14500 }, 'F96 T12 CW slimline (75 W)': { w: 75, lm: 6300 },
    // not in the book (2000 ed.) — typical LED catalogue values; check the manufacturer's datasheet
    'LED tube T8 9 W (typical)': { w: 9, lm: 900, led: 1 }, 'LED tube T8 18 W (typical)': { w: 18, lm: 1800, led: 1 },
    'LED bulb A60 9 W (typical)': { w: 9, lm: 806, led: 1 }, 'LED downlight 12 W (typical)': { w: 12, lm: 1000, led: 1 },
    'LED panel 600×600 36 W (typical)': { w: 36, lm: 3600, led: 1 }, 'LED high bay 100 W (typical)': { w: 100, lm: 13000, led: 1 }
  };
  var CU = { 'Efficient fixture, large light-colored room': 0.45, 'Average fixture, medium size room': 0.35,
    'Inefficient fixture, small or dark room': 0.25 };                                   // Table 6-3
  var MF = { 'Enclosed fixture, clean room': 0.80, 'Average conditions': 0.70, 'Open fixture or dirty room': 0.60 }; // Table 6-4
  var SMH = { 'Direct concentrating': 0.40, 'Direct spreading': 1.20, 'Direct-indirect diffusing': 1.30,
    'Semi-direct / indirect': 1.50 };                                                     // Table 6-8
  // Table 6-13 — general lighting level, lux (lower value of the book's range)
  var LUX = {
    'Living room': 150, 'Bedroom': 150, 'Kitchen': 150, 'Dining': 150, 'Hallway / stairs / garage': 150,
    'Toilet & bath': 150, 'Classroom': 250, 'Office / library': 250, 'Workshop / science room': 250,
    'Drawing room': 500, 'Gym / assembly hall / canteen': 150, 'Doctor\'s room': 150, 'Laboratory': 250
  };

  function n(v) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : 0; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function sz(s) { return s == null ? '—' : s < 10 ? (+s).toFixed(1) : String(s); }
  var OVER = '⚠ beyond Table 4-2 — use parallel conductors or a 3-phase service';
  function wireName(s, ins) { if (s == null) return OVER; return sz(s) + ' mm² ' + (ins || 'TW') + (AWG[s] ? ' (' + AWG[s] + ' AWG)' : ''); }
  // Table 4-2 footer: ambient above 30 °C multiplies the ampacity (copper). Blank = not permitted for that insulation.
  var CORR = { TW: { 30: 1, 40: 0.82, 50: 0.58 }, THW: { 30: 1, 40: 0.88, 50: 0.75, 60: 0.58, 70: 0.35 } }, AMB = 30;
  function setAmbient(t) { AMB = [30, 40, 50, 60, 70].indexOf(+t) >= 0 ? +t : 30; }
  function corr(ins) { var c = CORR[ins || 'TW'][AMB]; return c == null ? 0 : c; }
  function ampacity(s, ins) { var i = SIZES.indexOf(s); return i < 0 ? 0 : r2(AMP[ins || 'TW'][i] * corr(ins)); }

  /* Wire: smallest size whose 80 % derated ampacity carries the load (Illus. 4-5),
   * not smaller than the Code minimum, and at least minAmp ampacity (100 A rule). */
  function pickWire(I, ins, minSize, minAmp) {
    ins = ins || 'TW';
    for (var i = 0; i < SIZES.length; i++) {
      var a = ampacity(SIZES[i], ins); // corrected for ambient; must still take the smallest (15 A) breaker
      if (SIZES[i] >= (minSize || 2) && a >= 15 && a * 0.8 >= I && a >= (minAmp || 0)) return SIZES[i];
    }
    return null; // beyond Table 4-2 — parallel feeders needed
  }
  // Breaker protecting a wire: largest standard rating not above its ampacity (Table 4-1)
  function breakerForWire(s, ins) {
    var a = ampacity(s, ins), b = 15;
    STD.forEach(function (r) { if (r <= a) b = r; });
    return b;
  }
  // When no wire in Table 4-2 is big enough: the smallest standard rating carrying the load at 80 %, if any
  function stdAtLeast(x) { for (var i = 0; i < STD.length; i++) if (STD[i] >= x) return STD[i]; return null; }
  function protect(s, ins, I) { return s == null ? stdAtLeast(I / 0.8) : breakerForWire(s, ins); }
  // Motor protection: nearest standard rating that does not exceed the computed value (Illus. 4-5)
  function stdNotOver(x) { var b = 15; STD.forEach(function (r) { if (r <= x) b = r; }); return b; }

  // Conduit: smallest trade size holding all conductors, counted at the largest size (Table 4-1a)
  function conduit(sizes, ins) {
    ins = ins || 'TW';
    var big = Math.max.apply(null, sizes), cnt = sizes.length;
    var row = big <= 8 ? FILL[ins][big] : BIG[big];
    if (!row) return null;
    for (var i = 0; i < row.length; i++) if (row[i] >= cnt) return TRADE[i];
    return null;
  }
  function conduitName(mm) { return mm == null ? '—' : (mm === 15 ? '13 mm (½″)' : mm + ' mm'); }

  /* Branch circuit (Ch. 4-6). c = { kind, outlets, watts, hp, V }
   * kind: light (100 W/outlet), co (180 W/plug, 2 plugs/outlet), app, range, aircon (hp × 746). */
  function branch(c, ins) {
    var V = n(c.V) || 230, st = [], W, I, Id, minSize = 2, motor = false, br;
    if (c.kind === 'light') { W = n(c.outlets) * 100; st.push(c.outlets + ' light outlets × 100 W (PEC max per outlet) = ' + W + ' W'); }
    else if (c.kind === 'co') { W = n(c.outlets) * 2 * 180; minSize = 3.5; st.push(c.outlets + ' outlets × 2 plugs × 180 W = ' + W + ' W'); }
    else if (c.kind === 'aircon') { W = r2(n(c.hp) * 746); minSize = 3.5; motor = true; st.push(c.hp + ' hp × 746 W = ' + W + ' W'); }
    else { W = n(c.watts); minSize = 3.5; st.push('Appliance rating = ' + W + ' W'); }
    I = r2(W / V); st.push('I = ' + W + ' W ÷ ' + V + ' V = ' + I + ' A');
    Id = I;
    if (c.kind === 'range') { Id = r2(I * 0.8); st.push('Range: 80 % demand factor (Table 4-6) → ' + Id + ' A'); }
    if (motor) { Id = r2(I * 1.25); st.push('Motor branch: 125 % of full-load current → ' + Id + ' A'); }
    if (AMB > 30) st.push('Ambient ' + (AMB - 9) + '–' + AMB + ' °C: Table 4-2 ampacity × ' + corr(ins) + (corr(ins) ? '' : ' — ' + ins + ' is not rated for it, use THW'));
    // outlet circuits stay 20 A (up to 8 outlets, Good Practice 7): when heat derates the wire, upsize it, don't drop the breaker
    var s = pickWire(Id, ins, minSize, c.kind === 'co' ? 20 : 0);
    st.push('Wire (Table 4-2, 80 % of ampacity ≥ load' + (minSize > 2 ? '; Code minimum 3.5 mm² for outlets/appliances' : '') + '): 2 – ' + wireName(s, ins));
    if (motor) { br = Math.max(15, stdNotOver(I * 2.5)); st.push('Protection: 250 % × ' + I + ' A = ' + r2(I * 2.5) + ' A → ' + br + ' AT (Table 4-1)'); }
    else { br = protect(s, ins, Id); st.push('Protection (Table 4-1): ' + (br ? br + ' AT — carries ' + r2(br * 0.8) + ' A at 80 %' : '⚠ beyond Table 4-1')); }
    var cd = conduit([s, s], ins);
    st.push('Conduit (Table 4-1a): ' + conduitName(cd));
    return { W: W, I: I, Id: Id, wire: s, breaker: br, conduit: cd, motor: motor, over: s == null, steps: st };
  }

  /* Service entrance / main feeder for a single-phase dwelling.
   * method 'opt' = Table 4-4 optional calculation (Illus. 4-2); 'flat' = 80 % demand (Illus. 4-1). */
  function service(circuits, o) {
    o = o || {};
    var V = n(o.V) || 230, ins = o.ins || 'TW', st = [], other = 0, ac = 0, big = 0, D;
    circuits.forEach(function (c) {
      if (c.r.motor) { ac += c.r.W; big = Math.max(big, c.r.W); } else other += c.r.W;
    });
    var conn = other + ac;
    if (o.method === 'flat') {
      D = conn * 0.8;
      st.push('Total connected load = ' + r2(conn) + ' W; × 80 % demand factor = ' + r2(D) + ' W');
    } else {
      var first = Math.min(other, 10000), rest = Math.max(0, other - 10000);
      D = first + rest * 0.4 + ac;
      st.push('Table 4-4: first 10 kW of other load at 100 % = ' + r2(first) + ' W');
      if (rest) st.push('Remainder ' + r2(rest) + ' W × 40 % = ' + r2(rest * 0.4) + ' W');
      if (ac) st.push('Air-conditioning at 100 % = ' + r2(ac) + ' W');
      st.push('Demand load = ' + r2(D) + ' W');
    }
    var I = r2((D + 0.25 * big) / V);
    st.push('I = (' + r2(D) + (big ? ' + 25 % × ' + big : '') + ') ÷ ' + V + ' V = ' + I + ' A');
    var minAmp = conn > 10000 ? 100 : 0;
    if (minAmp) st.push('Load exceeds 10,000 W → conductor and protection rated not less than 100 A (Code)');
    var s = pickWire(I, ins, 8, minAmp);
    st.push('Main feeder: 2 – ' + wireName(s, ins) + ' (service entrance not smaller than 8.0 mm²)');
    var nI = r2(I * 0.7), ns = o.wires === 3 ? pickWire(nI, ins, 8) : s;
    if (o.wires === 3) st.push('Neutral ≥ 70 % of line = ' + nI + ' A → 1 – ' + wireName(ns, ins));
    var br = protect(s, ins, Math.max(I, minAmp * 0.8));
    st.push('Main breaker (Table 4-1): ' + (br ? br + ' AT, 2-pole, 250 V' : '⚠ beyond Table 4-1'));
    if (s == null) st.push('⚠ ' + r2(I) + ' A is more than one conductor in Table 4-2 can carry on a single-phase service: split the load, run parallel conductors, or ask the utility for a 3-phase service.');
    var cd = conduit(o.wires === 3 ? [s, s, ns] : [s, s], ins);
    st.push('Conduit (Table 4-1a): ' + conduitName(cd));
    return { conn: r2(conn), D: r2(D), I: I, wire: s, neutral: ns, breaker: br, conduit: cd, over: s == null, steps: st };
  }

  /* Motor full-load current, I = hp × 746 / (k E pf eff)   (Illus. 4-5)
   * k: 1 single-phase 2-wire, 1.73 three-phase 3-wire, 2 single-phase 3-wire, 3 three-phase 4-wire */
  function motorI(hp, E, k, pf, eff) { return r2(n(hp) * 746 / (n(k) * n(E) * n(pf) * n(eff))); }

  // Group of motors on one feeder (Illus. 4-6). fl = full-load currents
  function motorFeeder(fl, ins, other) {
    fl = fl.filter(function (x) { return x > 0; }).sort(function (a, b) { return b - a; });
    other = n(other);
    var big = fl[0] || 0, rest = fl.slice(1).reduce(function (a, b) { return a + b; }, 0);
    var If = r2(1.25 * big + rest + other), Ip = r2(2.5 * big + rest + other);
    var s = pickWire(If, ins);
    return { big: big, feeder: If, wire: s, ocpd: Ip, breaker: stdNotOver(Ip), conduit: s ? conduit([s, s, s], ins) : null };
  }

  /* Lumen method (Illus. 6-6, 6-7): fixtures = E × A / (lamps × lm × cu × mf) */
  function lumen(o) {
    var A = n(o.L) * n(o.W), per = n(o.lamps) * n(o.lm) * n(o.cu) * n(o.mf);
    var exact = per ? n(o.lux) * A / per : 0, N = Math.max(1, Math.ceil(exact - 0.05)); // 0.05 tolerance like the book's "say"
    var cols = Math.max(1, Math.round(Math.sqrt(N * n(o.L) / Math.max(n(o.W), 1e-6)))), rows = Math.ceil(N / cols);
    while ((rows - 1) * cols >= N && rows > 1) rows--;
    var got = rows * cols, lux = A ? r2(got * per / A) : 0;
    return { A: r2(A), exact: r2(exact), N: N, rows: rows, cols: cols, got: got, lux: lux,
      areaPer: per && n(o.lux) ? r2(per / n(o.lux)) : 0, sx: r2(n(o.L) / cols), sy: r2(n(o.W) / rows),
      sMax: o.smh && o.mh ? r2(n(o.smh) * n(o.mh)) : 0, watts: got * n(o.lamps) * n(o.w || 0) };
  }

  // Convenience outlets: no point on a wall more than 2.00 m from an outlet (Good Practice 9)
  function outletsFor(L, W) { return Math.max(1, Math.ceil(2 * (n(L) + n(W)) / 4.0)); }

  // Split n outlets evenly into circuits of at most max (19 lights → 10 + 9, 12 CO → 6 + 6)
  function split(count, max) {
    var k = Math.ceil(count / max), out = [];
    for (var i = 0; i < k; i++) out.push(Math.floor(count / k) + (i < count % k ? 1 : 0));
    return out;
  }

  /* Not from Fajardo — current Code practice, shown as an option:
   * equipment grounding conductor by the breaker rating (PEC/NEC 250.122, copper; AWG → mm² as in Table 4-2),
   * grounding electrode conductor by the service conductor size (PEC/NEC 250.66). */
  var EGC = [[15, 2], [20, 3.5], [60, 5.5], [100, 8], [200, 14], [300, 22], [400, 30], [600, 38], [800, 50], [1000, 60], [1200, 80], [1600, 100], [2000, 125]];
  function egc(breaker) { for (var i = 0; i < EGC.length; i++) if (n(breaker) <= EGC[i][0]) return EGC[i][1]; return breaker ? 150 : null; }
  var GEC = [[30, 8], [50, 14], [80, 22], [175, 30], [300, 50], [500, 60]];
  function gec(wire) { if (!wire) return null; for (var i = 0; i < GEC.length; i++) if (wire <= GEC[i][0]) return GEC[i][1]; return 80; }
  // Voltage drop of a 2-wire run: 2 × L × I × ρ / A, copper ρ = 0.0172 Ω·mm²/m (Ch. 1-9: drop = current × wire resistance)
  function vdPct(I, L, A, V) { return A && n(V) ? r2(2 * n(L) * n(I) * 0.0172 / A / V * 100) : null; }

  /* Not in the book: available fault current at a panel, to pick the breakers' interrupting rating.
   * Source = transformer (kVA, %Z) at V; each conductor run adds 2·L·ρ/A of resistance. Reactance is ignored,
   * which can only overstate the fault current, so the kAIC chosen errs on the safe side. */
  var KAIC = [10, 14, 18, 22, 25, 35, 42, 65, 100, 150, 200];
  function fault(kva, z, V, runs) {
    if (!n(kva) || !n(z) || !n(V)) return null;
    var It = n(kva) * 1000 / (V * n(z) / 100), Z = V / It;
    (runs || []).forEach(function (r) { if (r.A) Z += 2 * n(r.L) * 0.0172 / r.A; });
    var I = V / Z, k = null;
    for (var i = 0; i < KAIC.length; i++) if (KAIC[i] * 1000 >= I) { k = KAIC[i]; break; }
    return { It: r2(It / 1000), kA: r2(I / 1000), kaic: k };
  }

  // Voltage drop & Ohm's law (Ch. 1-5, 1-9)
  function vdrop(I, R, V) { var vd = r2(n(I) * n(R)); return { vd: vd, pct: n(V) ? r2(vd / n(V) * 100) : 0, loss: r2(n(I) * n(I) * n(R)) }; }

  var api = { SIZES: SIZES, AMP: AMP, STD: STD, TRADE: TRADE, OCC: OCC, LAMPS: LAMPS, CU: CU, MF: MF, SMH: SMH, LUX: LUX,
    BIG: BIG, FILL: FILL, ampacity: ampacity, pickWire: pickWire, breakerForWire: breakerForWire, stdNotOver: stdNotOver,
    sz: sz, protect: protect, setAmbient: setAmbient, corr: corr, fault: fault, egc: egc, gec: gec, vdPct: vdPct, conduit: conduit, conduitName: conduitName, wireName: wireName, branch: branch, service: service,
    motorI: motorI, motorFeeder: motorFeeder, lumen: lumen, outletsFor: outletsFor, split: split, vdrop: vdrop, r2: r2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Elec = api;
})(this);
